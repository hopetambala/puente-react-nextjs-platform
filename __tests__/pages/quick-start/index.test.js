import '@testing-library/jest-dom';
import {
  render, screen, waitFor, within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Dashboard from 'pages/quick-start';

// The real English catalog through an i18next-shaped t(): a key that does not
// ship renders MISSING:<key>, so copy assertions also prove the strings exist.
// eslint-disable-next-line global-require
const eng = require('public/locales/eng/common.json');

const mockTranslate = (key, opts = {}) => {
  const plural = `${key}_${opts.count === 1 ? 'one' : 'other'}`;
  const resolved = 'count' in opts && plural in eng ? plural : key;
  if (!(resolved in eng)) return `MISSING:${key}`;
  return eng[resolved].replace(/{{\s*(\w+)\s*(?:,\s*(\w+)\s*)?}}/g, (_, name, spec) => (
    spec === 'number' ? new Intl.NumberFormat('en').format(opts[name]) : String(opts[name])
  ));
};
const mockI18n = { language: 'eng' };
jest.mock('next-i18next', () => ({ useTranslation: () => ({ t: mockTranslate, i18n: mockI18n }) }));

const mockPush = jest.fn();
jest.mock('next/router', () => ({
  useRouter: () => ({
    push: mockPush, pathname: '/quick-start', query: {}, prefetch: () => Promise.resolve(),
  }),
}));
jest.mock('parse', () => ({ Parse: { Cloud: { run: jest.fn() } } }));

const mockUser = jest.fn();
jest.mock('app/modules/user', () => ({ retrieveCurrentUserAsyncFunction: () => mockUser() }));

const mockLoad = jest.fn();
jest.mock('app/modules/cloud-code/organization-dashboard', () => ({
  loadOrganizationDashboard: (...args) => mockLoad(...args),
}));

// Shortened only by the test that needs a load to time out.
const mockTimeout = { ms: null };
jest.mock('app/modules/async/settleWithin', () => {
  const actual = jest.requireActual('app/modules/async/settleWithin');
  return { ...actual, settleWithin: (p, ms) => actual.settleWithin(p, mockTimeout.ms ?? ms) };
});

const figures = (total, last30Days, previous30Days, lastSyncedAt = null) => ({
  total, last30Days, previous30Days, lastSyncedAt,
});
const MONTHS = ['2026-02', '2026-03', '2026-04', '2026-05', '2026-06', '2026-07',
  '2026-08', '2026-09', '2026-10', '2026-11', '2026-12', '2027-01'];

// Shaped like a partner that syncs vitals all year and registers people rarely.
const payload = (over = {}) => ({
  organization: 'World Example Foundation',
  asOf: '2027-01-01T18:00:00.000Z',
  types: {
    SurveyData: figures(2410, 0, 0, '2026-10-28T15:00:00.000Z'),
    FormResults: figures(8100, 0, 0, '2026-06-02T15:00:00.000Z'),
    Vitals: figures(6200, 106, 106, '2027-01-01T01:44:00.000Z'),
    EvaluationMedical: figures(1150, 0, 0, '2025-03-01T15:00:00.000Z'),
    HistoryEnvironmentalHealth: figures(640, 0, 0, '2025-02-01T15:00:00.000Z'),
    Assets: figures(0, 0, 0),
  },
  months: MONTHS.map((month, i) => ({
    month, counts: { SurveyData: i === 8 ? 20 : 0, Vitals: i === 11 ? 4 : 120 + i, Assets: 0 },
  })),
  forms: Array.from({ length: 9 }, (_, i) => ({
    formId: `form${i}`, name: `Visit ${i}`, ...figures(100 - i, 0, 0, `2026-06-0${9 - i}T15:00:00.000Z`),
  })),
  communities: {
    total: 31,
    top: [
      { name: 'Batey Ejemplo', people: 912, spellings: 4 },
      { name: 'Barrio Prueba', people: 1, spellings: 1 },
    ],
  },
  fixes: { noCommunity: 12, unresolvedParent: 1, registeredTwice: 0 },
  warnings: [],
  ...over,
});

beforeEach(() => {
  jest.clearAllMocks();
  mockTimeout.ms = null;
  mockI18n.language = 'eng';
  mockUser.mockReturnValue({ get: (f) => ({ organization: 'world example' }[f]) });
  mockLoad.mockResolvedValue(payload());
});

const section = (name) => screen.getByRole('region', { name });
const loaded = () => screen.findByText('106 records in the last 30 days');

describe('The headline', () => {
  it('names the organization and the newest arrival of any record type', async () => {
    render(<Dashboard />);
    await loaded();

    expect(screen.getByRole('heading', { level: 1, name: 'World Example Foundation' })).toBeInTheDocument();
    // Vitals, synced Dec 31 at 9:44 pm in the Dominican Republic. Not people,
    // whose last sync was in October.
    expect(screen.getByText(/^Last record arrived Dec 31.*9:44\sPM$/)).toBeInTheDocument();
  });

  it('says how the last 30 days compare and what there is in total', async () => {
    render(<Dashboard />);
    await loaded();
    expect(screen.getByText('Same as the 30 days before. 18,500 in total.')).toBeInTheDocument();
  });

  it.each([
    [114, 106, '8 more than the 30 days before.'],
    [12, 106, '94 fewer than the 30 days before.'],
  ])('compares %i with %i', async (now, before, words) => {
    mockLoad.mockResolvedValue(payload({ types: { Vitals: figures(900, now, before, '2026-12-31T00:00:00Z') } }));
    render(<Dashboard />);
    expect(await screen.findByText(new RegExp(`^${words.replace('.', '\\.')}`))).toBeInTheDocument();
  });

  it('says a quiet month plainly', async () => {
    mockLoad.mockResolvedValue(payload({ types: { Vitals: figures(900, 0, 0, '2026-05-01T00:00:00Z') } }));
    render(<Dashboard />);
    expect(await screen.findByText('No records in the last 30 days')).toBeInTheDocument();
  });

  it('offers the export and the records', async () => {
    render(<Dashboard />);
    await loaded();
    expect(screen.getByRole('link', { name: 'Export data' })).toHaveAttribute('href', '/forms/form-manager');
    expect(screen.getByRole('link', { name: 'Review records' })).toHaveAttribute('href', '/data/data-curation');
  });
});

describe('Records per month', () => {
  it('gives every month and its breakdown as a table, not only as bars', async () => {
    render(<Dashboard />);
    await loaded();
    const chart = section('Records per month');
    await userEvent.click(within(chart).getByText('Show the numbers'));

    const table = within(chart).getByRole('table', { name: 'Records per month by record type' });
    expect(within(table).getAllByRole('row')).toHaveLength(13);
    expect(within(table).getAllByRole('columnheader').map((h) => h.textContent))
      .toEqual(expect.arrayContaining(['Month', 'All records', 'People Records', 'Vitals']));
    // Never collected, so not a column of zeros.
    expect(within(table).queryByText('Assets')).not.toBeInTheDocument();
    const october = within(table).getByRole('row', { name: /October 2026/ });
    expect(october).toHaveTextContent('148');
    // The month we are in is not over, and must not read as a collapse.
    expect(within(table).getByRole('row', { name: /January 2027 \(so far\)/ })).toBeInTheDocument();
  });

  it('shows a month and its breakdown when its bar is pointed at', async () => {
    render(<Dashboard />);
    await loaded();
    const bar = screen.getByTestId('chart-month-2026-10');
    await userEvent.hover(bar);
    const tip = screen.getByTestId('chart-tooltip');
    expect(tip).toHaveTextContent('October 2026');
    expect(tip).toHaveTextContent('148');
    expect(tip).toHaveTextContent('People Records');
  });

  it('says there is nothing to chart instead of drawing an empty one', async () => {
    mockLoad.mockResolvedValue(payload({ months: MONTHS.map((month) => ({ month, counts: { Vitals: 0 } })) }));
    render(<Dashboard />);
    await loaded();
    expect(within(section('Records per month')).getByText('No records arrived in the last 12 months.')).toBeInTheDocument();
  });
});

describe('What the team is collecting', () => {
  it('lists record types and forms, each opening its own records', async () => {
    render(<Dashboard />);
    await loaded();
    const panel = section('What your team is collecting');

    const vitals = within(panel).getByRole('row', { name: /^Vitals/ });
    expect(vitals).toHaveTextContent('106');
    expect(vitals).toHaveTextContent('6,200');
    expect(vitals).toHaveTextContent('Dec 31');
    expect(within(panel).getByRole('link', { name: 'Vitals' })).toHaveAttribute('href', '/data/data-curation?source=vitals');
    expect(within(panel).getByRole('link', { name: 'Form: Visit 0' }))
      .toHaveAttribute('href', '/data/data-curation?source=form-results:form0');
  });

  it('holds back the long tail of forms until asked', async () => {
    render(<Dashboard />);
    await loaded();
    const panel = section('What your team is collecting');
    expect(within(panel).queryByText('Form: Visit 8')).not.toBeInTheDocument();

    await userEvent.click(within(panel).getByRole('button', { name: 'Show 4 more forms' }));
    expect(within(panel).getByText('Form: Visit 8')).toBeInTheDocument();
    await userEvent.click(within(panel).getByRole('button', { name: 'Show fewer forms' }));
    expect(within(panel).queryByText('Form: Visit 8')).not.toBeInTheDocument();
  });

  it('names a form that has lost its name', async () => {
    mockLoad.mockResolvedValue(payload({
      forms: [{ formId: 'x', name: '', ...figures(3, 0, 0, '2026-06-01T00:00:00Z') }],
    }));
    render(<Dashboard />);
    await loaded();
    expect(screen.getByRole('link', { name: 'Form: Untitled form' })).toBeInTheDocument();
  });
});

describe('Where people are registered', () => {
  it('shows the communities with the most people and how many ways each is typed', async () => {
    render(<Dashboard />);
    await loaded();
    const panel = section('Where people are registered');
    const first = within(panel).getAllByRole('listitem')[0];
    expect(first).toHaveTextContent('Batey Ejemplo');
    expect(first).toHaveTextContent('typed 4 ways');
    expect(first).toHaveTextContent('912 people');
    expect(within(panel).getAllByRole('listitem')[1]).toHaveTextContent('1 person');
    expect(within(panel).getAllByRole('listitem')[1]).not.toHaveTextContent('typed');
    expect(within(panel).getByText('29 more communities')).toBeInTheDocument();
    expect(within(panel).getByRole('link', { name: 'Check community names' }))
      .toHaveAttribute('href', '/data/data-curation?view=community-audit');
  });

  it('says it could not read them rather than that there are none', async () => {
    mockLoad.mockResolvedValue(payload({ communities: null }));
    render(<Dashboard />);
    await loaded();
    expect(within(section('Where people are registered')).getByText('Communities could not be read.')).toBeInTheDocument();
  });
});

describe('To fix', () => {
  it('links each problem to the records that have it', async () => {
    render(<Dashboard />);
    await loaded();
    const panel = section('To fix');
    expect(within(panel).getByRole('link', { name: '12 people have no community' }))
      .toHaveAttribute('href', '/data/data-curation?signal=no-community');
    expect(within(panel).getByRole('link', { name: '1 person is not linked to their household' }))
      .toHaveAttribute('href', '/data/data-curation?signal=unresolved-parent');
    expect(within(panel).getAllByRole('link')).toHaveLength(2);
  });

  it('says nothing needs fixing only when every check ran', async () => {
    mockLoad.mockResolvedValue(payload({ fixes: { noCommunity: 0, unresolvedParent: 0, registeredTwice: 0 } }));
    const { unmount } = render(<Dashboard />);
    await loaded();
    expect(within(section('To fix')).getByText('Nothing to fix.')).toBeInTheDocument();
    unmount();

    mockLoad.mockResolvedValue(payload({ fixes: { noCommunity: 0, unresolvedParent: 0, registeredTwice: null } }));
    render(<Dashboard />);
    await loaded();
    expect(within(section('To fix')).queryByText('Nothing to fix.')).not.toBeInTheDocument();
    expect(within(section('To fix')).getByText('Could not check for people registered more than once.')).toBeInTheDocument();
  });
});

describe('When the numbers are missing', () => {
  it('owns up to a partial answer', async () => {
    mockLoad.mockResolvedValue(payload({ types: { ...payload().types, SurveyData: null } }));
    render(<Dashboard />);
    await loaded();
    expect(screen.getByRole('alert')).toHaveTextContent('Some counts could not be read');
    expect(screen.getByRole('row', { name: /People Records/ })).toHaveTextContent('Could not read');
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });

  it('says a failed load failed, and loads on Try again', async () => {
    mockLoad.mockRejectedValueOnce(new Error('down'));
    render(<Dashboard />);
    expect(await screen.findByRole('alert')).toHaveTextContent('did not load');
    expect(screen.queryByText('Nothing to fix.')).not.toBeInTheDocument();
    expect(screen.queryByText('No records yet')).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    await loaded();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('treats an answer with nothing readable in it as a failed load', async () => {
    mockLoad.mockResolvedValue(payload({ types: { SurveyData: null, Vitals: null } }));
    render(<Dashboard />);
    expect(await screen.findByRole('alert')).toHaveTextContent('did not load');
  });

  it('gives up on a load that never answers', async () => {
    mockTimeout.ms = 20;
    mockLoad.mockReturnValue(new Promise(() => {}));
    render(<Dashboard />);
    expect(await screen.findByRole('alert')).toHaveTextContent('did not load');
  });

  it('tells a new organization what will appear, without empty panels', async () => {
    mockLoad.mockResolvedValue(payload({
      types: { SurveyData: figures(0, 0, 0), Vitals: figures(0, 0, 0) },
      forms: [],
      communities: { total: 0, top: [] },
      fixes: { noCommunity: 0, unresolvedParent: 0, registeredTwice: 0 },
    }));
    render(<Dashboard />);
    expect(await screen.findByText('No records yet')).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'To fix' })).not.toBeInTheDocument();
    expect(screen.queryByText('Nothing to fix.')).not.toBeInTheDocument();
  });

  it('asks for nothing when the account has no organization', async () => {
    mockUser.mockReturnValue({ get: () => undefined });
    render(<Dashboard />);
    expect(await screen.findByText('This account is not linked to an organization')).toBeInTheDocument();
    expect(mockLoad).not.toHaveBeenCalled();
  });

  it('sends someone with no session to sign in', async () => {
    mockUser.mockReturnValue(null);
    render(<Dashboard />);
    await waitFor(() => expect(mockPush).toHaveBeenCalledWith('/account/login'));
    expect(mockLoad).not.toHaveBeenCalled();
  });
});

describe('Copy', () => {
  it('ships every string it shows', async () => {
    mockLoad.mockResolvedValue(payload({ fixes: { noCommunity: null, unresolvedParent: null, registeredTwice: 2 } }));
    render(<Dashboard />);
    await loaded();
    expect(document.body.textContent).not.toMatch(/MISSING:|{{/);
  });

  it('announces once the numbers are in', async () => {
    render(<Dashboard />);
    await loaded();
    expect(screen.getByRole('status')).toHaveTextContent('Dashboard loaded.');
  });
});
