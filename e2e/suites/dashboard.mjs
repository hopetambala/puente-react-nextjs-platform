/**
 * The dashboard, in a real browser: what it says for each kind of partner,
 * where its links land, and its chart by pointer and by keyboard. English and
 * Spanish, at desktop and phone widths.
 *
 *   E2E_BASE=http://localhost:3005 node e2e/suites/dashboard.mjs
 *
 * Runs in the synthetic world (e2e/lib/synthetic-world.mjs): never signs in,
 * never reaches Parse. The Cloud function's answer is swapped per scenario, so
 * a new organization, a partial read and a failure can all be seen. The same
 * page against staging's real function is `features`.
 */
import { readFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

import { reflow } from '../lib/a11y-checks.mjs';
import {
  BURSTS, NEW_ORGANIZATION, PARTLY_READ, STEADY,
} from '../lib/dashboard-answer.mjs';
import { openSession } from '../lib/harness.mjs';
import { installWorld } from '../lib/synthetic-world.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const LOCALES = (process.env.E2E_LOCALES ?? 'eng,spa').split(',').map((l) => l.trim()).filter(Boolean);
const INTL = { eng: 'en', spa: 'es' };
const exact = (text) => new RegExp(`^${text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`);

/** A minimal i18next over the real catalog: plurals and `{{n, number}}`. */
function translator(locale) {
  const catalog = JSON.parse(readFileSync(join(ROOT, 'public', 'locales', locale, 'common.json'), 'utf8'));
  return (key, vars = {}) => {
    const plural = `${key}_${vars.count === 1 ? 'one' : 'other'}`;
    const found = 'count' in vars && plural in catalog ? plural : key;
    if (!(found in catalog)) throw new Error(`No "${found}" in the ${locale} catalog`);
    return catalog[found].replace(/\{\{\s*(\w+)\s*(?:,\s*(\w+)\s*)?\}\}/g, (_, name, spec) => (
      spec === 'number' ? new Intl.NumberFormat(INTL[locale]).format(vars[name]) : String(vars[name])
    ));
  };
}

async function runLocale(locale) {
  const L = locale;
  const t = translator(locale);
  const world = { answer: STEADY, fails: false };
  const s = await openSession({
    suite: `dashboard-${locale}`,
    locale,
    beforePage: async (ctx) => {
      await installWorld(ctx);
      // Registered last, so it answers first.
      await ctx.route(/\/functions\/organizationDashboard/, (route) => (world.fails
        ? route.abort()
        : route.fulfill({
          status: 200, contentType: 'application/json', body: JSON.stringify({ result: world.answer }),
        })));
    },
  });
  const { page } = s;
  const text = async () => (await page.locator('main').innerText()).replace(/\s+/g, ' ');
  const loaded = { role: 'heading', name: exact(t('dashboard_types_title')) };
  const link = (name) => ({ role: 'link', name: exact(name) });

  // ── What it says ─────────────────────────────────────────────────────────
  console.log(`\n[${L}] what it says`);
  await s.go('/quick-start', loaded);
  const said = await text();
  await s.check(`${L}: leads with the last 30 days across every record type`,
    said.includes(t('dashboard_headline', { count: 106 })) && said.includes(t('dashboard_total', { count: 18500 })), said.slice(0, 160));
  await s.check(`${L}: the newest arrival is the vitals, in Dominican time`,
    /Dec 31.*9:44|31 dic.*21:44/.test(said), said.slice(0, 120));
  await s.check(`${L}: no raw placeholders or keys reached the page`,
    !/\{\{|\}\}|dashboard_/.test(said), 'checked {{n, number}} and key names');
  await s.shot('steady');

  // ── The chart ────────────────────────────────────────────────────────────
  console.log(`\n[${L}] the chart`);
  const october = page.getByTestId('chart-month-2026-10');
  await october.hover();
  const tip = page.getByTestId('chart-tooltip');
  const tipText = (await tip.innerText()).replace(/\s+/g, ' ');
  await s.check(`${L}: pointing at a month breaks it down by record type`,
    tipText.includes('191') && tipText.includes(t('data_curation_source_vitals')) && tipText.includes('118'), tipText);
  await page.keyboard.press('Escape');
  await s.check(`${L}: Escape closes the breakdown`, !(await tip.isVisible()));
  const summary = page.getByText(exact(t('dashboard_chart_table')));
  await summary.focus();
  await page.keyboard.press('Enter');
  const table = page.getByRole('table', { name: exact(t('dashboard_chart_caption')) });
  await table.waitFor({ state: 'visible' });
  await s.check(`${L}: the keyboard opens the same numbers as a table`,
    (await table.getByRole('row').count()) === 13, `${await table.getByRole('row').count()} rows`);

  // ── Forms ────────────────────────────────────────────────────────────────
  await s.click({ role: 'button', name: exact(t('dashboard_more_forms', { count: 2 })) },
    { text: exact(t('dashboard_form_row', { name: 'Pilot form (example)' })) }, 'show more forms');
  const focused = await page.evaluate(() => document.activeElement?.textContent);
  await s.check(`${L}: focus stays on the button after the forms open`,
    focused === t('dashboard_fewer_forms'), focused);

  // ── Where the links land ─────────────────────────────────────────────────
  console.log(`\n[${L}] where the links land`);
  const source = page.getByLabel(exact(t('data_curation_source_label')));
  const land = async (name, search) => {
    await s.go('/quick-start', loaded, `${name}: back to the dashboard`);
    await s.click(link(name), { label: exact(t('data_curation_source_label')) }, `open "${name}"`);
    return page.url().includes(`/data/data-curation?${search}`);
  };
  const picked = () => source.evaluate((select) => select.selectedOptions[0]?.textContent);

  const vitals = t('data_curation_source_vitals');
  await s.check(`${L}: a record type opens its own records`,
    await land(vitals, 'source=vitals') && (await picked()) === vitals, `${page.url()} · ${await picked()}`);
  const form = 'Household visit (example)';
  const opened = await land(t('dashboard_form_row', { name: form }), 'source=form-results:FSPs000001');
  await page.waitForFunction((name) => document.querySelector('#source-select')?.selectedOptions[0]?.textContent === name, form)
    .catch(() => {});
  await s.check(`${L}: a form opens its own records`, opened && (await picked()) === form, `${page.url()} · ${await picked()}`);

  for (const [name, signal] of [
    [t('dashboard_fix_no_community', { count: 46 }), 'no-community'],
    [t('dashboard_fix_unresolved_parent', { count: 12 }), 'unresolved-parent'],
    [t('dashboard_fix_registered_twice', { count: 18 }), 'registered-twice'],
  ]) {
    const arrived = await land(name, `signal=${signal}`);
    const notice = page.getByText(exact(t(`data_curation_filtered_${signal}`)));
    await notice.waitFor({ state: 'visible', timeout: 10000 }).catch(() => {});
    await s.check(`${L}: ${signal} opens a list that says it is filtered`, arrived && await notice.isVisible(), page.url());
  }
  await s.go('/quick-start', loaded);
  await s.click(link(t('dashboard_check_communities')), { role: 'button', name: exact(t('data_curation_tab_community_audit')) }, 'open the community check');
  await s.check(`${L}: the community link opens the community check`,
    (await page.getByRole('button', { name: exact(t('data_curation_tab_community_audit')) }).getAttribute('aria-pressed')) === 'true', page.url());

  // ── The other kinds of partner ───────────────────────────────────────────
  console.log(`\n[${L}] other partners`);
  world.answer = BURSTS;
  await s.go('/quick-start', loaded, 'a partner that works in bursts');
  const bursts = await text();
  await s.check(`${L}: a quiet month after a busy one is stated as a fall`,
    bursts.includes(t('dashboard_compare_fewer', { count: 1190 })), bursts.slice(0, 200));
  await s.check(`${L}: nothing to fix is said when every check ran`, bursts.includes(t('dashboard_fixes_none')));
  await s.shot('bursts');

  world.answer = NEW_ORGANIZATION;
  await s.go('/quick-start', { text: exact(t('dashboard_empty')) }, 'a new organization');
  await s.check(`${L}: a new organization is not told it has nothing to fix`, !(await text()).includes(t('dashboard_fixes_none')));
  await s.shot('new');

  world.answer = PARTLY_READ;
  await s.go('/quick-start', { role: 'alert' }, 'a partial read');
  const partial = await text();
  await s.check(`${L}: a partial read says so and never claims there is nothing to fix`,
    partial.includes(t('dashboard_partial')) && !partial.includes(t('dashboard_fixes_none'))
      && partial.includes(t('dashboard_fix_no_community_unknown')));
  await s.shot('partial');

  await s.withExpectedErrors(/ERR_FAILED|Failed to load resource|net::|XMLHttpRequest/i, async () => {
    world.fails = true;
    await s.go('/quick-start', { role: 'alert' }, 'a failed load');
    const failed = await text();
    await s.check(`${L}: a failed load is not an empty organization`,
      failed.includes(t('dashboard_load_failed')) && !failed.includes(t('dashboard_empty')), failed.slice(0, 160));
    await s.shot('failed');
    world.fails = false;
    world.answer = STEADY;
    await s.click({ role: 'button', name: exact(t('action_try_again')) }, loaded, 'Try again');
    await s.check(`${L}: Try again loads it`, !(await page.getByRole('alert').filter({ hasText: t('dashboard_load_failed') }).isVisible()));
  });

  // ── A phone ──────────────────────────────────────────────────────────────
  await s.setViewport(375);
  await s.go('/quick-start', loaded, 'at phone width');
  const overflowing = await reflow(page);
  await s.check(`${L} @375: nothing overflows or is cut off`, overflowing.length === 0,
    overflowing.map((o) => o.detail).slice(0, 2).join(' | ') || 'none');
  for (const month of ['2026-02', '2027-01']) {
    await page.getByTestId(`chart-month-${month}`).hover();
    const box = await tip.boundingBox();
    await s.check(`${L} @375: the ${month} breakdown stays on screen`,
      !!box && box.x >= 0 && box.x + box.width <= 375, box ? `${Math.round(box.x)}–${Math.round(box.x + box.width)}` : 'not shown');
  }
  await page.mouse.move(0, 0);
  await s.shot('phone');

  return s.finish();
}

(async () => {
  let anyFailed = false;
  for (const locale of LOCALES) {
    const { failed } = await runLocale(locale);
    if (failed.length) anyFailed = true;
  }
  process.exit(anyFailed ? 1 : 0);
})();
