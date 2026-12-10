/**
 * Shell overlays in a real browser, in English and Spanish: the AppShell nav
 * drawer, Modal, Sheet, Tooltip, toast timing, and the Table's stacked mode.
 *
 * Unit tests (jsdom) cannot prove any of this: jsdom has no top layer, no
 * inertness, no ::backdrop hit-testing, no container queries and no computed
 * transitions. Each check here is one a keyboard, pointer or reduced-motion
 * user would notice failing.
 *
 *   E2E_BASE=http://localhost:3003 node e2e/suites/shell-overlays.mjs
 *
 * The backend is the synthetic world (e2e/lib/synthetic-world.mjs): an
 * invented org, no login, nothing reaches Parse. This suite adds two stubs on
 * top: the export service (to produce an empty-export notice and a failed
 * export) and the analytics service (a few invented rows for the table).
 *
 * Where it looks:
 *   drawer   /quick-start at 375 and 768            AppShell/AppShell.js, TopBar.js
 *   Modal    Form Manager → Delete                   FormManager/Table/index.js
 *   Sheet    Form Creator → Preview form             NativeApplcationDrawer/index.js
 *   Tooltip  Form Creator → a question's Remove      button/index.js (isIconOnly)
 *   toasts   Form Manager → Export                   FormManager/Table/CSVButton
 *   Table    /data/data-analysis at 375 and 1440     DataAnalyticsManager
 */
import { readFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

import { openSession } from '../lib/harness.mjs';
import { installWorld } from '../lib/synthetic-world.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..', '..');
const catalog = (locale) => JSON.parse(readFileSync(join(ROOT, 'public', 'locales', locale, 'common.json'), 'utf8'));
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const exact = (s) => new RegExp(`^${esc(s)}$`);

// ToastRegion.js AUTO_DISMISS_MS. Restated, not imported: the suite must fail
// if the app's number drifts from what the copy promises.
const AUTO_DISMISS_MS = 8000;
// The app's reduce-motion rule (app/impacto-design-system/_css/root.css)
// sets durations to 0.01ms rather than 0, so transitionend still fires.
// Anything at or under that is no visible motion.
const NO_MOTION_S = 0.00001;

const FORM = 'Household visit (example)'; // synthetic-world FORMS[0]

// The analytics service's own snake_case field names.
/* eslint-disable camelcase */
const FACT_ROWS = [
  { surveying_organization: 'Example Health Trust', question_answer: 'Water' },
  { surveying_organization: 'Example Health Trust', question_answer: 'Water filter' },
  { surveying_organization: 'Clínica Ejemplo', question_answer: 'Water' },
];
/* eslint-enable camelcase */

/** document.activeElement, described. */
const activeInfo = (page) => page.evaluate(() => {
  const a = document.activeElement;
  if (!a || a === document.body) return { tag: a ? 'body' : 'null', name: '', inDialog: null };
  const d = a.closest('dialog');
  return {
    tag: a.tagName.toLowerCase(),
    name: (a.getAttribute('aria-label') || a.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 60),
    inDialog: d ? (d.getAttribute('aria-label') || '(unnamed dialog)') : null,
  };
});

/**
 * Press Tab (or Shift+Tab) `n` times and record where focus lands each time.
 * Returns the stops and whether every one was inside `dialogName`.
 */
async function tabStops(page, dialogName, n, key = 'Tab') {
  const stops = [];
  for (let i = 0; i < n; i += 1) {
    await page.keyboard.press(key);
    stops.push(await activeInfo(page));
  }
  // A native modal <dialog> lets Tab leave the DOCUMENT for the browser's
  // own UI (address bar) between laps, per the HTML spec: activeElement is
  // <body> for that one stop. What must never happen is focus landing on an
  // element of the page behind the dialog.
  const outside = (st) => st.inDialog !== dialogName && st.tag !== 'body' && st.tag !== 'null';
  const noneBehind = !stops.some(outside);
  const inside = stops.filter((st) => st.inDialog === dialogName);
  const text = stops.map((st) => {
    let mark = '';
    if (outside(st)) mark = '[PAGE BEHIND]';
    else if (st.inDialog !== dialogName) mark = '[browser UI]';
    return `${st.tag}${st.name ? `"${st.name.slice(0, 20)}"` : ''}${mark}`;
  }).join(' → ');
  return {
    // Never on the page behind, and the browser-UI stop is a single step
    // between laps (two in a row would mean focus escaped the dialog).
    allInside: noneBehind && inside.length > 0
      && !stops.some((st, i) => i > 0 && st.inDialog !== dialogName && stops[i - 1].inDialog !== dialogName),
    text,
    distinct: new Set(inside.map((st) => `${st.tag}|${st.name}`)).size,
  };
}

