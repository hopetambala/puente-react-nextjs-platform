import '@testing-library/jest-dom';
import { render, screen, waitFor } from '@testing-library/react';
import DataCurationManager from 'app/epics/DataCurationManager';

/**
 * The dashboard's links into curation: a record type (?source=), the community
 * check (?view=) and the two lists it counts that curation did not have
 * (?signal=no-community, ?signal=registered-twice).
 */
// eslint-disable-next-line global-require
const eng = require('public/locales/eng/common.json');

const mockTranslate = (key, opts = {}) => {
  const plural = `${key}_${opts.count === 1 ? 'one' : 'other'}`;
  const resolved = 'count' in opts && plural in eng ? plural : key;
  if (!(resolved in eng)) return `MISSING:${key}`;
  return eng[resolved].replace(/{{\s*(\w+)[^}]*}}/g, (_, name) => String(opts[name]));
};
jest.mock('next-i18next', () => ({ useTranslation: () => ({ t: mockTranslate }) }));

let mockRouter = {};
jest.mock('next/router', () => ({ useRouter: () => mockRouter }));
jest.mock('app/modules/user', () => ({
  retrieveCurrentUserAsyncFunction: () => ({ get: (k) => ({ organization: 'TestOrg' }[k]) }),
}));
jest.mock('app/modules/organization', () => ({
  ...jest.requireActual('app/modules/organization'),
  loadOrganizationScope: (Parse, org) => Promise.resolve([org]),
}));

const mockRepeated = jest.fn();
jest.mock('app/modules/cloud-code/organization-dashboard', () => ({
  loadRepeatedPeople: (...args) => mockRepeated(...args),
}));

const mockQueries = [];
const mockRows = { current: [] };
jest.mock('parse', () => {
  const build = (cls, subs) => {
    const q = { cls, subs, calls: [] };
    ['equalTo', 'notEqualTo', 'containedIn', 'exists', 'doesNotExist', 'matches', 'greaterThanOrEqualTo',
      'lessThan', 'include', 'select', 'ascending', 'addAscending', 'addDescending', 'descending', 'limit', 'skip']
      .forEach((name) => { q[name] = (...args) => { q.calls.push([name, ...args]); return q; }; });
    q.find = jest.fn(() => Promise.resolve(q.calls.some(([n]) => n === 'skip') ? mockRows.current : []));
    q.count = jest.fn(() => Promise.resolve(mockRows.current.length));
    mockQueries.push(q);
    return q;
  };
  function Query(cls) { return build(cls); }
  Query.or = (...subs) => build('or', subs);
  Query.and = (...subs) => build('and', subs);
  return { Parse: { Query, Object: { extend: jest.fn() } } };
});

jest.mock('app/impacto-design-system', () => ({
  Button: ({ text, onClick }) => <button type="button" onClick={onClick}>{text}</button>,
  Skeleton: () => <span />,
  SegmentedControl: ({ value }) => <div data-testid="view">{value}</div>,
}));
jest.mock('app/epics/DataCurationManager/FilterBar', () => () => null);
jest.mock('app/epics/DataCurationManager/RecordsTable', () => ({ records }) => (
  <ol data-testid="records">{records.map((r) => <li key={r.id}>{r.id}</li>)}</ol>
));
jest.mock('app/epics/DataCurationManager/RecordInspector', () => () => null);
jest.mock('app/epics/DataCurationManager/DuplicateResolver', () => () => null);
jest.mock('app/epics/DataCurationManager/CommunityAudit', () => () => <div data-testid="community-audit" />);

const pages = () => mockQueries.filter((q) => q.calls.some(([name]) => name === 'skip'));
const open = (query) => {
  mockRouter = { query, push: jest.fn(), pathname: '/data/data-curation' };
  return render(<DataCurationManager />);
};

beforeEach(() => {
  jest.clearAllMocks();
  mockQueries.length = 0;
  mockRows.current = [];
  mockRepeated.mockResolvedValue({ ids: ['p3', 'p1', 'p2'], truncated: false });
});

