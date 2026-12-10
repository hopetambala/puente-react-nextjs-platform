/**
 * Auth flows: sign-in, register, reset-login, account details, verify and
 * account deactivation, in English and Spanish, at a phone (375) and a desktop
 * (1440) width.
 *
 * Runs in the synthetic world (e2e/lib/synthetic-world.mjs): no real login, no
 * real Parse. Each scenario adds its own page-level stubs on top of the world
 * (page routes take precedence over the world's context route), records what
 * the page sent, and removes them when it is done. Every person, address and
 * password here is invented.
 *
 *   E2E_BASE=http://localhost:3003 node e2e/suites/auth-flows.mjs
 *
 * Assertions are on roles, accessible names and catalog text
 * (public/locales/{eng,spa}/common.json), never on CSS classes.
 */
import { expect } from '@playwright/test';
import { readFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

import { BASE, openSession } from '../lib/harness.mjs';
import { installWorld, USER } from '../lib/synthetic-world.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const catalog = (locale) => JSON.parse(readFileSync(join(HERE, '..', '..', 'public', 'locales', locale, 'common.json'), 'utf8'));

const LOCALES = ['eng', 'spa'];
const WIDTHS = [{ width: 375, height: 812 }, { width: 1440, height: 900 }];
const APP_HOST = new URL(BASE).host;

// ── Invented people ─────────────────────────────────────────────────────────
const GRACE = {
  objectId: 'USRs000077',
  username: 'grace@example.org',
  firstname: 'Grace',
  lastname: 'Example',
  organization: 'Example Health Trust',
  phonenumber: '8095550100',
  email: 'grace@example.org',
};
const TYPED_PASSWORD = 'Example-pass-42';

// ── Small helpers ───────────────────────────────────────────────────────────
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** A label/name that starts with the catalog text (labels carry a " *"). */
const starts = (s) => new RegExp(`^\\s*${esc(s)}`);
const exactly = (s) => new RegExp(`^\\s*${esc(s)}\\s*$`);
const json = (route, status, body) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
/** True when `assertion` holds within `timeout`; never throws. */
const holds = (assertion) => assertion.then(() => true, () => false);

/** Off-app requests whose path matches. Never matches the app's own server. */
const offApp = (test) => (url) => url.host !== APP_HOST && test(url.pathname);
const LOGIN = offApp((p) => /\/login$/.test(p));
const fn = (name) => offApp((p) => p.endsWith(`/functions/${name}`));

/**
 * Stub one Parse endpoint on the page for the length of a scenario, recording
 * every request body. `respond(route, body, n)` answers; n counts from 1.
 */
async function stub(page, matcher, respond) {
  const calls = [];
  const handler = async (route) => {
    let body = {};
    try { body = JSON.parse(route.request().postData() || '{}'); } catch { body = {}; }
    calls.push(body);
    return respond(route, body, calls.length);
  };
  await page.route(matcher, handler);
  return { calls, off: () => page.unroute(matcher, handler) };
}

/** A Parse _User as the login endpoint answers it. */
const loginBody = (user, extra = {}) => ({
  ...user, sessionToken: 'r:synthetic-auth-flows', createdAt: '2026-01-04T10:05:00.000Z', updatedAt: '2026-01-04T10:05:00.000Z', ...extra,
});
/** A _User encoded as a Parse object, so the SDK decodes it (`.attributes`, `.toJSON()`). */
const parseUserObject = (user) => ({ ...user, __type: 'Object', className: '_User' });

// The browser logs failed loads as console errors. These scenarios cause them
// on purpose: a 404 for a wrong password, an abort for offline, a 400 for a
// failed cloud function.
const EXPECTED_NET = /status of (400|404)|Failed to load resource|net::ERR_/i;

(async () => {
  let anyFailed = false;

  for (const locale of LOCALES) {
    const c = catalog(locale);
    const s = await openSession({
      suite: `auth-flows-${locale}`,
      locale,
      beforePage: installWorld,
      owned: [/\/account\//],
    });
    const { page } = s;
    const alertWith = (text) => page.getByRole('alert').filter({ hasText: text });
    const onPath = (suffix) => new URL(page.url()).pathname.replace(/^\/spa(?=\/|$)/, '').replace(/\/$/, '') === suffix;
    const waitPath = (suffix, timeout = 15000) => page
      .waitForURL((u) => u.pathname.replace(/^\/spa(?=\/|$)/, '').replace(/\/$/, '') === suffix, { timeout })
      .then(() => true, () => false);
    const storedUser = () => page.evaluate(() => localStorage.getItem('user'));
    const SIGN_IN = { role: 'button', name: exactly(c.sign_in) };

    for (const { width, height } of WIDTHS) {
      await s.setViewport(width, height);
      const at = `@ ${width} ${locale}`;
      console.log(`\n[${locale.toUpperCase()} ${width}px]`);

      // ── 1. SIGN-IN ───────────────────────────────────────────────────────
      console.log('  sign-in');
      await s.go('/account/login', SIGN_IN, `open sign-in ${at}`);

      // The skip link is the first Tab stop, before the brand column and form.
      await page.keyboard.press('Tab');
      const skip = page.getByRole('link', { name: exactly(c.skip_to_content) });
      const skipFirst = await skip.evaluate((el) => el === document.activeElement).catch(() => false);
      const firstStop = await page.evaluate(() => document.activeElement?.textContent?.trim().slice(0, 40) ?? '');
      await s.check(`sign-in: the skip link is the first Tab stop ${at}`, skipFirst, `first stop: ${JSON.stringify(firstStop)}`);

      // Wrong password, submitted with Enter from the password field.
      {
        const login = await stub(page, LOGIN, (r) => json(r, 404, { code: 101, error: 'Invalid username/password.' }));
        try {
          let shown = false;
          await s.withExpectedErrors(EXPECTED_NET, async () => {
            await page.getByLabel(starts(c.login_field_email)).fill(GRACE.username);
            const pw = page.getByLabel(starts(c.login_field_password));
            await pw.fill('not-the-example-password');
            await pw.press('Enter');
            shown = await holds(expect(alertWith(c.auth_error_invalid_credentials)).toBeVisible({ timeout: 15000 }));
          });
          await s.check(`sign-in: Enter in the password field submits ${at}`,
            login.calls.length === 1 && login.calls[0].password === 'not-the-example-password',
            `${login.calls.length} /login request(s)`);
          await s.check(`sign-in: a wrong password shows auth_error_invalid_credentials in an alert ${at}`, shown,
            shown ? c.auth_error_invalid_credentials : 'no alert with the catalog text');
        } finally { await login.off(); }
      }

      // Offline: the /login request never reaches a server.
      await s.go('/account/login', SIGN_IN, `reopen sign-in (offline) ${at}`);
      {
        const login = await stub(page, LOGIN, (r) => r.abort('internetdisconnected'));
        try {
          let shown = false;
          await s.withExpectedErrors(EXPECTED_NET, async () => {
            await page.getByLabel(starts(c.login_field_email)).fill(GRACE.username);
            await page.getByLabel(starts(c.login_field_password)).fill(TYPED_PASSWORD);
            await page.getByRole('button', { name: exactly(c.sign_in) }).click();
            // The Parse SDK retries a failed connection with backoff before it gives up.
            shown = await holds(expect(alertWith(c.auth_error_offline)).toBeVisible({ timeout: 30000 }));
          });
          await s.check(`sign-in: an offline failure shows auth_error_offline in an alert ${at}`, shown,
            `${login.calls.length} attempt(s); ${shown ? c.auth_error_offline : 'no alert with the catalog text'}`);
        } finally { await login.off(); }
      }

      // Deactivated: Parse accepts the password, the app refuses the account.
      await s.go('/account/login', SIGN_IN, `reopen sign-in (deactivated) ${at}`);
      {
        const login = await stub(page, LOGIN, (r) => json(r, 200, loginBody(GRACE, { deactivated: true })));
        try {
          await page.getByLabel(starts(c.login_field_email)).fill(GRACE.username);
          await page.getByLabel(starts(c.login_field_password)).fill(TYPED_PASSWORD);
          await page.getByRole('button', { name: exactly(c.sign_in) }).click();
          const shown = await holds(expect(alertWith(c.auth_error_deactivated)).toBeVisible({ timeout: 15000 }));
          await s.check(`sign-in: a deactivated account shows auth_error_deactivated in an alert ${at}`, shown,
            `${login.calls.length} /login request(s)`);
          const stored = await storedUser();
          await s.check(`sign-in: a deactivated account stays on sign-in, signed out ${at}`,
            onPath('/account/login') && stored === null, `${new URL(page.url()).pathname}, stored user: ${stored ? 'yes' : 'none'}`);
        } finally { await login.off(); }
      }

      // Deactivated, refused by the server: cloudcode's beforeLogin rejects the
      // login itself with OPERATION_FORBIDDEN (119), so no user comes back.
      await s.go('/account/login', SIGN_IN, `reopen sign-in (refused by the server) ${at}`);
      {
        const login = await stub(page, LOGIN, (r) => json(r, 400, {
          code: 119, error: 'This account has been deactivated. Contact your organization administrator.',
        }));
        try {
          let shown = false;
          await s.withExpectedErrors(EXPECTED_NET, async () => {
            await page.getByLabel(starts(c.login_field_email)).fill(GRACE.username);
            await page.getByLabel(starts(c.login_field_password)).fill(TYPED_PASSWORD);
            await page.getByRole('button', { name: exactly(c.sign_in) }).click();
            shown = await holds(expect(alertWith(c.auth_error_deactivated)).toBeVisible({ timeout: 15000 }));
          });
          await s.check(`sign-in: the server refusing a deactivated account shows auth_error_deactivated ${at}`, shown,
            `${login.calls.length} /login request(s)`);
        } finally { await login.off(); }
      }

      // ── 2. REGISTER ──────────────────────────────────────────────────────
      console.log('  register');
      const REGISTER = { role: 'button', name: exactly(c.register_submit) };
      await s.go('/account/register', REGISTER, `open register ${at}`);
      {
        const select = page.getByLabel(starts(c.register_field_organization));
        await holds(expect(select.locator('option', { hasText: USER.organization })).toHaveCount(1, { timeout: 15000 }));
        const tag = await select.evaluate((el) => el.tagName).catch(() => 'missing');
        const chosen = tag === 'SELECT'
          ? await select.selectOption({ label: USER.organization }).then(() => select.inputValue()).catch(() => '')
          : '';
        await s.check(`register: the organization picker is a native <select> that takes a choice ${at}`,
          tag === 'SELECT' && chosen === USER.organization, `<${tag.toLowerCase()}> value=${JSON.stringify(chosen)}`);
      }

      // Empty submit: errors linked to their fields, and announced through focus.
      await s.go('/account/register', REGISTER, `reopen register (empty) ${at}`);
      {
        const signup = await stub(page, fn('signup'), (r) => json(r, 200, { result: parseUserObject(GRACE) }));
        try {
          await page.getByRole('button', { name: exactly(c.register_submit) }).click();
          await holds(expect(page.getByText(c.register_error_email_required)).toBeVisible({ timeout: 10000 }));
          const fields = [
            [c.register_field_organization, c.register_error_organization],
            [c.register_field_email, c.register_error_email_required],
            [c.register_field_password, c.register_error_password],
          ];
          const states = [];
          for (const [label, message] of fields) {
            const state = await page.getByLabel(starts(label)).first().evaluate((el) => {
              const id = el.getAttribute('aria-describedby');
              const msg = id ? document.getElementById(id) : null;
              return {
                invalid: el.getAttribute('aria-invalid'),
                described: msg ? msg.textContent.trim() : null,
              };
            }).catch(() => ({ invalid: null, described: null }));
            states.push({ label, message, ...state });
          }
          const unlinked = states.filter((st) => st.invalid !== 'true' || st.described !== st.message);
          await s.check(`register: empty-submit errors are linked to their fields (aria-invalid + aria-describedby) ${at}`,
            unlinked.length === 0,
            unlinked.length ? unlinked.map((st) => `${st.label}: invalid=${st.invalid} described=${JSON.stringify(st.described)}`).join('; ') : `${states.length} fields`);
          // Announced by focus, not by live regions: the submit moves focus to
          // the first invalid field, and a screen reader reads its label,
          // "invalid" and its description (the error). A live region per field
          // would fire every error at once over that announcement.
          const first = await page.evaluate(() => {
            const el = document.activeElement;
            const id = el?.getAttribute('aria-describedby');
            const msg = id ? document.getElementById(id) : null;
            return {
              name: el?.getAttribute('name') ?? el?.tagName,
              invalid: el?.getAttribute('aria-invalid'),
              described: msg ? msg.textContent.trim() : null,
            };
          });
          await s.check(`register: empty submit moves focus to the first invalid field, which reads its error ${at}`,
            first.name === 'organization' && first.invalid === 'true' && first.described === c.register_error_organization,
            `focus on "${first.name}", invalid=${first.invalid}, described=${JSON.stringify(first.described)}`);
          await s.check(`register: an empty form sends nothing ${at}`, signup.calls.length === 0, `${signup.calls.length} signup call(s)`);
        } finally { await signup.off(); }
      }

      // Success. Phone is optional (no asterisk, and the schema says so), so it is left empty.
      await s.go('/account/register', REGISTER, `reopen register (success) ${at}`);
      {
        const signup = await stub(page, fn('signup'), (r) => json(r, 200, { result: parseUserObject(GRACE) }));
        try {
          const select = page.getByLabel(starts(c.register_field_organization));
          await holds(expect(select.locator('option', { hasText: USER.organization })).toHaveCount(1, { timeout: 15000 }));
          await page.getByLabel(starts(c.register_field_first_name)).fill(GRACE.firstname);
          await page.getByLabel(starts(c.register_field_last_name)).fill(GRACE.lastname);
          await select.selectOption({ label: USER.organization });
          await page.getByLabel(starts(c.register_field_email)).fill(GRACE.email);
          await page.getByLabel(starts(c.register_field_password)).fill(TYPED_PASSWORD);
          await page.getByLabel(starts(c.register_field_password_confirm)).fill(TYPED_PASSWORD);
          await page.getByRole('button', { name: exactly(c.register_submit) }).click();
          const landed = await waitPath('/quick-start');
          const sent = signup.calls[0] ?? {};
          const errors = landed ? '' : (await page.locator('main').innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 160);
          await s.check(`register: a valid form sends signup with the chosen organization ${at}`,
            signup.calls.length === 1 && sent.organization === USER.organization && sent.email === GRACE.email,
            signup.calls.length ? `organization=${JSON.stringify(sent.organization)} email=${JSON.stringify(sent.email)}` : `no signup request; page says: ${errors}`);
          await s.check(`register: a successful signup goes to /quick-start ${at}`, landed, new URL(page.url()).pathname);
        } finally { await signup.off(); }
      }

      // The same, with the optional phone filled in: proves the redirect on its
      // own, separately from whether an empty phone is accepted above.
      await s.go('/account/register', REGISTER, `reopen register (success with phone) ${at}`);
      {
        const signup = await stub(page, fn('signup'), (r) => json(r, 200, { result: parseUserObject(GRACE) }));
        try {
          const select = page.getByLabel(starts(c.register_field_organization));
          await holds(expect(select.locator('option', { hasText: USER.organization })).toHaveCount(1, { timeout: 15000 }));
          await select.selectOption({ label: USER.organization });
          await page.getByLabel(starts(c.register_field_email)).fill(GRACE.email);
          await page.getByLabel(starts(c.register_field_phone)).fill(GRACE.phonenumber);
          await page.getByLabel(starts(c.register_field_password)).fill(TYPED_PASSWORD);
          await page.getByLabel(starts(c.register_field_password_confirm)).fill(TYPED_PASSWORD);
          await page.getByRole('button', { name: exactly(c.register_submit) }).click();
          const landed = await waitPath('/quick-start');
          const sent = signup.calls[0] ?? {};
          await s.check(`register: with a phone, signup is sent and goes to /quick-start ${at}`,
            signup.calls.length === 1 && sent.phonenumber === GRACE.phonenumber && landed,
            `${signup.calls.length} signup call(s); ended on ${new URL(page.url()).pathname}`);
        } finally { await signup.off(); }
      }

      // ── 3. RESET-LOGIN ("forgot password") ───────────────────────────────
      console.log('  reset-login');
      await s.go('/account/login/reset-login', { role: 'heading', name: exactly(c.account_reset_title) }, `open reset-login ${at}`);
      {
        const queryUser = await stub(page, fn('queryUser'), (r) => json(r, 200, { result: GRACE }));
        const sendMessage = await stub(page, fn('sendMessage'), (r) => json(r, 200, { result: 'sent' }));
        try {
          const emailRadio = page.getByRole('radio', { name: exactly(c.account_reset_channel_email) });
          const textRadio = page.getByRole('radio', { name: exactly(c.account_reset_channel_text) });
          const submitFor = (key) => page.getByRole('button', { name: exactly(c[key]) });
          const startedOnEmail = await emailRadio.isChecked();
          await emailRadio.focus();
          await page.keyboard.press('ArrowDown');
          const down = await holds(expect(textRadio).toBeChecked({ timeout: 3000 }))
            && await holds(expect(submitFor('account_reset_submit_text')).toBeVisible({ timeout: 3000 }));
          await page.keyboard.press('ArrowUp');
          const up = await holds(expect(emailRadio).toBeChecked({ timeout: 3000 }))
            && await holds(expect(submitFor('account_reset_submit_email')).toBeVisible({ timeout: 3000 }));
          await s.check(`reset-login: arrow keys switch the channel radios ${at}`, startedOnEmail && down && up,
            `starts on email=${startedOnEmail}, ArrowDown→text=${down}, ArrowUp→email=${up}`);

          // Send by text, chosen with the keyboard, and confirm it is the channel sent.
          await page.keyboard.press('ArrowDown');
          await page.getByLabel(starts(c.account_reset_field)).fill(GRACE.username);
          await submitFor('account_reset_submit_text').click();
          const toast = page.getByRole('region', { name: exactly(c.notifications_label) })
            .getByRole('status').filter({ hasText: c.account_reset_sent });
          const announced = await holds(expect(toast).toBeVisible({ timeout: 15000 }));
          await s.check(`reset-login: the success toast is announced in the notifications status region ${at}`, announced,
            announced ? c.account_reset_sent : 'no status with the catalog text');
          const sent = sendMessage.calls[0] ?? {};
          await s.check(`reset-login: the reset goes by the channel picked with the keyboard ${at}`,
            queryUser.calls[0]?.username === GRACE.username && sent.restParamsData?.path === 'text',
            `queryUser(${JSON.stringify(queryUser.calls[0]?.username)}), sendMessage path=${JSON.stringify(sent.restParamsData?.path)}`);
        } finally { await queryUser.off(); await sendMessage.off(); }
      }

      // ── 4. ACCOUNT DETAILS (/account/reset?objectId=…) ───────────────────
      console.log('  account details');
      {
        const lookup = await stub(page, fn('retrieveUserByObjectId'), (r) => json(r, 200, { result: parseUserObject(GRACE) }));
        const update = await stub(page, fn('updateUser'), (r, body) => json(r, 200, { result: { ...GRACE, ...body.userObject } }));
        const login = await stub(page, LOGIN, (r) => json(r, 200, loginBody(GRACE)));
        try {
          await s.go(`/account/reset?objectId=${GRACE.objectId}`, { label: starts(c.register_field_first_name) }, `open account details ${at}`);
          const prefills = [
            [c.register_field_first_name, GRACE.firstname],
            [c.register_field_last_name, GRACE.lastname],
            [c.register_field_organization, GRACE.organization],
            [c.register_field_phone, GRACE.phonenumber],
            [c.register_field_email, GRACE.email],
          ];
          const wrong = [];
          for (const [label, value] of prefills) {
            const field = page.getByLabel(starts(label));
            if (!await holds(expect(field).toHaveValue(value, { timeout: 10000 }))) {
              wrong.push(`${label}=${JSON.stringify(await field.inputValue().catch(() => null))}`);
            }
          }
          await s.check(`account details: fields are prefilled from the link's account ${at}`,
            wrong.length === 0 && lookup.calls[0]?.objectId === GRACE.objectId,
            wrong.length ? wrong.join('; ') : `retrieveUserByObjectId(${lookup.calls[0]?.objectId})`);

          const pw = page.getByLabel(starts(c.register_field_password));
          const type = await pw.getAttribute('type').catch(() => null);
          await s.check(`account details: the new password input is type=password ${at}`, type === 'password', `type=${type}`);

          await pw.fill(TYPED_PASSWORD);
          await page.getByRole('button', { name: exactly(c.continue) }).click();
          const landed = await waitPath('/quick-start');
          const upd = update.calls[0] ?? {};
          await s.check(`account details: submit sends updateUser for the link's account ${at}`,
            update.calls.length === 1 && upd.objectId === GRACE.objectId && upd.userObject?.password === TYPED_PASSWORD
              && upd.userObject?.email === GRACE.email,
            `${update.calls.length} call(s), objectId=${upd.objectId}`);
          const li = login.calls[0] ?? {};
          await s.check(`account details: then signs in with the typed password ${at}`,
            login.calls.length === 1 && li.username === GRACE.username && li.password === TYPED_PASSWORD,
            `${login.calls.length} /login request(s), username=${JSON.stringify(li.username)}, typed password sent=${li.password === TYPED_PASSWORD}`);
          await s.check(`account details: and goes to /quick-start ${at}`, landed, new URL(page.url()).pathname);
        } finally { await lookup.off(); await update.off(); await login.off(); }
      }

      // ── 5. VERIFY / VERIFY-REDIRECT ──────────────────────────────────────
      console.log('  verify');
      const VERIFIED = { role: 'heading', name: exactly(c.account_verified_title) };
      await s.go(`/account/verify?objectId=${GRACE.objectId}`, VERIFIED, `open verify ${at}`);
      {
        const status = page.getByRole('status').filter({ hasText: c.account_verified_title });
        const shown = await holds(expect(status).toBeVisible({ timeout: 10000 }));
        const incomplete = await alertWith(c.account_verify_missing_body).isVisible();
        await s.check(`verify: the verified status shows ${at}`, shown && !incomplete,
          `status=${shown}, incomplete-link alert also shown=${incomplete}`);
      }

      await s.go('/account/verify', { role: 'heading', name: exactly(c.account_verify_missing_title) }, `open verify without an account ${at}`);
      await s.check(`verify: a link missing its account shows the incomplete-link alert ${at}`,
        await holds(expect(alertWith(c.account_verify_missing_body)).toBeVisible({ timeout: 10000 })), c.account_verify_missing_title);

      {
        const update = await stub(page, fn('updateUser'), (r) => json(r, 200, { result: { ...GRACE, adminVerified: true } }));
        try {
          await s.go(`/account/verify/redirect?objectId=${GRACE.objectId}`, { role: 'heading' }, `open verify-redirect ${at}`);
          const arrived = await waitPath('/account/verify');
          const query = new URL(page.url()).searchParams.get('objectId');
          const shown = arrived && await holds(expect(page.getByRole('status').filter({ hasText: c.account_verified_title })).toBeVisible({ timeout: 10000 }));
          const u = update.calls[0] ?? {};
          await s.check(`verify-redirect: admin verification marks the account and shows verified ${at}`,
            update.calls.length >= 1 && u.objectId === GRACE.objectId && u.userObject?.adminVerified === true && shown && query === GRACE.objectId,
            `${update.calls.length} updateUser call(s); ended on ${new URL(page.url()).pathname}${new URL(page.url()).search}`);
        } finally { await update.off(); }
      }

      {
        const update = await stub(page, fn('updateUser'), (r) => json(r, 400, { code: 141, error: 'Example failure' }));
        try {
          let shown = false;
          await s.withExpectedErrors(EXPECTED_NET, async () => {
            await s.go(`/account/verify/redirect?objectId=${GRACE.objectId}`, { role: 'heading', name: exactly(c.account_hold_on) }, `open verify-redirect (failing) ${at}`);
            shown = await holds(expect(alertWith(c.auth_error_generic)).toBeVisible({ timeout: 15000 }));
          });
          await s.check(`verify-redirect: a failed admin verification shows the alert instead of hanging ${at}`,
            shown && onPath('/account/verify/redirect'),
            `${update.calls.length} updateUser call(s); alert=${shown}; on ${new URL(page.url()).pathname}`);
        } finally { await update.off(); }
      }

      // ── 6. ACCOUNT SETTINGS: DEACTIVATION ────────────────────────────────
      console.log('  account settings');
      {
        const update = await stub(page, fn('updateUser'), (r, body) => json(r, 200, { result: { ...USER, ...body.userObject } }));
        try {
          const DELETE = { role: 'button', name: exactly(c.account_delete_user) };
          await s.go('/account/management', DELETE, `open account settings ${at}`);
          await holds(expect(page.getByLabel(starts(c.register_field_email))).toHaveValue(USER.email, { timeout: 10000 }));
          const del = page.getByRole('button', { name: exactly(c.account_delete_user) });
          const dialog = page.getByRole('dialog', { name: exactly(c.account_delete_confirm) });
          const deleteFocused = () => del.evaluate((el) => el === document.activeElement).catch(() => false);

          await del.click();
          const opened = await holds(expect(dialog).toBeVisible({ timeout: 5000 }));
          await s.check(`account settings: Delete opens a confirmation dialog ${at}`, opened, c.account_delete_confirm);

          await page.keyboard.press('Escape');
          const escClosed = await holds(expect(dialog).toBeHidden({ timeout: 5000 }));
          const escFocus = await deleteFocused();
          await s.check(`account settings: Esc closes the dialog, changes nothing, focus back on Delete ${at}`,
            escClosed && escFocus && update.calls.length === 0,
            `closed=${escClosed}, focus on Delete=${escFocus}, updateUser calls=${update.calls.length}`);

          await del.click();
          await holds(expect(dialog).toBeVisible({ timeout: 5000 }));
          await dialog.getByRole('button', { name: exactly(c.action_cancel) }).click();
          const cancelClosed = await holds(expect(dialog).toBeHidden({ timeout: 5000 }));
          const cancelFocus = await deleteFocused();
          await s.check(`account settings: Cancel closes the dialog, changes nothing, focus back on Delete ${at}`,
            cancelClosed && cancelFocus && update.calls.length === 0,
            `closed=${cancelClosed}, focus on Delete=${cancelFocus}, updateUser calls=${update.calls.length}`);

          await del.click();
          await holds(expect(dialog).toBeVisible({ timeout: 5000 }));
          await dialog.getByRole('button', { name: exactly(c.account_delete_confirm_action) }).click();
          const landed = await waitPath('/account/login');
          const u = update.calls[0] ?? {};
          await s.check(`account settings: confirming sends updateUser with active:false ${at}`,
            update.calls.length === 1 && u.objectId === USER.objectId && u.userObject?.active === false,
            `${update.calls.length} call(s), objectId=${u.objectId}, active=${JSON.stringify(u.userObject?.active)}`);
          await s.check(`account settings: confirming goes to sign-in ${at}`, landed, new URL(page.url()).pathname);
          // The dialog promises "You will be signed out".
          const stored = await storedUser();
          await s.check(`account settings: confirming signs the person out ${at}`, stored === null,
            stored ? 'the stored user is still there after deactivation' : 'no stored user');
        } finally { await update.off(); }
      }
    }

    const { failed } = await s.finish();
    if (failed.length) anyFailed = true;
  }

  process.exit(anyFailed ? 1 : 0);
})();
