/**
 * Data curation's source picker driving the real records query, on a real
 * Parse Server (the earmark in docs/responsive-a11y-overhaul.md): each value
 * the native select offers (FIXED_SOURCES, then the organization's custom
 * forms from loadFormSources) opens the rows of the class it names, scoped to
 * the organization, through buildRecordsQuery, the page's own query.
 *
 * Run with: yarn test:integration
 */

const { initParse, Parse } = require('../../../integration/parseClient');
const { FIXED_SOURCES } = require('../../../../app/epics/DataCurationManager/sources');
const { loadFormSources } = require('../../../../app/epics/DataCurationManager/SourceSelector');
const { buildRecordsQuery } = require('../../../../app/epics/DataCurationManager/recordsQuery');

const ORG = ['Example Health Trust'];
const NO_FILTERS = {};
let household;
let water;

const rows = async (source) => {
  const q = buildRecordsQuery({
    Parse, source, filters: NO_FILTERS, page: 0, orgValues: ORG,
  });
  const [found, count] = await Promise.all([q.find({ useMasterKey: true }), q.count({ useMasterKey: true })]);
  return { found, count };
};

beforeAll(async () => {
  initParse();
  const at = (cls, fields) => new (Parse.Object.extend(cls))().set({ surveyingOrganization: 'Example Health Trust', ...fields });
  const ana = await at('SurveyData', { fname: 'Ana', lname: 'Ejemplo' }).save(null, { useMasterKey: true });
  const Spec = Parse.Object.extend('FormSpecificationsV2');
  [household, water] = await Parse.Object.saveAll([
    new Spec().set({ name: 'Household visit', organizations: ORG }),
    new Spec().set({ name: 'Water check', organizations: ORG }),
    new Spec().set({ name: 'Removed form', organizations: ORG, active: 'false' }),
    new Spec().set({ name: 'Other org form', organizations: ['Other Org'] }),
  ], { useMasterKey: true });
  await Parse.Object.saveAll([
    at('Vitals', { client: ana, bloodPressure: '120/80' }),
    at('EvaluationMedical', { client: ana }),
    at('HistoryEnvironmentalHealth', { client: ana }),
    at('FormResults', { client: ana, formSpecificationsId: household.id, title: 'Household visit' }),
    at('FormResults', { client: ana, formSpecificationsId: household.id, title: 'Household visit' }),
    at('FormResults', { client: ana, formSpecificationsId: water.id, title: 'Water check' }),
    at('SurveyData', { fname: 'Luis', surveyingOrganization: 'Other Org' }),
  ], { useMasterKey: true });
});

afterAll(async () => {
  for (const cls of ['SurveyData', 'Vitals', 'EvaluationMedical', 'HistoryEnvironmentalHealth', 'FormResults', 'FormSpecificationsV2']) {
    // eslint-disable-next-line no-await-in-loop
    const all = await new Parse.Query(cls).find({ useMasterKey: true });
    // eslint-disable-next-line no-await-in-loop
    await Parse.Object.destroyAll(all, { useMasterKey: true });
  }
});

describe('source picker → records query', () => {
  it('offers the fixed sources, then this organization\'s live custom forms', async () => {
    expect(FIXED_SOURCES.map((s) => s.value)).toEqual(['survey-data', 'env-health', 'eval-medical', 'vitals']);
    const forms = await loadFormSources({ Parse, orgValues: ORG });
    expect(forms.map((f) => f.name).sort()).toEqual(['Household visit', 'Water check']);
  });

  it('opens people for survey-data, scoped to the organization', async () => {
    const { found, count } = await rows('survey-data');
    expect(found.map((r) => r.get('fname'))).toEqual(['Ana']);
    expect(count).toBe(1);
  });

  it.each(['vitals', 'eval-medical', 'env-health'])('opens %s with its person resolved through client', async (source) => {
    const { found } = await rows(source);
    expect(found).toHaveLength(1);
    expect(found[0].get('client').get('fname')).toBe('Ana');
  });

  it('opens only the chosen custom form\'s results', async () => {
    const forms = await loadFormSources({ Parse, orgValues: ORG });
    const picked = forms.find((f) => f.name === 'Household visit');
    const { found, count } = await rows(picked.value);
    expect(count).toBe(2);
    expect(found.every((r) => r.get('formSpecificationsId') === household.id)).toBe(true);
    expect(found[0].get('client').get('fname')).toBe('Ana');
  });
});
