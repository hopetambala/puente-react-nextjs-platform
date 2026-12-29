import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';

// Dates in the interface's language, not the browser's (design review X18;
// the earmark in docs/responsive-a11y-overhaul.md). format.js is unit-tested
// on its own; this checks the wiring in each table that calls it: with the
// interface in Spanish or Creole on an English browser (jsdom's navigator is
// en-US), 4 March reads day first.

let mockLanguage = 'eng';
jest.mock('next-i18next', () => ({
  useTranslation: () => ({ t: (k) => k, i18n: { language: mockLanguage } }),
}));
jest.mock('parse', () => ({ __esModule: true, default: {}, Parse: {} }));
jest.mock('app/modules/organization', () => ({
  loadOrganizationScope: () => Promise.resolve(['Example Health Trust']),
}));
jest.mock('app/epics/FormManager/_utils/formRecordsQuery', () => {
  const record = {
    id: 'rec1', createdAt: new Date(2026, 2, 4, 12), get: (k) => ({ surveyingUser: 'ada@example.org' }[k]),
  };
  const query = {
    limit() { return query; }, skip() { return query; }, find: () => Promise.resolve([record]), count: () => Promise.resolve(1),
  };
  return { __esModule: true, default: () => query, PUENTE_FORM_CLASSES: [] };
});

const MARCH_4 = new Date(2026, 2, 4, 12);
// Creole falls back to French conventions (zero-padded): still day first.
const DAY_FIRST = /^0?4\/0?3\/2026/;
const MONTH_FIRST = /^3\/4\/2026/;

const record = (id) => {
  const data = {
    fname: 'Ana', lname: 'Ejemplo', communityname: 'Comunidad Ejemplo', householdId: 'HH-01', surveyingUser: 'ada@example.org', createdAt: MARCH_4,
  };
  return {
    id, createdAt: MARCH_4, get: (k) => data[k], destroy: jest.fn(),
  };
};

const CurationRecordsTable = require('app/epics/DataCurationManager/RecordsTable').default;
const DuplicateResolver = require('app/epics/DataCurationManager/DuplicateResolver').default;
const FormManagerTable = require('app/epics/FormManager/Table').default;
const FormRecordsTable = require('app/epics/FormManager/RecordsTable').default;

const TABLES = {
  'curation records': () => render(
    <CurationRecordsTable
      source="survey-data"
      records={[record('r1')]}
      total={1}
      page={0}
      dups={new Set()}
      anomalies={new Set()}
      onSelectRecord={jest.fn()}
      onPageChange={jest.fn()}
      onDuplicateGroup={jest.fn()}
      loading={false}
    />,
  ),
  'duplicate resolver': () => render(
    <DuplicateResolver recordA={record('A')} recordB={record('B')} source="survey-data" onResolved={jest.fn()} />,
  ),
  'Form Manager forms': () => render(
    <FormManagerTable
      data={[{
        objectId: 'f1', name: 'Household visit', organizations: ['Example Health Trust'], createdAt: MARCH_4, updatedAt: MARCH_4,
      }]}
      onFormRemoved={jest.fn()}
      passDataToFormCreator={jest.fn()}
      router={{ push: jest.fn() }}
    />,
  ),
  'Form Manager records': () => render(
    <FormRecordsTable form={{ objectId: 'f1', name: 'Household visit' }} organization="Example Health Trust" />,
  ),
};

describe.each(Object.keys(TABLES))('%s', (name) => {
  it.each([
    ['spa', DAY_FIRST],
    ['hat', DAY_FIRST],
    ['eng', MONTH_FIRST],
  ])('shows dates for %s readers in their order', async (language, expected) => {
    mockLanguage = language;
    TABLES[name]();
    expect((await screen.findAllByText(expected)).length).toBeGreaterThan(0);
  });
});
