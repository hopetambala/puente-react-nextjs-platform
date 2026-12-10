import '@testing-library/jest-dom';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';

// ─── Mocks ───────────────────────────────────────────────────────────────────
jest.mock('next-i18next', () => ({
  useTranslation: () => ({
    // Interpolated keys echo their values, so a test can tell which number
    // reached which string: t('data_curation_summary_total', { count: 357 })
    // renders "data_curation_summary_total:357".
    t: (key, opts) => {
      const fixed = { data_curation_edit: 'Edit', data_curation_save: 'Save' }[key];
      if (fixed) return fixed;
      if (opts && typeof opts === 'object') return `${key}:${Object.values(opts).join(',')}`;
      return key;
    },
  }),
}));

jest.mock('app/modules/user', () => ({
  retrieveCurrentUserAsyncFunction: jest.fn(() => ({
    get: (key) => ({ organization: 'TestOrg' }[key] ?? null),
  })),
}));

const mockRouter = { query: {}, push: jest.fn() };
jest.mock('next/router', () => ({ useRouter: () => mockRouter }));

// A load that never answers must end as an error. The real timeout is 25s;
// tests that exercise it shorten it here rather than faking timers, which
// waitFor in this Testing Library version doesn't advance.
// The search predicate has its own tests (recordSearch.test.js); here the
// question is only whether the page asks for it and uses what comes back.
const mockSearchQuery = { search: true };
const mockRecordSearch = jest.fn(() => null);
jest.mock('app/modules/data-quality/recordSearch', () => ({
  recordSearchQuery: (...args) => mockRecordSearch(...args),
}));

const mockTimeout = { ms: null };
jest.mock('app/modules/async/settleWithin', () => {
  const actual = jest.requireActual('app/modules/async/settleWithin');
  return { ...actual, settleWithin: (p, ms) => actual.settleWithin(p, mockTimeout.ms ?? ms) };
});

const mockSave = jest.fn().mockResolvedValue({});
const mockSet = jest.fn();
const mockFind = jest.fn().mockResolvedValue([]);

const mockCount = jest.fn().mockResolvedValue(0);
const mockDistinct = jest.fn().mockResolvedValue([]);

const mockQueryChain = {
  equalTo: jest.fn().mockReturnThis(),
  containedIn: jest.fn().mockReturnThis(),
  select: jest.fn().mockReturnThis(),
  limit: jest.fn().mockReturnThis(),
  skip: jest.fn().mockReturnThis(),
  descending: jest.fn().mockReturnThis(),
  greaterThanOrEqualTo: jest.fn().mockReturnThis(),
  lessThanOrEqualTo: jest.fn().mockReturnThis(),
  lessThan: jest.fn().mockReturnThis(),
  greaterThan: jest.fn().mockReturnThis(),
  include: jest.fn().mockReturnThis(),
  find: mockFind,
  count: mockCount,
  distinct: mockDistinct,
};

// Scope resolution has its own tests; here it would just add a Parse read to
// every case. Returns the account's own string, which is the no-alias case.
jest.mock('app/modules/organization', () => ({
  ...jest.requireActual('app/modules/organization'),
  loadOrganizationScope: (Parse, org) => Promise.resolve([org]),
}));

jest.mock('parse', () => ({
  Parse: {
    Query: jest.fn(() => mockQueryChain),
    Object: { extend: jest.fn(() => ({})) },
  },
}));

jest.mock('app/impacto-design-system', () => ({
  AppShell: ({ children }) => <div data-testid="appshell">{children}</div>,
  PageHeader: ({ title }) => <h1>{title}</h1>,
  Button: ({ text, onClick, isDisabled }) => (
    <button type="button" onClick={onClick} disabled={isDisabled}>{text}</button>
  ),
  Skeleton: ({ width, height }) => <span data-testid="skeleton" style={{ width, height }} />,
  SegmentedControl: ({
    options, value, onChange, label,
  }) => (
    <div data-testid="view-tabs" role="group" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  ),
}));

