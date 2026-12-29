import '@testing-library/jest-dom';
import { render, screen, waitFor } from '@testing-library/react';

// ─── RED: raw h1 in FormMarketplace epic (audit F-02) ────────────────────────
// If the <h1>Form Marketplace</h1> is ever restored, or a raw heading element
// appears inside the epic, this test catches it — heading belongs in the page's
// PageHeader, not buried inside the epic.

// ─── RED: p.emptyState instead of EmptyState component ───────────────────────
// If the empty-state paragraph is changed back to a raw <p>, the testid
// disappears and the design system's EmptyState styling is bypassed.

const mockRetrieve = jest.fn();

jest.mock('next-i18next', () => ({ useTranslation: () => ({ t: (k) => k }) }));

jest.mock('app/epics/FormMarketplace/_data', () => ({
  __esModule: true,
  default: (...args) => mockRetrieve(...args),
}));

jest.mock('app/impacto-design-system', () => ({
  CardAlt: ({ title, description, actions = [] }) => (
    <div data-testid="card">
      <span>{title}</span>
      <span>{description}</span>
      {actions.map((a) => (
        <button key={a.text} type="button" aria-label={a.accessibleName} onClick={a.action}>{a.text}</button>
      ))}
    </div>
  ),
  Button: ({ text, onClick, isLoading }) => <button type="button" onClick={onClick} aria-busy={isLoading || undefined}>{text}</button>,
  Spinner: () => <div data-testid="spinner" />,
  EmptyState: ({ message }) => <p data-testid="empty-state">{message}</p>,
}));

const FormMarketplace = require('app/epics/FormMarketplace').default;

const mockContext = { addPropToStore: jest.fn(), store: {} };
const mockRouter = { push: jest.fn() };

function renderMarketplace(records = []) {
  mockRetrieve.mockResolvedValueOnce(records);
  return render(<FormMarketplace context={mockContext} router={mockRouter} />);
}

beforeEach(() => jest.clearAllMocks());

describe('No raw heading in epic', () => {
  it('does not render a raw h1', async () => {
    renderMarketplace([]);
    await waitFor(() => expect(mockRetrieve).toHaveBeenCalled());
    expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument();
  });

  it('does not render a raw h2', async () => {
    renderMarketplace([]);
    await waitFor(() => expect(mockRetrieve).toHaveBeenCalled());
    expect(screen.queryByRole('heading', { level: 2 })).not.toBeInTheDocument();
  });
});

describe('Empty state', () => {
  it('shows EmptyState component when no forms are available', async () => {
    renderMarketplace([]);
    await waitFor(() => expect(screen.getByTestId('empty-state')).toBeInTheDocument());
  });
});

describe('Form cards', () => {
  it('renders a card for each form spec', async () => {
    renderMarketplace([
      { objectId: '1', name: 'WaSH Survey', description: 'Water survey' },
      { objectId: '2', name: 'Vitals Form', description: 'Health vitals' },
    ]);
    await waitFor(() => expect(screen.getByText('WaSH Survey')).toBeInTheDocument());
    expect(screen.getByText('Vitals Form')).toBeInTheDocument();
    expect(screen.getAllByTestId('card')).toHaveLength(2);
  });

  it('shows loading spinner before data resolves', () => {
    mockRetrieve.mockReturnValueOnce(new Promise(() => {}));
    render(<FormMarketplace context={mockContext} router={mockRouter} />);
    expect(screen.getByTestId('spinner')).toBeInTheDocument();
  });
});

describe('FormMarketplace — copy', () => {
  it('routes the empty state through t()', async () => {
    renderMarketplace([]);
    await waitFor(() => {
      expect(screen.getByTestId('empty-state')).toHaveTextContent('form_marketplace_empty');
    });
  });

});

// Design review X13: a failed load left the spinner up forever (the promise
// had no catch). X15: "Duplicate" was English on every page.
describe('FormMarketplace — failure and copy', () => {
  beforeEach(() => jest.clearAllMocks());

  it('says the marketplace did not load, and Try again loads it', async () => {
    mockRetrieve.mockRejectedValueOnce(new Error('offline'));
    render(<FormMarketplace context={mockContext} router={mockRouter} />);
    expect(await screen.findByRole('alert')).toHaveTextContent('form_marketplace_load_failed');
    expect(screen.queryByTestId('spinner')).not.toBeInTheDocument();

    mockRetrieve.mockResolvedValueOnce([{ objectId: 'f1', name: 'WaSH Survey', description: '' }]);
    const { fireEvent } = require('@testing-library/react');
    fireEvent.click(screen.getByRole('button', { name: 'action_try_again' }));
    await waitFor(() => expect(screen.getByText('WaSH Survey')).toBeInTheDocument());
  });

  // The retry button must stay put while it works: swapping it for the
  // spinner dropped focus to the page (Form Manager had the same bug).
  it('keeps Try again on screen while retrying', async () => {
    mockRetrieve.mockRejectedValueOnce(new Error('offline'));
    render(<FormMarketplace context={mockContext} router={mockRouter} />);
    const retry = await screen.findByRole('button', { name: 'action_try_again' });
    mockRetrieve.mockReturnValueOnce(new Promise(() => {}));
    const { fireEvent } = require('@testing-library/react');
    fireEvent.click(retry);
    expect(screen.getByRole('button', { name: 'action_try_again' })).toBe(retry);
    expect(screen.queryByTestId('spinner')).not.toBeInTheDocument();
  });

  it('translates Duplicate and names the form it copies', async () => {
    renderMarketplace([{ objectId: 'f1', name: 'WaSH Survey', description: '' }]);
    expect(await screen.findByRole('button', { name: 'form_marketplace_duplicate WaSH Survey' })).toHaveTextContent('form_marketplace_duplicate');
  });

  it('opens Form Creator with a copy of the form', async () => {
    const form = { objectId: 'f1', name: 'WaSH Survey', description: '' };
    renderMarketplace([form]);
    const { fireEvent } = require('@testing-library/react');
    fireEvent.click(await screen.findByRole('button', { name: 'form_marketplace_duplicate WaSH Survey' }));
    expect(mockContext.addPropToStore).toHaveBeenCalledWith('/forms/form-creator', { action: 'duplicate', data: form });
    expect(mockRouter.push).toHaveBeenCalledWith('/forms/form-creator');
  });
});
