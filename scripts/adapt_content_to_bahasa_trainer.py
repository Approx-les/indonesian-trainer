from __future__ import annotations

import argparse
import json
from datetime import datetime, timezone
from pathlib import Path
from typing import Any


EXERCISE_TYPE_MAP = {
    "fill_in_blank": "fill_blank",
    "translation_ru_to_id": "short_answer",
    "translation_id_to_ru": "translate",
    "question_answer": "short_answer",
    "multiple_choice": "choose_form",
    "word_order": "short_answer",
}

ACHIEVEMENT_ICON_MAP = {
    "correct_answers_total": "🎯",
    "correct_streak": "🔥",
    "lesson_completed": "📘",
    "exercise_set_completed": "🧩",
    "accuracy_threshold": "⭐",
}


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Adapt Indonesian Trainer content pack to the simplified Bahasa Trainer schema."
    )
    parser.add_argument(
        "--input",
        type=Path,
        required=True,
        help="Path to normalized Indonesian Trainer content JSON.",
    )
    parser.add_argument(
        "--output",
        type=Path,
        required=True,
        help="Path for the adapted JSON output.",
    )
    return parser.parse_args()


def load_json(path: Path) -> dict[str, Any]:
    return json.loads(path.read_text(encoding="utf-8"))


def write_json(path: Path, payload: dict[str, Any]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def dedupe_preserve_order(values: list[str]) -> list[str]:
    seen: set[str] = set()
    result: list[str] = []
    for value in values:
        if value not in seen:
            seen.add(value)
            result.append(value)
    return result


def infer_lesson_title_id(lesson: dict[str, Any]) -> str:
    return f"Pelajaran {lesson['order']}"


def summarize_topics(topics: list[str], limit: int = 6) -> str:
    if not topics:
        return ""
    visible = topics[:limit]
    suffix = "" if len(topics) <= limit else ", ..."
    return ", ".join(visible) + suffix


def build_lesson_description(lesson: dict[str, Any]) -> str:
    parts: list[str] = []

    grammar = summarize_topics(lesson.get("grammarTopics", []))
    if grammar:
        parts.append(f"Темы: {grammar}.")

    vocabulary = summarize_topics(lesson.get("vocabularyTopics", []), limit=4)
    if vocabulary:
        parts.append(f"Лексика: {vocabulary}.")

    exercise_count = len(lesson["exerciseSets"])
    item_count = sum(len(exercise_set["items"]) for exercise_set in lesson["exerciseSets"])
    parts.append(f"{exercise_count} упражнения, {item_count} заданий.")
    return " ".join(parts)


def build_numeric_ids(content: dict[str, Any]) -> tuple[dict[str, int], dict[str, int]]:
    lesson_id_map: dict[str, int] = {}
    exercise_id_map: dict[str, int] = {}

    for lesson_index, lesson in enumerate(content["lessons"], start=1):
        lesson_numeric_id = lesson_index
        lesson_id_map[lesson["id"]] = lesson_numeric_id
        for exercise_set in lesson["exerciseSets"]:
            exercise_numeric_id = lesson_numeric_id * 100 + int(exercise_set["order"])
            exercise_id_map[exercise_set["id"]] = exercise_numeric_id

    return lesson_id_map, exercise_id_map


def flatten_answers(slot: dict[str, Any]) -> list[str]:
    primary_values: list[str] = []
    fallback_values: list[str] = []
    alias_values: list[str] = []

    for variant in slot["acceptedAnswers"]:
        target_list = primary_values if variant.get("isPrimary") else fallback_values
        target_list.append(variant["value"])
        alias_values.extend(variant.get("aliases", []))

    return dedupe_preserve_order(primary_values + fallback_values + alias_values)


def build_prompt_from_segments(
    segments: list[dict[str, Any]],
    target_slot_id: str,
    frozen_answers: dict[str, str],
) -> str:
    parts: list[str] = []
    for segment in segments:
        if segment["type"] == "text":
            parts.append(segment["text"])
            continue

        if segment["slotId"] == target_slot_id:
            parts.append("___")
        else:
            parts.append(frozen_answers.get(segment["slotId"], "___"))

    return "".join(parts).strip()


def adapt_single_item(
    item: dict[str, Any],
    numeric_item_id: int,
    target_exercise_type: str,
) -> tuple[dict[str, Any], dict[str, Any]]:
    slot = item["responseSlots"][0]
    adapted_item = {
        "id": numeric_item_id,
        "prompt": item["display"]["prompt"],
        "expectedAnswers": flatten_answers(slot),
    }

    if item["display"].get("translationHint"):
        adapted_item["promptPrefix"] = item["display"]["translationHint"]
    if item.get("hints"):
        adapted_item["hint"] = item["hints"][0]
    if item.get("explanation"):
        adapted_item["explanation"] = item["explanation"]

    mapping_entry = {
        "targetItemId": numeric_item_id,
        "sourceItemId": item["id"],
        "sourceSlotIds": [slot["slotId"]],
        "mode": "direct",
        "exerciseType": target_exercise_type,
        "sourceXpReward": item.get("xpReward"),
        "sourceDifficulty": item.get("difficulty"),
        "sourceTags": item.get("tags", []),
    }
    return adapted_item, mapping_entry


def adapt_multi_slot_item(
    item: dict[str, Any],
    starting_item_id: int,
    target_exercise_type: str,
) -> tuple[list[dict[str, Any]], list[dict[str, Any]], list[str]]:
    adapted_items: list[dict[str, Any]] = []
    mapping_entries: list[dict[str, Any]] = []
    warnings: list[str] = []

    frozen_answers = {
        slot["slotId"]: slot["acceptedAnswers"][0]["value"]
        for slot in item["responseSlots"]
    }

    for index, slot in enumerate(item["responseSlots"], start=1):
        numeric_item_id = starting_item_id + index - 1
        adapted_item = {
            "id": numeric_item_id,
            "prompt": build_prompt_from_segments(item["display"]["segments"], slot["slotId"], frozen_answers),
            "expectedAnswers": flatten_answers(slot),
        }

        if item["display"].get("translationHint"):
            adapted_item["promptPrefix"] = item["display"]["translationHint"]
        if item.get("hints"):
            adapted_item["hint"] = item["hints"][0]
        if item.get("explanation"):
            adapted_item["explanation"] = item["explanation"]

        adapted_items.append(adapted_item)
        mapping_entries.append(
            {
                "targetItemId": numeric_item_id,
                "sourceItemId": item["id"],
                "sourceSlotIds": [slot["slotId"]],
                "mode": "split_from_multi_slot",
                "splitIndex": index,
                "splitTotal": len(item["responseSlots"]),
                "exerciseType": target_exercise_type,
                "sourceXpReward": item.get("xpReward"),
                "sourceDifficulty": item.get("difficulty"),
                "sourceTags": item.get("tags", []),
            }
        )

    warnings.append(
        f"Item '{item['id']}' had {len(item['responseSlots'])} response slots and was split into {len(adapted_items)} separate items."
    )
    return adapted_items, mapping_entries, warnings


def adapt_exercise(
    lesson_id: int,
    exercise_set: dict[str, Any],
    exercise_id: int,
) -> tuple[dict[str, Any] | None, dict[str, Any], list[str]]:
    warnings: list[str] = []
    source_type = exercise_set["exerciseType"]
    target_type = EXERCISE_TYPE_MAP.get(source_type)

    mapping_entry: dict[str, Any] = {
        "sourceExerciseSetId": exercise_set["id"],
        "targetExerciseId": exercise_id,
        "sourceExerciseType": source_type,
        "targetExerciseType": target_type,
        "itemMappings": [],
    }

    if target_type is None:
        warnings.append(
            f"Skipped exercise set '{exercise_set['id']}' because exercise type '{source_type}' is not supported by the simplified UI."
        )
        mapping_entry["skipped"] = True
        return None, mapping_entry, warnings

    item_counter = 1
    adapted_items: list[dict[str, Any]] = []

    for item in exercise_set["items"]:
        if len(item["responseSlots"]) == 1:
            numeric_item_id = exercise_id * 1000 + item_counter
            adapted_item, item_mapping = adapt_single_item(item, numeric_item_id, target_type)
            adapted_items.append(adapted_item)
            mapping_entry["itemMappings"].append(item_mapping)
            item_counter += 1
            continue

        numeric_item_id = exercise_id * 1000 + item_counter
        split_items, split_mappings, split_warnings = adapt_multi_slot_item(
            item,
            numeric_item_id,
            target_type,
        )
        adapted_items.extend(split_items)
        mapping_entry["itemMappings"].extend(split_mappings)
        warnings.extend(split_warnings)
        item_counter += len(split_items)

    adapted_exercise = {
        "id": exercise_id,
        "title": exercise_set["title"],
        "description": exercise_set["instructions"],
        "type": target_type,
        "items": adapted_items,
    }

    return adapted_exercise, mapping_entry, warnings


def adapt_lessons(
    content: dict[str, Any],
    lesson_id_map: dict[str, int],
    exercise_id_map: dict[str, int],
) -> tuple[list[dict[str, Any]], list[dict[str, Any]], list[str]]:
    adapted_lessons: list[dict[str, Any]] = []
    lesson_mappings: list[dict[str, Any]] = []
    warnings: list[str] = []

    for lesson in content["lessons"]:
        lesson_id = lesson_id_map[lesson["id"]]
        adapted_exercises: list[dict[str, Any]] = []
        exercise_mappings: list[dict[str, Any]] = []

        for exercise_set in lesson["exerciseSets"]:
            exercise_id = exercise_id_map[exercise_set["id"]]
            adapted_exercise, exercise_mapping, exercise_warnings = adapt_exercise(
                lesson_id,
                exercise_set,
                exercise_id,
            )
            exercise_mappings.append(exercise_mapping)
            warnings.extend(exercise_warnings)
            if adapted_exercise is not None:
                adapted_exercises.append(adapted_exercise)

        adapted_lessons.append(
            {
                "id": lesson_id,
                "number": int(lesson["order"]),
                "title": lesson["title"],
                "titleId": infer_lesson_title_id(lesson),
                "description": build_lesson_description(lesson),
                "exercises": adapted_exercises,
                "totalItems": sum(len(exercise["items"]) for exercise in adapted_exercises),
            }
        )
        lesson_mappings.append(
            {
                "sourceLessonId": lesson["id"],
                "targetLessonId": lesson_id,
                "exerciseMappings": exercise_mappings,
            }
        )

    return adapted_lessons, lesson_mappings, warnings


def adapt_achievements(content: dict[str, Any]) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    adapted: list[dict[str, Any]] = []
    mappings: list[dict[str, Any]] = []
    for achievement in content.get("achievementCatalog", []):
        icon = achievement.get("icon") or ACHIEVEMENT_ICON_MAP.get(
            achievement["trigger"]["metric"],
            "🏅",
        )
        adapted.append(
            {
                "id": achievement["id"],
                "title": achievement["name"],
                "description": achievement["description"],
                "icon": icon,
            }
        )
        mappings.append(
            {
                "achievementId": achievement["id"],
                "title": achievement["name"],
                "icon": icon,
                "trigger": achievement["trigger"],
            }
        )
    return adapted, mappings


def build_output(content: dict[str, Any]) -> dict[str, Any]:
    lesson_id_map, exercise_id_map = build_numeric_ids(content)
    adapted_lessons, lesson_mappings, warnings = adapt_lessons(
        content,
        lesson_id_map,
        exercise_id_map,
    )
    adapted_achievements, achievement_mappings = adapt_achievements(content)

    return {
        "adapterVersion": "0.1.0",
        "generatedAt": datetime.now(timezone.utc).isoformat(),
        "sourceContentPackId": content["contentPackId"],
        "lessons": adapted_lessons,
        "achievements": adapted_achievements,
        "mappingMetadata": {
            "lessonIdMap": lesson_id_map,
            "exerciseIdMap": exercise_id_map,
            "lessonMappings": lesson_mappings,
            "achievementMappings": achievement_mappings,
            "warnings": dedupe_preserve_order(warnings),
        },
    }


def main() -> None:
    args = parse_args()
    content = load_json(args.input)
    output = build_output(content)
    write_json(args.output, output)


if __name__ == "__main__":
    main()
