import '@testing-library/jest-dom';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';

// ─── RED: wrong h1 title in account management (audit F-02) ──────────────────
// The page currently renders <Text text="PUENTE" element="h1"> inside a Card —
// wrong title AND wrong component pattern. PageHeader should be used, and the
// title should describe the page ("Account Settings"), not the brand name.

const mockPush = jest.fn();
let mockQuery = { objectId: 'user-123' };

jest.mock('next-i18next', () => ({ useTranslation: () => ({ t: (k) => k }) }));

jest.mock('next/router', () => ({
  useRouter: () => ({ query: mockQuery, push: mockPush }),
}));

jest.mock('app/modules/user', () => ({
  retrieveCurrentUserAsyncFunction: jest.fn(() => ({ id: 'user-123' })),
  retrieveSignInFunction: jest.fn().mockResolvedValue({}),
  retrieveUserByObjectId: jest.fn().mockResolvedValue({
    attributes: {
      firstname: 'Hope',
      lastname: 'Tambala',
      organization: 'test-org',
      phonenumber: '555-1234',
      email: 'hope@puente-dr.org',
    },
  }),
  updateUser: jest.fn().mockResolvedValue({ username: 'hope', password: 'pass' }),
}));

jest.mock('@hookform/resolvers', () => ({ yupResolver: () => (values) => ({ values, errors: {} }) }));
jest.mock('yup', () => ({
  object: () => ({ shape: () => ({ required: () => ({}) }) }),
  string: () => ({ required: () => ({}) }),
}));

jest.mock('app/impacto-design-system', () => ({
  AppShell: ({ children, breadcrumb }) => (
    <div data-testid="appshell" data-breadcrumb={JSON.stringify(breadcrumb)}>{children}</div>
  ),
  PageHeader: ({ title, sub }) => (
    <div data-testid="page-header">
      <h1>{title}</h1>
      {sub && <p>{sub}</p>}
    </div>
  ),
  Button: ({ text, onClick, type = 'button' }) => <button type={type} onClick={onClick}>{text}</button>,
  Card: ({ children }) => <div>{children}</div>,
  LanguageSwitcher: () => <div data-testid="language-switcher" />,
  Spinner: () => <div data-testid="spinner" />,
  Stack: ({ children }) => <div>{children}</div>,
  Text: ({ text, element: El = 'span' }) => <El>{text}</El>,
}));

const { retrieveCurrentUserAsyncFunction, retrieveUserByObjectId, updateUser } = require('app/modules/user');
const ManagementWrapper = require('pages/account/management/index').default;

beforeEach(() => {
  jest.clearAllMocks();
  mockQuery = { objectId: 'user-123' };
  retrieveCurrentUserAsyncFunction.mockReturnValue({ id: 'user-123' });
});

describe('Unauthenticated access', () => {
  // With no signed-in user the page must redirect to login instead of
  // spinning forever.
  it('redirects to /account/login when there is no objectId and no current user', async () => {
    mockQuery = {};
    retrieveCurrentUserAsyncFunction.mockReturnValue(null);
    render(<ManagementWrapper />);
    await waitFor(() => expect(mockPush).toHaveBeenCalledWith('/account/login'));
  });

  it('requires sign-in even when the URL names an account', async () => {
    mockQuery = { objectId: 'user-456' };
    retrieveCurrentUserAsyncFunction.mockReturnValue(null);
    render(<ManagementWrapper />);

    await waitFor(() => expect(mockPush).toHaveBeenCalledWith('/account/login'));
    expect(retrieveUserByObjectId).not.toHaveBeenCalled();
  });
});

describe('Whose account the page shows', () => {
  // The page is "my account". Nobody - staff and organization admins included -
  // edits someone else's profile here, so the URL never chooses the account.
  it('loads the signed-in account', async () => {
    mockQuery = {};
    render(<ManagementWrapper />);

    await waitFor(() => expect(retrieveUserByObjectId).toHaveBeenCalledWith('user-123'));
  });

  it('loads only the signed-in account when the URL names a different one', async () => {
    mockQuery = { objectId: 'user-456' };
    render(<ManagementWrapper />);

    await waitFor(() => expect(retrieveUserByObjectId).toHaveBeenCalled());
    expect(retrieveUserByObjectId).toHaveBeenCalledWith('user-123');
    expect(retrieveUserByObjectId).not.toHaveBeenCalledWith('user-456');
  });

  it('saves to the signed-in account when the URL names a different one', async () => {
    mockQuery = { objectId: 'user-456' };
    const { container } = render(<ManagementWrapper />);
    await waitFor(() => expect(container.querySelector('input[name="First Name"]')).toBeTruthy());

    fireEvent.click(screen.getByRole('button', { name: 'account_update_user' }));

    await waitFor(() => expect(updateUser).toHaveBeenCalled());
    expect(updateUser.mock.calls[0][0]).toEqual('user-123');
  });
});

