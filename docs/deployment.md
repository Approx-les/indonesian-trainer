# Deployment Notes

## What can be deployed right now

The app is a static mobile-friendly PWA stored in:

- `site/`

That means it can be deployed without a backend.

## Local preview

Use a simple static server from the project root:

```powershell
python -m http.server 8000 -d site
```

Then open:

- `http://localhost:8000`

## Recommended online deployment

### Option 1. Cloudflare Pages

Recommended when you want the easiest static hosting flow for this repository layout.

Suggested setup:

- Project root: repository root
- Build command: empty
- Output directory: `site`

This works well because the app already consists of plain HTML, CSS, JS, JSON, SVG, and a service worker.

### Option 2. Vercel

Recommended when you want very fast static deployment and preview links.

Suggested setup:

- Root directory: `site`
- Build command: empty
- Output directory: `.`

If you deploy via CLI, point it at the `site` folder.

### Option 3. GitHub Pages

Possible, but less convenient with the current folder layout because the site lives in `site/`, not in the repository root or `/docs`.

For GitHub Pages, the clean approach is:

- either publish with a GitHub Actions workflow;
- or move/copy the deployable site into a GitHub Pages-compatible folder.

## Mobile behavior

The app already includes:

- responsive layout;
- manifest file;
- service worker;
- install prompt support;
- offline shell caching after first load.

## Current limitation

Progress is stored in browser `localStorage`, so:

- the phone will keep its own progress;
- the laptop will keep its own progress;
- they will not sync yet.

To sync between devices, the next stage should add a lightweight backend such as Supabase, Firebase, or a small custom API.
