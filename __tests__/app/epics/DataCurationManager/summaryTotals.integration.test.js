/**
 * The curation summary and the dashboard agree, on a real Parse Server (the
 * earmark in docs/responsive-a11y-overhaul.md; design review C13 was the
 * curation strip saying "50 records" while the dashboard said 357).
 *
 * - The organization's total is one number on both screens, across every
 *   string the organization's records carry.
 * - A page of 50 rows is never the total.
 * - The dashboard's "missing key fields" count is exactly the rows its link
 *   (?signal=missing-key-fields) opens in curation.
 *
 * Run with: yarn test:integration
 */

const { initParse, Parse } = require('../../../integration/parseClient');
const { loadDashboardTriage } = require('../../../../app/epics/DashboardTriage/loadTriage');
const { buildRecordsQuery } = require('../../../../app/epics/DataCurationManager/recordsQuery');

const ORG = ['Example Health Trust', 'EHT'];
const COMPLETE = {
  fname: 'Ana', lname: 'Ejemplo', dob: '01/01/1990', sex: 'female', telephoneNumber: '8095550101',
  householdId: 'HH-01', surveyingUser: 'ada@example.org', communityname: 'Comunidad Ejemplo',
};

beforeAll(async () => {
  initParse();
  const SurveyData = Parse.Object.extend('SurveyData');
  const rows = [];
  for (let i = 0; i < 60; i += 1) {
    rows.push(new SurveyData().set({ ...COMPLETE, surveyingOrganization: i % 2 ? 'EHT' : 'Example Health Trust' }));
  }
  // 15 missing a key field (no phone), in this organization.
  for (let i = 0; i < 15; i += 1) {
    rows.push(new SurveyData().set({ ...COMPLETE, telephoneNumber: '', surveyingOrganization: 'Example Health Trust' }));
  }
  // Another organization's records never count.
  for (let i = 0; i < 10; i += 1) {
    rows.push(new SurveyData().set({ ...COMPLETE, surveyingOrganization: 'Other Org' }));
  }
  await Parse.Object.saveAll(rows, { useMasterKey: true });
});

afterAll(async () => {
  const rows = await new Parse.Query('SurveyData').limit(1000).find({ useMasterKey: true });
  await Parse.Object.destroyAll(rows, { useMasterKey: true });
});

// Curation's own query (buildRecordsQuery): a page of 50 rows, and its count.
const curationPage = async (signal = '') => {
  const q = buildRecordsQuery({
    Parse, source: 'survey-data', filters: {}, page: 0, orgValues: ORG, signal,
  });
  const [rows, count] = await Promise.all([q.find({ useMasterKey: true }), q.count({ useMasterKey: true })]);
  return { rows: rows.length, count };
};

describe('curation summary vs dashboard', () => {
  it('reports the same organization total on both screens', async () => {
    const dashboard = await loadDashboardTriage({ Parse, orgValues: ORG });
    const curation = await curationPage();
    expect(dashboard.totalRecords).toBe(75);
    expect(curation.count).toBe(75);
  });

  it('never mistakes a page of 50 for the total', async () => {
    const curation = await curationPage();
    expect(curation.rows).toBe(50);
    expect(curation.count).not.toBe(curation.rows);
  });

  it('opens exactly the rows the dashboard counted as missing key fields', async () => {
    const dashboard = await loadDashboardTriage({ Parse, orgValues: ORG });
    const curation = await curationPage('missing-key-fields');
    expect(curation.count).toBe(15);
    expect(dashboard.signals.missingKeyFields).toEqual({ count: 15, exact: true });
  });
});
