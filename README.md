# Huskies Defence – Play Maker

Pick Front/Tag, Stunt/Blitz, Coverage and strength side; the play diagram is drawn live in the Huskies design (E3 v3).

- `index.html` – the builder (renderer + UI)
- `data.js` – the playbook as rules: fronts (alignments), stunts/blitzes (gaps, order, delay), coverages (zones, man, default rush)

Pick a coverage to switch from the run-fit view to the pass view (compact field: box at front scale, outside compressed).

Live: https://chonkrates.github.io/huskies-playbook/  ·  Link a combination with `?f=okie&p=king&c=none&s=L`

## Files
- `index.html` – Play Maker UI · `engine.js` – rules + drawing (shared) · `data.js` – the playbook as rules
- `matrix.html` – call matrix: every stunt/blitz × coverage, checked with the rules
- `scripts/notion-sync.mjs` + `.github/workflows/notion-sync.yml` – redraw every call and update its Notion call card

## Notion sync – one-time setup
1. notion.so/developers/tokens → *New token* (personal access token: edits are credited to the person who creates it) → allow reading, creating and updating content → copy it. It expires after 1 year at the latest.
2. GitHub → this repo → *Settings → Secrets and variables → Actions → New repository secret*: name `NOTION_TOKEN`, value = the token.
3. *Actions → Notion sync → Run workflow* once. After that it runs by itself on every change to `data.js`, `engine.js` or `text-queue/`.

To show a bot name instead, use the secret of an internal integration and add it to the playbook home page under `•••` → *Connections*.

## Text edits
Add a file to `text-queue/`, e.g. `king-notes.json`:
`{"page":"<Notion page link>","edits":[{"find":"exact text, once on the page","replace":"new text"}]}`
`scripts/notion-text.mjs` applies each file completely or not at all, then the file is removed. A file that fails stays in the queue and the run turns red. The queue is public, like the rest of this repo.
It edits text on existing pages; new pages and database properties are not covered.

## Diagrams
What it does per call card: replaces the Play Maker diagrams (and a single old scan); pages with several scan slides keep them as reference.
Unchanged calls are skipped (a short hash in the image caption). Test locally without Notion: `DRY_RUN=1 node scripts/notion-sync.mjs` → `sync-out/`.

## Animation
`engine.js` returns `anim` (start, path and step per player) next to the unchanged SVG; `anim.js` plays it. Step lengths: `DUR` at the top of `anim.js`.
Man defenders and lane corners lock on instead of moving, because the receivers run no routes. Autoplay link: add `&play=1`.

## Offline playbook (`book/`)
- `scripts/notion-export.mjs` + `.github/workflows/offline-book.yml` – every hour: copy the Notion pages, call cards and images to `book/` (uses the same `NOTION_TOKEN`; commits only on changes). Run once by hand: *Actions → Offline playbook → Run workflow*.
- `book/index.html` – reader with search and filters; "Save offline" stores all images on the phone, later changes load by themselves.
- `sw.js` – service worker: always the latest version with signal, the saved copy without. If you add a program file, add it to `NEED`.
- GitHub pauses scheduled workflows after 60 days without repository activity – re-enable it under *Actions*.
