/**
 * The register and account-settings contracts, end to end against a real Parse
 * Server (earmarks in docs/responsive-a11y-overhaul.md): the organization
 * picker, `signup`, and `updateUser`.
 *
 * Each step uses the code the pages use: loadOrganizations reads real
 * Organization records; the native FormSelect submits an option's `label`;
 * selectedOrganizationName turns that into the payload; the cloud functions are
 * __tests__/integration/cloudCode.js's mirrors of puente-node-cloudcode.
 *
 * Run with: yarn test:integration
 */

const { initParse, Parse } = require('../../../integration/parseClient');
const {
  loadOrganizations,
  selectedOrganizationName,
} = require('../../../../app/modules/organization');

const destroyAll = async (cls) => {
  const rows = await new Parse.Query(cls).find({ useMasterKey: true });
  await Parse.Object.destroyAll(rows, { useMasterKey: true });
};

beforeAll(async () => {
  initParse();
  const Org = Parse.Object.extend('Organization');
  await Parse.Object.saveAll([
    new Org().set({ name: 'Example Health Trust', shortCode: 'example-health-trust', active: true }),
    new Org().set({ name: 'Clínica Ejemplo', shortCode: 'clinica-ejemplo', active: true }),
    new Org().set({ name: 'Closed Program', shortCode: 'closed-program', active: false }),
    new Org().set({ name: 'Internal Test', shortCode: 'internal-test', active: true }),
  ], { useMasterKey: true });
  const SurveyData = Parse.Object.extend('SurveyData');
  await new SurveyData().set({ fname: 'Ana', surveyingOrganization: 'Example Health Trust' })
    .save(null, { useMasterKey: true });
});

afterAll(async () => {
  await destroyAll('Organization');
  await destroyAll('SurveyData');
  await destroyAll(Parse.User);
});

describe('organization picker', () => {
  it('offers active, selectable organizations by name, sorted', async () => {
    const { options, unavailable } = await loadOrganizations(Parse);
    expect(unavailable).toBe(false);
    expect(options.map((o) => o.label)).toEqual(['Clínica Ejemplo', 'Example Health Trust']);
  });
});

describe('register → signup', () => {
  // What the register form submits: its field names, with the organization
  // select's value (an option's label).
  const registerPayload = async (overrides = {}) => {
    const { options } = await loadOrganizations(Parse);
    const picked = options.find((o) => o.label === 'Example Health Trust');
    return {
      firstname: 'Ana',
      lastname: 'Ejemplo',
      email: 'ana@example.org',
      phonenumber: '8095550101',
      password: 'correct-horse',
      passwordconfirmation: 'correct-horse',
      organization: selectedOrganizationName(picked.label),
      ...overrides,
    };
  };

  it('stores the organization as its name, so the account matches its records', async () => {
    const result = await Parse.Cloud.run('signup', await registerPayload(), { useMasterKey: true });
    expect(result.organization).toBe('Example Health Trust');
    expect(typeof result.organization).toBe('string');
    const records = await new Parse.Query('SurveyData')
      .equalTo('surveyingOrganization', result.organization)
      .count({ useMasterKey: true });
    expect(records).toBe(1);
  });

  it('signs in with the email it registered', async () => {
    const user = await Parse.User.logIn('ana@example.org', 'correct-horse');
    expect(user.get('firstname')).toBe('Ana');
    await Parse.User.logOut();
  });

  it('falls back to the phone number when there is no email', async () => {
    const result = await Parse.Cloud.run(
      'signup',
      await registerPayload({ email: '', phonenumber: '8095550102' }),
      { useMasterKey: true },
    );
    expect(result.username).toBe('8095550102');
  });

  // The react-select it replaced handed over the whole option object, stored
  // by the real function as "[object Object]".
  it('stores a name even when handed an option object', async () => {
    const { options } = await loadOrganizations(Parse);
    const result = await Parse.Cloud.run('signup', await registerPayload({
      email: 'beto@example.org',
      phonenumber: '8095550103',
      organization: selectedOrganizationName(options[1]),
    }), { useMasterKey: true });
    expect(result.organization).toBe('Example Health Trust');
  });
});

describe('account pages → updateUser', () => {
  const userId = async (username) => (await new Parse.Query(Parse.User)
    .equalTo('username', username).first({ useMasterKey: true })).id;

  it('saves account settings without a password, and the old one still signs in', async () => {
    const id = await userId('ana@example.org');
    const result = await Parse.Cloud.run('updateUser', {
      objectId: id,
      userObject: {
        firstname: 'Anabel', lastname: 'Ejemplo', phonenumber: '8095550101', email: 'ana@example.org', organization: 'Example Health Trust',
      },
    }, { useMasterKey: true });
    expect(result.username).toBe('ana@example.org');
    const user = await Parse.User.logIn('ana@example.org', 'correct-horse');
    expect(user.get('firstname')).toBe('Anabel');
    await Parse.User.logOut();
  });

  it('changes the password, and the typed one signs in', async () => {
    const id = await userId('ana@example.org');
    const { username } = await Parse.Cloud.run('updateUser', {
      objectId: id, userObject: { password: 'battery-staple' },
    }, { useMasterKey: true });
    const user = await Parse.User.logIn(username, 'battery-staple');
    expect(user.id).toBe(id);
    await Parse.User.logOut();
  });

  it('deactivates with active: false, and verify-redirect sets adminVerified', async () => {
    const id = await userId('beto@example.org');
    await Parse.Cloud.run('updateUser', { objectId: id, userObject: { active: false } }, { useMasterKey: true });
    await Parse.Cloud.run('updateUser', { objectId: id, userObject: { adminVerified: true } }, { useMasterKey: true });
    const user = await new Parse.Query(Parse.User).get(id, { useMasterKey: true });
    expect(user.get('active')).toBe(false);
    expect(user.get('adminVerified')).toBe(true);
  });
});
