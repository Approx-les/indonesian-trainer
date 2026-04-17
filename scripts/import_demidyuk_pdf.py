from __future__ import annotations

import argparse
import json
import re
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from pypdf import PdfReader


SCHEMA_VERSION = "1.0.0"
EXTRACTOR_VERSION = "demidyuk-importer-0.1.0"

SECTION_LABELS = {
    "introductory_course": "Вводно-фонетический курс",
    "core_course": "Основной курс",
    "unknown_section": "Unknown section",
}

EXERCISE_MARKER_RE = re.compile(
    r"(?P<up>Упражнени(?:е|я)\s*►?\s*(?P<up_num>\d+)\.)"
    r"|(?P<zad>Задание\s+(?P<zad_num>\d+)\.)"
    r"|(?P<arrow>►\s*(?P<arrow_num>\d+)\.)"
)


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Extract lessons and draft exercise blocks from the Demidyuk Indonesian textbook PDF."
    )
    parser.add_argument("--pdf", required=True, help="Path to the source PDF.")
    parser.add_argument("--output", required=True, help="Path to the output JSON file.")
    return parser.parse_args()


def normalize_text(raw_text: str) -> str:
    text = raw_text.replace("\u00ad", "")
    text = text.replace("\uf0a9", " ")
    text = text.replace("\uf069", " ")
    text = text.replace("\xa0", " ")
    text = re.sub(r"(?<=[A-Za-zА-Яа-яЁё])-\s+(?=[A-Za-zА-Яа-яЁё])", "", text)
    text = " ".join(part.strip() for part in text.splitlines() if part.strip())
    text = re.sub(r"\s+", " ", text)
    return text.strip()


def strip_running_header(page_text: str, page_number: int) -> str:
    text = page_text
    text = re.sub(rf"^{page_number}\s+", "", text)
    text = re.sub(
        r"^(?:Вводно-фонетический курс|Основной курс)\s+Урок\s+\d+\s+",
        "",
        text,
    )
    text = re.sub(
        r"^Урок\s+\d+\s+(?:Вводно-фонетический курс|Основной курс)\s+",
        "",
        text,
    )
    return text.strip()


def detect_section(header_window: str) -> tuple[str, str]:
    if "Вводно-фонетический курс" in header_window:
        return "introductory_course", SECTION_LABELS["introductory_course"]
    if "Основной курс" in header_window:
        return "core_course", SECTION_LABELS["core_course"]
    return "unknown_section", SECTION_LABELS["unknown_section"]


def looks_like_table_of_contents(page_text: str) -> bool:
    header_window = page_text[:200]
    dotted_leaders = page_text.count("....")
    return "Содержание" in header_window and dotted_leaders >= 3


def detect_lesson(page_text: str) -> dict[str, Any] | None:
    if looks_like_table_of_contents(page_text):
        return None

    header_window = page_text[:300]
    match = re.search(r"Урок\s+(\d+)", header_window)
    if not match:
        return None

    lesson_number = int(match.group(1))
    section_id, section_title = detect_section(header_window)
    return {
        "lessonNumber": lesson_number,
        "sectionId": section_id,
        "sectionTitle": section_title,
        "headingPreview": header_window[:200],
    }


def make_lesson_id(section_id: str, lesson_number: int) -> str:
    if section_id == "introductory_course":
        prefix = "intro"
    elif section_id == "core_course":
        prefix = "core"
    else:
        prefix = "unknown"
    return f"{prefix}-lesson-{lesson_number:02d}"


def guess_lesson_title(page_text: str, lesson_number: int) -> str | None:
    parts = re.split(rf"Урок\s+{lesson_number}", page_text, maxsplit=2)
    if len(parts) < 2:
        return None

    tail = parts[-1].strip()
    tail = re.sub(r"^(?:Вводно-фонетический курс|Основной курс)\s+", "", tail)
    tail = re.split(r"(?:Задание\s+\d+\.|►\s*\d+\.|Упражнени(?:е|я)\s*►?\s*\d+\.)", tail, maxsplit=1)[0]
    tail = tail.strip(" .:-")

    if not tail:
        return None
    return tail[:120]


def guess_instruction(text: str) -> str | None:
    preview = text.strip()
    if not preview:
        return None

    sentence_match = re.search(r"(.+?[.!?])\s", preview)
    if sentence_match:
        return sentence_match.group(1)[:220]
    return preview[:220]


