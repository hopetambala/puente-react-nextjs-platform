// The route guard in pages/_app.js lets a visitor with no session see only
// these pages. Everything else sends them to sign-in.
const { isPublicPath } = require('app/modules/user/public-paths');

describe('isPublicPath', () => {
  it.each([
    '/',
    '/account/login',
    '/account/register',
    '/account/verify',
    '/account/reset',
  ])('lets a signed-out visitor open %s', (path) => {
    expect(isPublicPath(path)).toBe(true);
  });

  it('keeps account settings behind sign-in', () => {
    expect(isPublicPath('/account/management')).toBe(false);
  });

  it('keeps account settings behind sign-in whatever the query string', () => {
    expect(isPublicPath('/account/management?objectId=abc123')).toBe(false);
  });

  it('keeps account settings behind sign-in in every language', () => {
    expect(isPublicPath('/spa/account/management')).toBe(false);
    expect(isPublicPath('/hat/account/management')).toBe(false);
  });

  it('still treats a public page as public under a language prefix', () => {
    expect(isPublicPath('/spa/account/login')).toBe(true);
  });

  it('keeps an app page behind sign-in', () => {
    expect(isPublicPath('/quick-start')).toBe(false);
  });
});
