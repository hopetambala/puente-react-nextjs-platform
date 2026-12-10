/**
 * authErrorKey against the errors the real Parse SDK and Server produce (the
 * earmark in docs/responsive-a11y-overhaul.md).
 *
 * The unit tests feed authErrorKey hand-made errors. These make the real SDK
 * fail the way a coordinator's sign-in, sign-up or session fails, and check
 * each lands on the catalog key the page shows, never Parse's English.
 *
 * Not covered here: requestPasswordReset for an unknown email (205). The test
 * server has no email adapter, so it refuses every reset before looking the
 * address up.
 *
 * Run with: yarn test:integration
 */

const { initParse, Parse } = require('../../../integration/parseClient');
const { authErrorKey } = require('../../../../app/modules/user/authErrors');

const reject = async (promise) => {
  try {
    await promise;
  } catch (error) {
    return error;
  }
  throw new Error('expected the call to fail');
};

beforeAll(async () => {
  initParse();
  const user = new Parse.User();
  user.set({ username: 'ana@example.org', password: 'correct-horse', email: 'ana@example.org' });
  await user.signUp(null, { useMasterKey: true });
  await Parse.User.logOut();
});

afterAll(async () => {
  const users = await new Parse.Query(Parse.User).find({ useMasterKey: true });
  await Parse.Object.destroyAll(users, { useMasterKey: true });
});

describe('authErrorKey with real Parse errors', () => {
  it('a wrong password is "invalid credentials"', async () => {
    const error = await reject(Parse.User.logIn('ana@example.org', 'wrong'));
    expect(error.code).toBe(Parse.Error.OBJECT_NOT_FOUND);
    expect(authErrorKey(error)).toBe('auth_error_invalid_credentials');
  });

  it('an unknown account is the same message, not a hint that it exists', async () => {
    const error = await reject(Parse.User.logIn('nobody@example.org', 'whatever'));
    expect(authErrorKey(error)).toBe('auth_error_invalid_credentials');
  });

  it('registering a taken username says so', async () => {
    const twin = new Parse.User();
    twin.set({ username: 'ana@example.org', password: 'x1234567', email: 'other@example.org' });
    const error = await reject(twin.signUp());
    expect(error.code).toBe(Parse.Error.USERNAME_TAKEN);
    expect(authErrorKey(error)).toBe('auth_error_username_taken');
  });

  it('registering a taken email says so', async () => {
    const twin = new Parse.User();
    twin.set({ username: 'someone-else', password: 'x1234567', email: 'ana@example.org' });
    const error = await reject(twin.signUp());
    expect(error.code).toBe(Parse.Error.EMAIL_TAKEN);
    expect(authErrorKey(error)).toBe('auth_error_email_taken');
  });

  it('an expired or invalid session asks to sign in again', async () => {
    // me(), not become(): the Node SDK refuses become() server-side, and both
    // ask the server about the same session token.
    const error = await reject(Parse.User.me('r:not-a-real-session'));
    expect(error.code).toBe(Parse.Error.INVALID_SESSION_TOKEN);
    expect(authErrorKey(error)).toBe('auth_error_session');
  });

  it('a dropped connection is "offline", not a wrong password', async () => {
    const serverURL = Parse.serverURL;
    Parse.serverURL = 'http://127.0.0.1:9'; // nothing listens on the discard port
    try {
      const error = await reject(Parse.User.logIn('ana@example.org', 'correct-horse'));
      expect(authErrorKey(error)).toBe('auth_error_offline');
    } finally {
      Parse.serverURL = serverURL;
    }
  });
});
