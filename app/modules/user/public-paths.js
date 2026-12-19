import { stripLocalePrefix } from 'app/modules/i18n/languages'

/**
 * The only pages a visitor with no session may open. The route guard in
 * pages/_app.js sends everyone else to sign-in.
 *
 * Written without locale prefixes or query strings; isPublicPath strips both.
 */
const PUBLIC_PATHS = [
  '/',
  '/account/login',
  '/account/login/reset-login',
  '/account/verify',
  '/account/verify/redirect',
  '/account/register',
  '/account/reset',
  // Not /account/management: it shows and edits the signed-in person's own
  // account, so it needs a session like every other app page.
]

const isPublicPath = (url) => PUBLIC_PATHS.includes(stripLocalePrefix(url))

export { isPublicPath, PUBLIC_PATHS }
