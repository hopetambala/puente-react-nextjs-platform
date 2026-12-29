# Illustration

Puente owns the illustrations on puente-dr.org (Hope, December 9, 2026). Manage doesn't copy them. It learns how they were made and draws new scenes in the same style, made for what Manage does. This page is the method: what the website's scenes are, what Manage's scenes are for, the parts they are built from, and the steps from a brief to a file in the product. The first two scenes are in [illustrations/](illustrations/) and serve as worked examples.

## 1. How the website's illustrations were made

Read from the Lottie files in `puente-react-gatsby-website/src/animations/` and from the live site, December 9, 2026:

- **Drawn as flat vectors, then animated in After Effects.** Every file was exported by Bodymovin 5.6.10 (After Effects to Lottie). None contains a bitmap, only vector shape layers. Many layers keep generic names like "Layer 126", which suggests the artwork was drawn in Illustrator and converted to shape layers.
- **People are rigged figures.** Each person is a set of separate shapes (Head, Neck, Torso, L Bicep, L Forearm, L Hand, Thigh, Calf, Foot, Front Hair, Back Hair), linked to an invisible control layer so the limbs can be posed and moved. Most layers in every file are linked this way, for example 184 of 192 in the bridge scene.
- **Sizes:** 1920 × 1080 (hero, data, service) and 1628 × 864 (bridge), at 30 frames a second, in loops of 10 to 25 seconds.
- **Five scenes:** the hero map of the island, "data" (a surveyor, houses, map pins and a board), "service" (people digging and roofing), and the bridge in three colour variants.

## 2. The style, in one table

| Element | How it's drawn |
|---|---|
| **Ground** | Rolling hills in three bands, back to front, then a flat ground strip along the bottom. |
| **Sky** | White, with soft cream clouds. Clouds are flat blobs with a flat base, never outlined. |
| **The sun** | A white circle with a thin black outline, half sunk into the hills. It echoes the bridge's arch and appears in almost every scene. |
| **Buildings** | White walls, thin black outline, dark blue roof, windows and doors in two lighter blues. |
| **People** | Tall and slim, small heads, **no faces**. Flat skin tones across a range of browns. Black hair as one shape. Plain clothes in a single flat colour each. Always doing something. |
| **Map pins** | A teardrop with a white circle and a black icon inside, joined to what it describes by a thin black line. |
| **Plants** | Palms with black fronds and a white, outlined trunk, cropped at the frame edge. |
| **Line** | Mostly no outlines: shapes meet edge to edge. Black outlines only on white shapes (walls, the sun, trunks), so they don't disappear against the white sky. |
| **Composition** | Wide, a straight cut along the bottom, the horizon about two-thirds down, the main figure off centre. |

## 3. What Manage's illustrations are for

The website's scenes tell donors what Puente does in communities. Manage's scenes have a narrower job: **at the moments when there is no data on the screen, show where the data comes from.** Every Manage scene is about the same journey the [brand vision](BRAND_VISION.md) calls the crossing: a visit to a house, a phone, a sync, a coordinator who checks it.

So a Manage scene is allowed only where there is no data to look at. That's the door:

| Surface | Moment | What the scene says | Canvas |
|---|---|---|---|
| Sign-in, register, verify, reset | Arriving | "You're with Puente; this is where field visits arrive." | 640 × 320 |
| Empty records table, new organization's dashboard | Nothing has synced yet | "Records appear when a visit is synced." | 320 × 170 |
| Form Manager with no forms | Nothing built yet | "Forms you build here reach surveyors' phones." | 320 × 170 |
| Form library with nothing shared | Nothing to browse yet | "Forms other organizations share appear here." | 320 × 170 |
| Onboarding, three steps | Learning the job | One per person: build a form, collect it, check it | 320 × 200 each |
| 404 page | Lost | "This page isn't here." | 640 × 320 |
| Can't reach Puente (full-page connection error) | Offline | "The connection dropped; nothing was lost." | 320 × 170 |
| Email header (verify, reset, invitation) | Outside the app | Brand only, no story | 600 × 120 |
| Landing page | Selling (the only place) | The whole crossing | 640 × 320 and up |

