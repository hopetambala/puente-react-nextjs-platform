import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';

// The page frame: a real h1 (it had none, design review C10) and a loading
// message assistive tech hears. The epic has its own tests.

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
  listOrganizationMembers: jest.fn().mockResolvedValue([]),
  createOrganization: jest.fn(),
  editOrganizationAliases: jest.fn(),
  setOrgAdmin: jest.fn(),
  setUserActive: jest.fn(),
}));
jest.mock('app/epics/OrganizationAdmin/loadOrganizationAdmin', () => ({
  loadOrganizationAdmin: jest.fn().mockResolvedValue({ organizations: [] }),
}));
jest.mock('app/epics/OrganizationAdmin/OrganizationAdmin', () => () => <div data-testid="org-admin-epic" />);
jest.mock('app/impacto-design-system', () => ({
  AppShell: ({ children }) => <main>{children}</main>,
  PageHeader: ({ title }) => <h1>{title}</h1>,
}));

const Page = require('pages/organization-admin').default;

describe('Organization admin page', () => {
  it('names itself with an h1 that matches the nav', async () => {
    mockAccess.mockResolvedValue({ isStaff: true, orgAdminOf: [] });
    render(<Page />);
    expect(screen.getByRole('heading', { level: 1, name: 'org_admin_breadcrumb' })).toBeInTheDocument();
    expect(await screen.findByTestId('org-admin-epic')).toBeInTheDocument();
  });

  it('says it is loading, politely', () => {
    mockAccess.mockReturnValue(new Promise(() => {}));
    render(<Page />);
    expect(screen.getByRole('status')).toHaveTextContent('org_admin_loading');
  });
});
