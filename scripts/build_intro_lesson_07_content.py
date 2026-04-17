from __future__ import annotations

import json
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[1]
RAW_EXTRACTION_PATH = ROOT / "generated" / "demidyuk-raw-extraction.json"
OUTPUT_PATH = ROOT / "generated" / "intro-lesson-07.normalized-content.json"

SCHEMA_VERSION = "1.0.0"
BUILDER_VERSION = "intro-lesson-07-builder-0.1.0"

SOURCE_PDF_PATH = (
    "C:/Личное/Разобрать с рабочего ноутбука/Личное/Учёба/Индонезийский/"
    "Учебник индонезийского языка. Демидюк/"
    "demidiuk_l_sudzhai_a_khardzhatno_dmt_uchebnik_indoneziiskogo.pdf"
)
SOURCE_AUDIO_PATH = (
    "C:/Личное/Разобрать с рабочего ноутбука/Личное/Учёба/Индонезийский/"
    "Учебник индонезийского языка. Демидюк/INDONES_Demidyuk_mp3-128"
)


def variants(*values: str) -> list[dict[str, Any]]:
    return [
        {"value": value, "isPrimary": index == 0}
        for index, value in enumerate(values)
    ]


def slot_width(accepted_values: list[dict[str, Any]]) -> int:
    longest = max(len(item["value"]) for item in accepted_values)
    return max(6, min(longest + 2, 18))


def build_segments(prompt: str, accepted_answers: list[list[dict[str, Any]]]) -> list[dict[str, Any]]:
    parts = prompt.split("___")
    if len(parts) != len(accepted_answers) + 1:
        raise ValueError(f"Prompt and answers do not match: {prompt}")

    segments: list[dict[str, Any]] = []
    for index, part in enumerate(parts):
        if part:
            segments.append({"type": "text", "text": part})
        if index < len(accepted_answers):
            segments.append(
                {
                    "type": "gap",
                    "slotId": f"gap-{index + 1}",
                    "placeholder": "ответ",
                    "width": slot_width(accepted_answers[index]),
                }
            )
    return segments


def build_item(
    *,
    item_id: str,
    order: int,
    prompt: str,
    answers: list[list[str]],
    difficulty: str = "easy",
    xp_reward: int = 8,
    tags: list[str] | None = None,
    translation_hint: str | None = None,
    source_text: str | None = None,
    hints: list[str] | None = None,
    explanation: str | None = None,
) -> dict[str, Any]:
    accepted_answers = [variants(*slot_values) for slot_values in answers]

    response_slots = []
    for index, slot_answers in enumerate(accepted_answers, start=1):
        response_slots.append(
            {
                "slotId": f"gap-{index}",
                "label": f"Пропуск {index}",
                "inputType": "text",
                "matchStrategy": "exact_normalized",
                "normalizationSteps": [
                    "trim",
                    "collapse_spaces",
                    "lowercase",
                    "strip_terminal_punctuation",
                    "normalize_unicode",
                ],
                "acceptedAnswers": slot_answers,
            }
        )

    item: dict[str, Any] = {
        "id": item_id,
        "order": order,
        "sourceText": source_text or prompt.replace("___", "…"),
        "display": {
            "prompt": prompt,
            "segments": build_segments(prompt, accepted_answers),
        },
        "responseSlots": response_slots,
        "difficulty": difficulty,
        "xpReward": xp_reward,
    }

    if translation_hint:
        item["display"]["translationHint"] = translation_hint
    if hints:
        item["hints"] = hints
    if explanation:
        item["explanation"] = explanation
    if tags:
        item["tags"] = tags

    return item


def load_raw_lesson() -> tuple[dict[str, Any], dict[int, dict[str, Any]]]:
    data = json.loads(RAW_EXTRACTION_PATH.read_text(encoding="utf-8"))
    lesson = next(lesson for lesson in data["lessons"] if lesson["id"] == "intro-lesson-07")
    exercise_map = {
        int(exercise["sourceNumber"]): exercise
        for exercise in lesson["exerciseBlocks"]
    }
    return lesson, exercise_map


