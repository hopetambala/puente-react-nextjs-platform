/**
 * Resolving an organization reference to a canonical `Organization`.
 *
 * See docs/billing-and-invoicing.md §3.
 */

/**
 * Folds an organization string to its comparison form: accent-, case- and
 * whitespace-insensitive. Non-strings become `null`, so an absent organization
 * can never collide with an empty-string alias.
 *
 * Accents are folded because organization names here are frequently Spanish and
 * are typed both ways. The 2026-08-28 production audit found 524 records under
 * 'Asociacion para el impacto de desarrollo comunitario' and 31 under
 * 'Asociación…' — one character splitting 555 records across what would
 * otherwise be two organizations.
 *
 * It also keeps us consistent with the export pipeline, which already strips
 * accents before writing CSV headers (`replace_spanish_characters` in
 * puente-flask-rest-aggregator: á→a, é→e, í→i, ó→o, ú→u, ñ→n, ü→u). A resolver
 * that did not fold them would disagree with the exporter about which records
 * belong to whom.
 *
 * NFD decomposition plus `\p{M}` covers those and every other diacritic,
 * rather than a hand-maintained character map that silently misses whatever was
 * not listed. `\p{M}` rather than the U+0300–U+036F range because that block is
 * only one of several — a mark from Combining Diacritical Marks Extended
 * (U+1AB0+) survived the range check and still blocked a match.
 *
 * Exported because three callers must agree on what "the same organization
 * name" means: this resolver, the admin surface checking a new alias for a
 * collision before saving, and the §6 backfill. If any of them normalized
 * differently they would disagree about which records belong to whom.
 */
export function normalizeOrganizationName(value) {
  if (typeof value !== 'string') return null;
  return value
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .trim()
    .toLowerCase();
}

/**
 * Resolves an organization reference to a canonical `Organization`.
 *
 * Takes `{ pointer, name }` explicitly rather than reading a record, because
 * `organization` is a POINTER on record classes but a STRING on `_User` —
 * sniffing the shape would silently mis-read one of them.
 *
 * The pointer is canonical when present. The name is the organization string as
 * collected in the field, matched case-insensitively through `aliases` — which
 * is the fix for the live bug in §2, where a user whose organization is
 * "puente" matches no records saying "Puente" and sees an empty app with no
 * error.
 *
 * Returns `{ status: 'resolved', organization }` or `{ status: 'unresolved',
 * value }`. Never falls back to a "closest" organization: an unresolved record
 * is recoverable, a misattributed one is not.
 *
 * @throws {Error} when two organizations claim the same alias. Callers on a
 *   write path must catch this: a collision is an ops problem and must never
 *   reject work collected in the field.
 */
export function resolveOrganization({ pointer, name } = {}, organizations = []) {
  // A raw Parse pointer carries `objectId`; a hydrated Parse.Object carries
  // `id`. Reading only one silently ignores the other and falls through to
  // string matching, which is the silent mis-resolution this module exists to
  // prevent — so accept both.
  const pointerId = pointer && (pointer.objectId || pointer.id);
  if (pointerId) {
    const byPointer = organizations.find((o) => o.objectId === pointerId);
    if (byPointer) return { status: 'resolved', organization: byPointer };
  }

  const wanted = normalizeOrganizationName(name);
  // The canonical name is ALWAYS an implicit alias. `aliases` defaults to [] at
  // creation and the registration picker offers an organization's `name`, so
  // matching aliases alone lets an organization sit in the dropdown and still
  // resolve as unknown. Kept identical to the server resolver in
  // puente-node-cloudcode/cloud/src/services/organization/organization.js — if
  // the two diverge, the two systems disagree about who owns a record.
  const matches = wanted === null ? [] : organizations.filter(
    (o) => [o.name, ...(o.aliases || [])]
      .some((candidate) => normalizeOrganizationName(candidate) === wanted),
  );

  // Two organizations claiming one alias misroutes records AND money, and a
  // wrong pointer is indistinguishable from a right one. Refuse rather than
  // pick. See docs/billing-and-invoicing.md §13 assumption 7.
  if (matches.length > 1) {
    const claimants = matches.map((o) => o.shortCode).join(', ');
    throw new Error(
      `Ambiguous organization alias "${name}": claimed by ${claimants}. `
      + 'Aliases must be unique across organizations.',
    );
  }

  if (matches.length === 1) return { status: 'resolved', organization: matches[0] };

  return { status: 'unresolved', value: name ?? null };
}

