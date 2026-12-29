import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';

// The page frame: an h1 (design review C10), and something on screen while
// access is checked. It rendered nothing at all until then (X13).

jest.mock('next-i18next', () => ({ useTranslation: () => ({ t: (k) => k }) }));
jest.mock('next-i18next/serverSideTranslations', () => ({ serverSideTranslations: jest.fn() }));
// One router for the whole test, as Next gives: the page re-runs its access
// check whenever the router object changes.
const mockRouter = { replace: jest.fn(), push: jest.fn() };
jest.mock('next/router', () => ({ useRouter: () => mockRouter }));
jest.mock('parse', () => ({ Parse: {} }));

const mockAccess = jest.fn();
jest.mock('app/modules/cloud-code', () => ({
  myOrganizationAccess: () => mockAccess(),
  getRateCard: jest.fn().mockResolvedValue(null),
  listInvoices: jest.fn(),
  setOrganizationBilling: jest.fn(),
  updateRateCard: jest.fn(),
}));
jest.mock('app/epics/Billing/loadBilling', () => ({
  loadBilling: jest.fn().mockResolvedValue({ organizations: [], invoices: [] }),
}));
jest.mock('app/epics/Billing/Billing', () => () => <div data-testid="billing-epic" />);
jest.mock('app/epics/Billing/RateCardPanel', () => () => <div data-testid="rate-card" />);
jest.mock('app/impacto-design-system', () => ({
  AppShell: ({ children }) => <main>{children}</main>,
  PageHeader: ({ title }) => <h1>{title}</h1>,
}));

const Page = require('pages/billing').default;

describe('Billing page', () => {
  it('says it is checking access instead of rendering nothing', () => {
    mockAccess.mockReturnValue(new Promise(() => {}));
    const { container } = render(<Page />);
    expect(container).not.toBeEmptyDOMElement();
    expect(screen.getByRole('status')).toHaveTextContent('billing_checking_access');
  });

  it('names itself with an h1 once access is confirmed', async () => {
    mockAccess.mockResolvedValue({ isStaff: true, orgAdminOf: [] });
    render(<Page />);
    expect(await screen.findByTestId('billing-epic')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'billing_title' })).toBeInTheDocument();
  });
});
