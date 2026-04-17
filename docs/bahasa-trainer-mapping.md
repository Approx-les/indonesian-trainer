# Mapping to Bahasa Trainer UI

This note maps the current Indonesian Trainer content/progress model to the React UI source from `bahasa-trainer-source.zip`.

## Bottom line

- The new UI is compatible with the core idea of our trainer: `lesson -> exercise -> item-by-item practice -> result/progress`.
- The current React UI model is simpler than our content model.
- For `intro-lesson-07`, compatibility is high:
  - `49 / 50` items have exactly one response slot and can be adapted directly.
  - `1 / 50` item has two gaps and is not directly supported by the current `ExerciseItem` component.
- Recommended strategy: keep our richer content schema and adapt the new UI to it, instead of flattening the entire textbook down to the simpler demo schema.

## Source Models

Our current content model:

- [trainer-content.schema.json](C:/Codex/Real estate analyst/Indonesian trainer/schemas/trainer-content.schema.json)
- [intro-lesson-07.normalized-content.json](C:/Codex/Real estate analyst/Indonesian trainer/generated/intro-lesson-07.normalized-content.json)

Incoming UI model:

- [shared/schema.ts](C:/Codex/Real estate analyst/runtime/bahasa-trainer-source/shared/schema.ts)
- [lessonData.ts](C:/Codex/Real estate analyst/runtime/bahasa-trainer-source/client/src/lib/lessonData.ts)
- [ExerciseItem.tsx](C:/Codex/Real estate analyst/runtime/bahasa-trainer-source/client/src/components/ExerciseItem.tsx)

## Model Level Mapping

### Content pack -> lessons

Our top-level object contains:

- `schemaVersion`
- `contentPackId`
- `locale`
- `book`
- `importMetadata`
- `lessons[]`
- `achievementCatalog[]`

The incoming React UI expects only:

- `Lesson[]`
- `Achievement[]`

Mapping:

| Our field | Target | Notes |
|---|---|---|
| `lessons[]` | `Lesson[]` | Direct source for UI content |
| `achievementCatalog[]` | `Achievement[]` | Needs field reshaping |
| `contentPackId` | not used in UI schema | Keep in adapter/runtime metadata |
| `locale` | not used in UI schema | Keep outside UI schema |
| `book` | not used in UI schema | Keep outside UI schema |
| `importMetadata` | not used in UI schema | Keep outside UI schema |

Implication:

- The new UI can render lesson content, but it does not natively preserve textbook/package metadata.

## Lesson Mapping

Our lesson shape:

- `id: string`
- `order: number`
- `title: string`
- `lessonType`
- `sourcePages`
- `grammarTopics[]`
- `vocabularyTopics[]`
- `exerciseSets[]`

Target lesson shape:

- `id: number`
- `number: number`
- `title: string`
- `titleId: string`
- `description: string`
- `exercises[]`
- `totalItems: number`

Mapping:

| Our lesson field | Target field | Mapping |
|---|---|---|
| `id` | `id` | Requires stable numeric mapping |
| `order` | `number` | Direct |
| `title` | `title` | Direct |
| no exact equivalent | `titleId` | Must be derived or filled manually |
| `grammarTopics[]`, `vocabularyTopics[]`, `sourcePages` | `description` | Derived summary string |
| `exerciseSets[]` | `exercises[]` | Direct structural mapping |
| sum of all `exerciseSets[].items.length` | `totalItems` | Derived |
| `lessonType`, `sourcePages` | no direct field | Lost unless preserved separately |

### Important mismatch: `titleId`

Their UI requires both:

- `title` - usually Russian human-readable title
- `titleId` - Indonesian subtitle/title

Our normalized lesson currently does not store a dedicated `titleId`.

Recommended temporary rule:

- `title = lesson.title`
- `titleId = lesson.title`

Better long-term rule:

- add optional `titleId` or `indonesianTitle` to our lesson schema
- or maintain a small editorial mapping file for lessons

## Exercise Set Mapping

Our exercise set shape:

- `id: string`
- `order: number`
- `sourceNumber?: string`
- `title: string`
- `instructions: string`
- `exerciseType`
- `interactionMode`
- `answerMode`
- `ui`
- `items[]`

Target exercise shape:

- `id: number`
- `title: string`
- `description: string`
- `type`
- `items[]`

Mapping:

