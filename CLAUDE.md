# Digibooth

A themeable digital photobooth web app. It makes nostalgic printed photobooth strips. No backend: photos never leave the device. It is hosted on GitHub Pages and installable with "Add to Home Screen" on iPhone/iPad, and it also works on desktop.

## Stack and constraints

- Plain HTML, CSS and JavaScript ES modules. **No build step, no framework, no npm dependencies at runtime.** Pushing to `main` is the deploy.
- All URLs are **relative** (the site is served from `/<repo>/` on GitHub Pages).
- Third-party libraries (e.g. Three.js) and fonts are **vendored into the repo**, never loaded from a CDN, so the installed app works offline.
- Every file the app needs at startup is listed in `sw.js` (`SHELL`). Bump `VERSION` in `sw.js` on each release.
- Routing is hash-based (`#/`, `#/camera`, ...). Each screen is a module exporting `mount(root, ctx)` that returns an `unmount()` cleanup. Screens must release everything heavy (camera tracks, WebGL contexts, animation loops) in `unmount()`.

## Architecture: one engine, many theme packs

- `js/` is the engine. It must never contain theme-specific branches (`if (theme === 'y2k')`). Everything theme-specific comes from data in `themes/<id>/theme.json`.
- `themes/index.json` lists the themes in switcher order. The first is the default.
- A theme pack holds: colors and fonts, landing decor, booth decoration (one shared base booth, re-decorated per theme), clickable hotspots, frames, stickers, theme filters, sound slots and a default filter.
- **Filters:** core filters in `core/filters/` are available in every theme. Themes add their own in `themes/<id>/filters/`. IDs are namespaced (`core/sepia`, `y2k/ccd-flash`). A filter is settings-only, settings plus a LUT PNG, or (rarely) a custom shader. Filters are applied with WebGL, not `ctx.filter` (Safari doesn't support it reliably). Unfiltered originals are kept so the filter can be changed after shooting.
- **Sounds** are named slots per theme (`shutter`, `countdown`, `print`, ...) that point to files. To change a sound, swap the file. No code changes.
- **Frames** are transparent PNGs plus slot rectangles, which the strip compositor fills.

## Product decisions (agreed with the owner)

- App name: **Digibooth**. A calligraphy "Digibooth" watermark is the logo on every strip.
- First two themes: **Minimal Editorial** (built first, the clean baseline) and **Y2K Digicam** (second; stress-tests the theme system).
- Landing page: an interactive **3D booth** (Three.js) on large screens with WebGL; a **2.5D textured landing** on phones. Pick the mode by screen size and capability (`js/device.js`), not by device type. The fallback is a **sharp, high-resolution still image**, preferably rendered from the same 3D booth.
- Clickable elements on the landing page are **2D elements printed with visible thickness**, shared by the 3D, 2.5D and fallback modes.
- The theme switcher lives on the landing page.
- Layouts at launch: **strip of 4** and **2×2 grid**.
- Saved photos are **mirrored**, exactly as the user saw themselves in the preview.
- Strip export: 2×6 in at **1200×3600 px**.
- Saving on iOS uses the Web Share API (`navigator.share` with files) so "Save Image" goes to Photos; desktop downloads the file.
- Fonts: Google Fonts chosen to fit each theme, self-hosted as woff2.
- Gallery / Archive links in the theme designs are **"Coming soon" placeholders** for now. There is no photo storage on the site.
- Hosting: public repo, GitHub Pages from `main` / root, live at https://freya466.github.io/digibooth/.

## Design references

- **`docs/STYLE.md` is the style guide** (brand, interaction, per-theme palette/type/props, do/don't, review checklist). Read it before any visible change and keep it up to date.
- Mockups are the main reference: `docs/references/editorial.webp` and `docs/references/y2k.webp`.
- Rooms are high-resolution painted backgrounds, the booth is 3D (code) in front, and props that are hard to model are cutouts with visible thickness, all in the same style. On phones the same layers become a 2.5D parallax.
- Each theme styles its own switcher (Editorial: page curl "Turn page to…"; Y2K: Themes button / channel change).
- Brand is always **Digibooth**; "Digicam" is only the Y2K booth's sign. No third-party brands (e.g. the media player is generic).

## Build phases

0. Skeleton: app shell, PWA, router, theme loader, device mode, camera check. **(done)**
1. Photobooth core: camera, countdown, burst, retake, filter engine + core filters, strip compositor, save/share. One theme, flat landing. **(done)**
2. 3D hero booth with hotspots, 2.5D phone landing, still fallback, teardown on leave. **(done)**
3. Second theme, theme filters, switcher animation.
4. Decorate: themed frames, stickers, caption, date stamp.
5. Polish: sounds, print/develop animations, more themes, extras (GIF, etc).

## Landing scene

- `js/booth/booth.js` builds the shared booth from `theme.json` `booth` settings (colours, materials, sign text and font).
- Each theme's room is its own module, `themes/<id>/room.js` (`booth.room` in theme.json). It returns the room group,
  lights, where the booth stands, and two camera framings (`landscape`, `portrait`).
- Hotspots in theme.json: `anchor` is a 3D point ([x, y, z] metres) the tag is pinned to; `anchorPortrait` overrides it
  for tall screens. `place: "nav"` puts it in the masthead instead. `filter` preselects a filter on the camera screen.
- Phone (2.5D) and fallback images are rendered from the same scene. **After changing a room, the booth or hotspot
  anchors, re-render them:** `python3 -m http.server 8000 &` then `node tools/render-stills.mjs <theme>` (needs Playwright).
  Output goes to `themes/<id>/landing/` (webp layers + `hotspots.json`).
- Three.js r187 is vendored in `vendor/three/` and mapped with an import map in `index.html` (and in `tools/render-stills.html`).
  Use `PCFShadowMap` (PCFSoft is deprecated), `THREE.Timer` (Clock is deprecated) and physical light units.

## Paper landing trial

- `labs/paper/` is a standalone test of the Editorial landing as a pop-up paper diorama (papercraft kit, MIT,
  `vendor/papercraft/`). `harness.js` is the kit's harness kept as is; `scene.js` is the world. It is not wired into the
  app yet: if the owner approves, it becomes the landing stage behind the same stage interface.
- The camera orbits by drag or arrow keys (yaw ±38°, pitch 22–56°); double-click resets.
- **Prebaked prints:** every card print is painted ahead of time into `labs/paper/baked/` (WebP + manifest) and
  only decoded at load. Light, shadows, lens, motion and HTML tags stay live. **After changing anything printed in
  `scene.js`, re-bake:** `python3 -m http.server 8000 &` then `node tools/bake-paper.mjs` (Playwright). A print that no
  longer matches its baked image is painted live (`window.__paperBake.report()` counts these as misses). `?live`
  ignores the bake. `vendor/papercraft/lib/paperkit-2d.js` carries a small marked patch (`setPrintBake`) for this.

## Filters: how to add one

Core filters live in `core/filters/index.json`; theme filters in the theme's `theme.json` under `filters`.
Settings (all optional): `exposure` (1), `contrast` (1), `saturation` (1), `warmth` (0, ±), `tint` (0, ±),
`fade` (0–0.3), `mono` (0–1), `tone` ([r,g,b] multiplier for mono), `glow` (0–1), `grain` (0–0.3),
`vignette` (0–1). For a designed look add `"lut": "filters/name.png"` (path relative to the theme folder):
a standard 512×512 PNG LUT, 8×8 tiles of 64×64. Export one from Photoshop/Lightroom or any LUT tool,
starting from an identity LUT image. `lutMix` (0–1) blends it in.

## Local testing

`python3 -m http.server 8000` from the repo root, then open http://localhost:8000. The camera needs `localhost` or HTTPS.