def build_exercise_set(
    *,
    lesson_id: str,
    raw_exercise: dict[str, Any],
    set_id_suffix: str,
    title: str,
    skill_tags: list[str],
    items: list[dict[str, Any]],
) -> dict[str, Any]:
    return {
        "id": f"{lesson_id}-{set_id_suffix}",
        "order": raw_exercise["sourceNumber"],
        "sourceNumber": str(raw_exercise["sourceNumber"]),
        "title": title,
        "instructions": raw_exercise["instructionGuess"] or title,
        "exerciseType": "fill_in_blank",
        "interactionMode": "single_item",
        "answerMode": "normalized",
        "skillTags": skill_tags,
        "ui": {
            "showOneItemAtATime": True,
            "shuffleItems": False,
            "revealCorrectAnswer": True,
            "allowHints": True,
        },
        "sourcePages": raw_exercise["sourcePages"],
        "items": items,
    }


def build_exercise_03(lesson_id: str, raw_exercise: dict[str, Any]) -> dict[str, Any]:
    specs = [
        {
            "prompt": "___ méja ada gelas, mangkuk, cangkir, séndok dan piring.",
            "answers": [["di atas"]],
            "tags": ["preposition", "surface"],
        },
        {
            "prompt": "Buku-buku, majalah-majalah, kamus-kamus, dan kertas ada ___ lemari.",
            "answers": [["di dalam"]],
            "tags": ["preposition", "inside"],
        },
        {
            "prompt": "___ jendéla ada apa?",
            "answers": [["di dekat"]],
            "tags": ["preposition", "near"],
        },
        {
            "prompt": "Karpét ada ___ lantai dan ___ dinding.",
            "answers": [["di"], ["di"]],
            "difficulty": "medium",
            "xp_reward": 12,
            "tags": ["preposition", "basic_location"],
        },
        {
            "prompt": "___ pintu rumah Anda ada apa?",
            "answers": [["di depan"]],
            "tags": ["preposition", "front"],
        },
        {
            "prompt": "___ méja tempat sampah.",
            "answers": [["di bawah"]],
            "tags": ["preposition", "under"],
        },
        {
            "prompt": "Surat itu ada ___ku.",
            "answers": [["pada"]],
            "difficulty": "medium",
            "xp_reward": 10,
            "tags": ["preposition", "clitic"],
            "explanation": "В этом упражнении проверяется только пропущенная часть перед уже данным 'ku'.",
        },
        {
            "prompt": "Majalahmu itu ada ___ laci méja sana.",
            "answers": [["di dalam"]],
            "tags": ["preposition", "inside"],
        },
        {
            "prompt": "Pohon jambu dan nangka ada ___ rumahnya.",
            "answers": [["di luar"]],
            "tags": ["preposition", "outside"],
        },
        {
            "prompt": "Kakék duduk ___ ruang tengah.",
            "answers": [["di"]],
            "tags": ["preposition", "basic_location"],
        },
        {
            "prompt": "Kalian pergi ___ gunung dan danau.",
            "answers": [["ke"]],
            "tags": ["preposition", "direction"],
        },
        {
            "prompt": "Aku pergi ___ rumah.",
            "answers": [["ke"]],
            "tags": ["preposition", "direction"],
        },
        {
            "prompt": "___ rumah ada pohon pepaya.",
            "answers": [["di luar"]],
            "tags": ["preposition", "outside"],
        },
        {
            "prompt": "___ sungai ada pabrik mobil.",
            "answers": [["di dekat"]],
            "tags": ["preposition", "near"],
        },
        {
            "prompt": "Murid-murid pulang ___ sekolah.",
            "answers": [["dari"]],
            "tags": ["preposition", "origin"],
        },
        {
            "prompt": "Ibu dan ayah datang ___ kampung.",
            "answers": [["dari"]],
            "tags": ["preposition", "origin"],
        },
        {
            "prompt": "Gubuk itu ada ___ hutan dan danau.",
            "answers": [["di antara"]],
            "tags": ["preposition", "between"],
        },
        {
            "prompt": "Ada apa ___ toko dan pasar?",
            "answers": [["di antara"]],
            "tags": ["preposition", "between"],
        },
        {
            "prompt": "Cucu duduk ___ méja.",
            "answers": [["di dekat"]],
            "tags": ["preposition", "near"],
        },
        {
            "prompt": "Kamus bahasa Rusia-Indonésia ada ___ buku dan majalah-majalah.",
            "answers": [["di antara"]],
            "tags": ["preposition", "between"],
        },
        {
            "prompt": "___ dapur nénék minum téh.",
            "answers": [["di"]],
            "tags": ["preposition", "basic_location"],
        },
        {
            "prompt": "___ ruang tengah kakék minum kopi.",
            "answers": [["di"]],
            "tags": ["preposition", "basic_location"],
        },
        {
            "prompt": "Kerbau dan bangau ___ padang.",
            "answers": [["di"]],
            "tags": ["preposition", "basic_location"],
        },
    ]

    items = [
        build_item(
            item_id=f"{lesson_id}-ex-03-item-{index:02d}",
            order=index,
            prompt=spec["prompt"],
            answers=spec["answers"],
            difficulty=spec.get("difficulty", "easy"),
            xp_reward=spec.get("xp_reward", 8),
            tags=spec.get("tags"),
            explanation=spec.get("explanation"),
        )
        for index, spec in enumerate(specs, start=1)
    ]

    return build_exercise_set(
        lesson_id=lesson_id,
        raw_exercise=raw_exercise,
        set_id_suffix="ex-03",
        title="Предлоги места и направления",
        skill_tags=["prepositions", "location", "direction"],
        items=items,
    )


