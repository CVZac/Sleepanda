# Sleepanda

Marketing site for Sleepanda: private restorative journeys through China built around Traditional Chinese Medicine.
Static HTML/CSS/JS, no build step.

## Run

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000. Deploy by pointing any static host (Cloudflare Pages, Vercel, GitHub Pages) at the repo root.

## Structure

- `index.html` — all sections and copy
- `css/style.css` — design tokens at the top (`:root`)
- `js/main.js` — nav, scroll reveal, enquiry form (opens the visitor's mail client; set `CONTACT`)
- `assets/img/` — imagery, one file per slot
- `tools/make-placeholders.js` — regenerates the placeholder artwork

## Replacing the placeholder imagery

Every image in `assets/img/` is generated placeholder art. Drop a real photo in with the same base name and
update the extension in `index.html` (e.g. `hero.svg` → `hero.jpg`).

| Slot | Crop | Suggested width |
| --- | --- | --- |
| `hero` | landscape, full screen | 2400px |
| `program-sleep`, `program-qi`, `program-longevity` | portrait 10:11 | 1000px |
| `about` | 5:4 | 1400px |
| `journey-*` (6) | portrait 15:16 | 900px |
| `combine` | landscape 4:3, calm upper half for text | 2400px |
| `practitioner-1..4` | near square, subject centred | 700px |
| `footer` | panorama 4:1 | 2400px |

## Before launch

Prices, travel windows, group sizes, office locations and the contact address in `index.html` are placeholders.
