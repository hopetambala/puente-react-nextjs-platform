# Voice

**A careful colleague at the next desk.** Someone who has worked with this data for years, talks to you as a peer, and tells you exactly what they know and don't. Not a vendor, not a fundraiser, not a cheerleader.

The pattern: **what happened → why, if it helps → what to do.** Then stop.

## Rules

1. **State the denominator and the time.** "2 of 2 records missing key fields", not "100% incomplete". "Synced 69d ago", not "Recently synced".
2. **Hedge exactly as much as the check does.** If the check is sampled, say "may" or "estimated". If it is exact, don't soften it. "1 form may have been renamed" is honest. "Some forms might possibly need a look" is not.
3. **Name the consequence, not the mechanism.** "This column will come out empty in the export" beats "formikKey drift detected".
4. **Errors say what to do next.** Every error ends with an action: try again, check the connection, write to info@puente-dr.org. Nothing was lost? Say so: "Nothing was changed."
5. **Buttons name the outcome.** "Delete form", "Keep A, delete B", "Save password". Never "OK", "Submit", "Success!".
6. **Destructive actions name the thing and what survives.** "Delete "Vitals 2026"? It will no longer appear in Form Manager or in Collect. Records already collected are kept."
7. **Good news is plain.** "Nothing needs attention." No confetti, no "Great job!".
8. **No exclamation marks, no emoji, no urgency, no all-caps warnings.**
9. **No sector jargon.** Not "empowering", "capacity building", "last mile", "beneficiaries", "impact" as decoration, "leveraging". Say what happens.
10. **No savior framing.** Field staff are the experts. The software is infrastructure.
11. **No idiom, no wordplay, no bridge puns.** The reader is often not reading in their first language and is making a decision about someone's household.
12. **The app never sells.** No pricing, upgrade prompts or marketing lines inside Manage. Those belong to puente-dr.org and the landing page.

## Writing in three languages

- **English is the source catalog, not the most important one.** Most of the field operation reads Spanish. Write English that translates cleanly: short sentences, one idea each, no phrasal-verb stacks.
- **Spanish uses usted** (Hope, December 9, 2026). Today's catalog is mostly tú: about 25 "tu", 15 "inténtalo"/"revisa"/"escribe" forms against a handful of usted forms. Rewrite them all in one pass, not string by string, so the register never mixes on one screen. Imperatives become *Revise*, *Inténtelo*, *Escriba*; possessives become *su*.
- **Collect today uses tú** (per the design review). Whether Collect follows needs a decision and a store release. Until then, the two apps will speak to the same person in two registers.
- **Haitian Creole has no direct tú/usted split in everyday use**; *ou* serves both. The native reviewer sets the register. Never write new Creole without native review; the current `hat` catalog is Claude-authored and marked pending review.
- **Plan for longer Spanish.** Layouts take a Spanish string about a third longer than the English, and wrap rather than truncate.
- **Never build a sentence from fragments.** Interpolate: `{{count}} records`, with plural keys, and `{{total, number}}` for locale-aware digits (43,979 in English, 43.979 in Spanish).
- **Dates follow the interface language**, day first in Spanish and Creole. Never the browser's locale.
- **Sentence case everywhere**, in all three languages. No Title Case Buttons.
- **Product names never translate:** Puente Manage, Puente Collect.

## Yes / No

| Ships | Blocks review | Why |
|---|---|---|
| 2 of 2 records missing key fields | 100% of records incomplete | Denominator, and "key fields" says what was checked |
| Nothing found, but not everything could be checked | All clear! | Honest about a partial check |
| Records appear here when field staff sync from the mobile app. | No data. | Explains where data comes from |
| That phone number or email and password don't match. Check both and try again. | Invalid username/password. | Says what to do; names the field the user sees |
| Can't reach Puente. Check your connection and try again. Nothing was changed. | XMLHttpRequest failed | Plain, and says nothing was lost |
| Form published. Surveyors will see it in Collect after their next sync. | Success! | Says what happens next and when |
| A repeat group can't contain another repeat group. Move this question outside the group before publishing. | ERROR! Your repeat group contains another repeat group, your form will break! | No shouting; gives the fix |
| Accounts that synced · sampled from the last 1,000 records | Active surveyors ● | Says "accounts" and "sampled"; no liveness dot |
| Keep A, delete B | Keep A, dismiss B | "Dismiss" hid a permanent delete |
| Know what came back from the field. *(landing only)* | Field-grade data collection, built for the last mile. | Specific job; no jargon |
| Less software. More fieldwork. *(landing only)* | Amazing company deserve amazing software | Could only be about field teams |
| Good morning. *(top bar, if anywhere)* | Good morning, Yolanda. Here's what's moving. | A greeting is not work; it costs a row on the busiest screen |
| Revise su conexión e inténtelo de nuevo. | Revisa tu conexión e inténtalo de nuevo. | usted, from December 9 |

## Glossary

Existing catalog terms are reused, not reinvented. Creole terms below are what the `hat` catalog uses today, pending native review.

| English | Spanish | Haitian Creole (pending review) | Rule |
|---|---|---|---|
| Record | Registro | Dosye | One synced submission. Never "form" for this |
| Form | Formulario | Fòm | The questions, not the answers |
| Organization | Organización | Òganizasyon | Never "Org" |
| Community | Comunidad | Kominote | |
| Household | Hogar | Kay | |
| Synced | Sincronizado | Senkronize | When Puente *received* it. Never "Created" or "Date" |
| Collected | Recolectado | (native reviewer) | When the fieldwork happened, where known |
| Export | Exportar | Ekspòte | Not "download" (*descarga*) |
| Sign in / Sign out | Iniciar sesión / Cerrar sesión | Konekte / Dekonekte | Not "Log in", "Login", "Log out" |
| Delete | Eliminar | Efase | Gone for good |
| Remove | Quitar | Retire | Taken out of a list; still exists. Form Creator uses *Eliminar* for this today: fix it |
| Needs attention | Requiere atención | Bezwen atansyon | |
| Blocks exports / Needs repair / Fixable | Bloquea las exportaciones / Necesita reparación / Corregible | Bloke ekspòtasyon yo / Bezwen reparasyon / Ka repare | Severity, always shown as words |
| Estimated | Estimado | Estime | Only when the check really is sampled |
| Field staff | Personal de campo | Anplwaye sou teren | Not "users", not "beneficiaries" |

## Naming surfaces

A page's name is the same in the nav, the page title, the breadcrumb and the browser tab. Name the job in the reader's words. Proposals for the first-click test with coordinators (design review R6):

| Today | Proposed EN | Proposed ES | Note |
|---|---|---|---|
| Dashboard | Dashboard | Panel | Keep |
| Form Manager | Forms | Formularios | The list of forms and their records |
| Form Creator | Form builder | Creador de formularios | |
| Data Curation | Data review | Revisión de datos | "Curación de datos" is an anglicism; DR coordinators pick |
| Form Marketplace | Form library | Biblioteca de formularios | Free templates; no market language |
| Account Settings | Account | Cuenta | |

Creole names come from the native reviewer, not from this table.