| Our field | Target field | Mapping |
|---|---|---|
| `id` | `id` | Requires stable numeric mapping |
| `title` | `title` | Direct |
| `instructions` | `description` | Direct |
| `exerciseType` | `type` | Needs enum mapping |
| `items[]` | `items[]` | Direct for supported item shapes |
| `sourceNumber` | not used | Can be injected into title/description if useful |
| `interactionMode` | not used | Implicitly assumed by the UI |
| `answerMode` | not used | Partially lost |
| `ui` | not used | UI-specific flags lost unless reimplemented |

### Exercise type mapping

| Our `exerciseType` | UI `type` | Status |
|---|---|---|
| `fill_in_blank` | `fill_blank` | Direct |
| `translation_ru_to_id` | `short_answer` | Good fallback |
| `translation_id_to_ru` | `translate` | Good fallback |
| `question_answer` | `short_answer` | Usually workable |
| `multiple_choice` | `choose_form` | Only if UI is extended to real choices |
| `word_order` | `short_answer` | Weak fallback, better with custom UI |
| `audio_repeat` | unsupported | Should be skipped; voice/audio not planned |

For lesson 7 today:

- all 3 imported exercise sets are `fill_in_blank`
- so type mapping is straightforward

## Item Mapping

Our item shape:

- `id: string`
- `order: number`
- `sourceText`
- `display.prompt`
- `display.translationHint?`
- `display.segments[]`
- `responseSlots[]`
- `hints[]`
- `explanation?`
- `difficulty`
- `xpReward`
- `tags[]`

Target item shape:

- `id: number`
- `prompt: string`
- `promptPrefix?: string`
- `promptSuffix?: string`
- `expectedAnswers: string[]`
- `hint?: string`
- `explanation?: string`

Mapping:

| Our field | Target field | Mapping |
|---|---|---|
| `id` | `id` | Requires stable numeric mapping |
| `display.prompt` | `prompt` | Direct for one-gap items |
| `display.translationHint` | `promptPrefix` | Optional |
| no guaranteed source | `promptSuffix` | Usually omit |
| `responseSlots[0].acceptedAnswers` | `expectedAnswers` | Flatten primary values and aliases |
| `hints[0]` | `hint` | Direct |
| `explanation` | `explanation` | Direct |
| `difficulty`, `xpReward`, `tags`, `sourceText` | not used by UI schema | Lost unless preserved separately |

### Single-slot items: direct mapping

For items with exactly one response slot:

- `prompt = display.prompt`
- `expectedAnswers = [primary value + aliases]`
- `hint = hints[0]`
- `explanation = explanation`

Example:

Current item:

- `display.prompt = "___ meja ada gelas, mangkuk, cangkir, sendok dan piring."`
- accepted answer = `di atas`

Target item:

```json
{
  "id": 1,
  "prompt": "___ meja ada gelas, mangkuk, cangkir, sendok dan piring.",
  "expectedAnswers": ["di atas"]
}
```

### Multi-slot items: not directly supported

Critical mismatch:

- our schema supports multiple response slots per item
- the current React `LessonItem` supports only one `expectedAnswers[]`
- the current `ExerciseItem` renders one text input only

In lesson 7:

- only `1` item is multi-slot
- that item is `intro-lesson-07-ex-03-item-04`
- prompt: `Karpet ada ___ lantai dan ___ dinding.`

Options:

1. Recommended: extend the React component to support multiple gaps.
2. Temporary shortcut: split one multi-gap item into multiple pseudo-items.

Recommended split example:

- pseudo-item A: `Karpet ada ___ lantai dan di dinding.`
- pseudo-item B: `Karpet ada di lantai dan ___ dinding.`

This is workable for MVP, but it weakens fidelity to the textbook.

## Normalization Mapping

Our schema stores per-slot normalization rules:

- `trim`
- `collapse_spaces`
- `lowercase`
- `strip_terminal_punctuation`
- `normalize_unicode`

The incoming `ExerciseItem.tsx` uses a hardcoded normalization function:

- trim
- lowercase
- remove punctuation
- collapse spaces

Compatibility:

- good for the current Indonesian text exercises
- slightly weaker than our schema because:
  - normalization is not configurable per slot
  - `normalize_unicode` is not explicit
  - punctuation stripping is broader and hardcoded

Conclusion:

- lesson 7 is low risk
- broader textbook import should keep our schema as source of truth and feed UI through an adapter

## XP and Scoring Mapping

Our items carry:

- `xpReward`

The incoming `ExerciseItem.tsx` currently uses:

- base XP `10`
- streak bonus `+2`

Mismatch:

- our per-item XP cannot be preserved exactly without changing the new UI logic

Recommended fix:

- extend `LessonItem` or component props to accept `xpReward`
- otherwise ignore our `xpReward` during first UI integration

## Achievement Mapping

Our achievements have:

- `id`
- `name`
- `description`
- optional `icon`
- `trigger`

Target achievements have:

- `id`
- `title`
- `description`
- `icon`
- `unlockedAt?`

Mapping:

| Our field | Target field | Mapping |
|---|---|---|
| `id` | `id` | Direct |
| `name` | `title` | Direct |
| `description` | `description` | Direct |
| `icon` | `icon` | Direct if present |
| `trigger` | no direct field | Lost unless stored separately |

Critical mismatch:

- the incoming achievement type does not carry unlock rules
- our current system has explicit rule-based triggers

Recommended strategy:

- keep our trigger definitions in a separate runtime config
- feed the UI only the display layer of achievements

## Progress Mapping

Our current progress schema is richer and more item-centric.

Our progress includes:

- global stats
- per-lesson progress
- per-item progress
- unlocked achievements
- recent attempts

The incoming backend model uses:

- `userProgress` table per exercise
- `userStats` table for global counters

### Stats mapping

| Our stats | Target `userStats` |
|---|---|
| `xp` | `totalXp` |
| `currentStreak` | `currentStreak` |
| `bestStreak` | `bestStreak` |
| `answersCorrect` | `totalCorrect` |
| `answersSubmitted` | `totalAnswered` |
| derived session count | `totalSessions` |

### Exercise progress mapping

Our item-level progress can be aggregated into their per-exercise row:

| Derived from our data | Target `userProgress` |
|---|---|
| lesson numeric id | `lessonId` |
| exercise numeric id | `exerciseId` |
| exercise item count | `totalItems` |
| count of items answered correctly at least once or in latest attempt | `correctItems` |
| completed flag | `completed` |
| sum XP for exercise | `xpEarned` |
| latest attempt timestamp | `lastAttempt` |

Losses if we move fully to their backend shape:

- per-item mastery history
- last answer per slot
- recent attempt feed
- multi-slot submitted answer structure

Conclusion:

- their backend model is enough for a simple session summary UI
- our current progress model is better if we care about real learning history

## Compatibility Summary

### Directly compatible

- lesson order/number
- lesson title
- exercise title
- exercise description/instructions
- single-gap fill-in items
- hints
- explanations
- simple answer checking

### Compatible with adapter

- string ids -> numeric ids
- lesson description
- `titleId`
- accepted answers + aliases
- achievements display data
- global stats aggregation

### Not directly compatible

- multi-gap items
- per-slot normalization config
- per-item XP rewards
- multiple-choice options
- achievement trigger rules
- textbook metadata at top level
- detailed item mastery history

## Recommendation

For the actual integration, choose one of two paths:

### Path A — recommended

Keep our current content schema as the source of truth and adapt the new React UI to it.

Why:

- our schema already supports the textbook better
- it preserves multi-gap items
- it preserves rule-based achievements
- it preserves richer checking and progress data

What to change in the incoming UI:

- `LessonItem` should support multiple `responseSlots`
- `ExerciseItem` should render prompt segments, not just one `prompt` string
- answer checking should use slot-level matching
- XP should come from item data, not hardcoded constants

### Path B — fast MVP

Create a one-way adapter from our normalized JSON to their simpler `Lesson[]` format.

Rules:

- import only supported exercise types
- flatten only single-slot items
- split the one two-gap item into two pseudo-items
- ignore textbook metadata at render layer
- keep achievement triggers outside UI schema

This path is enough to get the new UI working quickly with lesson 7.

## Practical Next Step

If we proceed with the new interface, the next implementation step should be:

1. create a content adapter `our normalized JSON -> Bahasa Lesson[]`
2. generate stable numeric ids for lessons/exercises/items
3. decide what to do with the one multi-gap item:
   - split it temporarily
   - or upgrade the component immediately
4. map our achievements into display objects plus a separate trigger config

That step is now straightforward because the structural mapping is clear.
