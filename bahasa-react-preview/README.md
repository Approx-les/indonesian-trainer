# Bahasa React Preview

This is a React-based UI preview for the Indonesian trainer.

## What is inside

- lesson 7 from the Demidyuk textbook adapted to the React UI
- item-by-item exercise flow
- in-memory API for progress and stats
- dynamic achievements based on the adapted lesson metadata

## Run locally or in CodeSandbox

```bash
npm install
npm run dev
```

The app serves frontend and API from the same process on port `5000` by default.

## Notes

- Progress is stored in memory in this preview build.
- Restarting the process resets progress.
- One original two-gap item was temporarily split into two single-gap items for compatibility with the current UI component.
