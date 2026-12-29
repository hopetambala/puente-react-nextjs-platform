/**
 * Community Audit's rename against a real Parse Server (the earmark in
 * docs/responsive-a11y-overhaul.md): a rename that fails partway throws, so the
 * page keeps the group listed with its "not every record" alert, and running
 * it again finishes the job because renamed records drop out of the query.
 *
 * The failure is real, not mocked: one record's ACL refuses public writes, the
 * way a record the signed-in account may not edit would. The rename runs
 * without the master key, as the browser does.
 *
 * Run with: yarn test:integration
 */

const { initParse, Parse } = require('../../../integration/parseClient');
const { renameCommunity } = require('../../../../app/modules/data-quality/communityRename');

const ORG = ['Example Health Trust', 'EHT'];

const communities = async (cls, org) => {
  const rows = await new Parse.Query(cls).containedIn('surveyingOrganization', org)
    .find({ useMasterKey: true });
  return rows.map((r) => r.get('communityname')).sort();
};

let locked;

beforeAll(async () => {
  initParse();
  const SurveyData = Parse.Object.extend('SurveyData');
  const Vitals = Parse.Object.extend('Vitals');
  const open = new Parse.ACL();
  open.setPublicReadAccess(true);
  open.setPublicWriteAccess(true);
  const readOnly = new Parse.ACL();
  readOnly.setPublicReadAccess(true);
  readOnly.setPublicWriteAccess(false);

  const rows = [
    new SurveyData().set({ communityname: 'La Islita', surveyingOrganization: 'Example Health Trust' }),
    new SurveyData().set({ communityname: 'La Islta', surveyingOrganization: 'Example Health Trust' }),
    new SurveyData().set({ communityname: 'la islita', surveyingOrganization: 'EHT' }),
    new Vitals().set({ communityname: 'La Islta', surveyingOrganization: 'EHT' }),
    // Another organization's spelling is never touched.
    new SurveyData().set({ communityname: 'La Islta', surveyingOrganization: 'Other Org' }),
  ];
  rows.forEach((r) => r.setACL(open));
  locked = new SurveyData().set({ communityname: 'la islita', surveyingOrganization: 'Example Health Trust' });
  locked.setACL(readOnly);
  await Parse.Object.saveAll([...rows, locked], { useMasterKey: true });
});

afterAll(async () => {
  for (const cls of ['SurveyData', 'Vitals']) {
    // eslint-disable-next-line no-await-in-loop
    const rows = await new Parse.Query(cls).find({ useMasterKey: true });
    // eslint-disable-next-line no-await-in-loop
    await Parse.Object.destroyAll(rows, { useMasterKey: true });
  }
});

const rename = () => renameCommunity({
  Parse,
  orgValues: ORG,
  variants: ['La Islta', 'la islita'],
  target: 'La Islita',
  classes: ['SurveyData', 'Vitals'],
});

describe('Community Audit rename on a real server', () => {
  it('throws when a save fails partway, leaving what it could not save', async () => {
    await expect(rename()).rejects.toThrow();
    expect(await communities('SurveyData', ORG)).toContain('la islita');
  });

  it('never touches another organization', async () => {
    expect(await communities('SurveyData', ['Other Org'])).toEqual(['La Islta']);
  });

  it('finishes the job when run again once the record can be saved', async () => {
    const acl = new Parse.ACL();
    acl.setPublicReadAccess(true);
    acl.setPublicWriteAccess(true);
    locked.setACL(acl);
    await locked.save(null, { useMasterKey: true });

    await rename();

    expect(await communities('SurveyData', ORG)).toEqual(['La Islita', 'La Islita', 'La Islita', 'La Islita']);
    expect(await communities('Vitals', ORG)).toEqual(['La Islita']);
  });
});
