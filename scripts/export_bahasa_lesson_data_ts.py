from __future__ import annotations

import argparse
import json
from pathlib import Path
from typing import Any


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Export adapted Bahasa Trainer JSON into lessonData.ts."
    )
    parser.add_argument(
        "--input",
        type=Path,
        required=True,
        help="Path to intro-lesson-07.bahasa-adapter.json",
    )
    parser.add_argument(
        "--output",
        type=Path,
        required=True,
        help="Path to output client/src/lib/lessonData.ts",
    )
    return parser.parse_args()


def load_json(path: Path) -> dict[str, Any]:
    return json.loads(path.read_text(encoding="utf-8"))


def trigger_to_ts(trigger: dict[str, Any], lesson_id_map: dict[str, int]) -> dict[str, Any]:
    converted = dict(trigger)
    scope_ref = converted.get("scopeRefId")
    if isinstance(scope_ref, str) and scope_ref in lesson_id_map:
        converted["scopeRefId"] = lesson_id_map[scope_ref]
    return converted


def emit_ts_module(payload: dict[str, Any]) -> str:
    lessons = payload["lessons"]
    lesson_id_map = payload["mappingMetadata"]["lessonIdMap"]
    achievements = []

    for achievement, mapping in zip(
        payload.get("achievements", []),
        payload["mappingMetadata"].get("achievementMappings", []),
        strict=False,
    ):
        enriched = dict(achievement)
        if "trigger" in mapping:
            enriched["trigger"] = trigger_to_ts(mapping["trigger"], lesson_id_map)
        achievements.append(enriched)

    lessons_json = json.dumps(lessons, ensure_ascii=False, indent=2)
    achievements_json = json.dumps(achievements, ensure_ascii=False, indent=2)

    return (
        'import type { Lesson, Achievement } from "@shared/schema";\n\n'
        f"export const lessons: Lesson[] = {lessons_json};\n\n"
        f"export const allAchievements: Achievement[] = {achievements_json};\n\n"
        "export function getLesson(id: number): Lesson | undefined {\n"
        "  return lessons.find((lesson) => lesson.id === id);\n"
        "}\n\n"
        "export function getExercise(lessonId: number, exerciseId: number) {\n"
        "  const lesson = getLesson(lessonId);\n"
        "  return lesson?.exercises.find((exercise) => exercise.id === exerciseId);\n"
        "}\n"
    )


def main() -> None:
    args = parse_args()
    payload = load_json(args.input)
    output = emit_ts_module(payload)
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(output, encoding="utf-8")


if __name__ == "__main__":
    main()
