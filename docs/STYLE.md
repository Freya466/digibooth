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
- **Photos stay on the device.** No copy may suggest uploading, accounts or cloud storage. The gallery keeps strips
  on this device only and says so.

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
  TV-remote channel change for Y2K, a torn-paper corner for Retro Rock, a ribbon bookmark for A Little Artsy. It steps
  to the next theme.
- **The gallery is themed per booth:** Editorial "The Archive" (framed prints with a white mat on a gallery wall,
  "Fig." captions), Y2K "my pics <3" (tilted white-bordered prints with pink washi tape, LCD dates), Retro Rock
  "The Wall" (strips pinned to a cork board with red push pins). It always says strips are kept on this device only.
  Its first tab is the **board**: the same looks as a surface you arrange by hand (Editorial a softly mottled lime
  plaster gallery wall, with paper fibres in the finish, a picture rail and matted black frames; Y2K dotted pastel scrapbook paper with glitter and washi tape; Retro
  Rock a cork board in a wooden frame with push pins in the accent colour). Fixings sit where a real one would.
  New prints wait in the "Printed" pile until they are put up; the booth's collage stickers decorate the board.
- **Every masthead has a "Themes" link** that opens the theme picker: a card per theme with its picture, name and
  tagline. On phones the masthead keeps the gallery link, Themes and sound; the curtain is the way in.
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
- The magazine masthead reads "Digibooth · Issue 01 · Minimal Editorial", with nav on the right ("Archive", "Themes",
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
- **Floor:** a pastel pink-and-lilac checkerboard (from the mockup) with glitter, a fluffy pink heart rug, CDs, a
  vinyl half out of its sleeve, made-up soda bottle caps ("fizz", "pop!", "yum"), butterfly clips and stars.
- **Walls:** holographic CDs, chrome bubble "2003" and "xoxo 2003", leopard-print stars, taped photo strips and a
  polaroid, besides the window, poster collage, bead curtain and butterfly.
- **Props:** bed, nightstand + lava lamp, CD tower, a chrome boombox, a mirror disco ball, the shopping bag, the big
  strip and a chrome star; on the desk a CRT, digicam, flip phone, keyboard, a pocket-pet keychain and a pink mini
  photo printer. Board ideas for later decorations: an mp3 player, a cassette, a tiara, lip gloss.
- Paper scene: `themes/y2k/paper.js`. Neon prints (sign stars, tubes, lava lamp, screens) glow in their own colour.
- Entrance: tap the booth's curtain (caption in Fredoka under the booth). Hotspots: CCD Flash (the desk digicam), Overexposed Party (the big strip),
  Low Battery (the lava lamp), and Gallery in the masthead.

### Filters, frames, stickers and sound
- **Theme filters:** CCD Flash, Overexposed Party, Low Battery. Default: Digicam.
- **Frames** (`themes/y2k/decor.js`): Plain; Chrome bezel (brushed chrome, dark rounded bezels, a REC / battery /
  corner-bracket LCD overlay); Glitter stars (pink glitter paper, white borders, jelly stars); Retro window (lilac
  pixel grid, each photo in an OS window titled photo_01.jpg…, pixel hearts); Leopard & stars (leopard print,
  pink borders, jelly stars, a pale footer so the watermark reads).
- **Stickers:** glossy pink and blue stars, a jelly heart, a sparkle, a butterfly, a pink flip phone, chrome bubble
  words "cool" and "xoxo", an OS dialog "note to self: be kind to yourself <3"; plus "2003" and "cutie" bubble words,
  leopard and zebra stars, a holographic CD, a disco ball, a silver digicam, a pocket pet, a "fizz" bottle cap,
  cherries, pink shades, a pixel heart and a "loading_love.exe" progress window. Everything invented, no brands.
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

## 6. Theme: Retro Rock (`themes/retro/`)

**In one line:** an indie-rock den in the 70s. A burgundy wooden booth under a marquee sign, in a room papered with
gig posters, vinyl and string lights.

Status: **built.** Third in the switcher, after Y2K. Brief approved by the owner (answers at the end of this section).
The mockup calls it "Retro Indie"; the owner named the theme **Retro Rock**.

### References
- **Landing mockup:** `docs/references/retro.webp` ("Issue 03 — Retro Indie Edition").
  - **The room:** walls collaged edge to edge with torn gig posters, band photos, newspaper clippings and film strips;
    vinyl records pinned among them; a string of warm bulbs across the top; a glowing orange-red "ON AIR" sign; a
    small wooden wall shelf of framed photos. A black-and-white checkered floor, a zebra-skin rug, an electric guitar
    on a stand, a crate of records, a mustard corduroy armchair, a side table with a record player and a lava lamp,
    and a stack of records leaning on the wall.
  - **The booth:** burgundy lacquered wood with brass corner trims, a bulb-lit marquee sign reading "PHOTOBOOTH" and a
    small "ON AIR" box on top, a deep red velvet curtain, a brass-framed "ENTER" placard, a brass coin slot and print
    slot with a strip coming out, and the side covered in road-sign stickers (STOP, ONE WAY, DEAD END, a speed
    limit, a route shield), stars, a heart, an 8-ball and cassette stickers.
  - **The UI:** a cream masthead with a serif "DIGIBOOTH" in caps, "ISSUE 03 — RETRO INDIE EDITION", and uppercase
    nav links joined by thin rules (Gallery, Themes, About, Enter booth). Crop marks in the corners, a cream "RETRO
    INDIE" tag on the left wall, and a torn-paper corner "NEXT THEME →" at the bottom right.
- **Camera mockup:** `docs/references/retro-camera.webp` (the people in it are blurred on purpose; only the layout
  matters).
  - Cream paper page edged with torn paper, burgundy film strips with sprocket holes, zebra print and washi tape.
    Chrome stars top right, an 8-ball and a cassette bottom left, a grid-paper scrap bottom right.
  - Serif italic headings ("Digibooth", "Layout", "Timer", "Filter", "Strip of four, Classic B&W."), a black
    viewfinder frame with crop marks, burgundy selected buttons, outlined cream buttons, small square filter
    thumbnails with captions, and a tan "Take 4 photos" button with a dark burgundy edge.
- **Pinterest board** (described here, not stored):
  - Rooms: retro indie-rock living rooms with checkered floors, gig-poster walls, record players, warm lamps, ON AIR
    signs, a mid-century living room with orange and red furniture.
  - Textures: zebra and tiger print, black-and-white houndstooth and green plaid, silver sequins, burgundy and black
    lace trims, burgundy satin, green and black croc leather, dark florals and orchids, torn vintage paper and
    wallpaper scraps.
  - Frames: zebra photo mounts, a burgundy film strip, a vinyl record with burgundy instant-photo frames, a clipboard
    on zebra, CRT TVs and a burgundy music-player screen used as frames.
  - Stickers: road signs (STOP, EXIT, ONE WAY, DEAD END, YIELD, a speed limit, a route shield), 8-balls, red lips,
    martini glasses, chrome stars and sparkles, a disco ball, balloon animals in chrome, cassette tapes, vinyl, dice,
    playing cards, ticket stubs, matchbooks ("good things are coming", "how lucky are we?"), red bows, cherries.
  - Letters: ransom-note cut-out letters, glossy bubble letters (green, burgundy, leopard), and white round
    typewriter-key letters.
  - Collages: "bff" memory collages mixing photos, film strips, a disco ball, an 8-ball and a "memories" plate.

### Palette
| Role | Hex |
|---|---|
| Background (cream paper) | `#f1e8d6` |
| Surface (lighter cream) | `#f8f2e6` |
| Ink (espresso) | `#2a1712` |
| Muted | `#7a6253` |
| **Accent (burgundy)** | `#6e1d24` |
| Edges | `#c9b79c` |
| Supporting | brass `#c39a45`, tan button `#e3c896`, ON AIR orange `#ff5a26`, mustard `#c8902f`, racing green `#2f4a33`, zebra black `#161211` |

Warm, low and slightly worn: cream and burgundy lead; brass and the ON AIR orange are the only bright notes.

### Type
- **Display: Fraunces** (a soft vintage serif with a real italic). Caps for the "DIGIBOOTH" masthead; italic for
  headings, captions and the camera screen, as in the camera mockup.
- **Body and labels: Archivo** (already in the project), uppercase with wide tracking for the nav, as in the mockup.
- **Stickers only:** ransom-note lettering made of mixed cut-out letters, drawn in code.

### Layout and details
- Cream paper pages edged with **torn paper**, burgundy **film strips** and **zebra print**, held down with washi tape.
  Small chrome stars, an 8-ball and a cassette sit on the page corners as decoration (never over controls).
- **Buttons:** selected = burgundy with cream text; unselected = cream with a thin espresso outline; the shutter is
  tan with a dark burgundy printed edge (the tag rule: a face plus a visible edge).
- **Masthead:** serif caps wordmark, "Issue 03, Retro Rock", uppercase nav (Gallery soon,
  Themes, sound, Enter booth) joined by thin rules on large screens. No "About" link (dropped by the owner).
- **Switcher:** a torn-paper corner reading "Next theme →" (a torn edge, not Editorial's clean curl). The change could
  play a record-scratch with the page tearing away.
- **Tags:** cream paper labels with a torn bottom edge and a strip of washi tape; the label "Filter" in small caps.

### Booth and room (paper)
- The same base booth, re-dressed: burgundy wood print with brass corners, a marquee "PHOTOBOOTH" sign whose bulbs
  glow, a small ON AIR box, a red velvet curtain (the way in), the brass coin and print slots, and road-sign and
  cassette stickers printed on the side.
- The room as printed cards: poster-collage walls (all posters are **made-up bands and venues**), vinyl records, a
  glowing string of bulbs, the glowing ON AIR sign, a wall shelf of framed photos, the checkered floor, a zebra rug,
  a guitar, a record crate, the armchair, a side table with a record player and a glowing lava lamp.
- Entrance: tap the velvet curtain; caption in Fraunces italic under the booth.
- Hotspots: Sleeve Fade on the record player, On Air under the ON AIR wall sign, Zine Xerox on the left poster wall.
  Gallery in the masthead.

### Filters, frames, stickers and sound
- **Theme filters:** *Sleeve Fade* (warm, faded blacks, brown shadows, like an old record sleeve) on the record
  player; *On Air* (hard flash, deep reds, crushed blacks, a dive-bar look) on the ON AIR sign; *Zine Xerox*
  (high-contrast black and white with heavy grain, a photocopied zine) on the poster wall.
- **Frames:** *Film strip* (burgundy film with sprocket holes and edge numbers), *Zebra* (zebra-print mount with a
  torn cream inner edge), *Collage* (torn paper scraps, washi tape and a lace trim).
- **Stickers:** road signs (STOP, ONE WAY, DEAD END), an 8-ball, a cassette, a vinyl record, a chrome star, red lips,
  a martini glass, a ticket stub "Admit one", a matchbook "good things are coming", and a ransom-note "MEMORIES".
- **Caption and date:** Fraunces italic caption; the date as a small typewriter-style stamp.
- **Sound:** a needle drop and crackle on entering, a record scratch on changing theme, a tape-deck clunk for the
  shutter, an old photobooth motor for printing, tape tearing for stickers, a jukebox ding on save, a clock tick for
  the countdown.
- **Print:** a new `drop` style: the strip drops out of the slot with a small bounce, then develops (wet chemical
  look), like a real 70s booth.

### Don't
- No real bands, artists, albums, venues or logos on posters, records or stickers: everything is invented.
- No third-party brands from the board (drink cans, "I ♥ NY", cartoon characters, card-game logos, cassette brands).
- Not grungy to the point of mess: the camera controls sit on clean cream paper; the collage lives at the edges.
- Don't let zebra print or film strips cover the viewfinder, the shutter or text.

### Owner's answers (approved brief)
1. **Themes** in the masthead opens a picker of all themes (for every theme); **About is dropped**.
2. Name **"Retro Rock"**, third in the switcher.
3. Fonts approved: Fraunces + Archivo.
4. Filters approved: Sleeve Fade, On Air, Zine Xerox.

## 7. Theme: A Little Artsy (`themes/artsy/`, built)

**In one line:** a romantic vintage scrapbook room. A patchwork booth of gingham, toile and lace in a sage-green
cottage room full of pressed flowers, pinned notes and old frames.

Status: **built** (Issue 04). The owner named it "A Little Artsy" (the mockup's "Scrapbook Edition"), fourth in the
switcher; approved Cormorant Garamond + Archivo with Homemade Apple as the handwriting accent, the three filters
below and a new **album** gallery look. Realistic pieces come from the owner's Drive folder "scrapbook": 19 photo
backgrounds (gingham, plaid, corduroy, denim with lace, florals, tiles), 42 holders (gilt and baroque frames, ovals,
lace cards, tickets, labels, envelopes) and 131 stickers (bows, clips, pins, pressed and fresh flowers, seals,
buttons, lace trims, scraps; the denim, pink and earbud pockets are stickers, and each ticket and label holder also
comes as a plain sticker, owner's request), plus the templates Keepsakes and Denim days. The strip frames Gingham and Gilt
paint with the rose gingham and burgundy corduroy photos (drawn versions as fallback). Left out: anything with a
brand, a title or readable text as its subject (a lighter, matchboxes, a teddy bear, books, an alphabet sheet, a
notes sheet, a magazine toile), and cut-outs that didn't separate cleanly.

### References
- **Landing mockup:** `docs/references/scrapbook.webp`.
  - **The room:** sage-green walls under a white cornice; on the left an arched alcove with a stained-glass fan
    window, a window seat with a floral cushion, a burgundy cushion and a plaid throw, built-in shelves of books and
    pots, and trailing plants hanging in the arch. A wooden wall shelf with framed botanical prints and paper notes; a
    carved wooden cabinet with bud vases of wildflowers, candles and stacked books; two kraft keepsake boxes; a fig
    tree in a woven basket. A worn red oriental rug on a warm wooden floor. On the right, a mood wall of pinned
    botanical prints, handwritten notes, black-and-white photos, a polaroid grid, kraft tags and a gilt frame, a
    burgundy folding fan, a bead garland and a hanging bunch of dried flowers; a wooden writing desk with a fringed
    lamp, a wire basket of ribbon spools, a pot of pencils, a vase of flowers and stacked books; rolled papers in a
    wicker basket; a floral armchair with a knitted throw.
  - **The booth:** the shared booth dressed as patchwork: burgundy gingham, pink toile, cream florals and sage
    panels, edged with lace, brass corner trims. A bulb-lit "PHOTOBOOTH" marquee crowned with roses; an ornate gilt
    frame holding the "ENTER" placard; a burgundy velvet curtain with a lace edge, tied back with a satin bow; a brass
    letterbox print slot with a ticket coming out; pinned notes, small bows, an oval portrait and photos on the sides.
  - **The UI:** a cream masthead with a serif "DIGIBOOTH" in caps, "ISSUE 04 — SCRAPBOOK EDITION", uppercase nav
    joined by thin rules (Gallery, Themes, About, Enter booth) and a lace trim under it; a torn notebook corner with a
    paperclip at the top left; a torn paper tag "SCRAPBOOK THEME"; a torn-corner "NEXT THEME →" at the bottom right.
- **Camera mockup:** `docs/references/scrapbook-camera.webp` (the people in it are blurred on purpose; only the
  layout matters).
  - A cream paper page edged with lace, sage card, toile and floral scraps, handwritten script paper and washi tape;
    pressed wildflowers in the corners, burgundy satin bows (one with a brass heart locket), a pressed leaf.
  - Serif italic "Digibooth", sage-framed viewfinder with crop marks, serif labels ("Layout", "Timer", "Filter"),
    burgundy selected buttons, cream outlined buttons, an italic caption "Strip of four, Classic B&W.", small cream
    mounted shot thumbnails, and a burgundy pill "Take 4 photos".
- **Pinterest boards** (described here, not stored):
  - Rooms: maximalist cottage and eclectic bedrooms: arched alcoves with stained glass and painted floral shelves,
    pink walls covered in gilt frames, glass-bead curtains, Tiffany-style lamps, olive and pink striped bedding,
    paper lanterns and folding fans, wine bottles used as vases, dried flowers, a wall of postcards and photo strips
    with gold stars.
  - Textures: navy and cream plaid with lace, denim (light and dark) with lace and a bow, grid paper and crumpled grid
    paper, cream with brown stars, pale blue and cream stripes, burgundy-and-pink gingham, damask with handwriting,
    rose florals, white lace, polka dots, cupid toile, red lace, burgundy stripes, map scraps.
  - Frames and holders: ornate gilt, silver and pastel frames (oval, heart, rectangular), a red heart frame, vintage
    postcard and carte-de-visite frames, newspaper frames with flowers and wax seals, gingham frames, a red-edged
    notebook with brass clips, spiral notebooks, a polka-dot ring binder, a clipboard on denim, a pink jeans pocket
    with lace, wire baskets, torn note papers with tape, a "note" and a "wishlist" card.
  - Stickers and type: receipts and guest checks with sweet notes, label-maker words (days of the week, THIS WEEK,
    THIS MONTH), ransom-note and patterned cut-out letters, number stamps, month labels, ribbons, a postage stamp
    with a heart, buttons, flowers.

### Palette (proposed, from the mockups)
| Role | Hex |
|---|---|
| Background (cream paper) | `#f4ecdc` |
| Surface (lighter cream) | `#fbf6ec` |
| Ink (warm brown-black) | `#2e221c` |
| Muted | `#7d6b5c` |
| **Accent (burgundy)** | `#7a2233` |
| Edges | `#d8c9b0` |
| Supporting | sage `#a3ad8f`, deep sage `#6f7d5f`, toile rose `#d9a5a8`, brass `#b8914a`, wood `#8a5a36`, lace white `#fffaf0` |

Soft and warm: cream and sage are the ground, burgundy the one strong colour, brass and rose the small notes.

### Type (proposed)
- **Display: Cormorant Garamond** (an old-style romantic serif with a lovely italic): caps for the "DIGIBOOTH"
  masthead, italic for headings and captions as in the camera mockup.
- **Body and labels: Archivo** (already shared), uppercase with wide tracking in the nav.
- **Handwriting accent: a handwritten script** (e.g. Homemade Apple or La Belle Aurore) for notes, captions on
  stickers and collage text only, never for controls.

### Layout and details
- Cream paper pages edged with **lace**, sage card, toile and floral scraps held with **washi tape**; pressed flowers,
  satin bows and a heart locket on the corners (never over controls).
- **Buttons:** selected = burgundy with cream text; unselected = cream with a thin brown outline; the shutter is a
  burgundy pill with a printed edge.
- **Masthead:** italic serif wordmark, "Issue 04, A Little Artsy", serif nav (Album, Themes, sound, Enter booth), a
  lace trim beneath. No "About" (dropped by the owner for every theme).
- **Tags:** torn kraft or cream paper labels with a paperclip or a strip of washi tape.

### Booth and room (paper)
- The same base booth, re-dressed as patchwork (gingham, toile, florals, sage) with lace edges and brass corners, a
  rose-crowned marquee whose bulbs glow, a gilt "ENTER" frame, the velvet curtain with lace and a bow (the way in),
  a brass letterbox print slot, pinned notes, bows and photos.
- The room as printed cards: the sage walls and cornice, the arched alcove with its stained-glass window (glowing),
  window seat, shelves and hanging plants; the wall shelf with botanical frames; the cabinet with flowers and
  candles (glowing); keepsake boxes; the fig tree; the oriental rug; the mood wall (notes, prints, polaroids, the
  fan, the bead garland, dried flowers); the desk with the fringed lamp (glowing), ribbon basket, books; the armchair.
  Every note and label is invented text.
- Entrance: tap the curtain; caption in Cormorant italic under the booth.

### Filters, frames, stickers and sound (proposed)
- **Theme filters:** *Pressed Flower* (soft and warm, rosy highlights, gently faded) on the wildflower vases;
  *Keepsake* (matte sepia-cream, lifted blacks, a hint of sage in the shadows) on the mood wall; *Lamplight* (warm,
  low and glowing, a little grain) on the desk lamp.
- **Frames:** *Lace doily* (lace edges and a cream mount), *Gingham* (burgundy check border with cream mats),
  *Gilt* (an ornate gold frame around each photo), *Journal* (a ruled notebook page with a pressed flower and tape).
- **Stickers:** pressed flowers and leaves, a satin bow, a heart locket, a wax seal, a postage stamp, a paperclip, a
  button, a ticket and a receipt with a sweet note, label-maker words (SATURDAY, THIS WEEK…), a kraft tag, a map
  scrap, a gold star.
- **Caption and date:** Cormorant italic caption; the date as a small label-maker strip or a postmark.
- **Sound:** page rustle on entering, a paper flip on changing theme, a soft camera shutter, scissors snip for
  stickers, a typewriter carriage for printing, a music-box note on save, a clock tick for the countdown.
- **Print:** a new style where the strip feeds out and is pressed into the page with washi tape on its corners.

### Don't
- No real books, records, brands or characters from the boards (book titles, band posters, test-prep logos).
- Handwriting is decorative: every note and receipt says something invented and kind, never a real person's writing.
- Not cluttered over the controls: the collage lives at the page edges; the viewfinder, buttons and text stay clear.
- Don't let lace or patterns run under small text.

### As built
- **Masthead:** italic Cormorant wordmark, "Issue 04, A Little Artsy", serif nav (Album, Themes, sound, Enter booth)
  with a lace hem under the bar. Tags are kraft gift tags with a punched hole and burgundy string, "Filter" in
  handwriting.
- **Switcher:** a cream card with a burgundy satin ribbon bookmark, "Turn to …"; the change turns a lace-edged album
  page over the scene.
- **Camera screen:** cream paper, a burgundy gingham edge with a lace hem on the left and a pressed sprig on sage
  paper on the right (wide screens); burgundy pill buttons, the shutter turns sage for Print.
- **Frames:** Lace doily, Gingham (bows and washi tape), Gilt (velvet ground, a gold frame round each photo), Journal
  (ruled page, photo corners, a pressed flower, handwritten notes). **Date:** a burgundy postmark with cancel lines.
- **Stickers (17):** pressed rose and violet, fern, satin and pink bows, heart locket, wax seal, postage stamp,
  paperclip, button, sweet receipt, label-maker FOREVER and JUST US, kraft tag, gold star, map scrap, washi tape.
- **Collage kit:** backgrounds (rose and sage toile, burgundy and sage gingham, ditsy florals, sage linen, lace doily,
  notebook page, burgundy velvet); holders (gilt frame, oval locket, taped polaroid, lace card, envelope, postcard,
  journal page for a strip); extra stickers (posy, dried leaves, teacup, scissors, twine bow); text (romantic italic,
  handwritten, label maker, typed tag, spaced capitals); templates Pressed, Love letters, Journal.
- **Gallery:** "The Album", style `album` (cream page, lace hem, ribbon, kraft photo corners).
- **Sounds:** mantel-clock tick, soft cloth-damped shutter, a typewriter with a carriage bell for printing, page
  rustle on entering, an album page turning on switching, a scissors snip for stickers, a music box on save.

## 8. Landing render style: pop-up paper (adopted)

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

## 9. Collage pages (gallery → Collages)

The owner's idea, from six board screenshots (described here in words, not saved: they hold other people's photos):
strips arranged into themed collage pages — textured backgrounds (denim, corduroy, lace, velvet, fur, glitter
foil, leopard, zebra, checkerboard), "holders" that frame a photo or a whole strip (digicams, flip phones, an mp3
player, polaroids, a jeans back pocket, a clipboard, a record sleeve, pinned paper), and a layer of stickers.

**Owner's decisions:** art is **mixed** (generated textures for the fabric-like backgrounds; holders and stickers
drawn in code so they stay sharp); pages come in **9:16 and 4:5**; templates are **starting points** (everything
can be moved, swapped, removed); build **all** the elements below, split into phases.

**Rules:** everything invented — no real camera, phone, player or drink brands, no characters. Each booth's kit
matches its palette and type. Holders and stickers draw in a box 100 units tall (see `js/collage/render.js`) and
must stay inside it.

| Booth | Backgrounds | Holders | Stickers |
|---|---|---|---|
| Y2K Digicam | lilac glitter ✓, disco tiles ✓, dreamy sky ✓, pastel checks ✓; *holographic foil, pink fur (C2)* | silver ✓ / pink ✓ digicam, flip phone ✓, mp3 player ✓, OS window "photo.jpg" ✓, CRT "on the internet" ✓, sticker strip ✓; gold ✓ / red ✓ digicams (photo), candy-bar phone ✓ | the 22 decor stickers ✓ + chrome heart ✓, balloon dog ✓, "not your baby" ✓, "that girl" ✓, "angel" ✓, 8-ball ✓, sparkle cloud ✓ |
| Retro Rock | checkerboard ✓, harlequin ✓, burgundy leopard ✓ (photo), tiger ✓ (photo), zebra studs ✓ (photo), vinyl ✓; *denim, brown corduroy, red velvet leopard (C2)* | polaroid ✓, film strip ✓, jeans pocket ✓, lace clipboard ✓; record sleeve ✓, cassette ✓, CD case ✓, ticket stub ✓, scalloped photo corners ✓ | decor stickers ✓ + cherries ✓, gingham star ✓, velvet bow ✓, safety pin ✓, playing cards ✓, dice ✓, alarm clock ✓, earbuds ✓ |
| Minimal Editorial | warm paper ✓, concrete ✓, cowhide ✓, burgundy board ✓; *cream lace (C2)* | pinned card ✓, dossier clipboard ✓, booth slot "photos delivered here" ✓, contact sheet ✓, gallery mat ✓; ring-binder page ✓, magazine spread ✓ | decor stickers ✓ + binder clip ✓, typed label ✓, push pin ✓, handwritten note ✓ |

✓ = shipped (C1, C3). Templates: Y2K "Text me" (C3); Retro Rock "Mixtape" (C3); Editorial "Portrait issue" (C3); and from C1: Y2K "Digicam wall" and "Online"; Retro Rock "Checkerboard" and "Clipboard";
Editorial "Pinned grid" and "Dossier". Phases: **C1** editor core (done) · **C2** generated textures · **C3** the
remaining holders (done) · **C4** text in the theme's fonts, more templates (done). GIF mode comes later as "animate this page".

### Text (C4)

Each booth types in its own fonts, from the drawer's Text tab (tap a style, write, Done; tap the text again to edit
or restyle it; empty it to remove it):

- **Minimal Editorial:** Headline (Bodoni italic), Caps (spaced Archivo capitals), Typed label (white caps on black
  tape), Script (Pinyon Script in burgundy), Burgundy (Bodoni numerals).
- **Y2K Digicam:** Bubble (pink Fredoka, white outline, lilac drop), Chrome (metal letters), LCD (orange VT323 on a
  dark screen), Chat bubble (VT323 in a white speech bubble).
- **Retro Rock:** Marquee (cream Fraunces, burgundy outline, hard ink shadow), Cut-out letters (ransom-note chips on
  mixed papers and type), Rubber stamp (red boxed capitals), Handwritten (mustard Fraunces italic, inked edge).

New templates with text: Editorial "Cover story", Y2K "Away message", Retro Rock "Gig night".

### Realistic photo pieces (owner's assets)

The strip frames reuse them too: Y2K *Leopard & stars* (leopard with pink stars), Y2K *Glitter stars* (pink
crystal, with a pale label behind the watermark) and Retro *Zebra* (zebra hide with studded stars).

The owner supplied ~100 realistic images (a Drive folder sorted by theme). They are cut out, cleaned and shipped as
WebP in `themes/<id>/collage/{backgrounds,holders,stickers}/`, listed by the generated `collage/pieces.js`, and shown
before the code-drawn pieces in each drawer. Rules followed, and to keep following:

- **No brands:** maker names and logos (camera, phone, console, software icons) are painted out; pieces that are
  mostly a brand, a character or a magazine cover are skipped.
- **No people** as the subject; no busy collages; letters that touch (bubble alphabet) are skipped for now. The
  ransom-note letter sheet is kept aside for a possible letters feature (C4).
- Backgrounds **cover** the page (they are not tiled). Holders keep the real object and get a photo window
  (screen, frame opening); the photo is drawn under the picture so glass, bezels and buttons sit on top.
- Retro's code-drawn leopard and zebra were **replaced** by the realistic burgundy leopard, tiger and zebra prints.
  Editorial's cowhide stays code-drawn (no realistic cowhide was supplied).
- Templates using them: Y2K "Camera roll", Retro Rock "Rock den", Editorial "Still life".
- Rebuild: `tools/assets/` (`build.py` holds every crop, cut-out, window and logo box; `emit.py` writes the theme
  folders and `pieces.js`). The raw originals are not kept in the repo.

## 10. Review checklist (before shipping anything visible)

- [ ] Brand: only "Digibooth"; no third-party names, logos or shipped reference photos.
- [ ] Colours and fonts come from the theme's `theme.json`, with no hard-coded theme values in `js/`.
- [ ] Editorial: one accent only (burgundy). Y2K: pink, lilac and baby blue lead.
- [ ] Clickable things look like printed pieces with thickness and press down on tap.
- [ ] Checked on a phone portrait size (iPhone SE and 15), iPad and desktop. Nothing overflows, and the shutter is
      reachable.
- [ ] Reduced motion is respected. Animations stay under about 1 s, except a print or develop effect.
- [ ] The strip is still 1200×3600 (or 1800×2400 for the grid), mirrored, with the watermark visible.
