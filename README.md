# Indonesian Trainer

This folder contains the foundation for an interactive Indonesian textbook trainer based on the Demidyuk textbook PDF.

## What is here

- `docs/data-model.md` - the domain model and content workflow.
- `schemas/raw-extraction.schema.json` - validation schema for stage-1 PDF extraction.
- `schemas/trainer-content.schema.json` - validation schema for textbook content packs.
- `schemas/trainer-progress.schema.json` - validation schema for user progress, streaks, and achievements.
- `site/` - the deployable mobile web app.
- `examples/lesson-07-prepositions.sample.json` - a sample lesson pack with one exercise set shown one item at a time.
- `examples/user-progress.sample.json` - a sample progress snapshot for the same lesson pack.
- `scripts/import_demidyuk_pdf.py` - raw importer for the Demidyuk PDF.
- `scripts/build_intro_lesson_07_content.py` - normalized builder for the first interactive lesson pack.

## Design goals

- Keep textbook content separate from user progress.
- Support one sentence at a time in the UI.
- Allow exact checking for structured exercises and flexible checking for translations later.
- Make PDF import reviewable instead of hiding logic inside code.
- Keep achievements and XP rule-based from the start.

## Recommended next step

Build a small importer that extracts:

1. lesson boundaries;
2. exercise headers;
3. raw exercise text;
4. draft JSON in the content-pack format from `schemas/trainer-content.schema.json`.

After that, we can build a minimal React interface against the sample JSON and then replace the sample with imported content.

## Importer usage

Run the raw importer like this:

```powershell
python .\scripts\import_demidyuk_pdf.py `
  --pdf "C:\path\to\demidiuk_l_sudzhai_a_khardzhatno_dmt_uchebnik_indoneziiskogo.pdf" `
  --output ".\generated\demidyuk-raw-extraction.json"
```

The script produces stage-1 data only:

- lesson boundaries;
- section labels;
- draft exercise blocks;
- review hints for later manual normalization.

It does not try to generate final answer keys automatically.

## Normalized lesson build

The first reviewed lesson pack currently covers selected interactive exercises from `intro-lesson-07`.

Build it like this:

```powershell
python .\scripts\build_intro_lesson_07_content.py
```

The output file is:

- `generated/intro-lesson-07.normalized-content.json`

This build currently includes:

1. exercise 3 - prepositions of place and direction;
2. exercise 4 - `sini` / `situ` / `sana`;
3. exercise 5 - `di mana` / `ke mana` / `dari mana`.

## Web app

The current app entry point is:

- `site/index.html`

Local preview:

```powershell
python -m http.server 8000 -d site
```

Deployment notes:

- `docs/deployment.md`

## CodeSandbox

The project can be imported into CodeSandbox as a static app.

Recommended flow:

1. push this folder to GitHub;
2. import the repository into CodeSandbox;
3. run `npm run dev`;
4. open the generated preview URL.

Important:

- the root `package.json` is configured for CodeSandbox;
- `runtime/` is ignored and should not be committed;
- the actual app still lives in `site/`.

Details:

- `docs/codesandbox.md`

## UI/UX specification

There is now a separate Russian-language technical brief for redesigning the interface:

- `docs/ui-ux-technical-spec.md`
