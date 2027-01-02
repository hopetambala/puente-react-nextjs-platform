/**
 * Dates and money in the interface's language, not the browser's.
 *
 * Design review X18: four tables called toLocaleDateString() and billing used
 * Intl.NumberFormat(undefined), so a Spanish interface on an English browser
 * showed US month/day dates. Pass the interface's routing locale (eng/spa/hat,
 * `i18n.language` or `router.locale`); it is mapped to BCP 47 the same way
 * <html lang> is.
 */
import { toBcp47 } from './languages';

const EMPTY = '—';

const toDate = (value) => {
  if (value === null || value === undefined || value === '') return null;
  const d = value instanceof Date ? value : new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
};

// When the runtime has no data for a language, the conventions its readers
// already use: Haiti formats dates and numbers as in French (day first), which
// is closer than English for Creole readers.
const FALLBACKS = { ht: 'fr-HT' };

const bcp47 = (locale) => {
  const tag = toBcp47(locale);
  try {
    if (Intl.DateTimeFormat.supportedLocalesOf([tag]).length) return tag;
    if (FALLBACKS[tag] && Intl.DateTimeFormat.supportedLocalesOf([FALLBACKS[tag]]).length) return FALLBACKS[tag];
  } catch {
    // An invalid tag: fall through to English.
  }
  return 'en';
};

/** A calendar date ("9/11/2026" in Spanish, "11/9/2026" in English). */
export function formatDate(value, locale) {
  const d = toDate(value);
  return d ? d.toLocaleDateString(bcp47(locale)) : EMPTY;
}

/** A date with its time. */
export function formatDateTime(value, locale) {
  const d = toDate(value);
  return d ? d.toLocaleString(bcp47(locale)) : EMPTY;
}

// Times on the dashboard are on the clocks of the people who do the work. The
// Dominican Republic keeps UTC-4 all year; the server counts months the same way.
const DR_TIME_ZONE = 'America/Santo_Domingo';

// Few runtimes carry Creole month names, and the French fallback is the wrong
// language once a month is spelled out.
const CREOLE_MONTHS = {
  long: ['janvye', 'fevriye', 'mas', 'avril', 'me', 'jen', 'jiyè', 'out', 'septanm', 'oktòb', 'novanm', 'desanm'],
  short: ['jan', 'fev', 'mas', 'avr', 'me', 'jen', 'jiy', 'out', 'sep', 'okt', 'nov', 'des'],
};

const formatWithMonth = (d, locale, options) => {
  const parts = new Intl.DateTimeFormat(bcp47(locale), options).formatToParts(d);
  if (toBcp47(locale) !== 'ht') return parts.map((part) => part.value).join('');
  const month = Number(new Intl.DateTimeFormat('en', { month: 'numeric', timeZone: options.timeZone }).format(d)) - 1;
  return parts
    .map((part) => (part.type === 'month' ? CREOLE_MONTHS[options.month][month] : part.value))
    .join('');
};

// "Oct 28" means the last one. Further back than this it needs its year.
const YEAR_NEEDED_AFTER_MS = 300 * 24 * 3600 * 1000;

const syncDayOptions = (d, now) => ({
  day: 'numeric',
  month: 'short',
  timeZone: DR_TIME_ZONE,
  ...(now - d > YEAR_NEEDED_AFTER_MS ? { year: 'numeric' } : {}),
});

/** The day a record arrived, in Dominican Republic time ("Dec 31"). */
export function formatSyncDay(value, locale, now = new Date()) {
  const d = toDate(value);
  return d ? formatWithMonth(d, locale, syncDayOptions(d, now)) : EMPTY;
}

/** The day and time a record arrived, in Dominican Republic time. */
export function formatSyncTime(value, locale, now = new Date()) {
  const d = toDate(value);
  return d
    ? formatWithMonth(d, locale, { ...syncDayOptions(d, now), hour: 'numeric', minute: '2-digit' })
    : EMPTY;
}

/** A `YYYY-MM` month as its name ("Dec"), or in full ("December 2026"). */
export function formatMonth(month, locale, { isLong = false } = {}) {
  const d = toDate(`${month}-15T12:00:00Z`);
  if (!d) return EMPTY;
  return formatWithMonth(d, locale, isLong
    ? { month: 'long', year: 'numeric', timeZone: 'UTC' }
    : { month: 'short', timeZone: 'UTC' });
}

/** Stripe integer minor units as money in `currency` (default USD). */
export function formatMoney(minorUnits, currency, locale) {
  return new Intl.NumberFormat(bcp47(locale), {
    style: 'currency', currency: (currency || 'usd').toUpperCase(),
  }).format((minorUnits || 0) / 100);
}

