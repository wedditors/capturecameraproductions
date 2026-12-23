# Capture Camera Productions

Single-page website for the studio. Vite, three.js and Lenis; everything else is plain HTML, CSS and JavaScript.

## Run it

```bash
npm install
npm run dev
```

`npm run build` writes the finished site to `dist/`. Upload that folder to any static host.

## Change things

| What | Where |
| --- | --- |
| Text | `index.html` |
| Films, titles, categories | `src/data.js`, with an 800×450 poster in `public/media/poster/<youtube id>.webp` |
| Showreel | `public/media/reel.mp4` (desktop), `reel-sm.mp4` (phone), `reel.webp` (first image). Keep 1920×806, or update `REEL_ASPECT` in `src/stage.js` and `.reel-video` in `src/style.css` |
| Colours and type | top of `src/style.css` |
| 3D scene | `src/stage.js` |

## Contact form

Five steps, modelled on the wedditors.com form. Nothing is stored yet: when someone finishes, their answers open as a ready-made WhatsApp message or email.

To connect Google Sheets, paste an Apps Script web app URL into `ENQUIRY_ENDPOINT` in `src/config.js`. The form then sends each enquiry there as JSON.

## Deploy

Every push to `main` builds the site and puts it on GitHub Pages (`.github/workflows/deploy.yml`). This needs one setting, once: **Settings → Pages → Source → GitHub Actions**.