/** Max transition/animation duration (s) on an element and its ::backdrop. */
const motionOf = (loc) => loc.evaluate((el) => {
  const secs = (v) => v.split(',').map((x) => x.trim()).map((x) => (x.endsWith('ms') ? parseFloat(x) / 1000 : parseFloat(x)) || 0);
  const read = (cs) => ({
    transition: cs.transitionDuration,
    animation: cs.animationName === 'none' ? 'none' : cs.animationDuration,
    max: Math.max(...secs(cs.transitionDuration), ...(cs.animationName === 'none' ? [0] : secs(cs.animationDuration))),
  });
  const self = read(getComputedStyle(el));
  const backdrop = read(getComputedStyle(el, '::backdrop'));
  return {
    max: Math.max(self.max, backdrop.max),
    text: `transition ${self.transition}, animation ${self.animation}; ::backdrop transition ${backdrop.transition}, animation ${backdrop.animation}`,
  };
});

/** Is the <dialog> the menu button controls open? Read through aria-controls. */
const drawerOpen = (menu) => menu.evaluate((b) => {
  const d = document.getElementById(b.getAttribute('aria-controls'));
  return { exists: !!d, open: !!d && d.open, modal: !!d && d.matches(':modal') };
});

/**
 * Let one frame render. Chromium delivers a <dialog>'s `close` event at the
 * next rendered frame, not at close(). Reopening before that frame lets the
 * stale event reach useModalDialog's close handler, which reads it as a
 * browser-forced close of the NEW dialog and shuts it (useModalDialog.js:64).
 * Measured: 6–9 of 30 immediate reopens failed, 0 of 30 after one frame.
 * useModalDialog now ignores that late event, and the drawer section checks a
 * quick reopen on purpose; elsewhere the suite still lets the frame render so
 * each check tests one thing.
 */
const nextFrame = (page) => page.evaluate(() => new Promise((r) => { requestAnimationFrame(() => requestAnimationFrame(r)); }));

async function section(s, name, fn) {
  try {
    await fn();
  } catch (err) {
    await s.check(`${name}: ran to completion`, false, String(err).split('\n')[0].slice(0, 200));
  }
}