def build_exercise_04(lesson_id: str, raw_exercise: dict[str, Any]) -> dict[str, Any]:
    specs = [
        {
            "prompt": "Beliau pergi ___.",
            "answers": [["ke sana"]],
            "translation_hint": "туда",
            "difficulty": "medium",
            "xp_reward": 10,
            "tags": ["deixis", "direction"],
        },
        {
            "prompt": "Adikku pulang ___.",
            "answers": [["dari sana"]],
            "translation_hint": "оттуда",
            "difficulty": "medium",
            "xp_reward": 10,
            "tags": ["deixis", "origin"],
        },
        {
            "prompt": "Tas Anda ada ___.",
            "answers": [["di sini"]],
            "translation_hint": "здесь",
            "difficulty": "easy",
            "tags": ["deixis", "location"],
        },
        {
            "prompt": "Dia tinggal ___.",
            "answers": [["di sana"]],
            "translation_hint": "там, далеко от обоих собеседников",
            "difficulty": "medium",
            "xp_reward": 10,
            "tags": ["deixis", "location"],
        },
        {
            "prompt": "Kamus bahasa Rusia-Indonésia ada ___ di dekat méjamu.",
            "answers": [["di situ", "di sana"]],
            "translation_hint": "там, рядом с твоим столом",
            "difficulty": "hard",
            "xp_reward": 12,
            "tags": ["deixis", "listener_anchor"],
            "hints": ["Здесь место соотнесено со столом собеседника."],
        },
        {
            "prompt": "Murid-murid itu datang dari sekolah ___.",
            "answers": [["sana", "situ"]],
            "translation_hint": "оттуда",
            "difficulty": "medium",
            "xp_reward": 10,
            "tags": ["deixis", "origin"],
        },
        {
            "prompt": "Di dalam lemari ___ ada cangkir, piring, mangkuk, séndok, dan gelas.",
            "answers": [["sini"]],
            "translation_hint": "здесь, в этом шкафу",
            "difficulty": "medium",
            "xp_reward": 10,
            "tags": ["deixis", "postnominal"],
        },
        {
            "prompt": "Dia tinggal di rumah ___ di belakang rumahmu.",
            "answers": [["situ", "sana"]],
            "translation_hint": "там, рядом с твоим домом",
            "difficulty": "hard",
            "xp_reward": 12,
            "tags": ["deixis", "listener_anchor"],
            "hints": ["Контекст привязан к дому собеседника, поэтому допустим ответ с 'situ'."],
        },
        {
            "prompt": "Meréka tinggal di rumah ___.",
            "answers": [["sana"]],
            "translation_hint": "там",
            "difficulty": "easy",
            "tags": ["deixis", "postnominal"],
        },
        {
            "prompt": "Kerbau ini di padang ___.",
            "answers": [["sini"]],
            "translation_hint": "здесь",
            "difficulty": "easy",
            "tags": ["deixis", "postnominal"],
        },
    ]

    items = [
        build_item(
            item_id=f"{lesson_id}-ex-04-item-{index:02d}",
            order=index,
            prompt=spec["prompt"],
            answers=spec["answers"],
            difficulty=spec.get("difficulty", "easy"),
            xp_reward=spec.get("xp_reward", 8),
            tags=spec.get("tags"),
            translation_hint=spec.get("translation_hint"),
            hints=spec.get("hints"),
        )
        for index, spec in enumerate(specs, start=1)
    ]

    return build_exercise_set(
        lesson_id=lesson_id,
        raw_exercise=raw_exercise,
        set_id_suffix="ex-04",
        title="Sini, situ, sana",
        skill_tags=["deixis", "sini", "situ", "sana"],
        items=items,
    )


