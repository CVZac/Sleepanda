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
- `assets/img/` — stills and video poster frames
- `assets/video/` — short muted loops (720–1280px wide, about 4 MB in total); they play only while on screen

## Media

All media comes from the Sleepanda asset library (Pexels stock), re-encoded for the web. Each slot is one
base name: `assets/video/<slot>.mp4` plus its poster `assets/img/<slot>.jpg`. To swap a slot, replace both files.

| Slot | Used for |
| --- | --- |
| `hero` (still) | Opening screen |
| `prog-prelude`, `prog-signature`, `prog-deep` | The three programme lengths |
| `about` | About section |
| `journey-jiangnan`, `journey-sichuan`, `journey-hainan` (still), `journey-private` | Route cards |
| `method` | Twelve Hours Method background |
| `treat-acupuncture`, `treat-moxa` (still), `treat-herbs`, `treat-evening` | Treatment tiles |
| `footer` | Footer banner |

The library has no landscape footage of the actual bases yet, so the route cards use atmosphere shots.

## Before launch

Product names, prices, routes and group sizes follow the December 2026 business plan. Still to confirm before launch:
the contact address (`hello@sleepanda.com` in `index.html` and `js/main.js`), a real form endpoint, and the Terms and Privacy pages.
