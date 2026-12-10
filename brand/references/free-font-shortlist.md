# Type references

**House rule: Puente Manage only uses free, open-source fonts** (OFL or Apache 2.0). That matters for a source-available product that partners may self-host, and it keeps the token package redistributable.

Requirements, in order: tabular figures (counts are compared down a column), full Spanish and Haitian Creole accents (á é í ó ú ñ ü ¿ ¡ è ò), legibility on low-end phones and in bright light, a matching mono for identifiers, and no collision with the sector's faces.

Checked on December 9, 2026 from each font's Google Fonts metadata and the font files in [github.com/google/fonts](https://github.com/google/fonts) (feature list, character map, digit widths). Nothing measured these fonts in glare; that part is the proof's job.

| Face | License | Designer, year | Variable | Tabular figures | Accents | Matching mono | Stated purpose | Call |
|---|---|---|---|---|---|---|---|---|
| **Atkinson Hyperlegible Next** | OFL 1.1 | Braille Institute with Applied Design Works and Letters From Sweden, 2024 | 200–800 | Yes (`tnum`) | All present | **Atkinson Hyperlegible Mono**, OFL, 200–800 | Legibility for readers with low vision | **Proposed** |
| Plus Jakarta Sans | OFL 1.1 | Tokotype (Gumpita Rahayu), 2020 | 200–800 | Yes (`tnum`, since v2.600) | All present | None | Jakarta's city identity | Fallback; today's face |
| IBM Plex Sans | OFL 1.1 | IBM with Bold Monday | weight 100–700, width 75–100 | Digits are equal-width by default | All present | IBM Plex Mono | User interfaces | Runner-up |
| Inter | OFL 1.1 | Rasmus Andersson | 100–900, optical size | Yes (`tnum`) | All present | None | Detailed user interfaces | Out: Kobo and DHIS2 use it |
| Public Sans | OFL 1.1 plus USWDS terms | USWDS, from Libre Franklin | 100–900 | Yes (`tnum`) | All present | None | Neutral government UI | Out: the repo says it is no longer maintained |
| Source Code Pro | OFL 1.1 | Paul D. Hunt, Adobe, 2012 | 200–900 | Monospaced | All present | — | Code | dlite's mono today; replaced by Atkinson Mono if the proof holds |
| Source Serif 4 | OFL 1.1 | Adobe | — | not checked | not checked | — | Text | dlite's body face; retires from Manage |

Sources: [Atkinson Hyperlegible Next](https://github.com/googlefonts/atkinson-hyperlegible-next) and [Braille Institute](https://www.brailleinstitute.org/freefont/), [Plus Jakarta Sans](https://github.com/googlefonts/PlusJakartaSans), [IBM Plex](https://github.com/IBM/plex), [Inter](https://rsms.me/inter/), [Public Sans](https://github.com/uswds/public-sans), [Source Code Pro](https://github.com/adobe-fonts/source-code-pro).

**Licence note.** The Braille Institute's own page describes Atkinson Hyperlegible Next under an end-user licence, while its GitHub repository and Google Fonts say OFL 1.1. Use the Google Fonts files, which are OFL, and keep their `OFL.txt` next to any copy shipped in dlite.

## Why Atkinson

It's the only pairing that meets all five requirements, and it is the only one designed for legibility rather than for a brand or a city. The Braille Institute's stated aim for the Atkinson family is to keep easily confused characters apart, such as capital I, lowercase l and the digit 1 (check this in the proof rather than taking it on trust). That matters in a product full of IDs, cédulas and phone numbers that people read off a screen and type somewhere else. It also stays clear of every face the peer tools use.

What it costs: it is less polished as display type than Plus Jakarta Sans, and the product will look less "designed". For a records instrument, that is the right trade. The proof decides.
