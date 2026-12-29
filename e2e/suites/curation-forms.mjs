/**
 * Data curation, Form Creator, the form preview and Form Manager, by keyboard,
 * by touch and at phone, tablet and desktop widths, in English and Spanish.
 *
 *   E2E_BASE=http://localhost:3003 node e2e/suites/curation-forms.mjs
 *
 * Runs in the synthetic world (e2e/lib/synthetic-world.mjs): never signs in,
 * never reaches Parse, writes nothing. Every person, record and form is
 * invented. On top of the world, SurveyData is answered here from a small,
 * scenario-controlled table, so a scenario can stub what it needs: duplicate
 * people, a delete that fails, a records load that never answers, a second
 * page that answers only when the suite says so.
 *
 * Strings come from public/locales/<locale>/common.json, so a check names the
 * words a person actually sees, and the Spanish run asserts the Spanish ones.
 *
 * Touch is real touch: Chrome's touch emulation plus CDP touch events, so a
 * tap goes through the browser's own gesture → click path. (The harness's
 * context has no `hasTouch`, so Playwright's `tap()` is not available.)
 */
import { readFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

import { reflow } from '../lib/a11y-checks.mjs';
import { BASE, openSession } from '../lib/harness.mjs';
import { installWorld } from '../lib/synthetic-world.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const LOCALES = (process.env.E2E_LOCALES ?? 'eng,spa').split(',').map((s) => s.trim()).filter(Boolean);

// ─── Strings ────────────────────────────────────────────────────────────────

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const exact = (s) => new RegExp(`^${esc(s)}$`);

/** A minimal i18next: plural by `count` (_one/_other), `{{name}}`/`{{n, number}}`. */
function translator(locale) {
  const cat = JSON.parse(readFileSync(join(ROOT, 'public', 'locales', locale, 'common.json'), 'utf8'));
  return (key, vars = {}) => {
    let k = key;
    if ('count' in vars) {
      const plural = `${key}_${vars.count === 1 ? 'one' : 'other'}`;
      if (plural in cat) k = plural;
    }
    if (!(k in cat)) throw new Error(`No "${k}" in the ${locale} catalog`);
    // Numbers here stay under 1000, so `{{n, number}}` formats as the bare digits.
    return cat[k].replace(/\{\{\s*(\w+)(?:\s*,\s*\w+)?\s*\}\}/g, (_, v) => String(vars[v]));
  };
}

// ─── The invented records ───────────────────────────────────────────────────

const ORG = 'Example Health Trust';
const person = (objectId, fname, lname, communityname, surveyingUser, createdAt, extra = {}) => ({
  objectId, fname, lname, communityname, surveyingOrganization: ORG, surveyingUser, createdAt, updatedAt: createdAt, ...extra,
});

/** Two different people: filters narrow them, the inspector opens one. */
const PEOPLE = [
  person('SIDc000001', 'Ana', 'Ejemplo', 'Comunidad Ejemplo', 'ada@example.org', '2026-10-01T10:00:00.000Z'),
  person('SIDc000002', 'Luis', 'Muestra', 'Barrio Prueba', 'beto@example.org', '2026-10-02T10:00:00.000Z'),
];

/** A and B share a household and a day, which is what makes them duplicates. */
const DUP_A = person('SIDd000001', 'Ana', 'Ejemplo', 'Comunidad Ejemplo', 'ada@example.org', '2026-10-05T14:00:00.000Z', { householdId: 'HHx-0001' });
const DUP_B = person('SIDd000002', 'Anna', 'Ejemplo', 'Comunidad Ejemplo', 'beto@example.org', '2026-10-05T16:30:00.000Z', { householdId: 'HHx-0001' });
const DUPLICATES = [DUP_A, DUP_B, PEOPLE[1]];

/** Enough people for Form Manager's record list to have a second page (20 a page). */
const MANY = Array.from({ length: 45 }, (_, i) => person(
  `SIDm${String(i + 1).padStart(6, '0')}`, 'Persona', `Ejemplo ${i + 1}`, 'Comunidad Ejemplo',
  i % 2 ? 'beto@example.org' : 'ada@example.org', `2026-09-${String((i % 28) + 1).padStart(2, '0')}T10:00:00.000Z`,
));

// ─── SurveyData, answered per scenario ──────────────────────────────────────

const json = (route, body, status = 200) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });

/** Equality constraints only: the filters this suite drives are surveyor and community. */
const matches = (where = {}) => (row) => ['surveyingUser', 'communityname'].every((k) => (
  where[k] === undefined || (typeof where[k] === 'string' ? row[k] === where[k] : true)));

