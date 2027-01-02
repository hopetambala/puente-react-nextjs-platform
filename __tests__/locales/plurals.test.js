/**
 * Counted strings must agree with their count in every shipped language.
 *
 * The catalogs once had no `_one` forms, so the dashboard said "1 records" and
 * "1 more communities". This runs the real catalogs through real i18next, with the app's
 * three-letter locale codes, so it also proves `eng`/`spa`/`hat` resolve to
 * plural rules that have a "one" category.
 */
const fs = require('fs');
const path = require('path');
const i18next = require('i18next');

const LOCALES = ['eng', 'spa', 'hat'];
const load = (lng) => JSON.parse(
  fs.readFileSync(path.join(__dirname, '..', '..', 'public', 'locales', lng, 'common.json'), 'utf8'),
);

let i18n;
beforeAll(async () => {
  i18n = i18next.createInstance();
  await i18n.init({
    lng: 'eng',
    fallbackLng: false,
    resources: Object.fromEntries(LOCALES.map((l) => [l, { common: load(l) }])),
    defaultNS: 'common',
    interpolation: { escapeValue: false },
  });
});

const t = (lng, key, count) => i18n.getFixedT(lng)(key, { count });

describe('counted strings', () => {
  it.each([
    ['eng', 'dashboard_fix_no_community', '1 person has no community', '3 people have no community'],
    ['eng', 'dashboard_more_communities', '1 more community', '3 more communities'],
    ['eng', 'dashboard_more_forms', 'Show 1 more form', 'Show 3 more forms'],
    ['spa', 'dashboard_fix_unresolved_parent', '1 persona no está vinculada a su hogar', '3 personas no están vinculadas a su hogar'],
    ['spa', 'dashboard_more_communities', '1 comunidad más', '3 comunidades más'],
    ['hat', 'dashboard_fix_unresolved_parent', '1 moun pa konekte ak kay li', '3 moun pa konekte ak kay yo'],
  ])('%s %s is singular for 1 and plural otherwise', (lng, key, one, other) => {
    expect(t(lng, key, 1)).toBe(one);
    expect(t(lng, key, 3)).toBe(other);
  });

  it('gives every _one key a plural partner (the base key or _other) in every locale', () => {
    const orphans = [];
    LOCALES.forEach((lng) => {
      const catalog = load(lng);
      Object.keys(catalog).filter((k) => k.endsWith('_one')).forEach((k) => {
        const base = k.slice(0, -'_one'.length);
        if (!(base in catalog) && !(`${base}_other` in catalog)) orphans.push(`${lng}:${k}`);
      });
    });
    expect(orphans).toEqual([]);
  });
});
