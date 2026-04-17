# Data Model For The Indonesian Trainer

## Why this split

The project will move faster if we separate:

- immutable learning content;
- mutable user state;
- raw extraction data from the PDF.

This avoids mixing answer keys, lesson structure, and personal progress in one file.

## Core entities

### 1. Content pack

A content pack is the publishable version of the textbook inside the trainer.

It contains:

- textbook metadata;
- lesson list;
- exercise sets inside each lesson;
- single interactive items inside each exercise set;
- achievement definitions.

One content pack can be versioned, reviewed, and replaced without losing user progress.

### 2. Lesson

A lesson groups exercises from one textbook lesson or one logical study block.

Recommended fields:

- `id`
- `order`
- `title`
- `lessonType`
- `sourcePages`
- `grammarTopics`
- `vocabularyTopics`
- `exerciseSets`

### 3. Exercise set

An exercise set corresponds to one textbook exercise, for example:

- "Insert the correct preposition"
- "Translate into Indonesian"
- "Answer the questions"

Recommended fields:

- `id`
- `order`
- `sourceNumber`
- `title`
- `instructions`
- `exerciseType`
- `interactionMode`
- `answerMode`
- `ui`
- `items`

For the interface you described, `interactionMode` should usually be `single_item`, so the trainer shows one sentence and only then moves to the next one.

### 4. Item

An item is the smallest checkable unit.

Examples:

- one sentence with one gap;
- one sentence with two gaps;
- one short translation prompt;
- one question requiring one short answer.

Recommended fields:

- `id`
- `order`
- `sourceText`
- `display`
- `responseSlots`
- `hints`
- `explanation`
- `difficulty`
- `xpReward`
- `tags`

### 5. Response slot

A response slot describes one place where the learner enters an answer.

This is the key object for fill-in-the-blank exercises.

Recommended fields:

- `slotId`
- `inputType`
- `matchStrategy`
- `normalizationSteps`
- `acceptedAnswers`

This design allows:

- one blank per sentence;
- multiple blanks in one sentence;
- exact checking;
- normalized checking;
- multiple accepted variants.

### 6. Achievement definition

Achievements should belong to the content system, not to the UI only.

Examples:

- first correct answer;
- five correct in a row;
- one lesson completed;
- 90 percent accuracy in one exercise set.

Each achievement definition should describe:

- `metric`
- `operator`
- `target`
- `scope`
- optional `scopeRefId`

## User state

User state lives separately from the textbook content.

It contains:

- total answers submitted;
- total correct answers;
- current streak;
- best streak;
- earned XP;
- per-lesson progress;
- per-item mastery;
- unlocked achievements;
- recent attempts.

This separation matters because the content pack may change while the user history should remain intact.

## Recommended folder-level data flow

### Stage 1. Raw extraction

The importer reads the PDF and produces draft exercise blocks:

- lesson title;
- page number;
- exercise number;
- instruction text;
- raw body text.

At this stage nothing should be considered validated.

### Stage 2. Editorial normalization

A human reviews the draft and converts it into structured items:

- split one textbook exercise into checkable items;
- attach accepted answers;
- add hints;
- mark items requiring manual review.

This is the most important quality-control step.

### Stage 3. Published content pack

Only reviewed data should go into the final content pack JSON used by the app.

## Matching rules

For Indonesian study material, the checking layer should support:

- trimmed whitespace;
- collapsed duplicate spaces;
- case-insensitive matching where appropriate;
- optional punctuation stripping;
- optional alternate spellings or diacritic variants through `acceptedAnswers`.

For example, if you decide that `teh` and `teh` with textbook diacritics should both count as correct, store both variants explicitly in `acceptedAnswers`.

## Suggested exercise types for the first MVP

These are the easiest to check automatically:

- `fill_in_blank`
- `translation_ru_to_id`
- `translation_id_to_ru`
- `question_answer`
- `multiple_choice`

These are better postponed or marked for manual review:

- free-form dialogues;
- long translations with many valid variants;
- pronunciation scoring.

## Practical modeling advice

- Keep one JSON file per reviewed lesson pack while the project is small.
- Keep answer checking rules next to each item, not in app code.
- Keep source references so every item can be traced back to the PDF page.
- Prefer many small items over one huge exercise block.
- Store XP on items, not only on lessons, because the UI advances item by item.

## Minimal starting set

The smallest working version of the trainer needs only two JSON shapes:

1. content pack;
2. user progress snapshot.

That is why the project starts with:

- `schemas/trainer-content.schema.json`
- `schemas/trainer-progress.schema.json`

The example files in `examples` show how the two fit together.
