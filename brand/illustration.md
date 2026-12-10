# Illustration

Puente owns the illustrations on puente-dr.org (Hope, December 9, 2026). Manage doesn't copy them. It learns how they were made and draws new ones in the same style, for the door: sign-in, empty states, onboarding, the 404 page and emails. The first two are in [illustrations/](illustrations/).

## How the website's illustrations were made

Read from the Lottie files in `puente-react-gatsby-website/src/animations/` and from the live site, December 9:

- **Drawn as flat vectors, then animated in After Effects.** Every file was exported by Bodymovin 5.6.10 (After Effects to Lottie). None contains a bitmap, only vector shape layers. Many layers keep generic names like "Layer 126", which suggests the artwork was drawn in Illustrator and converted to shape layers.
- **People are rigged figures.** Each person is a set of separate shapes (Head, Neck, Torso, L Bicep, L Forearm, L Hand, Thigh, Calf, Foot, Front Hair, Back Hair), linked to an invisible control layer so the limbs can be posed and moved. Most layers in every file are linked this way, for example 184 of 192 in the bridge scene.
- **Sizes:** 1920 × 1080 (hero, data, service) and 1628 × 864 (bridge), at 30 frames a second, in loops of 10 to 25 seconds.
- **Five scenes:** the hero map of the island, "data" (a surveyor, houses, map pins and a board), "service" (people digging and roofing), and the bridge in three colour variants.

## The style

| Element | How it's drawn |
|---|---|
| **Ground** | Rolling dunes in three or four bands, back to front: `#ffdd80`, `#eabc2d`, `#daa22d`, then a flat ground strip `#c49132`. Cliffs and earth in browns `#634318`, `#9d5e00`. |
| **Sky** | White, with soft cream clouds `#ffe6c1` and `#ffeed4`. Clouds are flat blobs with a flat base, never outlined. |
| **The sun** | A white circle with a thin black outline, half sunk into the dunes. It echoes the bridge's arch and appears in almost every scene. |
| **Buildings** | White walls, thin black outline (about 1.5 px at 640 wide), dark blue roof `#0041a1`, windows and doors in `#6390ff` and `#3d80ff`. |
| **People** | Tall and slim, small heads, **no faces**. Flat skin tones across a range of browns (`#3d2301`, `#603d0a`, `#845c1e`, `#c18e32`). Black hair as one shape. Plain clothes in a single flat colour each. Always doing something: surveying, digging, roofing, walking across the bridge. |
| **Map pins** | A teardrop with a white circle and a black icon: water, health cross, recycling, information. Pins are joined to what they describe by a thin black line. |
| **Plants** | Palms with black fronds and a white, outlined trunk. Cropped at the frame edge, never centred. |
| **Line** | Mostly no outlines: shapes meet edge to edge. Black outlines only on white things (walls, the sun, trunks), so they don't disappear against the white sky. |
| **Composition** | Wide (16:9 or a little wider), a straight cut along the bottom, the horizon about two-thirds down, the main figure off centre. |

## Drawing new ones for Manage

1. **Draw the work, not the data.** A phone, a house, a pin, people surveying or syncing. Never a chart, a dashboard, a real place or a real person. A figure must never look like someone in the records.
2. **Use the palette above and nothing else.** Puente blue `#1b5fdb` is for actions, so the website's illustration blues (`#3d80ff`, `#6390ff`, `#0041a1`) stay inside the artwork and never touch a button.
3. **Write SVG by hand or export it clean,** with a `viewBox`, no embedded bitmaps and no fonts. Keep each file under 10 KB: the door is often reached on a slow connection. Keep shapes as separate, named groups (house, surveyor, palm) so a figure can be re-posed later, the way the website's figures are.
4. **Ship static.** No Lottie in Manage. If the landing page ever animates a scene, it plays once, and never under reduced motion.
5. **Mark them as decoration in the product.** On a page the image gets `alt=""`, because the sentence next to it says what matters. The `<title>` inside the SVG is for whoever opens the file.
6. **Put them on white or `#f7f7f7`, inside the yellow door.** The dunes are yellow, so a scene placed straight on brand yellow `#ffe680` disappears. On the sign-in screen the scene sits in its own white frame inside the yellow column.
7. **One per screen,** at most. At the desk, none.

## What exists

| File | For | Notes |
|---|---|---|
| [door-sign-in.svg](illustrations/door-sign-in.svg) | Sign-in column, landing hero | A surveyor records a visit on a phone; a pin with a check floats above the house. First round, 4 KB |
| [empty-no-records.svg](illustrations/empty-no-records.svg) | Empty record tables, a new organization's dashboard | A house with an empty, dashed pin above it. First round, 1 KB |

## Still to draw

- **404:** the bridge with one pier missing, or a pin with a question mark.
- **Onboarding, three steps:** build a form, collect it on a phone, check it here (the "one workflow, three people" story).
- **Email header:** a narrow strip of dunes and sun, no figures, so it survives image blocking and dark-mode email clients.
- **Offline or sync failed:** a phone on the dunes with a cloud between it and the house.

Before any of these ship: proof them at phone width, in dark mode (the white frame stays white), and check that every figure is generic.