**Never at the desk.** No scene on the dashboard once it has data, record tables with rows, the record inspector, curation, the form builder canvas, settings, dialogs or toasts. A filter that matches nothing is not an empty state: it gets a sentence and a "Clear filters" action, no picture. Inline errors get words, not pictures.

## 4. The parts

Every Manage scene is assembled from the same small set of parts. Draw new parts only when a scene needs one, then add it here.

### Colours (use these and nothing else)

| Role | Hex | Notes |
|---|---|---|
| Sky, walls, sun, trunk | `#ffffff` | |
| Cloud | `#ffe6c1`, `#ffeed4` | Two tones, one per cloud |
| Hill, back | `#ffdd80` | |
| Hill, middle | `#eabc2d` | |
| Hill, front | `#daa22d` | |
| Ground strip | `#c49132` | |
| Earth, cliffs, paths | `#634318`, `#9d5e00` | Rare |
| Roof | `#0041a1` | |
| Window | `#6390ff` | |
| Door, pin | `#3d80ff` | |
| Light clothing | `#8fb4ff` | |
| Surveyor shirt | `#ffb300` | See people, below |
| Other clothing | `#e48d1a`, `#ffffff`, `#191919`, `#0041a1` | |
| Skin | `#3d2301`, `#603d0a`, `#845c1e`, `#c18e32` | Use at least two in any scene with two or more people |
| Hair, outlines, fronds, icons | `#000000` | Hair may also be `#191919` |

These are the website's illustration colours. **Puente blue `#1b5fdb`, the action colour, never appears in a scene,** and no scene colour ever appears on a button, link or badge. That keeps "you can click this" unambiguous.

### Sky and ground

Copy the bands from [door-sign-in.svg](illustrations/door-sign-in.svg) or [empty-no-records.svg](illustrations/empty-no-records.svg) and stretch them; don't redraw them each time. The order is fixed: white sky, clouds, sun, back hill, middle hill, front hill, ground strip. The horizon (top of the back hill) sits 60 to 70% of the way down. The ground strip is the bottom 10%, and everything stands on its top edge.

### The sun

A white circle, radius about 15% of the canvas height, outlined, half sunk behind the back hill. Put it where nothing crosses it: a line or a figure crossing the sun makes it read as a stray arc.

### Houses

A white rectangle with an outline, a dark blue triangular roof that overhangs by about 8% of the wall width, one window and one door. Single storey. One house per scene is usually enough; a second, smaller one behind the hill says "a community". No signs, numbers, flags or shop names.

### Pins: the record

In Manage a pin always means **one record, one visit to one household.** Its contents say where that record is:

| Pin | Means | Use in |
|---|---|---|
| Solid blue, white circle, black check | A record that arrived | Sign-in, landing, onboarding step 3 |
| White, dashed black outline, empty | A record that doesn't exist yet | Empty states |
| Small solid pins stacked on a phone screen | Visits waiting to sync | Offline, onboarding step 2 |

A pin is joined to the phone it came from by a thin black line (1 px at 640 wide): that line is the sync. Don't use more pin types than these. **Scenes never show a problem with a record** (duplicates, missing fields, needs review): those are desk states, and they get words, an icon and a colour on the record itself.

### Objects

| Object | How | Means |
|---|---|---|
| Phone | Black rounded rectangle with a white screen, held at chest height | Puente Collect |
| Laptop | Black base, white screen, on a plain table under a roof or shade | Puente Manage, at the coordinator's end |
| Form | White sheet with an outline, four short black lines and checkboxes | A form built in Manage |
| Spreadsheet | White sheet with a grid of thin lines | An export |
| Cloud between phone and house | One cream cloud with a gap in the line through it | No connection |

Screens stay blank or show a single shape. **Never draw Manage's or Collect's real interface, a chart, a number or a word** on a screen.

### People

Three roles appear in Manage scenes, told apart by what they hold, not by faces:

| Role | Recognized by | Where |
|---|---|---|
| **Surveyor** (field staff) | A phone in hand and the surveyor shirt `#ffb300` | Beside a house, walking a path |
| **Resident** | At their own house: in the doorway, beside it, talking to the surveyor | Never alone in an empty landscape |
| **Coordinator** | At a table with a laptop, under a roof or shade | Onboarding, landing, sign-in variants |

