# Puente Manage · Brand development brief

**The web half of Puente's field-data platform. Forms go out to phones. Records come back here to be checked, corrected and exported.**

The product is **Puente Manage**. Its phone companion is **Puente Collect**. Both belong to Puente Desarrollo Internacional, a nonprofit whose name means *bridge* in Spanish. Hope fixed these on December 9, 2026: the name, Puente blue, partner organizations as the first audience, dlite as the token source (the tokens bend to the direction, not the other way round), and staying close to the org's own brand at [puente-dr.org](https://www.puente-dr.org/). In a follow-up the same day: primary buttons stay blue, and new illustrations are drawn in the website's style. The rest of this brief is a proposal for review.

This brief is the starting point for rebuilding Manage. It sits on top of the [design direction](../docs/design-direction.md), which argues the product's thesis, and of the November 2026 design review and accessibility overhaul, which measured where the product is today. See [sources](references/sources.md).

## The product

Manage is where a coordinator answers one question: *can I trust what came back from the field?* Field teams collect household surveys offline in Collect, often in places with no signal. Records sync hours or days later. Manage shows what arrived, what is missing, what looks duplicated, and lets someone fix the specific wrong row before the data goes to a funder or a clinic.

It is a records instrument, not an analytics product. People work *in* it for hours. The row is the atom; the chart is not.

The identity should feel like Puente's own tool, not a template that Puente rented. Where you arrive, it should feel like puente-dr.org: sunny, direct, unmistakably Puente. Where you work, it should feel like a well-kept ledger in a clinic office: calm, exact, never cold.

## Who it is for

**Partner organizations first** (Hope, December 9). These are community health and development organizations that run their programs on Puente's platform: their coordinators, data stewards and program managers. They didn't build Manage. They chose it, or a funder chose it for them. They judge it on two things: *is our data safe and correct*, and *can our team actually use this*.

Then, in order:

1. **Puente's own team in the Dominican Republic.** Daily, expert users. Many read Spanish first. They also support the partners.
2. **Field surveyors and promotoras.** They work in Collect, not Manage. Manage names them in empty states ("Records appear here when field staff sync from the mobile app") and never talks down to them.
3. **Funders and partners who receive exports and visit the landing page.** They judge honesty. A number without a source ends the conversation.
4. **Puente staff who run billing and organization admin.** A few people, a few times a year.

Languages: English, Spanish and Haitian Creole, all first-class. Spanish is the language most of the field operation reads. Creole strings are Claude-authored and still need native review before they reach Haitian staff.

## Name and positioning

Use **Puente Manage** at first contact and in titles. "Manage" alone is fine inside the app once the context is set. Never translate the product names: *Puente Manage* and *Puente Collect* stay as they are in Spanish and Creole, because they are names, not descriptions.

The positioning frame, for confirmation:

- **For** community health and development organizations running household surveys with local field teams,
- **who need** to collect offline and trust what came back enough to act on it and report it,
- **Puente Manage is** the web half of Puente's platform, where forms are built and records are reviewed, corrected and exported,
- **unlike** paper forms plus the private spreadsheet a coordinator keeps because they can't tell whether the system is current,
- **it shows** every record with where it came from: when it was collected, when it arrived, what is missing, what was changed.

The real competitor is that shadow spreadsheet, not another survey tool. Position against *uncertainty about your own data*, never against a named peer.

The recommended line for outward surfaces is **Know what came back from the field.** It names the job Manage does that Collect doesn't. The landing page keeps **Less software. More fieldwork.** as its closing line. Alternatives are in [marketing ideas](marketing-ideas.md). Lines like these live on the landing page and puente-dr.org only. The app never sells.

## Voice

**A careful colleague at the next desk.** Say what is known, say what isn't, say what to do, then stop. The model already exists in the product: the dashboard's "estimated", "Blocks exports / Needs repair / Fixable" and "Nothing found, but not everything could be checked". The full guide, with the Yes/No table and the glossary in three languages, is in [voice](voice.md).