async function run(locale) {
  const t = catalog(locale);
  const L = locale;
  // The export service, steered per scenario: 'empty' answers a blank CSV
  // (the app says "no records yet", a non-error toast), 'fail' answers 500.
  let exportMode = 'empty';

  const s = await openSession({
    suite: `shell-overlays-${locale}`,
    locale,
    owned: [/quick-start/, /form-manager/, /form-creator/, /data-analysis/],
    beforePage: async (ctx) => {
      await installWorld(ctx);
      // Matched on any host: a build without NEXT_PUBLIC_PUENTE_DATA_EXPORTER_API_URL
      // / NEXT_PUBLIC_PUENTE_REST_ETL_URL sends these relative to the page
      // ("/forms/undefinedv2/records-…"), where the world's off-host stub
      // never sees them.
      await ctx.route((url) => /v[23]\/(records|research)/.test(url.pathname), (route) => (
        exportMode === 'fail'
          ? route.fulfill({ status: 500, contentType: 'text/plain', body: 'synthetic failure' })
          : route.fulfill({ status: 200, contentType: 'text/csv', body: '\n' })
      ));
      await ctx.route((url) => /fact\/(list_filter_sort\/?)?$/.test(url.pathname), (route) => route.fulfill({
        status: 200, contentType: 'application/json', body: JSON.stringify(FACT_ROWS),
      }));
    },
  });
  const { page } = s;
  console.log(`\n[${L.toUpperCase()}]`);

  // ── 1. AppShell drawer ────────────────────────────────────────────────
  for (const width of [375, 768]) {
    await section(s, `drawer @${width} ${L}`, async () => {
      await s.setViewport(width);
      const menuSpec = { role: 'button', name: exact(t.nav_open_menu) };
      await s.go('/quick-start', menuSpec, `go /quick-start @${width} ${L}`);
      const menu = page.getByRole('button', { name: exact(t.nav_open_menu) });
      await page.emulateMedia({ reducedMotion: null });
      const drawer = page.getByRole('dialog', { name: exact(t.nav_main_label) });

      // Open by keyboard.
      await menu.focus();
      await s.step(`drawer @${width} ${L}: Enter on the menu button opens it`,
        () => page.keyboard.press('Enter'), { role: 'dialog', name: exact(t.nav_main_label) });
      const st = await drawerOpen(menu);
      await s.check(`drawer @${width} ${L}: opens as a modal dialog from the keyboard`,
        st.open && st.modal && (await menu.getAttribute('aria-expanded')) === 'true',
        `open=${st.open} :modal=${st.modal} aria-expanded=${await menu.getAttribute('aria-expanded')}`);
      const first = await activeInfo(page);
      await s.check(`drawer @${width} ${L}: focus moves into the drawer`, first.inDialog === t.nav_main_label,
        `${first.tag} "${first.name}" in ${first.inDialog}`);

      // Background inert: neither the page's main content nor the top bar
      // can take focus, programmatically or by Tab.
      const inert = await page.evaluate(() => {
        const sel = 'a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])';
        const main = document.querySelector('main');
        const target = main && main.querySelector(sel);
        const menuBtn = document.querySelector('button[aria-controls]');
        const tried = [target, menuBtn].filter(Boolean);
        tried.forEach((el) => el.focus());
        const took = tried.filter((el) => document.activeElement === el);
        return {
          tried: tried.length,
          took: took.map((el) => el.getAttribute('aria-label') || el.textContent.trim().slice(0, 30)),
          mainHasFocusable: !!target,
          mainOutsideDialog: !!main && !main.closest('dialog'),
        };
      });
      await s.check(`drawer @${width} ${L}: page behind is inert while open`,
        inert.mainHasFocusable && inert.mainOutsideDialog && inert.tried === 2 && inert.took.length === 0,
        inert.took.length ? `took focus: ${inert.took.join(', ')}` : `main has a focusable=${inert.mainHasFocusable}, outside the dialog=${inert.mainOutsideDialog}`);
      const tabs = await tabStops(page, t.nav_main_label, 14);
      await s.check(`drawer @${width} ${L}: Tab stays inside the drawer`, tabs.allInside && tabs.distinct > 1, tabs.text);

      // Esc closes, focus returns to the menu button.
      await page.keyboard.press('Escape');
      await drawer.waitFor({ state: 'hidden', timeout: 5000 }).catch(() => {});
      const afterEsc = await drawerOpen(menu);
      const isMenuFocused = await menu.evaluate((b) => document.activeElement === b);
      await s.check(`drawer @${width} ${L}: Esc closes it and focus returns to the menu button`,
        !afterEsc.open && isMenuFocused && (await menu.getAttribute('aria-expanded')) === 'false',
        `open=${afterEsc.open} menu focused=${isMenuFocused} active=${JSON.stringify(await activeInfo(page))}`);

      // Esc then Enter with no frame between: the late `close` event from the
      // last dialog must not shut the new one (useModalDialog ignores a close
      // that arrives once the dialog is open again).
      let reopened = 0;
      for (let i = 0; i < 10; i += 1) {
        await page.keyboard.press('Enter');
        await page.keyboard.press('Escape');
        await page.keyboard.press('Enter');
        await page.waitForTimeout(100);
        if ((await drawerOpen(menu)).open) reopened += 1;
        await page.keyboard.press('Escape');
        await drawer.waitFor({ state: 'hidden', timeout: 5000 }).catch(() => {});
        await menu.focus();
      }
      await s.check(`drawer @${width} ${L}: a quick close-and-reopen stays open`, reopened === 10, `${reopened}/10 stayed open`);

      // Following a nav link closes it.
      await nextFrame(page);
      await page.keyboard.press('Enter');
      await drawer.waitFor({ state: 'visible', timeout: 5000 });
      await s.step(`drawer @${width} ${L}: follow the Form Manager link`, async () => {
        await drawer.getByRole('link', { name: exact(t.page_form_manager_title) }).click();
        await page.waitForURL(/\/forms\/form-manager/, { timeout: 30000 });
      }, { role: 'heading', name: exact(t.page_form_manager_title) });
      const afterNav = await drawerOpen(menu);
      await s.check(`drawer @${width} ${L}: following a nav link closes it`, afterNav.exists && !afterNav.open,
        `url=${new URL(page.url()).pathname} open=${afterNav.open}`);

      // Widening to the docked layout closes it.
      await nextFrame(page);
      await menu.focus();
      await s.step(`drawer @${width} ${L}: reopen before widening`, () => page.keyboard.press('Enter'),
        { role: 'dialog', name: exact(t.nav_main_label) });
      // Held by handle: at 1024 the button is display:none, out of the
      // accessibility tree, so the role query can no longer find it.
      const menuEl = await menu.elementHandle();
      await s.setViewport(1024);
      await page.waitForFunction(() => {
        const b = document.querySelector('button[aria-controls]');
        const d = b && document.getElementById(b.getAttribute('aria-controls'));
        return d && !d.open;
      }, null, { timeout: 5000 }).catch(() => {});
      const wide = await drawerOpen(menuEl);
      const mainFocusable = await page.evaluate(() => {
        const el = document.querySelector('main a[href], main button:not([disabled])');
        if (!el) return false;
        el.focus();
        return document.activeElement === el;
      });
      await s.check(`drawer @${width} ${L}: widening to 1024 closes it and frees the page`,
        !wide.open && mainFocusable && !(await menuEl.isVisible()),
        `open=${wide.open} main focusable=${mainFocusable} menu visible=${await menuEl.isVisible()}`);
    });
  }

  // ── 2. Modal: Form Manager's delete confirmation ───────────────────────
  await section(s, `modal ${L}`, async () => {
    await s.setViewport(1440);
    await page.emulateMedia({ reducedMotion: null });
    await s.go('/forms/form-manager', { role: 'row', name: new RegExp(esc(FORM)) }, `go form manager ${L}`);
    const row = page.getByRole('row', { name: new RegExp(esc(FORM)) });
    const del = row.getByRole('button', { name: exact(t.form_manager_delete) });
    const question = t.form_manager_delete_confirm.replace('{{name}}', FORM);
    const dialogSpec = { role: 'dialog', name: exact(question) };
    const modal = page.getByRole('dialog', { name: exact(question) });

    await s.step(`modal ${L}: open the delete confirmation`, () => del.click(), dialogSpec);
    const first = await activeInfo(page);
    await s.check(`modal ${L}: focus moves into the dialog`, first.inDialog === question, `${first.tag} "${first.name}"`);
    const fwd = await tabStops(page, question, 6);
    await s.check(`modal ${L}: Tab stays inside the dialog`, fwd.allInside && fwd.distinct === 2, fwd.text);
    const back = await tabStops(page, question, 6, 'Shift+Tab');
    await s.check(`modal ${L}: Shift+Tab stays inside the dialog`, back.allInside && back.distinct === 2, back.text);

    // A click on the backdrop: the bottom-right corner, checked to be
    // outside the dialog's box.
    const box = await modal.boundingBox();
    const vp = page.viewportSize();
    const pt = { x: vp.width - 10, y: vp.height - 10 };
    const outside = !!box && (pt.x > box.x + box.width || pt.y > box.y + box.height);
    await page.mouse.click(pt.x, pt.y);
    await modal.waitFor({ state: 'hidden', timeout: 5000 }).catch(() => {});
    const delFocused = await del.evaluate((b) => document.activeElement === b);
    await s.check(`modal ${L}: a backdrop click closes it and focus returns to Delete`,
      outside && !(await modal.isVisible()) && delFocused,
      `clicked outside=${outside} still visible=${await modal.isVisible()} Delete focused=${delFocused}`);

    // Reduced motion: nothing about the dialog animates.
    await page.emulateMedia({ reducedMotion: 'reduce' });
    try {
      await nextFrame(page);
      await del.click();
      await modal.waitFor({ state: 'visible', timeout: 5000 });
      const m = await motionOf(modal);
      await s.check(`modal ${L}: no motion under prefers-reduced-motion`, m.max <= NO_MOTION_S, m.text);
      await page.keyboard.press('Escape');
      await modal.waitFor({ state: 'hidden', timeout: 5000 });
    } finally {
      await page.emulateMedia({ reducedMotion: null });
    }
  });

  // ── 3. Sheet: Form Creator's preview ──────────────────────────────────
  await section(s, `sheet ${L}`, async () => {
    await s.setViewport(1440);
    await page.emulateMedia({ reducedMotion: null });
    const previewBtn = { role: 'button', name: exact(t.form_creator_preview) };
    await s.go('/forms/form-creator', previewBtn, `go form creator ${L}`);
    const sheetSpec = { role: 'dialog', name: exact(t.form_creator_preview) };
    const sheet = page.getByRole('dialog', { name: exact(t.form_creator_preview) });
    const opener = page.getByRole('button', { name: exact(t.form_creator_preview) });

    // Control: without the preference, the sheet does slide in. Proves the
    // reduced-motion check below measures something that can be non-zero.
    await s.click(previewBtn, sheetSpec, `sheet ${L}: open the preview`);
    const normal = await motionOf(sheet);
    await s.check(`sheet ${L}: slides in without reduced motion (control)`, normal.max > NO_MOTION_S, normal.text);

    const first = await activeInfo(page);
    await s.check(`sheet ${L}: focus moves into the sheet`, first.inDialog === t.form_creator_preview, `${first.tag} "${first.name}"`);
    const fwd = await tabStops(page, t.form_creator_preview, 6);
    await s.check(`sheet ${L}: Tab stays inside the sheet`, fwd.allInside && fwd.distinct >= 2, fwd.text);
    const back = await tabStops(page, t.form_creator_preview, 6, 'Shift+Tab');
    await s.check(`sheet ${L}: Shift+Tab stays inside the sheet`, back.allInside && back.distinct >= 2, back.text);

    // The sheet is at the inline end; the far left is backdrop.
    const box = await sheet.boundingBox();
    const outside = box && box.x > 40;
    await page.mouse.click(10, 450);
    await sheet.waitFor({ state: 'hidden', timeout: 5000 }).catch(() => {});
    const openerFocused = await opener.evaluate((b) => document.activeElement === b);
    await s.check(`sheet ${L}: a backdrop click closes it and focus returns to Preview`,
      outside && !(await sheet.isVisible()) && openerFocused,
      `clicked outside=${outside} still visible=${await sheet.isVisible()} opener focused=${openerFocused}`);

    await page.emulateMedia({ reducedMotion: 'reduce' });
    try {
      await nextFrame(page);
      await opener.click();
      await sheet.waitFor({ state: 'visible', timeout: 5000 });
      const m = await motionOf(sheet);
      await s.check(`sheet ${L}: no motion under prefers-reduced-motion`, m.max <= NO_MOTION_S, m.text);
      await page.keyboard.press('Escape');
      await sheet.waitFor({ state: 'hidden', timeout: 5000 });
    } finally {
      await page.emulateMedia({ reducedMotion: null });
    }
  });

  // ── 4. Tooltip (WCAG 1.4.13) on a question's icon-only Remove button ────
  await section(s, `tooltip ${L}`, async () => {
    await s.setViewport(1440);
    await s.go('/forms/form-creator', { role: 'button', name: exact(t.form_creator_preview) }, `go form creator for tooltip ${L}`);
    const addName = new RegExp(`^${esc(t.form_creator_add_block)} ${esc(t.form_creator_type_text)}$`);
    await s.click({ role: 'button', name: addName }, { role: 'button', name: exact(t.form_creator_remove_question) },
      `tooltip ${L}: add a text question`);
    const trigger = page.getByRole('button', { name: exact(t.form_creator_remove_question) }).first();
    // The bubble is aria-hidden (it repeats the button's name) and portalled
    // to <body>, so it has no role to query: it is found as body's
    // aria-hidden child carrying the button's name.
    const bubble = page.locator('body > [aria-hidden="true"]').filter({ hasText: exact(t.form_creator_remove_question) });

    // Mounted is not shown: the detail says which, so a CSS-only failure
    // (in the DOM, but visibility:hidden) reads as what it is.
    const state = async () => {
      const n = await bubble.count();
      if (!n) return 'not mounted';
      return `mounted, visibility:${await bubble.first().evaluate((e) => getComputedStyle(e).visibility)}`;
    };
    const showsWithin = (ms) => bubble.waitFor({ state: 'visible', timeout: ms }).then(() => true, () => false);
    const hidesWithin = (ms) => bubble.waitFor({ state: 'hidden', timeout: ms }).then(() => true, () => false);
    const park = () => page.mouse.move(700, 880, { steps: 4 });

    // Hover shows it; moving onto it keeps it.
    await trigger.hover();
    const shown = await showsWithin(3000);
    await s.check(`tooltip ${L}: hovering the trigger shows it`, shown, await state());
    const bb = await bubble.boundingBox().catch(() => null);
    if (bb) await page.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2, { steps: 4 });
    await s.UNSAFE_pause(800, 'persistence is the behaviour under test: outlast the 150ms leave grace and 300ms hover delay');
    const kept = shown && !!bb && await bubble.isVisible();
    await s.check(`tooltip ${L}: stays open while the pointer is on it`, kept, await state());

    // Control: leaving both trigger and bubble closes it, so the check above
    // can fail. Only meaningful if it was showing.
    await park();
    const left = await hidesWithin(3000);
    await s.check(`tooltip ${L}: closes once the pointer leaves (control)`, kept && left, `was open=${kept} closed=${left}`);

    // Esc dismisses a hovered tooltip.
    await trigger.hover();
    const beforeEsc = await showsWithin(3000);
    await page.keyboard.press('Escape');
    const escHidden = await hidesWithin(1000);
    await s.check(`tooltip ${L}: Esc dismisses it`, beforeEsc && escHidden, `shown before Esc=${beforeEsc} hidden after=${escHidden}`);
    await park();
    await hidesWithin(3000);

    // Keyboard focus shows it, at once. Reached with Shift+Tab from the
    // question's text field, which follows the button.
    await page.getByLabel(exact(t.form_creator_question_label)).first().focus();
    await page.keyboard.press('Shift+Tab');
    const onTrigger = await trigger.evaluate((b) => document.activeElement === b);
    const focusShown = await showsWithin(1000);
    await s.check(`tooltip ${L}: keyboard focus on the trigger shows it`, onTrigger && focusShown,
      `focus on trigger=${onTrigger} ${await state()} active=${JSON.stringify(await activeInfo(page))}`);
    await page.keyboard.press('Escape');
    const focusEsc = await hidesWithin(1000);
    const stillFocused = await trigger.evaluate((b) => document.activeElement === b);
    await s.check(`tooltip ${L}: Esc dismisses it without moving focus`, focusShown && focusEsc && stillFocused,
      `shown before Esc=${focusShown} hidden=${focusEsc} focus kept=${stillFocused}`);
  });

  // ── 5. Table: stacked labels at 375, focusable scroll region at 1440 ────
  for (const width of [375, 1440]) {
    await section(s, `table @${width} ${L}`, async () => {
      await s.setViewport(width);
      await s.go('/data/data-analysis', { role: 'cell', name: 'Water filter' }, `go data analysis @${width} ${L}`);
      const cells = await page.getByRole('row').filter({ has: page.getByRole('cell') }).first().getByRole('cell')
        .evaluateAll((tds) => tds.map((td) => {
          const before = getComputedStyle(td, '::before');
          return { label: td.getAttribute('data-label'), content: before.content, display: before.display };
        }));
      const want = [t.analytics_organization, t.analytics_answer_to_question];
      if (width === 375) {
        const ok = cells.length === 2 && cells.every((c, i) => c.content === `"${want[i]}"` && c.display !== 'none');
        await s.check(`table @375 ${L}: each cell shows its column label`, ok,
          cells.map((c) => `${c.content}/${c.display}`).join(', '));
      } else {
        const ok = cells.length === 2 && cells.every((c) => c.content === 'none' || c.content === 'normal');
        await s.check(`table @1440 ${L}: no per-cell labels when wide (control)`, ok,
          cells.map((c) => c.content).join(', '));
        const region = page.getByRole('region', { name: exact(t.analytics_table_caption) });
        const r = await region.evaluate((el) => {
          el.focus();
          return { tabindex: el.getAttribute('tabindex'), focused: document.activeElement === el, hasTable: !!el.querySelector('table') };
        });
        await s.check(`table @1440 ${L}: scroll region is focusable and named`,
          r.tabindex === '0' && r.focused && r.hasTable, JSON.stringify(r));
      }
    });
  }

  // ── 6. Toast timing ───────────────────────────────────────────────────
  await section(s, `toast ${L}`, async () => {
    await s.setViewport(1440);
    // Fake time that still flows on its own, fast-forwarded where the test
    // would otherwise sit through 8s timers. Installed last: it persists for
    // the rest of the session.
    await page.clock.install();
    await s.go('/forms/form-manager', { role: 'row', name: new RegExp(esc(FORM)) }, `go form manager for toasts ${L}`);
    const exportBtn = page.getByRole('row', { name: new RegExp(esc(FORM)) }).getByRole('button', { name: exact(t.export_button) });
    const region = page.getByRole('region', { name: exact(t.notifications_label) });
    const notice = region.getByRole('status').getByText(t.export_empty);
    const failure = region.getByRole('alert').getByText(t.export_failed);
    const away = async () => { await page.mouse.move(700, 880); };

    // Hovered: never dismissed.
    exportMode = 'empty';
    await away();
    await exportBtn.click();
    await notice.waitFor({ state: 'visible', timeout: 10000 });
    await notice.hover();
    await page.clock.fastForward(AUTO_DISMISS_MS * 2);
    await s.check(`toast ${L}: notice stays while hovered (16s)`, await notice.isVisible());
    // Pointer leaves: the rest of the 8s runs, then it goes.
    await away();
    await page.clock.fastForward(AUTO_DISMISS_MS / 2);
    const midway = await notice.isVisible();
    await page.clock.fastForward(AUTO_DISMISS_MS / 2 + 1000);
    const goneAfter = await notice.waitFor({ state: 'hidden', timeout: 3000 }).then(() => true, () => false);
    await s.check(`toast ${L}: notice goes ~8s after the pointer leaves`, midway && goneAfter,
      `visible at 4s=${midway} gone by 9s=${goneAfter}`);

    // Focus inside: never dismissed.
    await exportBtn.focus();
    await page.keyboard.press('Enter');
    await notice.waitFor({ state: 'visible', timeout: 10000 });
    const dismissBtn = region.getByRole('status').getByRole('button', { name: exact(t.action_dismiss) });
    await dismissBtn.focus();
    await page.clock.fastForward(AUTO_DISMISS_MS * 2);
    await s.check(`toast ${L}: notice stays while focus is inside it (16s)`, await notice.isVisible());
    await exportBtn.focus();
    await page.clock.fastForward(AUTO_DISMISS_MS + 1000);
    const goneAfterBlur = await notice.waitFor({ state: 'hidden', timeout: 3000 }).then(() => true, () => false);
    await s.check(`toast ${L}: notice goes after focus leaves`, goneAfterBlur);

    // Untouched: goes on its own within ~8s.
    await exportBtn.click();
    await notice.waitFor({ state: 'visible', timeout: 10000 });
    await away();
    await page.clock.fastForward(AUTO_DISMISS_MS - 1000);
    const at7 = await notice.isVisible();
    await page.clock.fastForward(2000);
    const stillAt9 = await notice.waitFor({ state: 'hidden', timeout: 3000 }).then(() => false, () => true);
    await s.check(`toast ${L}: untouched notice is gone after ~8s`, at7 && !stillAt9, `visible at 7s=${at7} still visible at 9s=${stillAt9}`);

    // Errors never time out.
    exportMode = 'fail';
    await s.withExpectedErrors(/500|Failed to load resource|synthetic failure/i, async () => {
      await exportBtn.click();
      await failure.waitFor({ state: 'visible', timeout: 10000 });
    });
    await away();
    await exportBtn.focus(); // focus outside the toast
    await page.clock.fastForward(AUTO_DISMISS_MS * 3);
    await s.check(`toast ${L}: error is still there after 24s`, await failure.isVisible());
    await region.getByRole('alert').getByRole('button', { name: exact(t.action_dismiss) }).click();
    const dismissed = await failure.waitFor({ state: 'hidden', timeout: 3000 }).then(() => true, () => false);
    await s.check(`toast ${L}: error goes when dismissed`, dismissed);
  });

  return s.finish();
}

(async () => {
  let failed = 0;
  for (const locale of ['eng', 'spa']) {
    const r = await run(locale);
    failed += r.failed.length;
  }
  process.exit(failed ? 1 : 0);
})();
