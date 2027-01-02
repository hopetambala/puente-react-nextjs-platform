/**
 * The dashboard's numbers and the lists they open agree, on a real Parse
 * Server (the earmark in docs/responsive-a11y-overhaul.md; design review C13
 * was the curation strip saying "50 records" while the dashboard said 357).
 *
 * The dashboard's own figures come from the organizationDashboard Cloud
 * function, tested in puente-node-cloudcode against the same rules. Here:
 *
 * - A page of 50 rows is never the total, which spans every string the
 *   organization's records carry.
 * - Each ?signal= the dashboard links with opens exactly the people it counts.
 *
 * Run with: yarn test:integration
 */

const { initParse, Parse } = require('../../../integration/parseClient');
const { buildRecordsQuery } = require('../../../../app/epics/DataCurationManager/recordsQuery');

const ORG = ['Example Health Trust', 'EHT'];
const COMPLETE = {
  fname: 'Ana', lname: 'Ejemplo', dob: '01/01/1990', sex: 'female', telephoneNumber: '8095550101',
  householdId: 'HH-01', surveyingUser: 'ada@example.org', communityname: 'Comunidad Ejemplo',
};

beforeAll(async () => {
  initParse();
  const SurveyData = Parse.Object.extend('SurveyData');
  const person = (over = {}) => new SurveyData().set({
    ...COMPLETE, surveyingOrganization: 'Example Health Trust', ...over,
  });
  const without = (field, over = {}) => {
    const row = person(over);
    row.unset(field);
    return row;
  };
  const rows = [];
  for (let i = 0; i < 60; i += 1) rows.push(person({ surveyingOrganization: i % 2 ? 'EHT' : 'Example Health Trust' }));
  for (let i = 0; i < 5; i += 1) rows.push(person({ telephoneNumber: '' }));
  // Four ways a community can be absent, all counted by the server as none.
  rows.push(without('communityname', { fname: 'Missing' }));
  rows.push(person({ fname: 'Null', communityname: null }));
  rows.push(person({ fname: 'Empty', communityname: '' }));
  rows.push(person({ fname: 'Spaces', communityname: '   ' }));
  rows.push(without('householdId', { fname: 'Orphan', householdObjectIdOffline: 'PatientID-1' }));
  // Another organization's records never count, whatever is wrong with them.
  for (let i = 0; i < 10; i += 1) rows.push(person({ surveyingOrganization: 'Other Org', communityname: '' }));
  await Parse.Object.saveAll(rows, { useMasterKey: true });
});

afterAll(async () => {
  const rows = await new Parse.Query('SurveyData').limit(1000).find({ useMasterKey: true });
  await Parse.Object.destroyAll(rows, { useMasterKey: true });
});

// Curation's own query (buildRecordsQuery): a page of 50 rows, and its count.
const curationPage = async (args = {}) => {
  const q = buildRecordsQuery({
    Parse, source: 'survey-data', filters: {}, page: 0, orgValues: ORG, ...args,
  });
  const [rows, count] = await Promise.all([q.find({ useMasterKey: true }), q.count({ useMasterKey: true })]);
  return { rows, count };
};
const names = ({ rows }) => rows.map((row) => row.get('fname')).sort();

describe('curation totals and the dashboard links into them', () => {
  it('never mistakes a page of 50 for the total', async () => {
    const curation = await curationPage();
    expect(curation.rows).toHaveLength(50);
    expect(curation.count).toBe(70);
  });

  it('opens exactly the people with no community', async () => {
    const curation = await curationPage({ signal: 'no-community' });
    expect(names(curation)).toEqual(['Empty', 'Missing', 'Null', 'Spaces']);
    expect(curation.count).toBe(4);
  });

  it('opens exactly the people not linked to their household', async () => {
    const curation = await curationPage({ signal: 'unresolved-parent' });
    expect(names(curation)).toEqual(['Orphan']);
  });

  it('opens only the named repeats, and only this organization\'s', async () => {
    const mine = await new Parse.Query('SurveyData').equalTo('surveyingOrganization', 'EHT').limit(2).find({ useMasterKey: true });
    const theirs = await new Parse.Query('SurveyData').equalTo('surveyingOrganization', 'Other Org').first({ useMasterKey: true });
    const curation = await curationPage({
      signal: 'registered-twice', signalIds: [...mine, theirs].map((row) => row.id),
    });
    expect(curation.count).toBe(2);
  });

  it('opens the rows missing a key field', async () => {
    const curation = await curationPage({ signal: 'missing-key-fields' });
    // No phone (5), community missing or '' (2: this check does not look for
    // null or spaces), no household (1).
    expect(curation.count).toBe(8);
  });
});
