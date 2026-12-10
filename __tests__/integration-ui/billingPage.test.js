import '@testing-library/jest-dom';
import {
  act, fireEvent, render, screen, waitFor,
} from '@testing-library/react';

// The billing page with its real pieces together (earmarks in
// docs/responsive-a11y-overhaul.md: "Billing rate card" and "Dates and money in
// the interface language"). The unit tests render RateCardPanel and Billing
// with props; here the page, its loader, the real cloud-code wrappers, Billing,
// RateCardPanel and formatMoney run as one, and only the network edge (Parse)
// is faked.

let mockLanguage = 'eng';
jest.mock('next-i18next', () => ({
  useTranslation: () => ({ t: (k) => k, i18n: { language: mockLanguage } }),
}));
jest.mock('next-i18next/serverSideTranslations', () => ({ serverSideTranslations: jest.fn() }));
const mockRouter = { replace: jest.fn(), push: jest.fn() };
jest.mock('next/router', () => ({ useRouter: () => mockRouter }));
// The app frame only: AppShell needs a signed-in user and the nav, which this
// isn't about.
jest.mock('app/impacto-design-system/AppShell', () => {
  const actual = jest.requireActual('app/impacto-design-system/AppShell');
  return { ...actual, AppShell: ({ children }) => <main>{children}</main> };
});

const mockRun = jest.fn();
jest.mock('parse', () => {
  class Query {
    select() { return this; }

    limit() { return this; }

    // eslint-disable-next-line class-methods-use-this
    find() {
      const row = (o) => ({ get: (k) => o[k] });
      return Promise.resolve([row({ name: 'Example Health Trust', shortCode: 'eht', plan: 'partner' })]);
    }
  }
  return { Parse: { Query, Cloud: { run: (...args) => mockRun(...args) } } };
});

const CARD = {
  currency: 'usd', netTermsDays: 30, plans: { partner: 15000 }, services: { 'custom-form-build': 200000 },
};
const INVOICE = {
  stripeInvoiceId: 'in_example', organization: 'eht', status: 'open', amountDue: 123456, currency: 'usd', dueDate: new Date().toISOString(),
};

// Answers each cloud function the page calls; `rateCard` decides getRateCard.
const serve = ({ rateCard }) => mockRun.mockImplementation((name, params) => {
  switch (name) {
    case 'myOrganizationAccess': return Promise.resolve({ isStaff: true, orgAdminOf: [] });
    case 'listInvoices': return Promise.resolve([INVOICE]);
    case 'getRateCard': return rateCard();
    case 'updateRateCard': return Promise.resolve(params);
    default: return Promise.reject(new Error(`unexpected ${name}`));
  }
});

const Page = require('pages/billing').default;

beforeEach(() => {
  mockRun.mockReset();
  mockLanguage = 'eng';
});

describe('billing rate card, through the real page', () => {
  it('says it is loading while the card is on its way', async () => {
    let answer;
    serve({ rateCard: () => new Promise((resolve) => { answer = resolve; }) });
    render(<Page />);
    expect(await screen.findByText('billing_rate_card_loading')).toBeInTheDocument();
    await act(async () => answer(CARD));
    expect(await screen.findByDisplayValue('150.00')).toBeInTheDocument();
  });

  it('says the card could not be read when getRateCard fails', async () => {
    serve({ rateCard: () => Promise.reject(new Error('offline')) });
    render(<Page />);
    expect(await screen.findByText('billing_rate_card_unavailable')).toBeInTheDocument();
    expect(screen.queryByDisplayValue('0.00')).not.toBeInTheDocument();
  });

  it('adds a service through its labelled fields and saves it in cents', async () => {
    serve({ rateCard: () => Promise.resolve(CARD) });
    render(<Page />);
    fireEvent.change(await screen.findByLabelText('billing_rate_card_new_code'), { target: { value: 'water-test' } });
    fireEvent.change(screen.getByLabelText('billing_rate_card_new_price'), { target: { value: '12.34' } });
    fireEvent.click(screen.getByRole('button', { name: 'billing_rate_card_add' }));
    fireEvent.click(screen.getByRole('button', { name: 'billing_rate_card_save' }));
    await waitFor(() => expect(mockRun).toHaveBeenCalledWith('updateRateCard', expect.objectContaining({
      services: expect.objectContaining({ 'water-test': 1234, 'custom-form-build': 200000 }),
    })));
  });
});

describe('money in the interface language (X18), through the real page', () => {
  it.each([
    ['eng', '$1,234.56'],
    ['spa', /1[.,\s]?234,56/],
  ])('shows an invoice amount in %s number format', async (language, expected) => {
    mockLanguage = language;
    serve({ rateCard: () => Promise.resolve(CARD) });
    render(<Page />);
    const amounts = await screen.findAllByText(expected);
    expect(amounts.length).toBeGreaterThan(0);
  });
});
