/**
 * Organization admin deactivation on a real Parse Server (the earmark in
 * docs/responsive-a11y-overhaul.md): Deactivate → setUserActive → the member's
 * session ends and the account carries `deactivated`, the field Manage's
 * sign-in now refuses (app/modules/user retrieveSignInFunction); Reactivate
 * clears it.
 *
 * setUserActive is __tests__/integration/cloudCode.js's mirror of
 * puente-node-cloudcode's function. Run with: yarn test:integration
 */

const { initParse, Parse } = require('../../../integration/parseClient');
const { setUserActive } = require('../../../../app/modules/cloud-code/organization-admin');

let member;

beforeAll(async () => {
  initParse();
  member = await Parse.Cloud.run('signup', {
    firstname: 'Ana', lastname: 'Ejemplo', email: 'ana.member@example.org', phonenumber: '8095550110', password: 'correct-horse', organization: 'Example Health Trust',
  }, { useMasterKey: true });
});

afterAll(async () => {
  const users = await new Parse.Query(Parse.User).find({ useMasterKey: true });
  await Parse.Object.destroyAll(users, { useMasterKey: true });
});

describe('organization admin deactivation', () => {
  it('ends the member\'s session and marks the account deactivated', async () => {
    const signedIn = await Parse.User.logIn('ana.member@example.org', 'correct-horse');
    const token = signedIn.getSessionToken();
    await Parse.User.logOut();

    const result = await setUserActive({ userId: member.objectId, active: false }, { Parse });
    expect(result).toMatchObject({ deactivated: true, sessionsDestroyed: 1 });

    // The old session is gone: the next request on it is refused (209).
    await expect(Parse.User.me(token)).rejects.toMatchObject({ code: 209 });
    // Manage refuses sign-in on exactly this field.
    const again = await Parse.User.logIn('ana.member@example.org', 'correct-horse');
    expect(again.get('deactivated')).toBe(true);
    await Parse.User.logOut();
  });

  it('clears the flag on Reactivate', async () => {
    await setUserActive({ userId: member.objectId, active: true }, { Parse });
    const user = await Parse.User.logIn('ana.member@example.org', 'correct-horse');
    expect(user.get('deactivated')).toBe(false);
    await Parse.User.logOut();
  });
});
