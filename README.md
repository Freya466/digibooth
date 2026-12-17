# Digibooth

A digital photobooth that prints nostalgic photo strips, with switchable themed booths.
Your photos never leave your device: there is no backend, and you save the strip straight to your phone or computer.

- Works in the browser on desktop, and installs to the iPhone/iPad home screen ("Add to Home Screen").
- Plain HTML, CSS and JavaScript: no build step. Hosted on GitHub Pages: https://freya466.github.io/digibooth/

## Run it locally

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000. The camera only works on `localhost` or HTTPS.

## Adding a theme

Each theme is a folder in `themes/` with a `theme.json` (colors, fonts, hotspots, filters, frames, stickers, sounds).
List it in `themes/index.json` to add it to the booth switcher. See `CLAUDE.md` for the full architecture.