// Sub-components are unit-tested in their own files; mock them here as sentinels
// so the orchestrator test focuses on orchestration (summary counts, fetch wiring).
jest.mock('app/epics/DataCurationManager/SourceSelector', () => ({ onChange }) => (
  // Expose onChange so orchestration tests can switch data source and assert
  // which Parse class the resulting query is built against.
  <div data-testid="source-selector">
    {['survey-data', 'env-health', 'eval-medical', 'vitals'].map((v) => (
      <button key={v} type="button" onClick={() => onChange(v)}>{`source:${v}`}</button>
    ))}
  </div>
));
jest.mock('app/epics/DataCurationManager/FilterBar', () => ({ onFilterChange }) => (
  // Expose onFilterChange so tests can set a filter and assert what survives a
  // source change.
  <div data-testid="filter-bar">
    <button type="button" onClick={() => onFilterChange({ community: 'Nsanje' })}>set community filter</button>
    <button type="button" onClick={() => onFilterChange({ completeness: 'high' })}>filter to high completeness</button>
    <button type="button" onClick={() => onFilterChange({ search: 'Ana HH01' })}>search</button>
    {/* The real bar sends the days exactly as <input type="date"> gives them. */}
    <button type="button" onClick={() => onFilterChange({ from: '2026-10-01' })}>pick from Oct 1</button>
    <button type="button" onClick={() => onFilterChange({ to: '2026-10-31' })}>pick to Oct 31</button>
  </div>
));
jest.mock('app/epics/DataCurationManager/RecordsTable', () => ({ records, hasFilters, onClearFilters }) => (
  <div data-testid="records-table">
    {records.length} rows
    {hasFilters && <button type="button" onClick={onClearFilters}>clear filters</button>}
  </div>
));
jest.mock('app/epics/DataCurationManager/RecordInspector', () => () => <div data-testid="record-inspector" />);
jest.mock('app/epics/DataCurationManager/DuplicateResolver', () => () => <div data-testid="duplicate-resolver" />);
jest.mock('app/epics/DataCurationManager/CommunityAudit', () => () => <div data-testid="community-audit" />);

function makeRecord(overrides = {}) {
  const data = {
    objectId: 'r1',
    fname: 'Hope',
    lname: 'Tambala',
    dob: '01/01/1990',
    sex: 'female',
    householdId: 'HH01',
    surveyingUser: 'alice',
    communityname: 'Nsanje',
    telephoneNumber: '265999',
    createdAt: new Date('2026-06-01T10:00:00Z'),
    ...overrides,
  };
  return {
    id: data.objectId,
    get: (key) => data[key],
    set: mockSet,
    save: mockSave,
    createdAt: data.createdAt,
  };
}

const DataCurationManager = require('app/epics/DataCurationManager').default;
const { Parse: MockParse } = require('parse');

beforeEach(() => {
  jest.clearAllMocks();
  mockFind.mockResolvedValue([]);
  mockCount.mockResolvedValue(0);
  mockDistinct.mockResolvedValue([]);
});

// ─── Pure function tests ──────────────────────────────────────────────────────

describe('computeSurveyCompleteness (8-field)', () => {
  const { computeSurveyCompleteness } = require('app/epics/DataCurationManager');

  it('returns 100 when all 8 key fields are present', () => {
    expect(computeSurveyCompleteness(makeRecord())).toBe(100);
  });

  it('returns 0 when all 8 key fields are empty', () => {
    const r = makeRecord({ fname: '', lname: '', dob: '', sex: '', householdId: '', surveyingUser: '', communityname: '', telephoneNumber: '' });
    expect(computeSurveyCompleteness(r)).toBe(0);
  });

  it('returns 75 when 6 of 8 fields are present', () => {
    const r = makeRecord({ dob: '', sex: '' });
    expect(computeSurveyCompleteness(r)).toBe(75);
  });
});

describe('computeFormResultsCompleteness', () => {
  const { computeFormResultsCompleteness } = require('app/epics/DataCurationManager');

  const mockFormDef = {
    get: (k) => ({
      fields: [
        { formikKey: 'water_source' },
        { formikKey: 'floor_material' },
      ],
    }[k]),
  };

  it('returns meta:100 when all 4 metadata fields present', () => {
    const r = makeRecord();
    r.get = (k) => ({
      surveyingUser: 'alice',
      surveyingOrganization: 'TestOrg',
      client: { id: 'hh1' },
      createdAt: new Date(),
      fields: [{ title: 'water_source', answer: 'Well' }, { title: 'floor_material', answer: 'Dirt' }],
    }[k]);
    const { meta } = computeFormResultsCompleteness(r, mockFormDef);
    expect(meta).toBe(100);
  });

  it('returns fields:50 when only 1 of 2 expected fields answered', () => {
    const r = makeRecord();
    r.get = (k) => ({
      surveyingUser: 'alice',
      surveyingOrganization: 'TestOrg',
      client: { id: 'hh1' },
      createdAt: new Date(),
      fields: [{ title: 'water_source', answer: 'Well' }],
    }[k]);
    const { fields } = computeFormResultsCompleteness(r, mockFormDef);
    expect(fields).toBe(50);
  });

  it('returns overall < 60 when most fields missing', () => {
    const r = makeRecord();
    r.get = (k) => ({
      surveyingUser: null,
      surveyingOrganization: null,
      client: null,
      createdAt: null,
      fields: [],
    }[k]);
    const { overall } = computeFormResultsCompleteness(r, mockFormDef);
    expect(overall).toBeLessThan(60);
  });
});

