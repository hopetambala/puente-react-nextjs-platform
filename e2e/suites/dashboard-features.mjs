/**
 * The dashboard against a real backend (staging): the Cloud function answers,
 * one request carries the page, every row opens something that works, and
 * leaving mid-load leaks nothing. Everything about the page's own behaviour is
 * in `dashboard`, which needs no backend.
 *
 * Read-only. See e2e/README.md for the harness rules.
 */
import { BASE, openSession } from '../lib/harness.mjs';

const LOADED = { role: 'heading', name: /what your team is collecting/i };
const ON_CURATION = { text: /on this page|no records|data source/i };

(async () => {
  const s = await openSession({ suite: 'dashboard-features' });
  await s.login();
  // Signing in lands on the dashboard, which asks for its own summary. Let that
  // visit finish, so only the visit below is counted.
  await s.see(LOADED);

  console.log('\n[COST] one request carries the page');
  const calls = [];
  s.page.on('request', (r) => {
    if (r.method() !== 'OPTIONS' && /\/(functions|classes|aggregate)\//.test(r.url())) calls.push(new URL(r.url()).pathname);
  });
  await s.go('/quick-start', LOADED);
  const summaries = calls.filter((path) => path.endsWith('/organizationDashboard'));
  await s.check('the summary is asked for once', summaries.length === 1, `${summaries.length} of ${calls.length} requests`);
  await s.check('the page reads no record class from the browser',
    !calls.some((path) => /classes\/(SurveyData|FormResults|Vitals)/.test(path)), calls.join(', '));

  console.log('\n[LINKS] every row opens something that works');
  // Read from the page, because which rows exist depends on staging's data. The
  // check names stay fixed: the stability gate keys on them.
  const hrefs = await s.page.locator('main a[href*="/data/data-curation?"]').evaluateAll((links) => links.map((a) => a.getAttribute('href')));
  await s.check('the page has rows to follow', hrefs.length > 0, `${hrefs.length} links`);
  const broken = [];
  for (const href of [...new Set(hrefs)].slice(0, 8)) {
    await s.go(href, ON_CURATION);
    const body = (await s.page.locator('main').innerText()).replace(/\s+/g, ' ');
    if (/could not|cannot read|undefined is not/i.test(body)) broken.push(href);
  }
  await s.check('no row leads to an error', broken.length === 0, broken.join(', ') || 'all clean');

  // A "state update on an unmounted component" fires when a previous page's
  // pending work resolves, so it cannot be attributed by URL. Tested directly.
  console.log('\n[LEAK] no state update after unmount');
  const leaks = [];
  const onLeak = (m) => { if (m.type() === 'error' && /unmounted component/i.test(m.text())) leaks.push(m.text().slice(0, 80)); };
  s.page.on('console', onLeak);
  for (let i = 0; i < 5; i += 1) {
    await s.page.goto(`${BASE}/quick-start`);
    await s.UNSAFE_pause(80 + i * 200, 'sweeping unmount timing is the test itself');
    await s.page.getByRole('link', { name: /^Form Manager$/i }).first().click({ timeout: 10000 });
  }
  await s.go('/quick-start', LOADED);
  s.page.off('console', onLeak);
  await s.check('no state update after unmount across 5 mounts', leaks.length === 0, leaks[0] || 'clean');

  const { failed } = await s.finish();
  process.exit(failed.length ? 1 : 0);
})();