def guess_exercise_type(instruction: str | None) -> str:
    if not instruction:
        return "unknown"

    lower = instruction.lower()
    if any(keyword in lower for keyword in ("произнесите", "прослушайте", "повторяйте", "повторите")):
        return "audio_repeat"
    if "вставьте" in lower or "заполните" in lower:
        return "fill_in_blank"
    if "переведите" in lower and "на индонезийский" in lower:
        return "translation_ru_to_id"
    if "переведите" in lower and "на русский" in lower:
        return "translation_id_to_ru"
    if "ответьте" in lower:
        return "question_answer"
    if "слушайте и повторяйте" in lower:
        return "audio_repeat"
    if "прочитайте" in lower:
        return "reading"
    if "образуйте" in lower:
        return "word_formation"
    if "составьте" in lower or "поставьте" in lower:
        return "prompt_building"
    return "unknown"


def guess_interaction_candidate(exercise_type: str) -> str:
    if exercise_type in {
        "fill_in_blank",
        "translation_ru_to_id",
        "translation_id_to_ru",
        "question_answer",
        "word_formation",
    }:
        return "single_item_candidate"
    if exercise_type in {"audio_repeat", "reading"}:
        return "non_interactive_candidate"
    return "manual_review_needed"


def guess_review_flags(exercise_type: str) -> list[str]:
    flags = ["split_into_items"]
    if exercise_type == "fill_in_blank":
        flags.extend(["add_answer_key", "confirm_gap_boundaries"])
    elif exercise_type in {"translation_ru_to_id", "translation_id_to_ru"}:
        flags.extend(["define_accepted_variants", "add_model_answers"])
    elif exercise_type == "question_answer":
        flags.append("add_model_answers")
    elif exercise_type in {"audio_repeat", "reading"}:
        flags.append("decide_if_should_be_interactive")
    elif exercise_type == "word_formation":
        flags.extend(["add_transformation_rule", "add_answer_key"])
    else:
        flags.append("manual_classification")
    return flags


def build_exercise(lesson_id: str, order: int, page_number: int, match: re.Match[str], segment: str) -> dict[str, Any]:
    marker_text = match.group(0)
    if match.group("up"):
        marker_type = "uprazhnenie"
        source_number = int(match.group("up_num"))
    elif match.group("zad"):
        marker_type = "zadanie"
        source_number = int(match.group("zad_num"))
    else:
        marker_type = "arrow"
        source_number = int(match.group("arrow_num"))

    body_text = segment[len(marker_text) :].strip()
    instruction = guess_instruction(body_text)
    exercise_type = guess_exercise_type(instruction)

    return {
        "id": f"{lesson_id}-ex-{order:03d}",
        "order": order,
        "sourceNumber": source_number,
        "markerType": marker_type,
        "sourcePages": {"start": page_number, "end": page_number},
        "originPages": [page_number],
        "instructionGuess": instruction,
        "exerciseTypeGuess": exercise_type,
        "interactionCandidate": guess_interaction_candidate(exercise_type),
        "reviewFlags": guess_review_flags(exercise_type),
        "bodyText": body_text,
        "textPreview": body_text[:220],
        "fragments": [{"page": page_number, "text": body_text}],
    }


def append_fragment(exercise: dict[str, Any], page_number: int, text: str) -> None:
    cleaned = text.strip()
    if not cleaned:
        return

    exercise["fragments"].append({"page": page_number, "text": cleaned})
    if page_number not in exercise["originPages"]:
        exercise["originPages"].append(page_number)
    exercise["sourcePages"]["end"] = page_number
    body_text = " ".join(fragment["text"] for fragment in exercise["fragments"]).strip()
    exercise["bodyText"] = body_text
    exercise["textPreview"] = body_text[:220]