describe('detectDuplicates', () => {
  const { detectDuplicates } = require('app/epics/DataCurationManager');

  it('returns empty set when no duplicates', () => {
    const records = [
      makeRecord({ objectId: 'r1', householdId: 'HH01', createdAt: new Date('2026-06-01T10:00:00Z') }),
      makeRecord({ objectId: 'r2', householdId: 'HH02', createdAt: new Date('2026-06-01T10:00:00Z') }),
    ];
    expect(detectDuplicates(records).size).toBe(0);
  });

  it('flags both records when same householdId on same day', () => {
    const day = new Date('2026-06-01T10:00:00Z');
    const records = [
      makeRecord({ objectId: 'r1', householdId: 'HH01', createdAt: day }),
      makeRecord({ objectId: 'r2', householdId: 'HH01', createdAt: day }),
    ];
    const dups = detectDuplicates(records);
    expect(dups.has('r1')).toBe(true);
    expect(dups.has('r2')).toBe(true);
  });
});

describe('flagAnomalies', () => {
  const { flagAnomalies } = require('app/epics/DataCurationManager');

  it('flags record with completeness < 60', () => {
    // 1 of 8 fields (only communityname) = 12%
    const r = makeRecord({ objectId: 'r1', fname: '', lname: '', dob: '', sex: '', householdId: '', surveyingUser: '', telephoneNumber: '' });
    const anomalies = flagAnomalies([r]);
    expect(anomalies.has('r1')).toBe(true);
  });

  it('does not flag record with completeness >= 60', () => {
    const r = makeRecord(); // 100%
    const anomalies = flagAnomalies([r]);
    expect(anomalies.has('r1')).toBe(false);
  });
});

// ─── Orchestration tests ──────────────────────────────────────────────────────

// Design review C13: the strip said "50 records · 63% avg completeness" when the
// organization had 357, because both numbers came off the 50 rows on screen.
// The total is now the data set's count, and the rest says it is per page.
describe('Summary bar', () => {
  it('counts the whole data set, not the page', async () => {
    mockFind.mockResolvedValue([makeRecord()]);
    mockCount.mockResolvedValue(357);
    render(<DataCurationManager />);
    expect(await screen.findByText('data_curation_summary_total:357')).toBeInTheDocument();
  });

  it('says the averages describe the page on screen', async () => {
    mockFind.mockResolvedValue([makeRecord()]);
    mockCount.mockResolvedValue(357);
    render(<DataCurationManager />);
    expect(await screen.findByText('data_curation_summary_page:1')).toBeInTheDocument();
  });

  it('shows avg completeness', async () => {
    mockFind.mockResolvedValue([makeRecord()]);
    mockCount.mockResolvedValue(1);
    render(<DataCurationManager />);
    expect(await screen.findByText('data_curation_summary_avg:100')).toBeInTheDocument();
  });

  it('shows duplicate count', async () => {
    const day = new Date('2026-06-01');
    mockFind.mockResolvedValue([
      makeRecord({ objectId: 'r1', householdId: 'HH01', createdAt: day }),
      makeRecord({ objectId: 'r2', householdId: 'HH01', createdAt: day }),
    ]);
    mockCount.mockResolvedValue(2);
    render(<DataCurationManager />);
    expect(await screen.findByText('data_curation_summary_dups:2')).toBeInTheDocument();
  });

  it('shows anomaly count', async () => {
    const r = makeRecord({ objectId: 'r1', fname: '', lname: '', dob: '', sex: '', householdId: '', surveyingUser: '', telephoneNumber: '' });
    mockFind.mockResolvedValue([r]);
    mockCount.mockResolvedValue(1);
    render(<DataCurationManager />);
    expect(await screen.findByText('data_curation_summary_anomalies:1')).toBeInTheDocument();
  });

  // X15: "0% average completeness" for zero records reads as a finding.
  it('shows no average when there are no records', async () => {
    render(<DataCurationManager />);
    expect(await screen.findByText('data_curation_summary_total:0')).toBeInTheDocument();
    expect(screen.queryByText(/data_curation_summary_avg/)).not.toBeInTheDocument();
    expect(screen.queryByText(/data_curation_summary_page/)).not.toBeInTheDocument();
  });

  it('announces the counts politely when they change', async () => {
    mockFind.mockResolvedValue([makeRecord()]);
    mockCount.mockResolvedValue(357);
    render(<DataCurationManager />);
    const total = await screen.findByText('data_curation_summary_total:357');
    expect(total.closest('[role="status"]')).not.toBeNull();
  });
});