describe('?source=', () => {
  it('opens on the record type the dashboard linked to', async () => {
    open({ source: 'vitals' });
    await waitFor(() => expect(pages().length).toBeGreaterThan(0));
    expect(new Set(pages().map((q) => q.cls))).toEqual(new Set(['Vitals']));
    expect(screen.getByRole('combobox')).toHaveDisplayValue('Vitals');
  });

  it('opens one form, even one that has since been removed from the list', async () => {
    open({ source: 'form-results:abc123' });
    await waitFor(() => expect(pages().length).toBeGreaterThan(0));
    expect(pages()[0].calls).toContainEqual(['equalTo', 'formSpecificationsId', 'abc123']);
  });

  it('follows a link taken while already on the page, without refetching the old type', async () => {
    const view = open({ source: 'vitals' });
    await waitFor(() => expect(pages().length).toBeGreaterThan(0));
    mockQueries.length = 0;

    // The sidebar's own link, back to plain curation.
    mockRouter = { ...mockRouter, query: {} };
    view.rerender(<DataCurationManager />);
    await waitFor(() => expect(pages().length).toBeGreaterThan(0));
    expect(new Set(pages().map((q) => q.cls))).toEqual(new Set(['SurveyData']));
  });

  it('falls back to people for an address that names no record type', async () => {
    open({ source: 'constructor' });
    await waitFor(() => expect(pages().length).toBeGreaterThan(0));
    expect(pages()[0].cls).toBe('SurveyData');
    expect(screen.getByRole('combobox')).toHaveDisplayValue('People Records');
  });
});

describe('?view=', () => {
  it('opens the community check', async () => {
    open({ view: 'community-audit' });
    expect(await screen.findByTestId('community-audit')).toBeInTheDocument();
  });

  it('ignores a view that does not exist', async () => {
    open({ view: 'nonsense' });
    expect(screen.getByTestId('view')).toHaveTextContent('records');
    await waitFor(() => expect(pages().length).toBeGreaterThan(0));
  });
});

describe('?signal=no-community', () => {
  it('matches people whose community is missing or blank', async () => {
    open({ signal: 'no-community' });
    await waitFor(() => expect(pages().length).toBeGreaterThan(0));
    const arms = pages()[0].subs.map((q) => q.calls);
    expect(arms).toHaveLength(2);
    arms.forEach((calls) => expect(calls).toContainEqual(['containedIn', 'surveyingOrganization', ['TestOrg']]));
    expect(arms.some((calls) => calls.some(([n, k, v]) => n === 'equalTo' && k === 'communityname' && v === null))).toBe(true);
    const blank = arms.flat().find(([n]) => n === 'matches');
    expect(blank[1]).toBe('communityname');
    expect('   ').toMatch(blank[2]);
    expect('Batey').not.toMatch(blank[2]);
    expect(screen.getByText(/only people with no community/i)).toBeInTheDocument();
  });
});

describe('?signal=registered-twice', () => {
  const row = (id) => ({ id, get: () => null, createdAt: new Date() });

  it('lists the people the server found, keeping each repeat beside its match', async () => {
    mockRows.current = [row('p1'), row('p2'), row('p3')];
    open({ signal: 'registered-twice' });
    await waitFor(() => expect(screen.getAllByRole('listitem')).toHaveLength(3));
    expect(pages()[0].calls).toContainEqual(['containedIn', 'objectId', ['p3', 'p1', 'p2']]);
    expect(pages()[0].calls).toContainEqual(['containedIn', 'surveyingOrganization', ['TestOrg']]);
    expect(screen.getAllByRole('listitem').map((li) => li.textContent)).toEqual(['p3', 'p1', 'p2']);
    expect(screen.getByText(/only people who share a name and date of birth/i)).toBeInTheDocument();
  });

  it('says when the list was cut short', async () => {
    mockRepeated.mockResolvedValue({ ids: ['p1'], truncated: true });
    open({ signal: 'registered-twice' });
    expect(await screen.findByText(/first 500/i)).toBeInTheDocument();
  });

  it('reports a failure rather than showing every record', async () => {
    mockRepeated.mockRejectedValue(new Error('down'));
    open({ signal: 'registered-twice' });
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(pages()).toHaveLength(0);
  });
});