/**
 * Organizations that must never be offered in a user-facing picker.
 *
 * `internal-test` is the home for the junk values the 2026-08-28 alias audit
 * found (`testORG`, `Xyz`, Faker company names), so they resolve and never bill.
 * It is bookkeeping, not somewhere a real person signs up.
 */
const NON_SELECTABLE_SHORT_CODES = new Set(['internal-test']);

/**
 * Whether a stored organization string is a name a person could have meant.
 *
 * Rejects blank values and a stringified object ("[object Object]"), which is
 * what `String(option)` produced when a signup sent the picker's whole option
 * instead of its name. One such Organization row exists, and an account filed
 * under it belongs to no real organization.
 */
export function isRealOrganizationName(name) {
  if (typeof name !== 'string' || name.trim() === '') return false;
  return !/^\[object [A-Za-z]+\]$/.test(name.trim());
}

/**
 * Maps `Organization` records to the shape the picker expects, sorted by name.
 *
 * Sorting uses the same folding as `normalizeOrganizationName` so that
 * "Asociación" files under A rather than after Z — these names are frequently
 * Spanish, and a picker that buries the accented ones is a picker people scroll
 * past.
 *
 * Inactive organizations are omitted: a retired partner must not be offerable
 * to a new account. So are rows without a real name (see isRealOrganizationName),
 * which would otherwise sort to the top, or break the sort.
 */
/**
 * A name someone could recognise and join. Signup once stored
 * String(react-select option) as an organization, so "[object Object]" exists
 * as data and showed at the top of the registration picker.
 */
function isUsableOrganizationName(name) {
  return typeof name === 'string' && name.trim() !== '' && name !== '[object Object]';
}

export function toOrganizationOptions(records = []) {
  return (records || [])
    .filter((r) => r.get('active') !== false)
    .filter((r) => isUsableOrganizationName(r.get('name')))
    .filter((r) => !NON_SELECTABLE_SHORT_CODES.has(r.get('shortCode')))
    .filter((r) => isRealOrganizationName(r.get('name')))
    .map((r) => ({ id: r.id, label: r.get('name'), shortCode: r.get('shortCode') }))
    .sort((a, b) => normalizeOrganizationName(a.label)
      .localeCompare(normalizeOrganizationName(b.label)));
}

/**
 * Upper bound on the organization fetch. Organizations are created by hand by
 * Puente staff, so this is a guard against an unbounded query rather than a page
 * size. If it is ever reached the picker is showing an incomplete list, so the
 * caller is told the load is unreliable rather than left to assume it is
 * complete.
 *
 * The population is dozens, not thousands (37 on 2026-08-28, counted against
 * production), and it grows only when staff add a partner. That order of
 * magnitude is what makes 500 a safe guard; the exact figure is deliberately not
 * pinned here, because a census in a comment rots silently and then reads as
 * fact. If it is ever reached the picker is showing an incomplete list, so
 * the caller is told the load is unreliable rather than left to assume it is
 * complete.
 */
export const ORGANIZATION_FETCH_LIMIT = 500;

/**
 * Loads the organizations offerable at registration.
 *
 * Returns `{ options, unavailable }`. The flag matters more than it looks: an
 * empty dropdown because nothing loaded and an empty dropdown because no
 * organizations exist are indistinguishable to the person looking at it, and the
 * first must never present as the second. Same rule the dashboard applies to a
 * check that could not run.
 *
 * Runs before anyone is signed in, so it relies on the public read ACL the
 * Organization records carry.
 */
export async function loadOrganizations(Parse) {
  try {
    const query = new Parse.Query('Organization');
    query.select('name', 'shortCode', 'active');
    query.limit(ORGANIZATION_FETCH_LIMIT);
    const records = await query.find();

    return {
      options: toOrganizationOptions(records),
      unavailable: false,
      truncated: records.length === ORGANIZATION_FETCH_LIMIT,
    };
  } catch (error) {
    return { options: [], unavailable: true, truncated: false };
  }
}