// Design review C7: a load that never settles showed skeletons and "Showing
// 0–0 of 0" at once, forever. It now ends as an alert with Retry.
describe('load failures', () => {
  afterEach(() => { mockTimeout.ms = null; });

  it('says the records did not load when the query fails, and retries', async () => {
    // count() rather than find(): the filter-option sample also calls find().
    mockCount.mockRejectedValue(new Error('offline'));
    render(<DataCurationManager />);
    expect(await screen.findByRole('alert')).toHaveTextContent('data_curation_load_failed');

    mockFind.mockResolvedValue([makeRecord()]);
    mockCount.mockResolvedValue(1);
    fireEvent.click(screen.getByRole('button', { name: 'action_try_again' }));
    expect(await screen.findByText('data_curation_summary_total:1')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('turns a query that never answers into the same alert', async () => {
    mockTimeout.ms = 30;
    mockCount.mockReturnValue(new Promise(() => {}));
    render(<DataCurationManager />);
    expect(await screen.findByRole('alert')).toHaveTextContent('data_curation_load_failed');
  });

  it('sends someone with no session to sign in instead of loading forever', async () => {
    const { retrieveCurrentUserAsyncFunction } = require('app/modules/user');
    retrieveCurrentUserAsyncFunction.mockReturnValueOnce(null);
    render(<DataCurationManager />);
    await waitFor(() => expect(mockRouter.push).toHaveBeenCalledWith('/account/login'));
  });
});

describe('clearing filters', () => {
  it('offers Clear filters only once a filter is set, and clearing re-queries unfiltered', async () => {
    render(<DataCurationManager />);
    await waitFor(() => screen.getByTestId('filter-bar'));
    expect(screen.queryByRole('button', { name: 'clear filters' })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'set community filter' }));
    await waitFor(() => expect(mockQueryChain.equalTo).toHaveBeenCalledWith('communityname', 'Nsanje'));

    mockQueryChain.equalTo.mockClear();
    fireEvent.click(await screen.findByRole('button', { name: 'clear filters' }));
    await waitFor(() => expect(mockFind).toHaveBeenCalled());
    await waitFor(() => expect(screen.queryByRole('button', { name: 'clear filters' })).not.toBeInTheDocument());
    expect(mockQueryChain.equalTo).not.toHaveBeenCalledWith('communityname', 'Nsanje');
  });
});

describe('view tabs are named', () => {
  it('names the records/community audit switch', async () => {
    render(<DataCurationManager />);
    expect(await screen.findByRole('group', { name: 'data_curation_view_label' })).toBeInTheDocument();
  });
});

describe('Orchestration', () => {
  it('renders SourceSelector, FilterBar, RecordsTable but NOT CommunityAudit in the default Records view', async () => {
    render(<DataCurationManager />);
    await waitFor(() => {
      expect(screen.getByTestId('source-selector')).toBeInTheDocument();
      expect(screen.getByTestId('filter-bar')).toBeInTheDocument();
      expect(screen.getByTestId('records-table')).toBeInTheDocument();
      expect(screen.queryByTestId('community-audit')).not.toBeInTheDocument();
    });
  });

  it('scopes the Parse query to the user organization', async () => {
    mockFind.mockResolvedValue([makeRecord()]);
    render(<DataCurationManager />);
    // containedIn now: an organization's records are spread across every string
    // it has been called, and equalTo hid the rest with no error.
    await waitFor(() => expect(mockQueryChain.containedIn)
      .toHaveBeenCalledWith('surveyingOrganization', ['TestOrg']));
  });

  it('passes fetched records to RecordsTable', async () => {
    mockFind.mockResolvedValue([makeRecord(), makeRecord({ objectId: 'r2' })]);
    render(<DataCurationManager />);
    await waitFor(() => expect(screen.getByText('2 rows')).toBeInTheDocument());
  });
});

describe('View tabs', () => {
  it('renders a Records tab and a Community Audit tab', async () => {
    render(<DataCurationManager />);
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'data_curation_tab_records' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'data_curation_tab_community_audit' })).toBeInTheDocument();
    });
  });

  it('shows the records view (FilterBar + RecordsTable) by default', async () => {
    render(<DataCurationManager />);
    await waitFor(() => {
      expect(screen.getByTestId('filter-bar')).toBeInTheDocument();
      expect(screen.getByTestId('records-table')).toBeInTheDocument();
      expect(screen.queryByTestId('community-audit')).not.toBeInTheDocument();
    });
  });

  it('switches to Community Audit view when the Community Audit tab is clicked', async () => {
    render(<DataCurationManager />);
    await waitFor(() => screen.getByRole('button', { name: 'data_curation_tab_community_audit' }));
    fireEvent.click(screen.getByRole('button', { name: 'data_curation_tab_community_audit' }));
    await waitFor(() => {
      expect(screen.getByTestId('community-audit')).toBeInTheDocument();
      expect(screen.queryByTestId('records-table')).not.toBeInTheDocument();
    });
  });

  it('hides FilterBar and RecordsTable when Community Audit is active', async () => {
    render(<DataCurationManager />);
    await waitFor(() => screen.getByRole('button', { name: 'data_curation_tab_community_audit' }));
    fireEvent.click(screen.getByRole('button', { name: 'data_curation_tab_community_audit' }));
    await waitFor(() => {
      expect(screen.queryByTestId('filter-bar')).not.toBeInTheDocument();
      expect(screen.queryByTestId('records-table')).not.toBeInTheDocument();
    });
  });
});

