import '@testing-library/jest-dom';

// ─── RED: Parse.User object stored directly in BehaviorSubject ───────────────
// retrieveSignInFunction and retrieveSignUpFunction call userSubject.next(user)
// where user is a raw Parse.User object. Parse.User stores custom attributes
// internally and exposes them via .get('organization'), NOT via direct property
// access. So parseUserValue().organization returns undefined during an active
// session, only working after a page refresh (when localStorage is read back as
// a plain JS object). These tests prove the bug exists.

jest.mock('parse', () => ({
  Parse: {
    User: {
      logIn: jest.fn(),
      logOut: jest.fn(),
      current: jest.fn(),
    },
    Cloud: {
      run: jest.fn(),
    },
  },
}));

jest.mock('app/modules/user/helpers', () => ({
  refreshSessionToken: jest.fn().mockResolvedValue(undefined),
  notificationTypeRestParams: jest.fn(() => null),
}));

const fakeParseUser = {
  get: (key) => (key === 'organization' ? 'TestOrg' : undefined),
  // NOTE: no .organization property — mimics real Parse.User behaviour
  toJSON: () => ({ objectId: 'u1', username: 'TestCMM', organization: 'TestOrg' }),
};

beforeEach(() => {
  localStorage.clear();
  jest.clearAllMocks();
  jest.resetModules();
});

describe('retrieveSignInFunction — user normalization', () => {
  it('stores a plain object in the subject so .organization is accessible directly', async () => {
    const { Parse } = require('parse');
    Parse.User.logIn.mockResolvedValue(fakeParseUser);

    const { retrieveSignInFunction, parseUserValue } = require('app/modules/user');
    await retrieveSignInFunction('TestCMM', 'password');

    expect(parseUserValue().organization).toBe('TestOrg');
  });
});

// An account an administrator has deactivated is refused at sign-in, with no
// session left behind and nothing stored.
describe('retrieveSignInFunction — deactivated accounts', () => {
  const deactivatedUser = {
    get: (key) => ({ organization: 'TestOrg', deactivated: true }[key]),
    toJSON: () => ({ objectId: 'u2', username: 'gone', deactivated: true }),
  };

  it('refuses a deactivated account and signs it straight back out', async () => {
    const { Parse } = require('parse');
    Parse.User.logIn.mockResolvedValue(deactivatedUser);
    Parse.User.logOut.mockResolvedValue();

    const { retrieveSignInFunction, parseUserValue } = require('app/modules/user');
    await expect(retrieveSignInFunction('gone', 'pw')).rejects.toMatchObject({
      code: 'ACCOUNT_DEACTIVATED',
    });

    expect(Parse.User.logOut).toHaveBeenCalled();
    expect(parseUserValue()).toBeFalsy();
    expect(localStorage.getItem('user')).toBeNull();
  });

  it('lets an active account in', async () => {
    const { Parse } = require('parse');
    Parse.User.logIn.mockResolvedValue(fakeParseUser);

    const { retrieveSignInFunction } = require('app/modules/user');
    await expect(retrieveSignInFunction('TestCMM', 'pw')).resolves.toBe(fakeParseUser);
    expect(Parse.User.logOut).not.toHaveBeenCalled();
  });
});

describe('retrieveSignUpFunction — user normalization', () => {
  it('stores a plain object in the subject so .organization is accessible directly', async () => {
    const { Parse } = require('parse');
    Parse.Cloud.run.mockResolvedValue(fakeParseUser);

    const { retrieveSignUpFunction, parseUserValue } = require('app/modules/user');
    await retrieveSignUpFunction({ username: 'TestCMM', organization: 'TestOrg' }, null);

    expect(parseUserValue().organization).toBe('TestOrg');
  });
});

describe('requestPasswordReset', () => {
  it('sends what the person typed to the server and returns its answer', async () => {
    const { Parse } = require('parse');
    Parse.Cloud.run.mockResolvedValue({ ok: true });

    const { requestPasswordReset } = require('app/modules/user');

    await expect(requestPasswordReset('8095550100')).resolves.toEqual({ ok: true });
    expect(Parse.Cloud.run).toHaveBeenCalledWith('requestPasswordReset', { username: '8095550100' });
  });
});

// An organization admin's Deactivate sets `deactivated` on the account. The
// server refuses such an account in its `signin` function, but Manage signs in
// through Parse.User.logIn, which doesn't run it. Sign-in refuses here too, so
// a deactivated member gets the right message instead of a working session.
describe('retrieveSignInFunction — deactivated accounts', () => {
  const deactivatedUser = {
    get: (k) => ({ username: 'ana@example.org', deactivated: true }[k]),
    toJSON: () => ({ username: 'ana@example.org', deactivated: true }),
  };

  it('signs straight back out and rejects with ACCOUNT_DEACTIVATED', async () => {
    const { Parse } = require('parse');
    Parse.User.logIn.mockResolvedValue(deactivatedUser);
    Parse.User.logOut.mockResolvedValue(undefined);
    localStorage.removeItem('user');

    const { retrieveSignInFunction, parseUserValue } = require('app/modules/user');
    await expect(retrieveSignInFunction('ana@example.org', 'pw')).rejects.toMatchObject({ code: 'ACCOUNT_DEACTIVATED' });
    expect(Parse.User.logOut).toHaveBeenCalled();
    expect(localStorage.getItem('user')).toBeNull();
    expect(parseUserValue()?.username).not.toBe('ana@example.org');
  });

  it('says so in the catalog', () => {
    const { authErrorKey, AUTH_ERROR_KEYS } = require('app/modules/user/authErrors');
    expect(authErrorKey({ code: 'ACCOUNT_DEACTIVATED' })).toBe('auth_error_deactivated');
    expect(AUTH_ERROR_KEYS).toContain('auth_error_deactivated');
  });

  // Once cloudcode's beforeLogin refuses the account, logIn itself rejects
  // with OPERATION_FORBIDDEN (119) and the check above never runs. A 119 from
  // signing in means exactly that, so it gets the same message.
  it('reads the server refusing a deactivated account as ACCOUNT_DEACTIVATED', async () => {
    const { Parse } = require('parse');
    Parse.User.logIn.mockRejectedValue(Object.assign(
      new Error('This account has been deactivated. Contact your organization administrator.'),
      { code: 119 },
    ));
    const { retrieveSignInFunction } = require('app/modules/user');
    await expect(retrieveSignInFunction('ana@example.org', 'pw')).rejects.toMatchObject({ code: 'ACCOUNT_DEACTIVATED' });
  });

  it('passes other sign-in failures through unchanged', async () => {
    const { Parse } = require('parse');
    Parse.User.logIn.mockRejectedValue(Object.assign(new Error('Invalid username/password.'), { code: 101 }));
    const { retrieveSignInFunction } = require('app/modules/user');
    await expect(retrieveSignInFunction('ana@example.org', 'pw')).rejects.toMatchObject({ code: 101 });
  });
});
