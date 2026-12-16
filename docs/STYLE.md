# Digibooth style guide

The single reference for how Digibooth looks, sounds and behaves. Read it before designing or changing anything
visible. When a change conflicts with this guide, follow the guide or ask the owner, then update the guide.
`CLAUDE.md` holds the technical rules. This file holds the design rules.

---

## 1. Brand rules (every theme)

- The product is **Digibooth**. No other product name appears anywhere: not "Studio Photobooth" and not
  "Digicam Photobooth" from the mockups. "Digicam" may appear only as the sign on the Y2K booth.
- **Logo:** a calligraphy "Digibooth" watermark in **Pinyon Script** (`core/fonts/`) on every strip, with the date
  under it. It stays until the owner supplies a real logo.
- **No third-party brands or likenesses:** no Sony, Canon, Nokia, Winamp, Louis Vuitton or similar names, logos or
  product shapes copied one-to-one. Use generic look-alikes (a "media player", a "flip phone", a "compact digicam").
  Never ship the photos from the Pinterest boards.
- **The tone is nostalgic, tactile and playful.** It should feel like a physical photobooth and a printed strip,
  never like a generic web app.
- **Photos stay on the device.** No copy may suggest uploading, accounts or cloud storage. Gallery and Archive are
  "Coming soon" placeholders.

## 2. Interaction rules (every theme)

- **The landing page is a decorated room with the booth as its hero.** Tapping elements in it leads to the camera and,
  later, to other features.
- **Clickable elements are printed 2D pieces with visible thickness:** a face plus a darker edge underneath,
  pressing down when tapped (`.tag` in `css/base.css`). The same pieces are used in every landing mode (3D, phone
  2.5D, still fallback).
- **The booth's curtain is the way in.** There is no visible "Enter" label on the booth: the caption "Draw the
  curtain to start creating memories" sits under it, in the theme's display font. The curtain hints (a sway and a lift
  on hover on large screens, a soft glow on phones), then folds away when tapped. The masthead keeps a plain
  "Enter booth" link.
- **The theme switcher lives on the landing page,** and each theme styles its own: a page curl for Editorial, a
  "Themes" button or channel change for Y2K.
- **Previews and saved photos are mirrored,** exactly as users saw themselves.
- **Every theme has the same core flow:** countdown, 4-shot burst, retake one shot, change the filter or layout after
  shooting, print, save. Themes change the look, never the flow.
- **Motion has a purpose:** it shows cause and effect (a curtain opens, a strip prints, a page turns). Keep it quick
  (under 1 s) and respect `prefers-reduced-motion`.
- **Touch first:** a tap target is at least 44 px. The shutter stays in thumb reach on phones and inside the safe
  areas.

## 3. Shared output: the strip

- The **strip of 4** is 1200×3600 px (2×6 in). The **2×2 grid** is 1800×2400 px.
- The paper colour, ink and muted colours come from each theme (`strip` in theme.json).
- The footer holds the watermark and the date. Later, themed frames and stickers sit on top, and the watermark is
  never covered.

---

## 4. Theme: Minimal Editorial (`themes/editorial/`)

**In one line:** a quiet gallery for loud memories. A fashion magazine issue that you step into.