/**
 * The canonical organization name STRING from whatever a picker submitted:
 * the native FormSelect submits the name itself, and the react-select it
 * replaced handed over the whole OPTION OBJECT (`{ label, value }`); both are
 * accepted. Everything downstream wants the string:
 *
 *   - cloudcode's `signup` does `user.set('organization', String(organization))`,
 *     so an object is stored as the literal "[object Object]";
 *   - Collect renders `_User.organization` straight into JSX and matches records
 *     with an exact `equalTo` against `surveyingOrganization`;
 *   - `_User.organization` is declared `String` in both repos' schema.json.
 *
 * The option's `label` is the Organization's canonical `name` (see
 * toOrganizationOptions), which is the value records carry — so it is what makes
 * an account match its organization's existing data.
 *
 * The objectId is still on the option as `value`, for whenever _User gains a
 * real pointer. Storing the name today is not a decision against that.
 */
export function selectedOrganizationName(selection) {
  if (selection && typeof selection.label === 'string') return selection.label;
  return selection;
}

/**
 * Every `surveyingOrganization` string that belongs to one organization.
 *
 * Records carry the string that was COLLECTED, and one organization's records
 * are spread across several of them. Measured in production 2026-08-29:
 * DR Missions has 11 rows under "DR Missions" and 611 under "DRMT"; Rayjon has
 * 185 under "Rayjon" and 1196 under "Rayjon Eye Clinic". A query that filters on
 * a single string therefore shows those users 1% and 13% of their own
 * organization's data — with no error and no way to tell.
 *
 * Use with `containedIn`, never `equalTo`.
 *
 * Falls back to `[name]` whenever the organization cannot be identified — an
 * unrecognised organization (123 of 792 accounts) must still see its own
 * records, and an empty set would blank the app instead.
 */
export function organizationMatchValues(name, organizations = []) {
  // A blank organization resolves to NOTHING, deliberately. The internal-test
  // bucket carries an empty string among its aliases in production, and
  // normalizeOrganizationName('') returns '' rather than null — so a blank
  // account would otherwise fold to '' and match it, handing the 11 accounts
  // whose organization is blank the records of a bucket that is not theirs.
  // Blank is a data-quality problem to surface, never a tenancy to infer.
  if (!normalizeOrganizationName(name)) return [name];

  let resolved;
  try {
    resolved = resolveOrganization({ name }, organizations);
  } catch (error) {
    // Ambiguous alias. An ops problem; it must not blank a dashboard meanwhile.
    return [name];
  }
  if (resolved.status !== 'resolved') return [name];

  const org = resolved.organization;
  return Array.from(new Set([org.name, ...(org.aliases || [])].filter(Boolean)));
}

/**
 * An organization's identity for a viewer: every string its records may carry,
 * plus the `shortCode` the CSV exporter needs.
 *
 * One read serves both. The exporter keys on shortCode because organization
 * names contain commas ("Beahan, Cole and Wolf" is a real alias), so they
 * cannot be passed as a delimited path segment.
 */
export async function loadOrganizationIdentity(Parse, organization, { strict = false } = {}) {
  try {
    if (strict && !normalizeOrganizationName(organization)) {
      throw new Error('An organization is required for export.');
    }
    const query = new Parse.Query('Organization');
    query.select('name', 'shortCode', 'aliases', 'active');
    query.limit(ORGANIZATION_FETCH_LIMIT);
    const records = await query.find();
    const organizations = records.map((r) => ({
      objectId: r.id,
      name: r.get('name'),
      shortCode: r.get('shortCode'),
      aliases: r.get('aliases') || [],
    }));

    const resolved = resolveOrganization({ name: organization }, organizations);
    const shortCode = resolved.organization?.shortCode || null;
    if (strict && resolved.status === 'resolved' && !shortCode) {
      throw new Error('The organization has no short code.');
    }

    return {
      values: organizationMatchValues(organization, organizations),
      shortCode,
    };
  } catch (error) {
    if (strict) throw error;
    return { values: [organization], shortCode: null };
  }
}

/**
 * The set of `surveyingOrganization` values a viewer's records may carry.
 *
 * One extra read per page, deliberately: without it every org-scoped query
 * filters on a single string and silently hides the rest of that
 * organization's data. Falls back to `[organization]` on any failure, so a
 * flaky read narrows the view rather than blanking it.
 */
export async function loadOrganizationScope(Parse, organization) {
  const { values } = await loadOrganizationIdentity(Parse, organization);
  return values;
}
