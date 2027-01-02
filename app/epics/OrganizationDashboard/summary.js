/**
 * The dashboard's arithmetic, free of React: the server's answer in, the
 * figures and rows the page shows out.
 *
 * Throughout, null is "could not be read" and is never turned into 0.
 */

const CURATION = '/data/data-curation';

/**
 * The record types, in the order the chart's breakdown lists them. `source` is
 * the name data curation knows the type by. Two have none: curation cannot
 * open assets, and forms are opened one form at a time.
 */
export const RECORD_TYPES = [
  { className: 'SurveyData', labelKey: 'data_curation_source_survey_data', source: 'survey-data' },
  { className: 'FormResults', labelKey: 'data_curation_source_group_custom', source: null },
  { className: 'Vitals', labelKey: 'data_curation_source_vitals', source: 'vitals' },
  { className: 'EvaluationMedical', labelKey: 'data_curation_source_eval_medical', source: 'eval-medical' },
  { className: 'HistoryEnvironmentalHealth', labelKey: 'data_curation_source_env_health', source: 'env-health' },
  { className: 'Assets', labelKey: 'form_creator_form_type_assets', source: null },
];

/** One set of figures for the whole organization, across every record type. */
export function summarizeActivity(types) {
  const all = Object.values(types);
  const read = all.filter(Boolean);
  const sum = (key) => read.reduce((total, type) => total + type[key], 0);
  return {
    total: sum('total'),
    last30Days: sum('last30Days'),
    previous30Days: sum('previous30Days'),
    lastSyncedAt: read.map((type) => type.lastSyncedAt).filter(Boolean).sort().pop() || null,
    isPartial: read.length < all.length,
    isUnreadable: read.length === 0,
  };
}

/** Each month with its total across record types. */
export function monthTotals(months) {
  return months.map(({ month, counts }) => ({
    month,
    counts,
    total: Object.values(counts).reduce((total, count) => total + (count || 0), 0),
  }));
}

/** The record types this organization has at least one record of. */
export function typesWithRecords(types) {
  return RECORD_TYPES.filter(({ className }) => types[className]?.total > 0);
}

/**
 * The chart's axis: a round top at or above the busiest month, and the
 * gridlines to label. The middle line is half the top, so the tops are ones
 * whose half is a whole number of records too (1 has no half, 3 and 30 differ).
 */
export function chartScale(busiest) {
  const power = 10 ** Math.floor(Math.log10(Math.max(busiest, 1)));
  const steps = power === 1 ? [1, 2, 4, 6, 8, 10] : [1, 2, 3, 4, 6, 8, 10];
  const max = steps.map((step) => step * power).find((top) => top >= busiest);
  return { max, ticks: max === 1 ? [0, 1] : [0, max / 2, max] };
}

const byRecentActivity = (a, b) => (b.last30Days ?? -1) - (a.last30Days ?? -1)
  || (b.lastSyncedAt || '').localeCompare(a.lastSyncedAt || '');

/**
 * What the organization collects, busiest now first: each record type it has,
 * and each of its forms as a row of its own.
 */
export function buildRecordRows({ types, forms }) {
  const typeRows = RECORD_TYPES
    .filter(({ className }) => className in types)
    // Forms have their own rows. Only when those could not be read does the
    // type stand in for them.
    .filter(({ className }) => className !== 'FormResults' || !forms)
    .filter(({ className }) => types[className] === null || types[className].total > 0)
    .map(({ className, labelKey, source }) => ({
      id: className,
      labelKey,
      isForm: false,
      href: source && `${CURATION}?source=${source}`,
      ...(types[className] || { total: null, last30Days: null, lastSyncedAt: null }),
    }));
  const formRows = (forms || []).map(({ formId, name, ...figures }) => ({
    id: `form:${formId}`,
    name,
    isForm: true,
    href: `${CURATION}?source=form-results:${formId}`,
    ...figures,
  }));
  return [...typeRows, ...formRows].sort(byRecentActivity);
}

const FIXES = [
  { field: 'noCommunity', id: 'no-community', labelKey: 'dashboard_fix_no_community' },
  { field: 'unresolvedParent', id: 'unresolved-parent', labelKey: 'dashboard_fix_unresolved_parent' },
  { field: 'registeredTwice', id: 'registered-twice', labelKey: 'dashboard_fix_registered_twice' },
];

/**
 * The problems worth someone's time. A check that found nothing is left out; a
 * check that could not run stays, with a null count.
 */
export function buildFixes(fixes) {
  return FIXES
    .map(({ field, id, labelKey }) => ({
      id, labelKey, count: fixes[field] ?? null, href: `${CURATION}?signal=${id}`,
    }))
    .filter(({ count }) => count !== 0);
}