describe('PageHeader', () => {
  it('renders via PageHeader component (not raw h1 "PUENTE")', async () => {
    render(<ManagementWrapper />);
    await waitFor(() => expect(screen.getByTestId('page-header')).toBeInTheDocument());
  });

  it('does not show "PUENTE" as the page heading', async () => {
    render(<ManagementWrapper />);
    await waitFor(() => expect(screen.getByTestId('page-header')).toBeInTheDocument());
    expect(screen.queryByRole('heading', { name: 'PUENTE' })).not.toBeInTheDocument();
  });

  it('shows "Account Settings" as the title', async () => {
    render(<ManagementWrapper />);
    await waitFor(() =>
      expect(screen.getByRole('heading', { name: 'account_settings_title' })).toBeInTheDocument(),
    );
  });
});

// The durable home for the language choice, matching Collect's mental model.
// It sits OUTSIDE the FormProvider on purpose — that form is yup-validated,
// submits, re-authenticates and redirects, and language is not a _User field.
// It also sits outside the loading ternary, so the choice stays available
// while the profile is still being fetched.
describe('Language switcher', () => {
  it('renders on the settings page', async () => {
    render(<ManagementWrapper />);
    await waitFor(() => {
      expect(screen.getByTestId('language-switcher')).toBeInTheDocument();
    });
  });
});

describe('Organization is not self-service', () => {
  // Organization is the tenancy and billing principal. A free-text box here let
  // anyone move themselves into another organization and see its data — the
  // last free-text door into _User.organization after the register picker
  // landed, and the likeliest source of the 17 'Puente ' (trailing space)
  // accounts in production. A picker would not fix it; it would make
  // tenant-hopping easier by listing the destinations.
  it('does not render an editable organization field', async () => {
    const { container } = render(<ManagementWrapper />);
    await waitFor(() => expect(container.querySelector('input[name="First Name"]')).toBeTruthy());

    expect(container.querySelector('input[name="Organization"]')).toBeNull();
  });

  it('still shows which organization the account belongs to', async () => {
    render(<ManagementWrapper />);

    expect(await screen.findByText('test-org')).toBeInTheDocument();
  });

  it('tells the person how to change it', async () => {
    render(<ManagementWrapper />);

    expect(await screen.findByTestId('organization-change-note')).toBeInTheDocument();
  });
});

describe('Organization that is not a real name', () => {
  // A broken signup filed accounts under the literal "[object Object]". Showing
  // that string verbatim reads as a crash; say plainly that no organization is
  // on file, and keep the note on how to get it fixed.
  const withOrganization = (organization) => {
    const { retrieveUserByObjectId } = require('app/modules/user');
    retrieveUserByObjectId.mockResolvedValueOnce({
      attributes: {
        firstname: 'Michael', lastname: 'S', organization, phonenumber: '', email: 'm@example.org',
      },
    });
  };

  it.each([['[object Object]'], [''], [undefined]])(
    'says no organization is on file instead of showing %p',
    async (organization) => {
      withOrganization(organization);
      render(<ManagementWrapper />);

      expect(await screen.findByText('account_organization_unset')).toBeInTheDocument();
      expect(screen.queryByText('[object Object]')).toBeNull();
      expect(screen.getByTestId('organization-change-note')).toBeInTheDocument();
    },
  );

  it('still shows a real organization as it is stored', async () => {
    withOrganization('Puente');
    render(<ManagementWrapper />);

    expect(await screen.findByText('Puente')).toBeInTheDocument();
    expect(screen.queryByText('account_organization_unset')).toBeNull();
  });
});

describe('Account Settings page — copy', () => {
  it('routes the breadcrumb, title and subtitle through t()', () => {
    render(<ManagementWrapper />);
    const shell = screen.getByTestId('appshell');
    expect(JSON.parse(shell.dataset.breadcrumb)).toEqual(['breadcrumb_settings']);
    expect(screen.getByText('account_settings_title')).toBeInTheDocument();
    expect(screen.getByText('account_settings_sub')).toBeInTheDocument();
  });
});

// Enter in a field saves the details; it must never delete the account. So
// Update is the form's submit button and Delete stays a plain button.
describe('form semantics', () => {
  it('submits with Update, never with Delete', async () => {
    render(<ManagementWrapper />);
    const update = await screen.findByRole('button', { name: 'account_update_user' });
    expect(update).toHaveAttribute('type', 'submit');
    expect(update.closest('form')).not.toBeNull();
    expect(screen.getByRole('button', { name: 'account_delete_user' })).toHaveAttribute('type', 'button');
  });

  it('links every field label to its input', async () => {
    const { container } = render(<ManagementWrapper />);
    await screen.findByRole('button', { name: 'account_update_user' });
    const labels = container.querySelectorAll('label[for]');
    expect(labels.length).toBeGreaterThan(0);
    labels.forEach((label) => {
      const target = container.querySelector(`#${CSS.escape(label.htmlFor)}`);
      if (label.htmlFor !== 'Organization') expect(target).not.toBeNull();
    });
  });
});
