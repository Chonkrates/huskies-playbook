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
1. notion.so/my-integrations → *New integration* (internal, workspace of the playbook) → copy the **Internal Integration Secret**.
2. In Notion, open *Huskies Defense – 8-3 Psycho Attack* → `•••` → *Connections* → add the integration (gives it access to all call cards below).
3. GitHub → this repo → *Settings → Secrets and variables → Actions → New repository secret*: name `NOTION_TOKEN`, value = the secret.
4. *Actions → Notion sync → Run workflow* once. After that it runs by itself on every change to `data.js` or `engine.js`.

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

## Coordinates (grid, since 2026-12-31)
- **Box: columns.** 1 column = ⅓ of an offensive lineman. Each player owns 3 columns (inside shade · head-up · outside shade);
  a split = 2 columns, so one player step = 5 columns and the gaps are the 2 split columns.
  Techniques map onto it: C 0/1 · G 2i/2/3 · T 4i/4/5 · TE 6i/6/7 · wing 8i/8/9. 1 column ≈ 0.42 yd.
- **Outside the box: NCAA field landmarks** (hash marks 40 ft apart, numbers ≈ 8 yds from the sideline): `numbers`, `hash`, `sideline`,
  `split` (halfway between two players), `from:"T"` (yards outside the tackle). Receivers are placed with these in `data.js → formations`.
- **Defenders on receivers:** inside / head-up / outside shade on the receiver + depth (`data.js → dbAlign`).
- **Depth: yards**, with named levels (`LEVEL` in engine.js): dl 1 · edge 2 · lb 4 · apex 5 · press 1 · off 5 · safety 2-high 10 / 1-high 13.
- **Ball position** (Middle / Left hash / Right hash): the pass view is laid out like the real field; FC aligns to the field, BC to the boundary.