// ─── Parse class resolution ───────────────────────────────────────────────────
//
// Every source in SourceSelector must resolve to a class that actually exists in
// schema/schema.json. A non-existent class does not error in Parse — it returns
// zero rows, which reads to a coordinator as "no data collected" rather than
// "wrong class name". These tests assert the query is built against the real
// class, so that failure mode cannot come back silently.

describe('Parse class resolution', () => {
  async function selectSource(value) {
    render(<DataCurationManager />);
    await waitFor(() => screen.getByTestId('source-selector'));
    fireEvent.click(screen.getByRole('button', { name: `source:${value}` }));
  }

  it('queries HistoryEnvironmentalHealth for the env-health source', async () => {
    await selectSource('env-health');
    await waitFor(() => expect(MockParse.Query).toHaveBeenCalledWith('HistoryEnvironmentalHealth'));
  });

  it('never queries the non-existent EnvironmentalHealth class', async () => {
    await selectSource('env-health');
    await waitFor(() => expect(MockParse.Query).toHaveBeenCalledWith('HistoryEnvironmentalHealth'));
    expect(MockParse.Query).not.toHaveBeenCalledWith('EnvironmentalHealth');
  });

  it('queries SurveyData for the survey-data source', async () => {
    await selectSource('survey-data');
    await waitFor(() => expect(MockParse.Query).toHaveBeenCalledWith('SurveyData'));
  });

  it('queries EvaluationMedical for the eval-medical source', async () => {
    await selectSource('eval-medical');
    await waitFor(() => expect(MockParse.Query).toHaveBeenCalledWith('EvaluationMedical'));
  });

  it('queries Vitals for the vitals source', async () => {
    await selectSource('vitals');
    await waitFor(() => expect(MockParse.Query).toHaveBeenCalledWith('Vitals'));
  });
});

// ─── Per-source completeness ──────────────────────────────────────────────────
//
// SURVEY_COMPLETENESS_FIELDS scores 8 SurveyData fields. Only one of them
// (surveyingUser) exists on Vitals / EvaluationMedical / HistoryEnvironmentalHealth
// — those classes reach the person via a `client` pointer. Scoring them with the
// SurveyData list rated every such record 13% and tripped the <60% anomaly
// threshold, so the summary bar reported an anomaly count equal to the row count.
// Each source is scored against the fields its own class actually carries.

function fieldRecord(id, data) {
  return { id, get: (k) => data[k], createdAt: new Date('2026-06-01T10:00:00Z') };
}

const FULL_VITALS = {
  bloodPressure: '120/80', pulse: '70', temp: '36.8', weight: '70', height: '170', respRate: '16',
};
const FULL_EVAL_MEDICAL = {
  AssessmentandEvaluation: 'stable', part_of_body: 'knee', duration: '3 months',
  condition_progression: 'improving', planOfAction: 'physio',
};
const FULL_ENV_HEALTH = {
  houseMaterial: 'block', waterAccess: 'piped', bathroomAccess: 'yes',
  electricityAccess: 'yes', foodSecurity: 'secure', latrineAccess: 'yes',
};