def extract_lessons(reader: PdfReader) -> tuple[list[dict[str, Any]], list[dict[str, Any]], list[dict[str, Any]]]:
    lessons: list[dict[str, Any]] = []
    front_matter_pages: list[dict[str, Any]] = []
    unassigned_pages: list[dict[str, Any]] = []
    current_lesson: dict[str, Any] | None = None
    current_key: tuple[str, int] | None = None

    for page_number, page in enumerate(reader.pages, start=1):
        normalized = normalize_text(page.extract_text() or "")
        if not normalized:
            continue

        lesson_meta = detect_lesson(normalized)
        if lesson_meta is None:
            bucket = front_matter_pages if current_lesson is None else unassigned_pages
            bucket.append({"page": page_number, "preview": normalized[:180]})
            continue

        lesson_key = (lesson_meta["sectionId"], lesson_meta["lessonNumber"])
        if lesson_key != current_key:
            current_key = lesson_key
            current_lesson = {
                "id": make_lesson_id(lesson_meta["sectionId"], lesson_meta["lessonNumber"]),
                "sectionId": lesson_meta["sectionId"],
                "sectionTitle": lesson_meta["sectionTitle"],
                "lessonNumber": lesson_meta["lessonNumber"],
                "titleGuess": guess_lesson_title(normalized, lesson_meta["lessonNumber"]),
                "sourcePages": {"start": page_number, "end": page_number},
                "pageNumbers": [page_number],
                "headingPreview": lesson_meta["headingPreview"],
                "_pageTexts": [{"page": page_number, "text": strip_running_header(normalized, page_number)}],
            }
            lessons.append(current_lesson)
        else:
            assert current_lesson is not None
            current_lesson["sourcePages"]["end"] = page_number
            current_lesson["pageNumbers"].append(page_number)
            current_lesson["_pageTexts"].append({"page": page_number, "text": strip_running_header(normalized, page_number)})

    return lessons, front_matter_pages, unassigned_pages


def populate_exercises(lesson: dict[str, Any]) -> None:
    intro_parts: list[str] = []
    exercise_blocks: list[dict[str, Any]] = []
    current_exercise: dict[str, Any] | None = None

    for page_entry in lesson["_pageTexts"]:
        page_number = page_entry["page"]
        text = page_entry["text"]
        matches = list(EXERCISE_MARKER_RE.finditer(text))

        if not matches:
            if current_exercise is None:
                intro_parts.append(text)
            else:
                append_fragment(current_exercise, page_number, text)
            continue

        leading = text[: matches[0].start()].strip()
        if leading:
            if current_exercise is None:
                intro_parts.append(leading)
            else:
                append_fragment(current_exercise, page_number, leading)

        for index, match in enumerate(matches):
            segment_end = matches[index + 1].start() if index + 1 < len(matches) else len(text)
            segment = text[match.start() : segment_end].strip()
            exercise = build_exercise(lesson["id"], len(exercise_blocks) + 1, page_number, match, segment)
            exercise_blocks.append(exercise)
            current_exercise = exercise

    lesson["lessonIntroText"] = " ".join(part for part in intro_parts if part).strip()
    lesson["exerciseBlocks"] = exercise_blocks
    del lesson["_pageTexts"]


def build_output(pdf_path: Path) -> dict[str, Any]:
    reader = PdfReader(str(pdf_path))
    lessons, front_matter_pages, unassigned_pages = extract_lessons(reader)

    for lesson in lessons:
        populate_exercises(lesson)

    exercise_count = sum(len(lesson["exerciseBlocks"]) for lesson in lessons)
    page_count = len(reader.pages)
    pages_assigned = sum(len(lesson["pageNumbers"]) for lesson in lessons)

    return {
        "schemaVersion": SCHEMA_VERSION,
        "extractorVersion": EXTRACTOR_VERSION,
        "source": {
            "pdfPath": str(pdf_path),
            "pageCount": page_count,
            "extractedAt": datetime.now(timezone.utc).isoformat(),
        },
        "stats": {
            "lessonCount": len(lessons),
            "exerciseCount": exercise_count,
            "pagesAssignedToLessons": pages_assigned,
            "frontMatterPageCount": len(front_matter_pages),
            "unassignedPageCount": len(unassigned_pages),
        },
        "frontMatterPages": front_matter_pages,
        "unassignedPages": unassigned_pages,
        "lessons": lessons,
    }


def main() -> None:
    args = parse_args()
    pdf_path = Path(args.pdf)
    output_path = Path(args.output)

    if not pdf_path.exists():
        raise FileNotFoundError(f"PDF not found: {pdf_path}")

    output = build_output(pdf_path)
    output_path.parent.mkdir(parents=True, exist_ok=True)
    output_path.write_text(json.dumps(output, ensure_ascii=False, indent=2), encoding="utf-8")

    stats = output["stats"]
    print(
        json.dumps(
            {
                "output": str(output_path),
                "lessonCount": stats["lessonCount"],
                "exerciseCount": stats["exerciseCount"],
                "frontMatterPageCount": stats["frontMatterPageCount"],
                "unassignedPageCount": stats["unassignedPageCount"],
            },
            ensure_ascii=True,
        )
    )


if __name__ == "__main__":
    main()