/**
 * The Parse JS SDK sends every call as a POST, with the verb in `_method`.
 * A records request is curation's main query or Form Manager's list: both
 * order by -createdAt, which the filter-options sample does not.
 */
async function answerSurveyData(world, route) {
  const req = route.request();
  let body = {};
  try { body = JSON.parse(req.postData() || '{}'); } catch { body = {}; }
  const { _method: verb } = body;
  const method = verb || req.method();
  const id = (new URL(req.url()).pathname.match(/\/classes\/SurveyData\/([^/]+)$/) || [])[1] || null;
  const entry = { seq: world.log.length, method, id, body };
  world.log.push(entry);

  if (method === 'DELETE') {
    if (world.failDelete) return json(route, { code: 1, error: 'Synthetic server error' }, 500);
    const gone = world.people.findIndex((p) => p.objectId === id);
    if (gone >= 0) world.people.splice(gone, 1);
    return json(route, {});
  }
  const isRecords = body.order === '-createdAt';
  // Never answered: the load that hangs.
  if (isRecords && world.hang) { world.hung.push(entry); return undefined; }
  const answer = () => {
    const rows = world.people.filter(matches(body.where));
    if (body.count) return json(route, { results: [], count: rows.length });
    const skip = body.skip || 0;
    return json(route, { results: rows.slice(skip, skip + (body.limit ?? 100)) });
  };
  // Held until the suite releases it: a page turn that is still loading.
  if (isRecords && world.holdSkip !== null && body.skip === world.holdSkip) {
    world.held.push(answer);
    return undefined;
  }
  return answer();
}

// ─── Helpers ────────────────────────────────────────────────────────────────

/** Poll a condition (never a fixed sleep): resolves with the last value. */
async function until(fn, timeout = 15000) {
  const end = Date.now() + timeout;
  let v = await fn();
  while (!v && Date.now() < end) {
    await new Promise((r) => { setTimeout(r, 100); });
    v = await fn();
  }
  return v;
}

/** Two animation frames: what react-beautiful-dnd needs between pointer moves. */
const frames = (page) => page.evaluate(() => new Promise((r) => {
  requestAnimationFrame(() => requestAnimationFrame(() => r()));
}));

const activeLabel = (page) => page.evaluate(() => {
  const el = document.activeElement;
  if (!el || el === document.body) return '(body)';
  return el.getAttribute('aria-label') || (el.innerText || el.textContent || '').trim() || el.tagName;
});

async function focusIs(page, expected, timeout = 3000) {
  return until(async () => (await activeLabel(page)) === expected, timeout).then(() => activeLabel(page));
}

