/**
 * Record search against a real Parse Server (the earmark in
 * docs/responsive-a11y-overhaul.md, minus the staging cost check).
 *
 * The unit tests prove the `where` clause the SDK would send. These prove the
 * server answers it the way the curation page needs: case-insensitive name,
 * cédula and household matches, the record's own id, every word required,
 * people found through `client` on the classes that point at them, typed
 * characters treated as text, and no other organization's records.
 *
 * Run with: yarn test:integration
 */

const { initParse, Parse } = require('../../../integration/parseClient');
const { buildRecordsQuery } = require('../../../../app/epics/DataCurationManager/recordsQuery');

const ORG = ['Example Health Trust', 'EHT'];
const OTHER_ORG = 'Other Org';

// The page's own query (buildRecordsQuery) with the search box filled in.
// `cls` is the class the source reads, kept at the call sites for reading.
// eslint-disable-next-line no-unused-vars
const search = async (source, text, cls) => {
  const q = buildRecordsQuery({
    Parse, source, filters: { search: text }, page: 0, orgValues: ORG,
  });
  const [rows, count] = await Promise.all([
    q.find({ useMasterKey: true }),
    q.count({ useMasterKey: true }),
  ]);
  return { ids: rows.map((r) => r.id).sort(), count };
};

const people = {};
const vitals = {};

beforeAll(async () => {
  initParse();
  const SurveyData = Parse.Object.extend('SurveyData');
  const make = (fields) => Object.assign(new SurveyData(), {}).set(fields);
  const rows = [
    make({ fname: 'Ana', lname: 'Ejemplo', cedulaNumber: '001-1234567-8', householdId: 'HH-01', surveyingOrganization: 'Example Health Trust' }),
    make({ fname: 'Ana', lname: 'Muestra', cedulaNumber: '002-7654321-0', householdId: 'HH-02', surveyingOrganization: 'EHT' }),
    make({ fname: 'Luis', lname: 'Prueba', nickname: 'Lucho', householdId: 'HH(03)', surveyingOrganization: 'Example Health Trust' }),
    // Another organization's Ana: never found.
    make({ fname: 'Ana', lname: 'Ejemplo', householdId: 'HH-01', surveyingOrganization: OTHER_ORG }),
  ];
  const saved = await Parse.Object.saveAll(rows, { useMasterKey: true });
  [people.anaEjemplo, people.anaMuestra, people.luis, people.otherAna] = saved;

  const Vitals = Parse.Object.extend('Vitals');
  const v = await Parse.Object.saveAll([
    new Vitals().set({ client: people.anaEjemplo, surveyingOrganization: 'Example Health Trust' }),
    new Vitals().set({ client: people.luis, surveyingOrganization: 'Example Health Trust' }),
    new Vitals().set({ client: people.otherAna, surveyingOrganization: OTHER_ORG }),
  ], { useMasterKey: true });
  [vitals.ana, vitals.luis, vitals.otherAna] = v;
});

afterAll(async () => {
  for (const cls of ['SurveyData', 'Vitals']) {
    // eslint-disable-next-line no-await-in-loop
    const rows = await new Parse.Query(cls).find({ useMasterKey: true });
    // eslint-disable-next-line no-await-in-loop
    await Parse.Object.destroyAll(rows, { useMasterKey: true });
  }
});

describe('record search on people (SurveyData)', () => {
  it('matches a first name, case-insensitively, in this organization only', async () => {
    const { ids, count } = await search('survey-data', 'ana', 'SurveyData');
    expect(ids).toEqual([people.anaEjemplo.id, people.anaMuestra.id].sort());
    expect(count).toBe(2);
  });

  it('needs every word: "Ana Ejemplo" is one person, not every Ana', async () => {
    const { ids } = await search('survey-data', 'Ana Ejemplo', 'SurveyData');
    expect(ids).toEqual([people.anaEjemplo.id]);
  });

  it('matches part of a cédula', async () => {
    const { ids } = await search('survey-data', '7654321', 'SurveyData');
    expect(ids).toEqual([people.anaMuestra.id]);
  });

  it('matches a household id, with typed brackets read as text', async () => {
    expect((await search('survey-data', 'HH-01', 'SurveyData')).ids).toEqual([people.anaEjemplo.id]);
    expect((await search('survey-data', 'HH(03)', 'SurveyData')).ids).toEqual([people.luis.id]);
  });

  it('matches a nickname', async () => {
    expect((await search('survey-data', 'lucho', 'SurveyData')).ids).toEqual([people.luis.id]);
  });

  it("matches a record's own id exactly", async () => {
    expect((await search('survey-data', people.anaMuestra.id, 'SurveyData')).ids).toEqual([people.anaMuestra.id]);
  });

  it('searches nothing under two characters, so one letter shows every record', async () => {
    expect((await search('survey-data', 'a', 'SurveyData')).count).toBe(3);
  });
});

describe('record search on records that point at a person (Vitals)', () => {
  it('finds a vitals record by its person\'s name, in this organization only', async () => {
    const { ids } = await search('vitals', 'Ana', 'Vitals');
    expect(ids).toEqual([vitals.ana.id]);
  });

  it("finds a vitals record by its person's household", async () => {
    expect((await search('vitals', 'HH(03)', 'Vitals')).ids).toEqual([vitals.luis.id]);
  });

  it('finds a vitals record by its own id', async () => {
    expect((await search('vitals', vitals.luis.id, 'Vitals')).ids).toEqual([vitals.luis.id]);
  });
});
