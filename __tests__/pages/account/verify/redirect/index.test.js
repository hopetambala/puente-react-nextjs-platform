import '@testing-library/jest-dom';
import { render, screen, waitFor } from '@testing-library/react';

jest.mock('next-i18next', () => ({ useTranslation: () => ({ t: (k) => k }) }));
jest.mock('next-i18next/serverSideTranslations', () => ({
  serverSideTranslations: jest.fn().mockResolvedValue({ _nextI18Next: {} }),
}));
const mockRouter = { push: jest.fn(), isReady: true, query: { objectId: 'link-token' } };
jest.mock('next/router', () => ({ useRouter: () => mockRouter }));

// The page reaches Parse through this module; without the mock the browser SDK
// initialises against no server and takes the whole worker down.
jest.mock('app/modules/user', () => ({ verifyAccountWithToken: jest.fn() }));

jest.mock('app/impacto-design-system', () => ({
  Card: ({ children }) => <div>{children}</div>,
  Page: ({ children }) => <div>{children}</div>,
  Text: ({ text, element: El = 'span' }) => <El>{text}</El>,
}));

const { verifyAccountWithToken } = require('app/modules/user');
const Redirect = require('pages/account/verify/redirect').default;

beforeEach(() => {
  mockRouter.push.mockReset();
  mockRouter.isReady = true;
  mockRouter.query = { objectId: 'link-token' };
  verifyAccountWithToken.mockReset();
  verifyAccountWithToken.mockResolvedValue({ ok: true });
});

describe('Verify redirect page — copy', () => {
  it('routes its only message through t()', () => {
    render(<Redirect />);
    expect(screen.getByText('account_hold_on')).toBeInTheDocument();
  });
});

describe('Following the link in the sign-up email', () => {
  it('verifies the account with the token in the link, then says so', async () => {
    render(<Redirect />);
    await waitFor(() => expect(mockRouter.push).toHaveBeenCalledWith('/account/verify?objectId=link-token'));
    expect(verifyAccountWithToken).toHaveBeenCalledWith('link-token');
  });

  it('says the link did not work, and who to ask, instead of waiting forever', async () => {
    verifyAccountWithToken.mockRejectedValue(new Error('This link is invalid or has expired.'));
    render(<Redirect />);
    expect(await screen.findByRole('alert')).toHaveTextContent('account_verify_failed');
    expect(mockRouter.push).not.toHaveBeenCalled();
  });

  // The page is static, so its first render has no query string yet.
  it('waits for the address before deciding there is no token', () => {
    mockRouter.isReady = false;
    mockRouter.query = {};
    render(<Redirect />);
    expect(mockRouter.push).not.toHaveBeenCalled();
  });

  it('goes to sign-in when the link has no token', () => {
    mockRouter.query = {};
    render(<Redirect />);
    expect(mockRouter.push).toHaveBeenCalledWith('/account/login');
  });
});