async function runLocale(locale) {
  const t = translator(locale);
  const world = {
    people: [...PEOPLE], failDelete: false, hang: false, hung: [], holdSkip: null, held: [], log: [],
  };
  const app = new URL(BASE).host;
  const s = await openSession({
    suite: `curation-forms-${locale}`,
    locale,
    owned: [/data-curation/, /form-creator/, /form-manager/],
    beforePage: async (ctx) => {
      await installWorld(ctx);
      // Registered after the world, so it answers SurveyData first.
      await ctx.route(
        (url) => url.host !== app && /\/classes\/SurveyData(\/|$)/.test(url.pathname),
        (route) => answerSurveyData(world, route),
      );
    },
  });
  const { page } = s;
  const L = `[${locale}]`;
  const cdp = await s.ctx.newCDPSession(page);

  /** A real touch tap at the centre of the element. */
  const tap = async (locator) => {
    await locator.scrollIntoViewIfNeeded();
    const b = await locator.boundingBox();
    if (!b) throw new Error('tap: element has no box');
    const x = b.x + b.width / 2;
    const y = b.y + b.height / 2;
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  };
  const touch = (enabled) => cdp.send('Emulation.setTouchEmulationEnabled', enabled ? { enabled, maxTouchPoints: 5 } : { enabled });

  /** Run a scenario; a throw becomes one failed check, and the run goes on. */
  const scenario = async (name, fn) => {
    try {
      await fn();
    } catch (err) {
      await s.check(`${L} ${name}: ran to the end`, false, String(err).split('\n')[0].slice(0, 200));
    }
  };

  console.log(`\n[${locale.toUpperCase()}] curation, Form Creator, preview, Form Manager`);

  // ── 1. Curation filters at 375 and 768 ────────────────────────────────────
  const summary = page.locator('[role="status"][aria-busy]');
  const summaryFirstLine = async () => ((await summary.innerText().catch(() => '')).split('\n')[0] || '').trim();
  const waitSummary = (expected) => until(async () => (await summaryFirstLine()) === expected).then(summaryFirstLine);
  const isRecordsFind = (e) => e.body.order === '-createdAt' && !e.body.count && e.method === 'GET';

  for (const width of [375, 768]) {
    await scenario(`curation filters @${width}`, async () => {
      world.people = [...PEOPLE];
      await s.setViewport(width);
      await s.go('/data/data-curation', { role: 'button', name: exact('Luis Muestra') });
      await waitSummary(t('data_curation_summary_total', { count: 2 }));

      const filters = page.getByRole('search', { name: exact(t('data_curation_filters_label')) });
      const fields = await filters.evaluate((root) => {
        const W = window.innerWidth;
        return [...root.querySelectorAll('input, select, textarea')].map((el) => {
          const r = el.getBoundingClientRect();
          const lab = el.labels && el.labels[0];
          const lr = lab ? lab.getBoundingClientRect() : null;
          return {
            type: el.type,
            top: Math.round(r.top),
            inside: r.left >= -1 && r.right <= W + 1,
            label: lab ? lab.innerText.trim() : '',
            labelVisible: !!lr && lr.width > 1 && lr.height > 1 && getComputedStyle(lab).visibility !== 'hidden',
          };
        });
      });
      const unlabelled = fields.filter((f) => !f.label || !f.labelVisible);
      await s.check(`${L} curation @${width}: every filter field has a visible <label>`,
        fields.length === 5 && unlabelled.length === 0,
        `${fields.length} fields; ${fields.map((f) => `${f.type}:"${f.label}"${f.labelVisible ? '' : ' (hidden)'}`).join(', ')}`);
      const rows = new Set(fields.map((f) => f.top)).size;
      const offscreen = fields.filter((f) => !f.inside);
      const spill = await reflow(page);
      await s.check(`${L} curation @${width}: filters wrap with no horizontal overflow`,
        rows > 1 && offscreen.length === 0 && spill.length === 0,
        `${rows} rows of fields; ${offscreen.length} past the edge; reflow: ${spill.map((d) => d.detail).slice(0, 2).join(' | ') || 'none'}`);

      // Filter → the polite status reads the new count.
      const surveyor = filters.getByLabel(exact(t('field_surveyor')));
      const community = filters.getByLabel(exact(t('field_community')));
      await surveyor.selectOption('beto@example.org');
      const one = t('data_curation_summary_total', { count: 1 });
      const afterFilter = await waitSummary(one);
      const statusRole = await summary.getAttribute('role');
      await s.check(`${L} curation @${width}: the summary status reads the filtered count`,
        afterFilter === one && statusRole === 'status', `role=${statusRole}, reads "${afterFilter}"`);

      // Narrow to nothing, so Clear filters is offered.
      await community.selectOption('Comunidad Ejemplo');
      await waitSummary(t('data_curation_summary_total', { count: 0 }));
      const clear = page.getByRole('button', { name: exact(t('data_curation_clear_filters')) });
      await s.see({ role: 'button', name: exact(t('data_curation_clear_filters')) });
      const mark = world.log.length;
      await clear.click();
      const next = await until(() => world.log.slice(mark).find(isRecordsFind));
      const constraints = next ? Object.keys(next.body.where || {}) : ['(no request)'];
      await waitSummary(t('data_curation_summary_total', { count: 2 }));
      const values = await filters.evaluate((root) => [...root.querySelectorAll('input, select')].map((el) => el.value));
      await s.check(`${L} curation @${width}: Clear filters empties the fields`,
        values.length === 5 && values.every((v) => v === ''), `values: ${JSON.stringify(values)}`);
      await s.check(`${L} curation @${width}: Clear filters empties the query`,
        !!next && constraints.length === 1 && constraints[0] === 'surveyingOrganization',
        `next records query constrains: ${constraints.join(', ')}`);
      await s.check(`${L} curation @${width}: the status reads the cleared count`,
        (await summaryFirstLine()) === t('data_curation_summary_total', { count: 2 }), `reads "${await summaryFirstLine()}"`);
    });
  }

  // ── 2. Record inspector ───────────────────────────────────────────────────
  await scenario('record inspector', async () => {
    world.people = [...PEOPLE];
    await s.setViewport(375);
    await s.go('/data/data-curation', { role: 'button', name: exact('Ana Ejemplo') }, 'curation for the inspector');
    const nameButton = page.getByRole('button', { name: exact('Ana Ejemplo') });
    await s.click({ role: 'button', name: exact('Ana Ejemplo') }, { role: 'dialog', name: exact('Ana Ejemplo') }, 'open the inspector from the name');
    const sheet = page.getByRole('dialog', { name: exact('Ana Ejemplo') });
    const firstName = sheet.getByLabel(exact(t('field_fname')));
    await firstName.click();
    await firstName.press('End');
    await firstName.pressSequentially(' María');
    const edited = 'Ana María';
    await s.check(`${L} inspector: the edit is in the field`, (await firstName.inputValue()) === edited, `"${await firstName.inputValue()}"`);

    const discardName = exact(t('data_curation_inspector_discard_confirm'));
    const discard = page.getByRole('dialog', { name: discardName });
    await page.keyboard.press('Escape');
    await discard.waitFor({ state: 'visible', timeout: 5000 }).catch(() => {});
    await s.check(`${L} inspector: Esc with unsaved edits asks to discard and stays open`,
      await discard.isVisible() && await sheet.isVisible() && (await firstName.inputValue()) === edited,
      `discard question ${await discard.isVisible() ? 'shown' : 'missing'}, sheet ${await sheet.isVisible() ? 'open' : 'closed'}`);

    // Chrome may force-close on a second Esc with no activation in between.
    await page.keyboard.press('Escape');
    await frames(page);
    const sheetOpen = await sheet.isVisible();
    const questionOpen = await discard.isVisible();
    const kept = sheetOpen && (await firstName.inputValue().catch(() => '')) === edited;
    await s.check(`${L} inspector: a second Esc does not silently lose the edits`,
      questionOpen || kept, `sheet ${sheetOpen ? 'open' : 'closed'}, discard question ${questionOpen ? 'shown' : 'gone'}, edit ${kept ? 'kept' : 'not visible'}`);

    // Answering "no, keep editing" to the discard question must bring the edits back.
    if (questionOpen) {
      await discard.getByRole('button', { name: exact(t('action_cancel')) }).click();
      await discard.waitFor({ state: 'hidden', timeout: 5000 }).catch(() => {});
      await frames(page);
    }
    const backToEdits = await sheet.isVisible() && (await firstName.inputValue().catch(() => '')) === edited;
    await s.check(`${L} inspector: keeping the edits after a second Esc shows them again`,
      backToEdits, `sheet ${await sheet.isVisible() ? 'open' : 'closed'}`);

    // Focus returns to the name button: discard after edits, then a clean Esc.
    await s.go('/data/data-curation', { role: 'button', name: exact('Ana Ejemplo') }, 'fresh curation for focus return');
    await nameButton.click();
    await sheet.waitFor({ state: 'visible' });
    await firstName.click();
    await firstName.pressSequentially('x');
    await sheet.getByRole('button', { name: exact(t('data_curation_cancel')) }).click();
    await discard.waitFor({ state: 'visible', timeout: 5000 });
    await discard.getByRole('button', { name: exact(t('data_curation_inspector_discard_action')) }).click();
    await sheet.waitFor({ state: 'hidden', timeout: 5000 }).catch(() => {});
    const afterDiscard = await focusIs(page, 'Ana Ejemplo');
    await s.check(`${L} inspector: Discard closes it and focus returns to the name button`,
      !(await sheet.isVisible()) && afterDiscard === 'Ana Ejemplo', `focus on ${afterDiscard}`);

    await nameButton.click();
    await sheet.waitFor({ state: 'visible' });
    await page.keyboard.press('Escape');
    await sheet.waitFor({ state: 'hidden', timeout: 5000 }).catch(() => {});
    const afterEsc = await focusIs(page, 'Ana Ejemplo');
    await s.check(`${L} inspector: Esc closes it and focus returns to the name button`,
      !(await sheet.isVisible()) && afterEsc === 'Ana Ejemplo', `focus on ${afterEsc}`);
  });

  // ── 3. Duplicate resolver ─────────────────────────────────────────────────
  const openResolver = async (label) => {
    await s.go('/data/data-curation', { role: 'button', name: exact('Anna Ejemplo') }, label);
    const anaRow = page.getByRole('row').filter({ has: page.getByRole('button', { name: exact('Ana Ejemplo') }) });
    await s.step(`${label}: open the resolver from Ana's duplicate flag`,
      () => anaRow.getByRole('button', { name: exact(t('data_curation_flag_dup')) }).click(),
      { role: 'heading', name: exact(t('data_curation_dup_title')) });
  };
  const keepAButton = { role: 'button', name: exact(t('data_curation_dup_keep', { keep: 'A', discard: 'B' })) };
  const confirmText = t('data_curation_dup_delete_confirm', { discard: 'B', keep: 'A' });

  await scenario('duplicate resolver', async () => {
    await s.setViewport(768);
    world.people = [...DUPLICATES];
    world.failDelete = false;
    await openResolver('duplicates');
    const cardB = page.getByRole('article', { name: exact(t('data_curation_dup_record', { label: 'B' })) });
    await s.check(`${L} duplicates: card B is Anna`, (await cardB.innerText()).includes('Anna'), '');
    await s.click(keepAButton, { role: 'dialog', name: exact(confirmText) }, 'Keep A, delete B');
    await s.check(`${L} duplicates: the confirmation names B as the one deleted`,
      await page.getByRole('dialog', { name: exact(confirmText) }).isVisible(), confirmText);
    const mark = world.log.length;
    await page.getByRole('dialog', { name: exact(confirmText) })
      .getByRole('button', { name: exact(t('data_curation_dup_delete_action')) }).click();
    const del = await until(() => world.log.slice(mark).find((e) => e.method === 'DELETE'));
    await page.getByRole('heading', { name: exact(t('data_curation_dup_title')) }).waitFor({ state: 'hidden', timeout: 15000 }).catch(() => {});
    await s.see({ role: 'button', name: exact('Ana Ejemplo') });
    const bGone = await page.getByRole('button', { name: exact('Anna Ejemplo') }).count() === 0;
    await s.check(`${L} duplicates: confirming deletes B and B is gone`,
      !!del && del.id === DUP_B.objectId && bGone,
      `DELETE ${del ? del.id : '(none)'}; Anna ${bGone ? 'gone' : 'still listed'}`);
  });

  await scenario('duplicate resolver, failed delete', async () => {
    world.people = [...DUPLICATES];
    world.failDelete = true;
    await s.withExpectedErrors(/500|Internal Server Error|Synthetic server error/i, async () => {
      await openResolver('duplicates, failing delete');
      await s.click(keepAButton, { role: 'dialog', name: exact(confirmText) }, 'Keep A, delete B (will fail)');
      await page.getByRole('dialog', { name: exact(confirmText) })
        .getByRole('button', { name: exact(t('data_curation_dup_delete_action')) }).click();
      const failedText = t('data_curation_dup_delete_failed', { label: 'B' });
      const alert = page.getByRole('alert').filter({ hasText: exact(failedText) });
      await alert.waitFor({ state: 'visible', timeout: 30000 }).catch(() => {});
      const cardB = page.getByRole('article', { name: exact(t('data_curation_dup_record', { label: 'B' })) });
      await s.check(`${L} duplicates: a failed delete says so in an alert`,
        await alert.isVisible() && await cardB.isVisible(),
        `alert ${await alert.isVisible() ? 'shown' : 'missing'}; card B ${await cardB.isVisible() ? 'still shown' : 'gone'}`);
    });
    world.failDelete = false;
  });

  // ── 4 & 5. Form Creator and the preview ───────────────────────────────────
  const typeText = t('form_creator_type_text');
  const typeNumber = t('form_creator_type_number');
  const add = (name) => page.getByRole('button', { name: exact(`${t('form_creator_add_block')} ${name}`) });
  const moveUp = (name) => page.getByRole('button', { name: exact(`${t('form_creator_move_up')} ${name}`) });
  const moveDown = (name) => page.getByRole('button', { name: exact(`${t('form_creator_move_down')} ${name}`) });
  const settings = (name) => page.getByRole('button', { name: exact(`${t('form_creator_question_settings')} ${name}`) });
  const moveUpPrefix = `${t('form_creator_move_up')} `;
  /** The canvas's questions, top to bottom, by their Move up buttons. */
  const canvas = () => page.getByRole('button', { name: new RegExp(`^${esc(moveUpPrefix)}`) })
    .evaluateAll((ns) => ns.map((n) => n.getAttribute('aria-label')))
    .then((names) => names.map((n) => n.slice(moveUpPrefix.length)));
  const announced = (text) => until(async () => (await page.getByRole('status').filter({ hasText: exact(text) }).count()) > 0, 5000);
  const TEXT_LABEL = 'Nombre del hogar';
  const NUMBER_LABEL = 'Personas en el hogar';

  for (const width of [375, 768, 1440]) {
    await scenario(`form creator @${width}`, async () => {
      await touch(false);
      await s.setViewport(width);
      await s.go('/forms/form-creator', { role: 'button', name: exact(`${t('form_creator_add_block')} ${typeText}`) }, `form creator @${width}`);

      // Keyboard Add.
      await add(typeText).focus();
      await page.keyboard.press('Enter');
      const saidText = await announced(t('form_creator_block_added', { name: typeText }));
      const c1 = await canvas();
      await s.check(`${L} creator @${width}: keyboard Add puts the block on the canvas and announces it`,
        saidText && c1.length === 1 && c1[0] === typeText, `canvas: ${JSON.stringify(c1)}`);

      // Touch Add, at the end.
      await touch(true);
      await tap(add(typeNumber));
      const saidNumber = await announced(t('form_creator_block_added', { name: typeNumber }));
      const c2 = await canvas();
      await s.check(`${L} creator @${width}: touch Add puts the block at the end and announces it`,
        saidNumber && c2.length === 2 && c2[1] === typeNumber, `canvas: ${JSON.stringify(c2)}`);
      await touch(false);

      // Name the questions, so moves and the preview have something to say.
      const questions = page.getByLabel(exact(t('form_creator_question_label')));
      await questions.nth(0).fill(TEXT_LABEL);
      await questions.nth(1).fill(NUMBER_LABEL);
      await s.see({ role: 'button', name: exact(`${t('form_creator_move_up')} ${NUMBER_LABEL}`) });

      // Keyboard Move up.
      await moveUp(NUMBER_LABEL).focus();
      await page.keyboard.press('Enter');
      const saidUp = await announced(t('form_creator_block_moved', { name: NUMBER_LABEL, position: 1, total: 2 }));
      const upFocus = await focusIs(page, `${t('form_creator_move_up')} ${NUMBER_LABEL}`);
      const c3 = await canvas();
      await s.check(`${L} creator @${width}: keyboard Move up moves, announces, keeps focus on the button`,
        saidUp && c3[0] === NUMBER_LABEL && upFocus === `${t('form_creator_move_up')} ${NUMBER_LABEL}`,
        `canvas: ${JSON.stringify(c3)}; focus on ${upFocus}`);

      // Touch Move down.
      await touch(true);
      await tap(moveDown(NUMBER_LABEL));
      const saidDown = await announced(t('form_creator_block_moved', { name: NUMBER_LABEL, position: 2, total: 2 }));
      const downFocus = await focusIs(page, `${t('form_creator_move_down')} ${NUMBER_LABEL}`);
      const c4 = await canvas();
      await s.check(`${L} creator @${width}: touch Move down moves, announces, keeps focus on the button`,
        saidDown && c4[1] === NUMBER_LABEL && downFocus === `${t('form_creator_move_down')} ${NUMBER_LABEL}`,
        `canvas: ${JSON.stringify(c4)}; focus on ${downFocus}`);
      await touch(false);

      // Settings → the Inspector sheet, below xl only.
      const inspector = page.getByRole('dialog', { name: exact(t('form_creator_inspector')) });
      const settingsName = `${t('form_creator_question_settings')} ${TEXT_LABEL}`;
      if (width < 1280) {
        await settings(TEXT_LABEL).focus();
        await page.keyboard.press('Enter');
        await inspector.waitFor({ state: 'visible', timeout: 5000 }).catch(() => {});
        const opened = await inspector.isVisible();
        await page.keyboard.press('Escape');
        await inspector.waitFor({ state: 'hidden', timeout: 5000 }).catch(() => {});
        const kbFocus = await focusIs(page, settingsName);
        await s.check(`${L} creator @${width}: keyboard Settings opens the Inspector sheet; Esc returns focus to Settings`,
          opened && !(await inspector.isVisible()) && kbFocus === settingsName, `opened ${opened}; focus on ${kbFocus}`);

        await touch(true);
        await tap(settings(TEXT_LABEL));
        await inspector.waitFor({ state: 'visible', timeout: 5000 }).catch(() => {});
        const tapOpened = await inspector.isVisible();
        if (tapOpened) await tap(inspector.getByRole('button', { name: exact(t('action_close')) }));
        await inspector.waitFor({ state: 'hidden', timeout: 5000 }).catch(() => {});
        const tapFocus = await focusIs(page, settingsName);
        await s.check(`${L} creator @${width}: tapped Settings opens the Inspector sheet; Close returns focus to Settings`,
          tapOpened && !(await inspector.isVisible()) && tapFocus === settingsName, `opened ${tapOpened}; focus on ${tapFocus}`);
        await touch(false);
      } else {
        await s.check(`${L} creator @${width}: no Settings sheet where the Inspector is docked`,
          (await settings(TEXT_LABEL).count()) === 0, 'Settings button absent at xl');
      }

      // The preview sheet.
      const previewText = t('form_creator_preview');
      const preview = page.getByRole('dialog', { name: exact(previewText) });
      await page.getByRole('button', { name: exact(previewText) }).focus();
      await page.keyboard.press('Enter');
      await preview.waitFor({ state: 'visible', timeout: 5000 }).catch(() => {});
      const controls = await preview.getByRole('region', { name: exact(previewText) }).evaluate((root) => (
        [...root.querySelectorAll('input, select, textarea, button')].map((el) => ({
          disabled: el.disabled,
          name: (el.labels && el.labels[0] ? el.labels[0].innerText : el.getAttribute('aria-label') || el.innerText || '').trim(),
        })))).catch(() => []);
      const names = controls.map((c) => c.name).sort();
      await s.check(`${L} preview @${width}: every question is a labelled, disabled control`,
        controls.length === 2 && controls.every((c) => c.disabled && c.name)
          && JSON.stringify(names) === JSON.stringify([NUMBER_LABEL, TEXT_LABEL].sort()),
        `${JSON.stringify(controls)}`);
      await page.keyboard.press('Escape');
      await preview.waitFor({ state: 'hidden', timeout: 5000 }).catch(() => {});
      const previewFocus = await focusIs(page, previewText);
      await s.check(`${L} preview @${width}: Esc closes it and focus returns to Preview`,
        !(await preview.isVisible()) && previewFocus === previewText, `focus on ${previewFocus}`);
    });
  }

  // Drag at 1440: a palette block dragged onto the empty canvas.
  await scenario('form creator drag @1440', async () => {
    await s.setViewport(1440);
    await s.go('/forms/form-creator', { text: exact(t('form_creator_canvas_empty')) }, 'form creator for drag');
    const handle = page.getByRole('button', { name: exact(`${t('form_creator_drag_block')} ${typeText}`) });
    const target = page.getByText(exact(t('form_creator_canvas_empty')));
    const hb = await handle.boundingBox();
    const tb = await target.boundingBox();
    await page.mouse.move(hb.x + hb.width / 2, hb.y + hb.height / 2);
    await page.mouse.down();
    await frames(page);
    // Past rbd's sloppy-click threshold, then across to the canvas.
    await page.mouse.move(hb.x + hb.width / 2, hb.y + hb.height / 2 + 12, { steps: 4 });
    await frames(page);
    const steps = 20;
    for (let i = 1; i <= steps; i += 1) {
      const x = hb.x + hb.width / 2 + ((tb.x + tb.width / 2) - (hb.x + hb.width / 2)) * (i / steps);
      const y = hb.y + hb.height / 2 + 12 + ((tb.y + tb.height / 2) - (hb.y + hb.height / 2 + 12)) * (i / steps);
      await page.mouse.move(x, y);
      await frames(page);
    }
    await frames(page);
    await page.mouse.up();
    await until(async () => (await canvas()).length === 1, 5000);
    const c = await canvas();
    await s.check(`${L} creator @1440: dragging a palette block onto the canvas adds it`,
      c.length === 1 && c[0] === typeText, `canvas: ${JSON.stringify(c)}`);
  });

  // ── 6. Form Manager at 375 ────────────────────────────────────────────────
  await scenario('form manager @375', async () => {
    world.people = [...MANY];
    await s.setViewport(375);
    const people = t('data_curation_source_survey_data');
    const detailsName = t('form_manager_row_details', { name: people });
    await s.go('/forms/form-manager', { role: 'button', name: exact('Household visit (example)') }, 'form manager @375');

    const cards = async () => page.evaluate(() => [...document.querySelectorAll('main table, table')].map((table) => {
      const wrap = table.parentElement;
      const r = table.getBoundingClientRect();
      return {
        rows: [...table.querySelectorAll('tbody tr')].map((tr) => getComputedStyle(tr).display),
        fits: r.left >= -1 && r.right <= window.innerWidth + 1 && wrap.scrollWidth <= wrap.clientWidth + 1,
      };
    }));
    const formsTables = await cards();
    const spill = await reflow(page);
    await s.check(`${L} manager @375: forms stack as cards with no horizontal overflow`,
      formsTables.length >= 2 && formsTables.every((tb) => tb.fits && tb.rows.length > 0 && tb.rows.every((d) => d !== 'table-row'))
        && spill.length === 0,
      `${formsTables.map((tb) => `[${[...new Set(tb.rows)].join('/')}${tb.fits ? '' : ' overflows'}]`).join(' ')}; reflow: ${spill.map((d) => d.detail).slice(0, 2).join(' | ') || 'none'}`);

    const disclosure = page.getByRole('button', { name: exact(detailsName) });
    const before = await disclosure.getAttribute('aria-expanded');
    await disclosure.click();
    const expanded = await until(async () => (await disclosure.getAttribute('aria-expanded')) === 'true', 5000)
      .then(() => disclosure.getAttribute('aria-expanded'));
    const controlsId = await disclosure.getAttribute('aria-controls');
    const counted = t('form_manager_records_collected', { count: MANY.length });
    const countSaid = await until(async () => (await page.getByRole('status').filter({ hasText: exact(counted) }).count()) > 0, 10000);
    const regionShown = await page.locator(`[id="${controlsId}"]`).isVisible();
    await disclosure.click();
    const collapsed = await until(async () => (await disclosure.getAttribute('aria-expanded')) === 'false', 5000)
      .then(() => disclosure.getAttribute('aria-expanded'));
    await s.check(`${L} manager @375: the details disclosure says expanded, then collapsed`,
      before === 'false' && expanded === 'true' && collapsed === 'false' && regionShown && countSaid,
      `aria-expanded ${before} → ${expanded} → ${collapsed}; details ${regionShown ? 'shown' : 'missing'}; "${counted}" ${countSaid ? 'said' : 'not said'}`);

    // Drill into the records and page forward.
    await s.click({ role: 'button', name: exact(people) }, { text: exact(t('pagination_showing', { from: 1, to: 20, total: MANY.length })) }, 'open People Records');
    const recordTables = await cards();
    await s.check(`${L} manager @375: records stack as cards with no horizontal overflow`,
      recordTables.length === 1 && recordTables[0].fits && recordTables[0].rows.length === 20
        && recordTables[0].rows.every((d) => d !== 'table-row') && (await reflow(page)).length === 0,
      `${recordTables.map((tb) => `[${[...new Set(tb.rows)].join('/')} ×${tb.rows.length}${tb.fits ? '' : ' overflows'}]`).join(' ')}`);

    const nextText = t('form_manager_next');
    const nextButton = page.getByRole('button', { name: exact(nextText) });
    world.holdSkip = 20;
    world.held = [];
    await nextButton.focus();
    await page.keyboard.press('Enter');
    await until(() => world.held.length > 0, 10000);
    const whileLoading = await nextButton.evaluate((b) => ({
      focused: document.activeElement === b, disabled: b.disabled, ariaDisabled: b.getAttribute('aria-disabled'),
    }));
    await s.check(`${L} manager @375: Next keeps focus while the next page loads`,
      world.held.length > 0 && whileLoading.focused && !whileLoading.disabled,
      `${world.held.length} request(s) held; focused ${whileLoading.focused}; disabled ${whileLoading.disabled}`);
    await s.check(`${L} manager @375: Next says it is unavailable (aria-disabled) while loading`,
      world.held.length > 0 && whileLoading.ariaDisabled === 'true', `aria-disabled=${whileLoading.ariaDisabled}`);
    world.holdSkip = null;
    world.held.splice(0).forEach((answer) => answer());
    await s.see({ text: exact(t('pagination_showing', { from: 21, to: 40, total: MANY.length })) });
    const afterLoad = await activeLabel(page);
    await s.check(`${L} manager @375: focus is still on Next once the page has loaded`,
      afterLoad === nextText, `focus on ${afterLoad}`);
  });

  // ── 1 (end). A load that never answers ────────────────────────────────────
  // Last, because it installs a fake clock on the page.
  await scenario('curation load that never answers', async () => {
    world.people = [...PEOPLE];
    world.hang = true;
    world.hung = [];
    await s.setViewport(375);
    await page.clock.install();
    await s.go('/data/data-curation', { role: 'search', name: exact(t('data_curation_filters_label')) }, 'curation with a hanging load');
    // The final, organization-wide query (after the scope resolves to every alias).
    await until(() => world.hung.some((e) => JSON.stringify(e.body.where || {}).includes('EHT')), 15000);
    const alert = page.getByRole('alert').filter({ hasText: exact(t('data_curation_load_failed')) });
    const shownEarly = await alert.isVisible();
    await page.clock.fastForward('00:26');
    await alert.waitFor({ state: 'visible', timeout: 10000 }).catch(() => {});
    const tryAgain = page.getByRole('button', { name: exact(t('action_try_again')) });
    await s.check(`${L} curation: a load that never answers ends in an alert with Try again`,
      world.hung.length > 0 && !shownEarly && await alert.isVisible() && await tryAgain.isVisible(),
      `${world.hung.length} request(s) left hanging; alert ${await alert.isVisible() ? 'shown' : 'missing'}`);
    world.hang = false;
    await s.click({ role: 'button', name: exact(t('action_try_again')) }, { role: 'button', name: exact('Ana Ejemplo') }, 'Try again');
    await s.check(`${L} curation: Try again loads the records and clears the alert`,
      !(await alert.isVisible()), '');
  });

  await cdp.detach().catch(() => {});
  return s.finish();
}

async function main() {
  let anyFailed = false;
  for (const locale of LOCALES) {
    const { failed } = await runLocale(locale);
    if (failed.length) anyFailed = true;
  }
  process.exit(anyFailed ? 1 : 0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
