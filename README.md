# ROS 2 Roadmap

> A personal, interactive, progress-tracked roadmap from ML engineer to production roboticist.

This repo contains:

1. **`index.html`** — a self-contained interactive webpage that mirrors the research report, lets you check off items as you learn, and persists progress in `localStorage` (no database, no tracking).
2. **`docs/RESEARCH_REPORT.md`** — the full 2026 research report in Markdown, the authoritative source of truth for roadmap content.
3. **`assets/js/roadmap-data.json`** — the structured roadmap data that drives the webpage. Edit this file to change phases, items, resources, or descriptions. The site updates automatically.

---

## Live demo

After cloning, just open `index.html` in your browser.

If you prefer a local server (recommended — browsers sometimes block `fetch()` on `file://` URLs):

```bash
python3 -m http.server 8000
```

Then open <http://localhost:8000>.

---

## Deploy to GitHub Pages

1. Push this repo to GitHub.
2. In your repo settings → *Pages*, set source to `main` branch, root (`/`).
3. Your roadmap goes live at `https://<you>.github.io/<repo>/`.

The included GitHub Action (`.github/workflows/pages.yml`) handles this automatically when you push to `main`.

---

## Directory layout

```
ros2-roadmap/
├── index.html               ← single-page application
├── README.md
├── LICENSE
├── assets/
│   ├── css/
│   │   └── style.css
│   └── js/
│       ├── roadmap.js       ← controller
│       └── roadmap-data.json ← single source of truth
├── docs/
│   └── RESEARCH_REPORT.md   ← full 2026 research doc
└── .github/
    └── workflows/
        └── pages.yml        ← deploys to GH Pages
```

---

## How progress tracking works

Every time you check or uncheck an item on the page, the state is serialized to `localStorage` under the key `ros2_roadmap_progress_v1`. The same for expanded detail cards under `ros2_roadmap_expanded_v1`.

This means:

- **Per-browser, per-machine** — opening the page on a different device shows a fresh state. That's by design (the repo has no backend).
- **Clearing browser data = losing progress.** If you want a snapshot, use DevTools → Application → Local Storage → copy the JSON somewhere safe.
- **Never shipped across the wire** — your progress stays on your machine.

Items with status `done` (things you've already covered with me in our ROS 2 course work) are **auto-checked and disabled** — those checkboxes can't be unticked. Everything else is for you to mark as you go.

A **Reset progress** button in the header nukes everything for a fresh start.

---

## Editing the roadmap

Everything the webpage renders comes from `assets/js/roadmap-data.json`. The schema:

```jsonc
{
  "meta": { ... },
  "legend": { ... },
  "phases": [
    {
      "id": "phase-1",
      "number": 1,
      "title": "Complete the ROS 2 Jazzy core",
      "subtitle": "Production-grade engineering discipline",
      "duration": "3–5 weeks",
      "color": "deep",
      "description": "...",
      "items": [
        {
          "id": "p1-services",          // must be globally unique — keys progress storage
          "title": "Services and actions",
          "status": "deep",              // done | deep | know | shortcut
          "detail": "...",               // optional long-form explanation
          "project": "...",              // optional mini-project
          "resources": [                 // optional array of links
            { "label": "...", "url": "..." }
          ]
        }
      ]
    }
  ],
  "fastTrack": { "title": "...", "subtitle": "...", "weeks": [...], "outcome": "..." }
}
```

After editing, reload the page — no build step.

**Important:** never change an `id` once you've started tracking progress against it, or the checkmark will be orphaned in `localStorage` and lost.

---

## Status values

| status | meaning | renders as |
|---|---|---|
| `done` | Already covered in prior learning. Auto-checked, can't be unticked. | ✓ done |
| `deep` | Must learn deeply. Core competency. | ◆ deep |
| `know` | Know enough to use but no need to memorize internals. | ○ know |
| `shortcut` | Your ML/HF background accelerates this — skip fundamentals. | ⚡ shortcut |

---

## License

MIT. See [LICENSE](LICENSE).