How a figure is built, at 640 × 320 (scale everything with the canvas):

- **Height** 110 to 125 units from the top of the head to the feet.
- **Head** a circle of radius 10, no features. **Hair** one black shape over the top and back: short, a bun, braids, or a head wrap in a clothing colour.
- **Neck** a short rectangle, 8 to 9 wide.
- **Torso** a trapezoid about 34 wide at the shoulders, 26 at the waist, 50 tall, in the clothing colour.
- **Arms** two strokes in the skin colour, 7 wide with round caps, shoulder to elbow to hand. **Legs** two strokes, 9 to 11 wide, in the trouser or dress colour. A dress is a trapezoid that replaces the legs' top half.
- **Feet** black ellipses, about 14 × 6.
- Keep each figure in its own named group (`<g id="surveyor">`), and each limb as its own path, so a later scene can re-pose it by moving the elbow and hand points. That's the same idea as the website's rigged figures, without After Effects.

Who appears, across all the scenes together:

- **Dominican and Haitian communities, both.** Vary skin tones, hair and head wraps, and include women and men, young and old (an older resident with a cane is welcome). Never a single "type".
- **People doing the work, with dignity.** Talking at a doorway, walking, holding a phone, building a form at a table. **Never** waiting to be helped, kneeling, sad, receiving a handout, or celebrating a number.
- **No faces, no names, no portraits.** A figure must never be readable as a particular real person, including Puente staff. That's also why there are no photographs.
- Children only beside an adult, and never as the subject.

### Plants

A palm or a low shrub, cropped at the left or right edge. At most one palm per scene; it frames, it doesn't star.

## 5. Rules for every Manage scene

1. **No words, numbers or letters anywhere in the art.** The sentence beside it carries the meaning, in HTML, so it translates into English, Spanish and Haitian Creole. One drawing serves all three languages.
2. **One scene per screen,** at most, and none at the desk.
3. **No bridge drawings.** The bridge belongs to the logo. In a scene, the crossing is shown by the sun's arch and the thin line from phone to pin.
4. **No real places.** No map of the island, no landmarks, flags or town names. The website's hero map is the org's story; Manage shows a house, not a territory.
5. **No gradients, shadows, textures, filters, masks or fonts.** Flat fills only.
6. **The thin black outline goes only on white shapes.** Its width is the canvas width ÷ 425 (1.5 at 640), and the sync line is two-thirds of that.
7. **The frame stays white**, in light and dark mode. On the yellow door, the scene sits in its own white frame with a 4 px radius; the hills are yellow and would vanish on brand yellow.
8. **Static.** No Lottie and no animation package in Manage. If the landing page ever animates a scene, it plays once and never under reduced motion.
9. **Small.** Each file under 10 KB, because the door is often reached on a slow connection.

## 6. Making one, step by step

### Step 1: write the brief

Before drawing anything, fill this in and put it in the pull request:

```
Surface:      where it appears (from the table in §3)
Moment:       what the person is doing when they see it
Sentence:     the text beside it, in eng / spa / hat (from the locale files)
Scene:        who and what is in it, in one sentence
Pin state:    arrived / not yet / waiting to sync / none
Canvas:       from the table in §3
```

The sentence comes first, then the picture. If the sentence doesn't exist yet, write it with the [voice guide](voice.md) and add it to all three locales before drawing.

### Step 2: three thumbnails

Sketch three compositions as boxes and lines, on paper or in Figma. Use one rule: the main subject sits in the left or right third, and the sun is in the other. Pick the one where the story (house, phone, line, pin) reads in one glance at 280 px wide, roughly a phone in portrait.

### Step 3: block in the ground

Start from an existing file, not a blank page. Copy the sky, clouds, sun and hill bands, set the `viewBox` to the canvas, and move the sun to where nothing will cross it.

### Step 4: place the subject

Add the house, then the people, then the objects, then the pin and its line, then the plant at the edge. Draw by hand in SVG or in Figma or Illustrator: whichever tool, the result must use only the colours and parts above.

### Step 5: clean the file