def build_exercise_05(lesson_id: str, raw_exercise: dict[str, Any]) -> dict[str, Any]:
    specs = [
        {
            "prompt": "___ orang itu datang?",
            "answers": [["dari mana"]],
            "difficulty": "medium",
            "xp_reward": 10,
            "tags": ["mana", "origin_question"],
        },
        {
            "prompt": "Orang itu datang ___ kota Bogor.",
            "answers": [["dari"]],
            "tags": ["preposition", "origin"],
        },
        {
            "prompt": "___ pergi ayahmu?",
            "answers": [["ke mana"]],
            "difficulty": "medium",
            "xp_reward": 10,
            "tags": ["mana", "direction_question"],
        },
        {
            "prompt": "Ayahku pergi ___ Jepang.",
            "answers": [["ke"]],
            "tags": ["preposition", "direction"],
        },
        {
            "prompt": "___ kakék dan nénék?",
            "answers": [["di mana"]],
            "difficulty": "medium",
            "xp_reward": 10,
            "tags": ["mana", "location_question"],
        },
        {
            "prompt": "___ kamu tinggal?",
            "answers": [["di mana"]],
            "difficulty": "medium",
            "xp_reward": 10,
            "tags": ["mana", "location_question"],
        },
        {
            "prompt": "___ kakak dan adik pergi?",
            "answers": [["ke mana"]],
            "difficulty": "medium",
            "xp_reward": 10,
            "tags": ["mana", "direction_question"],
        },
        {
            "prompt": "___ ada padang luas?",
            "answers": [["di mana"]],
            "difficulty": "medium",
            "xp_reward": 10,
            "tags": ["mana", "location_question"],
        },
        {
            "prompt": "___ ada gubuk?",
            "answers": [["di mana"]],
            "difficulty": "medium",
            "xp_reward": 10,
            "tags": ["mana", "location_question"],
        },
        {
            "prompt": "___ Anda pulang?",
            "answers": [["dari mana"]],
            "difficulty": "medium",
            "xp_reward": 10,
            "tags": ["mana", "origin_question"],
        },
        {
            "prompt": "___ monyét itu ada?",
            "answers": [["di mana"]],
            "difficulty": "medium",
            "xp_reward": 10,
            "tags": ["mana", "location_question"],
        },
        {
            "prompt": "___ ada ikan?",
            "answers": [["di mana"]],
            "difficulty": "medium",
            "xp_reward": 10,
            "tags": ["mana", "location_question"],
        },
        {
            "prompt": "Ikan-ikan ada ___ sungai dan danau.",
            "answers": [["di"]],
            "tags": ["preposition", "basic_location"],
        },
        {
            "prompt": "___ nénék dan kakék minum téh dan kopi?",
            "answers": [["di mana"]],
            "difficulty": "medium",
            "xp_reward": 10,
            "tags": ["mana", "location_question"],
        },
        {
            "prompt": "___ pohon-pohon itu ada?",
            "answers": [["di mana"]],
            "difficulty": "medium",
            "xp_reward": 10,
            "tags": ["mana", "location_question"],
        },
        {
            "prompt": "Pohon-pohon itu ada ___ antara sungai dan hutan.",
            "answers": [["di"]],
            "tags": ["preposition", "between"],
        },
        {
            "prompt": "___ gordén ungu ada?",
            "answers": [["di mana"]],
            "difficulty": "medium",
            "xp_reward": 10,
            "tags": ["mana", "location_question"],
        },
    ]

    items = [
        build_item(
            item_id=f"{lesson_id}-ex-05-item-{index:02d}",
            order=index,
            prompt=spec["prompt"],
            answers=spec["answers"],
            difficulty=spec.get("difficulty", "easy"),
            xp_reward=spec.get("xp_reward", 8),
            tags=spec.get("tags"),
        )
        for index, spec in enumerate(specs, start=1)
    ]

    return build_exercise_set(
        lesson_id=lesson_id,
        raw_exercise=raw_exercise,
        set_id_suffix="ex-05",
        title="Di mana, ke mana, dari mana",
        skill_tags=["mana", "question_patterns", "prepositions"],
        items=items,
    )