describe('summary bar scores completeness per source', () => {
  async function renderAtSource(value, records) {
    mockFind.mockResolvedValue(records);
    render(<DataCurationManager />);
    await waitFor(() => screen.getByTestId('source-selector'));
    fireEvent.click(screen.getByRole('button', { name: `source:${value}` }));
  }

  it('reports 100% avg completeness for a fully populated vitals record', async () => {
    await renderAtSource('vitals', [fieldRecord('v1', FULL_VITALS)]);
    await waitFor(() => expect(screen.getByText('data_curation_summary_avg:100')).toBeInTheDocument());
  });

  it('reports zero anomalies for a fully populated vitals record', async () => {
    await renderAtSource('vitals', [fieldRecord('v1', FULL_VITALS)]);
    await waitFor(() => expect(screen.getByText('data_curation_summary_anomalies:0')).toBeInTheDocument());
  });

  it('reports 100% avg completeness for a fully populated eval-medical record', async () => {
    await renderAtSource('eval-medical', [fieldRecord('e1', FULL_EVAL_MEDICAL)]);
    await waitFor(() => expect(screen.getByText('data_curation_summary_avg:100')).toBeInTheDocument());
  });

  it('reports 100% avg completeness for a fully populated env-health record', async () => {
    await renderAtSource('env-health', [fieldRecord('h1', FULL_ENV_HEALTH)]);
    await waitFor(() => expect(screen.getByText('data_curation_summary_avg:100')).toBeInTheDocument());
  });

  it('still scores survey-data against the SurveyData field list', async () => {
    await renderAtSource('survey-data', [makeRecord()]);
    await waitFor(() => expect(screen.getByText('data_curation_summary_avg:100')).toBeInTheDocument());
  });
});

describe('flagAnomalies (source-aware)', () => {
  const { flagAnomalies } = require('app/epics/DataCurationManager');

  it('does not flag a fully populated vitals record', () => {
    expect(flagAnomalies([fieldRecord('v1', FULL_VITALS)], 'vitals').has('v1')).toBe(false);
  });

  it('flags a vitals record with only one of six readings', () => {
    expect(flagAnomalies([fieldRecord('v2', { pulse: '70' })], 'vitals').has('v2')).toBe(true);
  });

  it('defaults to the SurveyData field list when no source is passed', () => {
    const sparse = makeRecord({ objectId: 'r1', fname: '', lname: '', dob: '', sex: '', householdId: '', surveyingUser: '', telephoneNumber: '' });
    expect(flagAnomalies([sparse]).has('r1')).toBe(true);
  });
});

// ─── Pointer inclusion ────────────────────────────────────────────────────────
//
// Vitals / EvaluationMedical / HistoryEnvironmentalHealth / FormResults carry no
// person or community fields of their own — they point at SurveyData via `client`.
// Without include(), that pointer arrives unfetched and every read through it
// returns undefined, so the Name and Community columns rendered "—" on every row.

describe('client pointer inclusion', () => {
  async function selectSource(value) {
    render(<DataCurationManager />);
    await waitFor(() => screen.getByTestId('source-selector'));
    fireEvent.click(screen.getByRole('button', { name: `source:${value}` }));
  }

  it('includes the client pointer for vitals', async () => {
    await selectSource('vitals');
    await waitFor(() => expect(mockQueryChain.include).toHaveBeenCalledWith('client'));
  });

  it('includes the client pointer for eval-medical', async () => {
    await selectSource('eval-medical');
    await waitFor(() => expect(mockQueryChain.include).toHaveBeenCalledWith('client'));
  });

  it('includes the client pointer for env-health', async () => {
    await selectSource('env-health');
    await waitFor(() => expect(mockQueryChain.include).toHaveBeenCalledWith('client'));
  });

  it('does not include client for survey-data, where people are the records', async () => {
    render(<DataCurationManager />);
    await waitFor(() => expect(mockFind).toHaveBeenCalled());
    expect(mockQueryChain.include).not.toHaveBeenCalledWith('client');
  });
});

// ─── Filter reset on source change ────────────────────────────────────────────
//
// communityname exists only on SurveyData. A community filter left over from
// People Records was still applied after switching to a class that has no such
// field, which matches zero rows and returns an empty table with no error.

