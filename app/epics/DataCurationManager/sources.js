/**
 * The record types curation can open, and how a link names one.
 *
 * Value and catalog key only: the label is resolved where it is shown, so it
 * follows the reader's language rather than being frozen at import time. Each
 * value names the Parse class the source reads from: `survey-data` is
 * SurveyData, which holds people despite its name.
 */
export const FIXED_SOURCES = [
  { value: 'survey-data',  key: 'data_curation_source_survey_data' },
  { value: 'env-health',   key: 'data_curation_source_env_health' },
  { value: 'eval-medical', key: 'data_curation_source_eval_medical' },
  { value: 'vitals',       key: 'data_curation_source_vitals' },
];

/** The source a ?source= names, or people when it names none we know. */
export function sourceFromUrl(value) {
  const isKnown = FIXED_SOURCES.some((fixed) => fixed.value === value)
    || /^form-results:\w+$/.test(value || '');
  return isKnown ? value : 'survey-data';
}

/** The view a ?view= names, or the records. */
export function viewFromUrl(value) {
  return value === 'community-audit' ? value : 'records';
}
