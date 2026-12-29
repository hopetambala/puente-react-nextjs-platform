const nextConfig = require('../next.config');

describe('redirects', () => {
  it('sends the retired reset page to the page that requests a reset', async () => {
    expect(await nextConfig.redirects()).toContainEqual({
      source: '/account/reset',
      destination: '/account/login/reset-login',
      permanent: false,
    });
  });
});
