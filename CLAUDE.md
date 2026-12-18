# Digibooth

A themeable digital photobooth web app. It makes nostalgic printed photobooth strips. No backend: photos never leave the device
(printed strips are kept in an on-device gallery, in the browser's own storage). It is hosted on GitHub Pages and installable with "Add to Home Screen" on iPhone/iPad, and it also works on desktop.

## Stack and constraints

- Plain HTML, CSS and JavaScript ES modules. **No build step, no framework, no npm dependencies at runtime.** Pushing to `main` is the deploy.
- All URLs are **relative** (the site is served from `/<repo>/` on GitHub Pages).
- Third-party libraries (e.g. Three.js) and fonts are **vendored into the repo**, never loaded from a CDN, so the installed app works offline.
- Every file the app needs at startup is listed in `sw.js` (`SHELL`). Bump `VERSION` in `sw.js` on each release.
- Updates and caching (`sw.js`, owner asked for faster loads): code and data (HTML, JS, CSS, JSON) sit in a cache per
  `VERSION`, served from it at once and refreshed from GitHub in the background (`cache: 'no-cache'`; GitHub Pages lets
  browsers keep files ~10 min). Media (images, fonts, audio) sit in one cache kept across versions (`digibooth-media`),
  cache first; when a new version activates it re-checks every saved media file with a conditional request and
  re-downloads only changed ones, before taking over the page. `register(…, { updateViaCache: 'none' })` checks for a
  new `sw.js` on every visit, and `js/app.js` reloads the page once when a new version takes over, so a release still
  shows on the first visit. Always bump `VERSION` with a release, or code stays on the saved copy.
- Routing is hash-based (`#/`, `#/camera`, ...). Each screen is a module exporting `mount(root, ctx)` that returns an `unmount()` cleanup. Screens must release everything heavy (camera tracks, WebGL contexts, animation loops) in `unmount()`.

## Architecture: one engine, many theme packs

- `js/` is the engine. It must never contain theme-specific branches (`if (theme === 'y2k')`). Everything theme-specific comes from data in `themes/<id>/theme.json`.
- `themes/index.json` lists the themes in switcher order. The first is the default.
- A theme pack holds: colors and fonts, landing decor, booth decoration (one shared base booth, re-decorated per theme), clickable hotspots, frames, stickers, theme filters, sound slots and a default filter.
- **Filters:** core filters in `core/filters/` are available in every theme. Themes add their own in `themes/<id>/filters/`. IDs are namespaced (`core/sepia`, `y2k/ccd-flash`). A filter is settings-only, settings plus a LUT PNG, or (rarely) a custom shader. Filters are applied with WebGL, not `ctx.filter` (Safari doesn't support it reliably). Unfiltered originals are kept so the filter can be changed after shooting.
- **Sounds** are named slots per theme that point to files (theme.json `sounds`). The engine plays `countdown`,
  `shutter`, `print`, `enter` (the curtain), `switch` (the outgoing theme's, on a theme change), `sticker` and `save`.
  To change a sound, swap the file. No code changes. The shipped sounds are synthesised by `tools/make-sounds.py`
  (numpy + ffmpeg, MP3), so nothing is licensed. `js/sound.js` uses Web Audio (instant, overlapping, follows the
  iPhone silent switch), starts on the first tap, and has a speaker on/off button (`soundToggle()`, remembered).
- **Print styles:** theme.json `print.style` picks how the finished print appears: `feed` (default, slides out),
  `develop` (feeds out pale and develops, Editorial), `inkjet` (printed line by line under a print head, Y2K) or
  `drop` (falls out of the slot with a bounce, then develops, Retro Rock) or `tape` (feeds out, settles with a tilt and
  two strips of washi tape press onto its corners, A Little Artsy). They
  are engine CSS in `css/booth.css` (`.result[data-print=…]`); the save buttons come in at `--print-done`.
- **Decor** (frames, stickers, caption style, date stamp) comes from the theme's `decor.js` (theme.json `decor`); see "Decorate" below.

## Product decisions (agreed with the owner)

- App name: **Digibooth**. A calligraphy "Digibooth" watermark is the logo on every strip.
- Themes, in switcher order: **Minimal Editorial** (the clean baseline), **Y2K Digicam**, **Retro Rock** (70s
  indie-rock den; the mockup's "Retro Indie", renamed by the owner), **A Little Artsy** (id `artsy`; the romantic vintage
  scrapbook room; the mockup's "Scrapbook Edition", named by the owner).
- Landing page: an interactive **pop-up paper diorama** (papercraft kit on Three.js) on large screens with WebGL; a **2.5D textured landing** on phones. Pick the mode by screen size and capability (`js/device.js`), not by device type: the **screen's** short side ≥ 700 px (not the window's, so an iPad held sideways under Safari's bars keeps the turnable 3D scene) and the window's ≥ 480 px (Slide Over gets the phone landing). The fallback is a **sharp, high-resolution still image**, rendered from the same paper scene.
- Clickable elements on the landing page are **2D elements printed with visible thickness**, shared by the 3D, 2.5D and fallback modes.
- The theme switcher lives on the landing page (steps to the next theme). On phones the masthead keeps the gallery link,
  Themes and sound (the curtain is the way in, so "Enter booth" is hidden there). Every masthead also has **Themes**, which
  opens the theme picker (`js/picker.js`, `themeIds()` in `js/themes.js`): a card per theme with its baked
  `landing/thumb.webp`, name and tagline. There is no "About" link.
- Layouts at launch: **strip of 4** and **2×2 grid**.
- Saved photos are **mirrored**, exactly as the user saw themselves in the preview.
- Strip export: 2×6 in at **1200×3600 px**.
- Saving on iOS uses the Web Share API (`navigator.share` with files) so "Save Image" goes to Photos; desktop downloads the file.
- Fonts: Google Fonts chosen to fit each theme, self-hosted as woff2.
- **Gallery (owner's decisions):** every printed strip is kept **on this device only** (IndexedDB, `js/gallery-store.js`);
  nothing is ever uploaded. Only the **final strip image** is stored (plus a small thumbnail), not the four photos.
  A re-print of the same session replaces its entry. Each theme dresses the gallery its own way. First version:
  view, save again, delete (two taps) and clear all (two taps). The page reminds people that Safari can clear site
  storage, so "Save to Photos" stays the real backup; the app asks the browser to keep its storage (`persist()`).
- Hosting: public repo, GitHub Pages from `main` / root, live at https://freya466.github.io/digibooth/.

## Design references

- **`docs/STYLE.md` is the style guide** (brand, interaction, per-theme palette/type/props, do/don't, review checklist). Read it before any visible change and keep it up to date.
- Mockups are the main reference: `docs/references/editorial.webp`, `docs/references/y2k.webp`, and for Retro Rock
  `docs/references/retro.webp` (landing) and `retro-camera.webp` (camera screen; its people are blurred); for A Little Artsy
  `scrapbook.webp` and `scrapbook-camera.webp` (people blurred).
- Rooms, booth and props are **printed paper card** that folds up from a printed floor (pop-up book). New decorations are added as paper pieces in the theme's `paper.js`. On phones, renders of the same scene become a 2.5D parallax.
- Each theme styles its own switcher (Editorial: page curl "Turn the page to…"; Y2K: a TV-remote "CH" button with a
  static flash; Retro Rock: a torn-paper corner "Next theme →" with a tearing sheet and a record scratch; A Little
  Artsy: a burgundy ribbon bookmark "Turn to…" with an album page turning over and a paper rustle).
- Brand is always **Digibooth**; "Digicam" is only the Y2K booth's sign. No third-party brands (e.g. the media player is generic).

## Build phases

0. Skeleton: app shell, PWA, router, theme loader, device mode, camera check. **(done)**
1. Photobooth core: camera, countdown, burst, retake, filter engine + core filters, strip compositor, save/share. One theme, flat landing. **(done)**
2. Landing hero with hotspots, 2.5D phone landing, still fallback, teardown on leave. **(done; rebuilt as a pop-up paper diorama)**
3. Second theme (Y2K paper bedroom), theme filters, per-theme switcher and stylesheet. **(done)**
4. Decorate: themed frames, stickers, caption, date stamp. **(done)**
5. Polish: sounds and print/develop animations **(done)**; more themes: Retro Rock **(done)**, plus the Themes picker.
6. Gallery: on-device, themed, view / save / delete / clear **(done)**; the interactive board **(done)**. GIF mode
   was dropped by the owner for now (a moving save format may come back later as a new idea of theirs).
7. Collages: C1 editor core **(done)**; realistic photo pieces from the owner **(done)**; C3 remaining holders
   **(done)**; C4 text and more templates **(done)**; C2 generated textures (mostly covered by the photo pieces).

## Landing scene (pop-up paper)

- The landing hero is a pop-up paper diorama built with the papercraft kit (xikhar/papercraft, MIT), vendored in
  `vendor/papercraft/lib/` and mapped as `papercraft/` in the import map. Three.js r187 is in `vendor/three/`.
- Engine: `js/paper/stage.js` mounts the scene (`mountPaperStage(container, theme, { tags, door, onHotspot })`), handles the
  orbit camera (drag or arrow keys when focused, yaw ±38°, pitch 22–56°, double-click resets), taps on the booth,
  hotspot tags following their anchors, the curtain fold on enter, and full teardown. `js/paper/harness.js` is the
  kit's harness with small patches marked `Digibooth:` (mounts into a container, tracks every listener, `dispose()`).
- Each theme's world is `themes/<id>/paper.js` (`landing.paper` in theme.json). It exports `settings({ tall, coarse })`
  (bounds, view, light, lens), `fonts` (to load before painting) and `build(H)`, which returns
  `{ enter, interactive, layer }`: fold handles for the enter animation, groups that open the booth when tapped, and the
  front pieces cut out as the booth layer of the phone images.
- **The booth's curtain is the way in** (no "Enter" tag). theme.json `entrance` holds `label` (for screen readers),
  `caption` (the line under the booth), `captionAnchor` (optional `captionAnchorPortrait`) and `door` (the doorway's
  four corners in paper units). On desktop/iPad the curtain lifts a little on hover and sways gently every 7 s until
  the visitor first touches the scene; a tap folds it away and the view moves into the doorway. On phones a hidden
  door button over the doorway glows twice as a hint; a tap fades in the baked curtain-open picture, then zooms in.
- Hotspots in theme.json: `anchor` is a point in paper units the tag is pinned to; `anchorPortrait` overrides it for
  tall screens. `place: "nav"` puts it in the masthead. `filter` preselects a filter on the camera screen.
- Tablets and phones get lighter settings (fewer lens taps, less ambient occlusion, pixel ratio capped at 1.5).
- iPad streaks (Dec 2026): screen-fixed streaks on iPad came from **CSS filters on page layers over the canvas** (see
  "Theme styles"), not from the scene. The shaders, shadows, depth and noise were all ruled out on the device.
- **`?debug` test panel** (`js/paper/debug.js`, mounted by the stage): reports the app version, the GPU, its float
  precision and a GPU test of the kit's noise, and switches one suspect at a time (shadows soft/hard/off, `post=off`, `lens=…`,
  `normal=off`, `flat`, `aniso`, `mips=off`, `bias`, `smap`, `pr`, `live`, `bg=pink` to show stale depth,
  `depth=24|float` (no MSAA), `bare` (hides the page layers over the scene), `clear=strict`); Apply reloads with those
  URL settings, which the harness and stage read. Built to chase device-only rendering bugs; harmless otherwise.
- Glowing prints (`P.glow`) shine in the kit's warm yellow by default. For a colour of its own, paint the glow mask in
  that colour and set the card's emissive to white (see `neon()` / `lit()` in `themes/y2k/paper.js`).

## Theme styles and the switcher

- A theme may add `"stylesheet": "theme.css"` to theme.json. It loads once and stays loaded, so scope every rule by
  `html[data-theme='<id>']`, or by data the theme sets, such as the switcher's `data-style`.
- `switcher.style` sets the switch button's look (`page-curl` is the default look; Y2K uses `channel`) and `switcher.label`
  its text. While the theme changes, the hero carries `data-switching="<outgoing style>"` for about 0.9 s, so the
  outgoing theme's stylesheet can animate the change.
- Fonts shared by several themes live in `core/fonts/` (Pinyon Script, Archivo) and are referenced from theme.json as
  `../../core/fonts/<file>`.
- Extra font roles (e.g. `"lcd"`) in theme.json `fonts` become CSS variables (`--f-lcd`).
- **No CSS `filter`, `backdrop-filter` or `mix-blend-mode` on anything drawn over the live paper scene** (tags,
  switcher, masthead trims, captions). iPad Safari and Chrome composite such a layer over the WebGL canvas badly and
  leave screen-fixed streaks wherever it has passed (found with the `?debug` panel's `bare` switch). Use `box-shadow`
  or shading painted into the background instead.

## Prebaking (rule for any papercraft front-end in this project)

Owner's standing instruction: **prebake every suitable element to keep it high-resolution and sharp, and to make
loading and interaction smooth on slower devices. Decide case by case what to bake and what to keep live.**

- **Bake** anything that does not change with the camera or time: every printed card face (painted at 1.3× the
  normal resolution), and the phone and fallback images (rendered at 2× from the same scene, split into room and booth
  layers, the same with the curtain open (`*-open.webp`, used for the phone entrance), plus `hotspots.json`, which
  also holds the `caption` point and the `door` box).
- **Keep live** anything that depends on the view or on motion: light, shadows, focus blur, the pop-up and fold
  animations, and the HTML tags.
- **After changing anything printed in a theme's `paper.js`, or its anchors, re-bake:**
  `python3 -m http.server 8000 &` then `node tools/bake-paper.mjs <theme>` (Playwright). It writes
  `themes/<id>/paper-baked/` (WebP prints + manifest) and `themes/<id>/landing/` (stills, and `thumb.webp` for the
  theme picker). It fails if any print had
  to be painted live. Forgetting is not fatal: an unmatched print is painted live and counted as a miss in
  `window.__paperBake.report()`, it just loads slower. `?live` ignores the bake.
- `vendor/papercraft/lib/paperkit-2d.js` carries a small marked patch (`setPrintBake`) that records and replays prints.
- New papercraft work (new themes, decorations, other paper pages) follows the same split and adds itself to the bake.

## Gallery

- Route `#/gallery` (`js/screens/gallery.js`). Themes link to it from a masthead hotspot with `"route": "gallery"`
  and `"place": "nav"` (Editorial calls it Archive). The camera's result screen says "Added to your gallery" with a
  link once the strip is stored.
- theme.json `gallery`: `style` (`wall` framed prints, `scrapbook` taped polaroids, `corkboard` pinned to cork, `album`
  prints in photo corners on a cream album page with a lace hem and a ribbon; engine
  CSS in `css/gallery.css`, keyed by `.gallery[data-style=…]` like the print styles), `title`, `intro`, `empty`.
- The gallery shows strips from every theme; a strip printed in another booth carries that booth's name.
- Storage can be unavailable (private browsing): the store fails softly and the page says so.
- **Board** (the first tab; Board / Strips / Collages): the gallery page as a surface you arrange, owner's decision
  instead of a GIF flipbook. One board per booth (IndexedDB store `boards`, keyed by theme id: `getBoard`,
  `putBoard`), holding every strip and collage page from any booth, plus decoration stickers. Only positions are
  stored: `pieces: [{ key: 'strip:<id>' | 'collage:<id>' | 'sticker:<uid>', sticker?: <sticker id>, x, y, w, rot }]`
  in board units (1000 wide, the board grows down), in stacking order. **Every print starts in the "Printed" pile**
  (nothing is placed automatically; owner's decision). Stickers are the booth's collage-kit stickers (`loadKit`),
  loaded only when the board has one or the Stickers drawer opens.
  `js/board.js` paints the surface and the pieces by `gallery.style` (wall: matted black frames on textured lime
  plaster with a picture rail; scrapbook: taped prints on dotted pastel paper; corkboard: push pins on cork), optional
  `gallery.board.texture`; `js/screens/gallery-board.js` is the interaction (owner's rules):
  - **Outside Arrange:** tap a print to open it; drag a print to move it (mouse or finger; a finger that lands on a
    print holds off page scrolling, elsewhere the page scrolls). No turning or resizing, nothing to or from the
    pile, stickers can't be moved (prints are grabbed through them). Tapping a pile item opens it.
  - **In Arrange:** drag or tap a print from the pile onto the board; "Put them all up"; "Clear board" (every print
    back to the pile, stickers stay); "Stickers" opens the booth's sticker drawer; select a piece to turn and resize
    it (corner handle), To front, To back, Back to pile (a print) or Remove (a sticker); keys arrows, + / −, [ / ],
    Delete. These tools (and Done) sit in a **dock fixed to the right edge of the screen** (`.board-dock`), so they
    stay in reach while scrolling a long board (owner's request); its round button folds the dock away and back.
  "Save board" exports the board as one JPEG (1080 wide), prepared ahead so iOS can share from the tap.

## Collages (gallery → Collages, `#/collage?id=…`)

- Owner's decisions: themed collage pages made from the gallery's strips; mixed art (generated textures for fabric
  backgrounds, holders and stickers drawn in code); page sizes **9:16 (1080×1920)** and **4:5 (1080×1350)**; templates
  are starting points; all the elements in `docs/STYLE.md` §9, built in phases (C1 editor core done; C2 generated
  textures; C3 remaining holders; C4 text and more templates).
- Pages are kept on this device (IndexedDB store `collages`, `js/gallery-store.js`: `putCollage`, `listCollages`,
  `getCollage`, `deleteCollage`) with a small thumbnail. A page: `{ id, theme, size, background, backgroundTheme?, items }`; an item:
  `{ key, kind: 'holder' | 'sticker', id, theme?, x, y (centre, page fractions), w (page-width fraction), rot, fill }` where
  `fill = { stripId, photo }` (photo 0–3 cuts one photo out of the strip by its layout's slots; null = whole strip).
- **Cross-booth editing (owner's decision):** a page opens in the editor of the booth you are in, whichever booth
  made it, and the drawers offer that booth's backgrounds, holders, stickers and text. Each added item records its
  booth (`item.theme`), and so does the background (`page.backgroundTheme`); items without one belong to `page.theme`
  (the booth that made the page). `loadPageKit(page, theme, getTheme)` loads the current booth's kit plus every kit
  the page uses, and `findPiece` / the renderer look each piece up in its own booth's kit. A theme's kit is `themes/<id>/collage.js` (theme.json `collage`): exports
  `backgrounds`, `holders`, `stickers` (added to the theme's decor stickers), `templates`, `fonts`. The contract is at
  the top of `js/collage/render.js`; `js/collage/paint.js` has small generic drawing helpers.
- Editor (`js/screens/collage.js`): tap to select, drag to move, the corner handle resizes and turns, × removes;
  tapping an empty holder opens the photo picker; Forward / Back / Copy / Delete; Undo / Redo; size toggle; drawer
  tabs Backgrounds / Holders / Stickers. Keys: arrows, + / −, [ / ], Delete, Enter (photo), Esc, Ctrl/Cmd+Z.
  Autosaves; the full-size JPEG is prepared ahead so "Save to Photos" can open the iOS share sheet from the tap.
- Realistic pieces from the owner's photos live in `themes/<id>/collage/` (WebP) and are listed by the generated
  `collage/pieces.js` (`imageBackgrounds`, `imageHolders`, `imageStickers`); a theme's `collage.js` puts them before
  its code-drawn pieces. A holder with `image` paints the photo in its `window`, then the picture on top; a background
  with `image` covers the page (`tile` repeats it). Logos are painted out. Rebuild with `tools/assets/` (see
  `docs/STYLE.md` §9); the raw originals stay out of the repo.
- Text: an item `{ kind: 'text', id: <style>, text }` sized by `w` (its height follows the words). A theme's
  `textStyles` (in `collage.js`) give a font (`{s}` = line size), colour and optional outline, shadow, label behind,
  or their own `measure()` / `draw()` (cut-out letters, a chat bubble); the contract is in `js/collage/render.js`.
  Editor: a Text tab adds a style; a dialog edits the words and switches the style; emptying the words removes it.
  `loadKit` registers the page's booth fonts, so a page from another booth keeps its type.

## Decorate (frames, stickers, caption, date)

- Flow: shoot → review (retake, filter, layout) → **Decorate** → Print → Save. The decorate step shows a small print
  (`composeStrip` with `scale`) with the stickers as draggable buttons on top; the final print draws everything at
  full size. Order on the print: paper, frame `under`, photos, frame `over`, date stamp, footer (watermark, caption,
  date), stickers.
- A theme's `decor.js` exports (all optional; the contract is in `js/decor.js`): `fonts`, `frames`, `stickers`,
  `caption` and `dateStamp`. Frames and stickers are **drawn in code** so they stay sharp at print size; a frame may
  instead give `images: { strip, grid }` (transparent PNGs over the whole print) and a sticker `image` (a PNG), for
  art made outside the code. Stickers draw into a box 100 units tall and `aspect` × 100 wide, and must stay inside it.
- A frame may also list `textures` (pictures it paints with, e.g. the owner's photo textures in `collage/`); they load
  into `this.tex`, and `paintTexture()` from `js/decor.js` covers an area with one. Y2K Leopard & stars and Glitter
  stars, Retro Zebra, and A Little Artsy Gingham and Gilt use the realistic leopard, pink crystal, zebra, rose gingham
  and burgundy corduroy photos (code-drawn version as fallback).
- "Plain" is always the first frame. The chosen frame is remembered per theme (`frame:<id>`), the date stamp setting
  globally; stickers and the caption belong to one strip.
- Stickers: drag to move, the corner handle resizes and turns, × removes. Keys on a focused sticker: arrows move
  (Shift: further), + / − resize, [ / ] turn, Delete removes. The mouse wheel resizes.

## Filters: how to add one

Core filters live in `core/filters/index.json`; theme filters in the theme's `theme.json` under `filters`.
Settings (all optional): `exposure` (1), `contrast` (1), `saturation` (1), `warmth` (0, ±), `tint` (0, ±),
`fade` (0–0.3), `mono` (0–1), `tone` ([r,g,b] multiplier for mono), `glow` (0–1), `grain` (0–0.3),
`vignette` (0–1). For a designed look add `"lut": "filters/name.png"` (path relative to the theme folder):
a standard 512×512 PNG LUT, 8×8 tiles of 64×64. Export one from Photoshop/Lightroom or any LUT tool,
starting from an identity LUT image. `lutMix` (0–1) blends it in.

## Local testing

`python3 -m http.server 8000` from the repo root, then open http://localhost:8000. The camera needs `localhost` or HTTPS.