describe('filter reset on source change', () => {
  it('drops the community filter when the source changes', async () => {
    render(<DataCurationManager />);
    await waitFor(() => screen.getByTestId('filter-bar'));

    fireEvent.click(screen.getByRole('button', { name: 'set community filter' }));
    await waitFor(() => expect(mockQueryChain.equalTo).toHaveBeenCalledWith('communityname', 'Nsanje'));

    mockQueryChain.equalTo.mockClear();
    fireEvent.click(screen.getByRole('button', { name: 'source:vitals' }));

    await waitFor(() => expect(MockParse.Query).toHaveBeenCalledWith('Vitals'));
    expect(mockQueryChain.equalTo).not.toHaveBeenCalledWith('communityname', 'Nsanje');
  });
})
;

// The high/low completeness filter runs client-side over the fetched page. It
// must use the same per-source field list as the displayed score — otherwise a
// fully populated vitals record reads as "low" and is filtered out of its own
// source.
describe('completeness filter is scored per source', () => {
  it('keeps a fully populated vitals record under the high-completeness filter', async () => {
    mockFind.mockResolvedValue([fieldRecord('v1', FULL_VITALS)]);
    render(<DataCurationManager />);
    await waitFor(() => screen.getByTestId('source-selector'));
    fireEvent.click(screen.getByRole('button', { name: 'source:vitals' }));
    await waitFor(() => expect(MockParse.Query).toHaveBeenCalledWith('Vitals'));

    fireEvent.click(screen.getByRole('button', { name: 'filter to high completeness' }));
    await waitFor(() => expect(screen.getByTestId('records-table')).toHaveTextContent('1 rows'));
  });

  it('still hides a sparse survey-data record under the high-completeness filter', async () => {
    const sparse = makeRecord({ objectId: 'r1', dob: '', sex: '', householdId: '', telephoneNumber: '' });
    mockFind.mockResolvedValue([sparse]);
    render(<DataCurationManager />);
    await waitFor(() => screen.getByTestId('filter-bar'));
    fireEvent.click(screen.getByRole('button', { name: 'filter to high completeness' }));
    await waitFor(() => expect(screen.getByTestId('records-table')).toHaveTextContent('0 rows'));
  });
});

// Custom forms have their own metric (computeFormResultsCompleteness: 30%
// metadata + 70% answered-vs-expected). The summary bar and anomaly flags must
// use it too — scoring a FormResults record against the SurveyData field list
// rates it 13% and flags every row, contradicting the per-row percentages the
// table shows in the same view.
describe('form-results records are scored with the FormResults metric', () => {
  const { flagAnomalies } = require('app/epics/DataCurationManager');

  const formDefinition = {
    get: (k) => ({ fields: [{ formikKey: 'water_source' }, { formikKey: 'floor_material' }] }[k]),
  };

  function formResult(id, answers) {
    const data = {
      surveyingUser: 'alice',
      surveyingOrganization: 'TestOrg',
      client: { id: 'hh1' },
      fields: answers,
    };
    return { id, get: (k) => data[k], createdAt: new Date('2026-06-01T10:00:00Z') };
  }

  it('does not flag a fully answered form submission', () => {
    const rec = formResult('f1', [
      { title: 'water_source', answer: 'Well' },
      { title: 'floor_material', answer: 'Dirt' },
    ]);
    expect(flagAnomalies([rec], 'form-results:abc123', formDefinition).has('f1')).toBe(false);
  });

  it('flags a form submission with no answers', () => {
    const rec = formResult('f2', []);
    expect(flagAnomalies([rec], 'form-results:abc123', formDefinition).has('f2')).toBe(true);
  });
});

describe('DataCurationManager — view tabs', () => {
  // Object-literal labels, the same shape the filter bar's option arrays had.
  // The design-check detector cannot see them, and they rendered "Records" /
  // "Community Audit" in English on the Spanish curation screen, above a table
  // whose every column header was translated.
  it('routes both view tab labels through t()', async () => {
    render(<DataCurationManager />);
    expect(await screen.findByText('data_curation_tab_records')).toBeInTheDocument();
    expect(screen.getByText('data_curation_tab_community_audit')).toBeInTheDocument();
  });
});