- One `<svg>` with a `viewBox` and no fixed `width` or `height`.
- A `<title>` describing the scene for anyone who opens the file. (In the product it's hidden; see step 7.)
- Named groups for each figure and object; integer coordinates; no editor metadata, no `<text>`, no embedded images, no `<style>` blocks, no IDs except group names and the title's.
- If you run an optimizer such as SVGO, keep the group IDs so figures can be re-posed later.
- Check the size: under 10 KB.

### Step 6: check it

- [ ] Reads at 280 px wide, the smallest it will be shown.
- [ ] Reads in greyscale: the pin's icon, not its colour, carries its meaning.
- [ ] No words, numbers, faces, real places, bridges or problems with records.
- [ ] Only the colours in §4; no Puente action blue.
- [ ] Two or more people use at least two skin tones.
- [ ] Nobody is waiting to be helped.
- [ ] The sun and the sync line don't cross.
- [ ] Under 10 KB.

### Step 7: put it in the product

- The file goes in `public/assets/brand/illustrations/`, next to the logo that is already in `public/assets/brand/`. The copy in `brand/illustrations/` stays as the source.
- Render it as a plain `<img src="…" alt="" width="…" height="…">`. `alt=""` because it's decoration: the sentence beside it says what matters, and a screen reader shouldn't announce the picture. `width` and `height` keep the layout from jumping while it loads on a slow connection.
- Load it eagerly on sign-in and lazily (`loading="lazy"`) everywhere else.
- Sizes: up to 420 px wide in the sign-in column, up to 320 px in empty states, and never wider than the sentence beside it.
- The container uses dlite tokens for its spacing and radius. On the yellow door the container is white, in both modes.
- The rendered page goes through the design ship gate like any other surface.

### Step 8: record it

Add a row to **What exists** below, with the surface, the brief's scene sentence and the file size. If you drew a new part, add it to §4.

## 7. Worked example: the sign-in scene

[door-sign-in.svg](illustrations/door-sign-in.svg), 4 KB:

- **Brief:** sign-in; arriving; "Sign in to see what came back from the field."; a surveyor records a visit outside a resident's house, and the record arrives; pin state "arrived"; 640 × 320.
- **Composition:** the house and resident in the left third, the surveyor right of centre, the sun in the right third, a palm cropped at the right edge.
- **The story in parts:** phone in the surveyor's hand, a thin line to a solid blue pin with a check over the house. Nothing else needs explaining.
- **The fix it needed:** in the first draft the sun sat in the middle and the sync line crossed it, so it read as a stray arc. Moving the sun to the right third fixed it, and "the sun and the sync line don't cross" became a check in step 6.

[empty-no-records.svg](illustrations/empty-no-records.svg), 1 KB, is the same ground with one house and an empty, dashed pin: the record that doesn't exist yet.

## 8. What exists

| File | For | Scene | Size |
|---|---|---|---|
| [door-sign-in.svg](illustrations/door-sign-in.svg) | Sign-in column, landing hero | A surveyor records a visit on a phone; a pin with a check floats above the house | 4 KB |
| [empty-no-records.svg](illustrations/empty-no-records.svg) | Empty records table, new organization's dashboard | A house with an empty, dashed pin above it | 1 KB |

Both are first-round drafts, not yet reviewed by Hope.

## 9. Briefs for the scenes still to draw

| Surface | Scene |
|---|---|
| No forms yet (Form Manager) | A coordinator at a table with a laptop and a blank form sheet beside it; no pin |
| Form library, nothing shared | Two form sheets on a table, one with a dashed outline |
| Onboarding 1: build a form | The coordinator at the laptop, a form sheet on the table |
| Onboarding 2: collect it | A surveyor at a doorway with a phone, small pins stacked on its screen |
| Onboarding 3: check it | The coordinator at the laptop under shade, a thin line in from the edge ending in a pin with a check |
| 404 | The ground, the sun and a single dashed pin with no house beneath it |
| Can't reach Puente | A surveyor with a phone, a cream cloud between them and the house, the sync line broken at the cloud |
| Email header | Hills, the sun and one cloud in a 600 × 120 strip; no people, so it survives image blocking and dark-mode email clients |