- Spanish uses **usted** (Hope, December 9). Today's catalog mixes tú and usted, mostly tú, so this is a rewrite, not a tidy-up.
- No idiom, no wordplay, no bridge puns. The name makes the bridge point once; the copy never makes it again.
- No sector jargon: not "empowering", not "last mile", not "beneficiaries", not "impact" as decoration.

## Visual direction

Start from what Puente already owns, not from what the sector does. **Yellow at the door, paper at the desk.**

- **Puente's brand is yellow and black.** puente-dr.org leads with sunny yellow `#ffe680`, a black bridge logo, bold black capitals and flat illustrations with yellow-ochre fills. Blue is only a supporting band there. Manage has worn none of it.
- **The door wears the brand.** Sign-in, the landing page, emails, empty states and the mark in the shell's corner: yellow fields, the black bridge, a capital heading, an illustration.
- **The desk is paper.** Dashboard, records, curation, the inspector, the form builder: white and light grey, black text, colour only on a record's state, always with a word.
- **Puente blue is for acting.** Buttons, links, the current nav item and the focus ring, on both sides. It does a job; it doesn't carry the identity.
- **The mark is the bridge,** in black, the way the org prints it. At small sizes, the arch alone; as the app icon, a black arch on a yellow square.
- **Type built for reading under bad conditions.** The proposal is Atkinson Hyperlegible Next with its companion Mono, both OFL. Plus Jakarta Sans, today's face, is the fallback. See [the font shortlist](references/free-font-shortlist.md).
- **The signature is the provenance strip**, from the design direction: one line, always the same order, *Collected 12 Aug · Synced 15 Aug · account · community · Key fields 7/8 · edited*.

The neighbourhood is crowded with blue. Five of six peer tools lead with it, and DHIS2's blue is nearly Puente's hue. Nobody uses yellow or black ([peer check](references/peer-tools.md)). So Puente is recognized by its yellow, its black bridge, the strip and the voice. Blue does the work of action.

## Applications

Develop the identity first on the surfaces a partner organization meets in its first week:

1. The **sign-in screen**, and the verify and reset emails. This is first contact, often on a phone, and the clearest door: yellow column, black bridge, one illustration.
2. The **app shell corner**: the black arch on yellow, the product name, the organization name.
3. **Empty states**: the door inside the app, where an illustration and a plain sentence explain where records come from.
4. The **dashboard's sync ribbon** and the **provenance strip** on every record.
5. The **export**: the file that leaves Manage and ends up in a report. Its file name is the only place Puente signs outside the app.
6. The **landing page** at `/`, which is Manage's front door and should feel like a page of puente-dr.org.

Later: the favicon and installed-app icon, Collect's app icon and splash (it needs a store release; Collect has no over-the-air updates), partner onboarding guides, and printed field materials.

## Creative handoff

This round covers: the brand vision (the system, the neighbourhood check, a ledger of what to keep, change and retire), the mark concepts, the colour and type proposals, and the voice guide. It does not cover finished artwork. The mark must be redrawn from Puente's master vector, not traced from the PNG in [references](references/), and the type choice needs a proof on real screens before tokens change.

## Before adopting a final identity

- Get the bridge logo's **master vector** from whoever holds it, and confirm Puente's terms for using it in a product. Ask whether there are rules already, such as clear space or a minimum size. Puente owns the website illustrations; Manage draws new ones in the same style rather than reusing them ([illustration](illustration.md)).
- **Proof the app icon** (black arch on a yellow square) at 16, 24, 32 and 48 px on a low-end Android phone and an old laptop screen.
- **Proof the type** in all three languages on the same devices, outdoors, before changing `font-heading`/`font-body` in dlite.
- **Get the usted rewrite and every new Creole string natively reviewed.** The review worksheet at `docs/i18n/review-worksheet.csv` has an empty `reviewed_by` column.
- **Verify every claim** the landing page makes about data ownership, privacy or security against the code before it ships. Nothing in this brief makes one.
- The licence is **Business Source License 1.1**: source-available, not open source, changing to Apache 2.0 on June 5, 2029. Say it that way everywhere.