// The search box set filters.search and the query never read it, so search
// did nothing. It now narrows the query itself, so the count and every page
// describe the matches, not just the 50 rows on screen.
describe('record search', () => {
  beforeEach(() => {
    MockParse.Query.and = jest.fn(() => mockQueryChain);
    mockRecordSearch.mockImplementation(({ search }) => (search ? mockSearchQuery : null));
  });

  it('narrows the records query by what was typed', async () => {
    render(<DataCurationManager />);
    await waitFor(() => screen.getByTestId('filter-bar'));
    MockParse.Query.and.mockClear();
    fireEvent.click(screen.getByRole('button', { name: 'search' }));
    await waitFor(() => expect(mockRecordSearch).toHaveBeenCalledWith(expect.objectContaining({
      source: 'survey-data', search: 'Ana HH01', orgValues: ['TestOrg'],
    })));
    await waitFor(() => expect(MockParse.Query.and).toHaveBeenCalledWith(mockQueryChain, mockSearchQuery));
  });

  it('leaves the query alone when there is nothing to search for', async () => {
    render(<DataCurationManager />);
    await waitFor(() => expect(mockFind).toHaveBeenCalled());
    expect(MockParse.Query.and).not.toHaveBeenCalled();
  });

  it('searches the source being viewed', async () => {
    render(<DataCurationManager />);
    await waitFor(() => screen.getByTestId('filter-bar'));
    fireEvent.click(screen.getByRole('button', { name: 'source:vitals' }));
    fireEvent.click(screen.getByRole('button', { name: 'search' }));
    await waitFor(() => expect(mockRecordSearch).toHaveBeenCalledWith(expect.objectContaining({
      source: 'vitals', search: 'Ana HH01',
    })));
  });
});

// ─── Date range: the picked days, as a coordinator in the DR means them ──────
// Each case picks a day, then asks whether a record created at a given instant
// passes every createdAt bound the screen handed to Parse. The bounds are read
// back off the query mock, so the test holds whichever Parse operators the
// screen chooses. A bound arriving as a string is read the way new Date() reads
// it (that string's UTC midnight); the last case insists on real Dates anyway.

const CREATED_AT_OPS = {
  greaterThanOrEqualTo: (t, b) => t >= b,
  greaterThan: (t, b) => t > b,
  lessThanOrEqualTo: (t, b) => t <= b,
  lessThan: (t, b) => t < b,
};

function createdAtBounds() {
  return Object.entries(CREATED_AT_OPS).flatMap(([op]) => mockQueryChain[op].mock.calls
    .filter(([field]) => field === 'createdAt')
    .map(([, bound]) => ({ op, bound })));
}

function passesCreatedAtBounds(iso) {
  const t = new Date(iso).getTime();
  return createdAtBounds().every(({ op, bound }) => CREATED_AT_OPS[op](t, new Date(bound).getTime()));
}

async function pickDay(buttonText) {
  render(<DataCurationManager />);
  await waitFor(() => expect(mockFind).toHaveBeenCalled());
  Object.keys(CREATED_AT_OPS).forEach((op) => mockQueryChain[op].mockClear());
  mockFind.mockClear();
  fireEvent.click(screen.getByText(buttonText));
  await waitFor(() => expect(mockFind).toHaveBeenCalled());
}

describe('date range covers whole Dominican Republic days', () => {
  it('keeps a record created late on the "to" day', async () => {
    await pickDay('pick to Oct 31');
    expect(passesCreatedAtBounds('2026-10-31T23:30:00-04:00')).toBe(true);
  });

  it('keeps a record created in the last second of the "to" day', async () => {
    await pickDay('pick to Oct 31');
    expect(passesCreatedAtBounds('2026-10-31T23:59:59.999-04:00')).toBe(true);
  });

  it('drops a record created at midnight starting the day after "to"', async () => {
    await pickDay('pick to Oct 31');
    expect(passesCreatedAtBounds('2026-11-01T00:00:00-04:00')).toBe(false);
  });

  it('keeps a record created at midnight starting the "from" day', async () => {
    await pickDay('pick from Oct 1');
    expect(passesCreatedAtBounds('2026-10-01T00:00:00-04:00')).toBe(true);
  });

  it('drops a record created late on the day before "from"', async () => {
    await pickDay('pick from Oct 1');
    expect(passesCreatedAtBounds('2026-09-30T23:30:00-04:00')).toBe(false);
  });

  it('hands Parse Date bounds, never the picked strings', async () => {
    await pickDay('pick to Oct 31');
    const bounds = createdAtBounds();
    expect(bounds.length).toBeGreaterThan(0);
    bounds.forEach(({ bound }) => expect(bound).toBeInstanceOf(Date));
  });
});