def build_content_pack() -> dict[str, Any]:
    lesson, exercise_map = load_raw_lesson()
    lesson_id = lesson["id"]

    normalized_lesson = {
        "id": lesson_id,
        "order": 7,
        "title": "Урок 7. Предлоги места, направления и дейктика",
        "lessonType": "phonetic",
        "sourcePages": lesson["sourcePages"],
        "grammarTopics": [
            "di",
            "ke",
            "dari",
            "pada",
            "di antara",
            "di atas",
            "di dalam",
            "di belakang",
            "di bawah",
            "di luar",
            "di depan",
            "di dekat",
            "sini",
            "situ",
            "sana",
            "di mana",
            "ke mana",
            "dari mana",
        ],
        "vocabularyTopics": [
            "дом",
            "комната",
            "мебель",
            "домашние предметы",
            "природный ландшафт",
        ],
        "exerciseSets": [
            build_exercise_03(lesson_id, exercise_map[3]),
            build_exercise_04(lesson_id, exercise_map[4]),
            build_exercise_05(lesson_id, exercise_map[5]),
        ],
    }

    return {
        "schemaVersion": SCHEMA_VERSION,
        "contentPackId": "demidyuk-2013-intro-lesson-07",
        "locale": {
            "baseLanguage": "id",
            "explanationLanguage": "ru",
        },
        "book": {
            "id": "demidyuk-2013",
            "title": "Учебник индонезийского языка. Начальный курс",
            "authors": [
                "Людмила Демидюк",
                "Ахмад Суджаи",
                "Дженни М. Т. Харджатно",
            ],
            "publisher": "Академический учебно-научный центр РА Н-МГУ",
            "year": 2013,
            "sourcePdfPath": SOURCE_PDF_PATH,
            "audioRootPath": SOURCE_AUDIO_PATH,
        },
        "importMetadata": {
            "sourcePdfPath": SOURCE_PDF_PATH,
            "audioRootPath": SOURCE_AUDIO_PATH,
            "extractorVersion": BUILDER_VERSION,
            "reviewStatus": "reviewed",
            "extractedAt": datetime.now(timezone.utc).isoformat(),
        },
        "lessons": [normalized_lesson],
        "achievementCatalog": [
            {
                "id": "intro-lesson-07-first-correct",
                "name": "Первый шаг",
                "description": "Дайте первый правильный ответ в уроке 7.",
                "trigger": {
                    "metric": "correct_answers_total",
                    "operator": ">=",
                    "target": 1,
                    "scope": "global",
                },
            },
            {
                "id": "intro-lesson-07-streak-10",
                "name": "Десять подряд",
                "description": "Дайте десять правильных ответов подряд в выбранном пакете.",
                "trigger": {
                    "metric": "correct_streak",
                    "operator": ">=",
                    "target": 10,
                    "scope": "global",
                },
            },
            {
                "id": "intro-lesson-07-finish",
                "name": "Урок 7 завершён",
                "description": "Пройдите все интерактивные упражнения в нормализованной версии урока 7.",
                "trigger": {
                    "metric": "lesson_completed",
                    "operator": "==",
                    "target": 1,
                    "scope": "lesson",
                    "scopeRefId": lesson_id,
                },
            },
        ],
    }


def main() -> None:
    content_pack = build_content_pack()
    OUTPUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT_PATH.write_text(
        json.dumps(content_pack, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )

    lesson = content_pack["lessons"][0]
    item_count = sum(len(exercise_set["items"]) for exercise_set in lesson["exerciseSets"])

    print(
        json.dumps(
            {
                "output": str(OUTPUT_PATH),
                "exerciseSetCount": len(lesson["exerciseSets"]),
                "itemCount": item_count,
            },
            ensure_ascii=True,
        )
    )


if __name__ == "__main__":
    main()