### References
- **Main mockup:** `docs/references/editorial.webp`. A sunlit white gallery room with tall windows on the left and a
  pale concrete floor with light patches. Framed black-and-white photo strips hang on the walls. In the middle
  stands a rounded white booth with a linen curtain, an "Enter" placard in a serif face and a small print slot with a
  red light. Around the edges: crop marks, captions ("01 — The gallery room", coordinates, "Slow, elegant print"),
  thin-outlined tags ("Enter", "Gallery Mono", "Matte Portrait"), and a page curl at the bottom right ("Turn page to
  Y2K Digicam").
- **Pinterest board** (described here, not stored):
  - Monochrome fashion editorials on warm grey paper, with a lot of empty space.
  - Huge high-contrast italic serif headlines ("The way she wears it").
  - Heavy condensed uppercase sans set vertically ("BIANCO", "MAYBELLINE NEW YORK" cut by a photo).
  - Tiny monospace or small-caps captions ("Fig. 001", "studio1.04", dates, coordinates).
  - Contact sheets, prints pinned to walls with clips, polaroids scattered on concrete, an open magazine on a grey floor.
  - Motion-blurred figures, a pinned grid of small prints, cowhide texture, linen and crumpled fabric.
  - The only colour is a single muted accent: olive tights, a red lip, a deep red.

### Palette
| Role | Hex |
|---|---|
| Background (gallery grey paper) | `#ecebe7` |
| Surface (print white) | `#f9f9f7` |
| Ink | `#000000` |
| Muted text | `#66655f` |
| **Accent (muted burgundy, owner's choice)** | `#7a2e35` |
| Hairlines and edges | `#cfcdc7` |
| Booth body / inner / curtain linen / rod | `#f3f2ee` / `#ebe6dc` / `#cfc5b4` / `#a19d94` |

Use only one accent colour. Everything else is black, white, warm greys and linen.

### Type
- **Display:** Bodoni Moda, mostly *italic*, for headings, captions such as "Fig. 2…" and the booth sign.
- **Body and labels:** Archivo. Use it light and uppercase with wide letter spacing for nav and tags, and compressed
  (stretch 62%) for big numerals such as the countdown.
- **Watermark:** Pinyon Script.

### Layout and details
- The magazine masthead reads "Digibooth · Issue 01 · Minimal Editorial", with nav on the right ("Archive (Soon)",
  "Enter booth").
- Crop marks frame the hero. Figure captions are numbered ("Fig. 001", "01 — The gallery room").
- Thin 1 px rules, wide margins, generous white space. Never more than about three type sizes on screen.
- **Tags:** white face, black hairline border, uppercase Archivo; a theme filter has a small burgundy dot.
- **Switcher:** a page curl in the bottom-right corner, "Turn the page to" plus the next theme's name.

### Booth and room
- A rounded white booth with a linen curtain, an "Enter" placard in Bodoni and a print slot with a burgundy light.
- The room is a sunlit gallery with tall windows (light from the left), a concrete floor with window-shaped light
  patches, and framed black-and-white strips on the walls.
- Entrance: tap the booth's curtain (caption in Bodoni italic under the booth). Hotspots: the theme filters
  **Gallery Mono** and **Matte Portrait**, which open the camera with that filter selected.

### Filters, frames, stickers and sound
- **Theme filters:** Gallery Mono, Matte Portrait. Default: Classic B&W.
- **Frames** (`themes/editorial/decor.js`): Plain; Gallery mat (black keylines, a hairline border); Contact sheet
  (black film with sprocket holes and "1A ▸ … DIGIBOOTH 400" edge numbers); Burgundy edition (burgundy paper,
  cream keylines, double border).
- **Stickers:** washi tape, a burgundy "Digibooth / Issue 01 / Gallery" stamp, a "Fig. 1." label, "with love" in
  script, a hand-drawn arrow, a burgundy circle, an olive sprig.
- **Caption:** Bodoni Moda italic. **Date:** in the footer, "16 December 2026".
- **Sound:** soft paper and clicks, near silence: a wooden tick, a quiet leaf shutter, paper through rollers, a linen
  curtain, a page turn, a single soft bell on save.
- **Print:** `develop`: the strip feeds out pale and sepia, then comes up like a chemical print.

### Don't
- No bright colours, gradients, glows or rounded "app" buttons.
- No second accent colour, and no emoji.

---

## 5. Theme: Y2K Digicam (`themes/y2k/`)

**In one line:** say cheese, it's 2003. A glittery teenage bedroom with a chrome booth.

### References
- **Main mockup:** `docs/references/y2k.webp`. A glittery lilac bedroom: window blinds, a lava lamp, a CD tower, a
  bead curtain, posters, and a desk with a flip phone, a compact digicam and a card reader.
  - **The booth:** brushed chrome, a neon pink-and-blue star sign reading "Digicam Photobooth", a holographic
    curtain, glowing pink and blue tube columns, START / FLASH / PRINT jelly buttons, and star stickers on the body.
  - **The UI:** pill buttons ("Enter booth", "Gallery", "Themes", "Print shop"), a battery icon and the date
    "03 / 10 / 2003". Retro OS windows with traffic-light buttons hold a REC viewfinder and the filter buttons (CCD
    Flash, Overexposed Party, Low Battery). A strip prints out of a printer window.
  - **Bottom bar:** glossy jelly buttons ("Enter the booth", "Print now") and a generic media player.
- **Pinterest board** (described here, not stored):
  - Junk-journal and sticker sheets of Y2K gadgets: flip phones, compact digicams in pink, silver, gold, mint, black
    and red, tamagotchi-style pets, a disc player, butterflies, hearts and sparkles.
  - Leopard, zebra and glitter-pink star stickers.
  - Chrome bubble lettering ("y2k", "cool", "2000", "angel", "that girl"), and OS dialog boxes ("reminder: focus on
    yourself", "note to self: be kind to yourself").
  - Late-90s phone magazine adverts with halftone, scan texture and Japanese type; denim, lip gloss and sunglasses.
  - Pink-and-blue cloud collages, a CRT TV, and a pixel "on the internet" window.

### Palette
| Role | Hex |
|---|---|
| Background (baby blue) | `#cfe3ff` |
| Surface | `#eef3fb` |
| Ink (deep navy) | `#1b1f3a` |
| Muted | `#5a6390` |
| **Accent (hot pink)** | `#ff4fa3` |
| Edges | `#9aa6c8` |
| Supporting | lilac `#c9b6f2`, chrome `#d9dde6` to `#9aa3b5`, neon blue `#7fd6ff`, glitter pink `#ffb3d9` |

Colour is the point here. Pink, lilac and baby blue lead, with chrome and glitter as materials.

### Type
- **Display and body: Fredoka** (rounded, bubbly; weight 600 for the sign, headings and jelly buttons). Never italic.
- **Small text: VT323** (LCD) for the date, REC, the battery, filter labels on tags and counters.

### Layout and details
- **Pill and jelly buttons:** glossy with an inner highlight and printed thickness. They still follow the tag rule:
  a face plus a visible edge.
- Retro OS windows (title bar, three traffic-light dots) frame panels such as the viewfinder, filters and printer.
- A date stamp in the corner in LCD style. Stickers can overlap the edges of windows and the booth.
- **Switcher:** a TV-remote "CH" button ("Change channel to…"); the change plays a burst of static that collapses
  to a scanline.
- **Tags:** jelly pills. The main tag is hot pink; filter tags are baby blue with an LCD "Filter" label.
- Theme styles live in `themes/y2k/theme.css` (loaded from theme.json `stylesheet`).

### Booth and room
- The same base booth, re-dressed: chrome body, neon star sign "Digicam", holographic curtain, glowing pink and blue
  tubes, jelly buttons, stickers.
- The room is the lilac glitter bedroom from the mockup. Props are cutouts with thickness.
- Paper scene: `themes/y2k/paper.js`. Neon prints (sign stars, tubes, lava lamp, screens) glow in their own colour.
- Entrance: tap the booth's curtain (caption in Fredoka under the booth). Hotspots: CCD Flash (the desk digicam), Overexposed Party (the big strip),
  Low Battery (the lava lamp), and Gallery (Coming soon) in the masthead.

### Filters, frames, stickers and sound
- **Theme filters:** CCD Flash, Overexposed Party, Low Battery. Default: Digicam.
- **Frames** (`themes/y2k/decor.js`): Plain; Chrome bezel (brushed chrome, dark rounded bezels, a REC / battery /
  corner-bracket LCD overlay); Glitter stars (pink glitter paper, white borders, jelly stars); Retro window (lilac
  pixel grid, each photo in an OS window titled photo_01.jpg…, pixel hearts).
- **Stickers:** glossy pink and blue stars, a jelly heart, a sparkle, a butterfly, a pink flip phone, chrome bubble
  words "cool" and "xoxo", an OS dialog "note to self: be kind to yourself <3".
- **Caption:** Fredoka 600 in hot pink. **Date:** a digicam stamp, orange LCD digits ('26 12 16) in the corner of
  the last photo.
- **Sound:** digicam self-timer beeps, a digital shutter with a blip, an inkjet whir, a sparkly startup chime on
  entering, TV static on changing channel, bubble pops for stickers, a three-note chime on save.
- **Print:** `inkjet`: printed line by line under a chrome print head with a pink light.

### Don't
- No real phone or camera brand names or logos, and no copied product designs.
- No Winamp branding (use a generic media player). No browser frame (it was only part of the mockup).
- The strip has **4** photos (the mockup shows 5).

---

## 6. Landing render style: pop-up paper (adopted)

- Every landing is a **pop-up paper** diorama, built with the papercraft kit. Everything is printed cardstock with
  thin cut edges that folds up from a printed floor, with soft coloured shadows and a camera looking down a little
  into the scene. The visitor can turn and tilt the view. New decorations are added as paper pieces.
- **Paper rules:**
  - Each theme keeps its own palette, type and props. The paper style changes the material, not the theme.
  - Editorial stays calm and sparse: white and grey card, black ink and one burgundy detail.
  - Y2K paper uses glossy-looking prints on matte card: chrome is printed as grey bands, not real reflections.
  - Tags and the switcher stay HTML (real text), styled as printed card.
- **Prebake rule (owner's instruction, for any papercraft front-end):** prebake every suitable element so it stays
  high-resolution and sharp and loads and moves smoothly on slower devices. Printed card faces and the phone/fallback
  images are baked; light, shadows, focus blur, motion and tags stay live. Re-bake after any printed change
  (see CLAUDE.md, "Prebaking").

---

## 7. Review checklist (before shipping anything visible)

- [ ] Brand: only "Digibooth"; no third-party names, logos or shipped reference photos.
- [ ] Colours and fonts come from the theme's `theme.json`, with no hard-coded theme values in `js/`.
- [ ] Editorial: one accent only (burgundy). Y2K: pink, lilac and baby blue lead.
- [ ] Clickable things look like printed pieces with thickness and press down on tap.
- [ ] Checked on a phone portrait size (iPhone SE and 15), iPad and desktop. Nothing overflows, and the shutter is
      reachable.
- [ ] Reduced motion is respected. Animations stay under about 1 s, except a print or develop effect.
- [ ] The strip is still 1200×3600 (or 1800×2400 for the grid), mirrored, with the watermark visible.
