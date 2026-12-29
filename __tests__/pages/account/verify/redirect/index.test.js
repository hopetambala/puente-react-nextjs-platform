import '@testing-library/jest-dom';
import { render, screen, waitFor } from '@testing-library/react';

import { axe } from '../../../../../__test-utils__/axe';

// /account/verify/redirect?objectId=…: the link in the sign-up email, which
// carries a one-time token. It verifies the account, then moves on to
// /account/verify. A failure used to leave "Hold On" on screen forever, with nothing said.

const mockPush = jest.fn();
const mockQuery = { current: { objectId: 'link-token' } };
const mockReady = { current: true };
jest.mock('next/router', () => ({ useRouter: () => ({ push: mockPush, query: mockQuery.current, isReady: mockReady.current }) }));
jest.mock('next-i18next', () => {
  // eslint-disable-next-line global-require
  const catalog = require('../../../../../public/locales/eng/common.json');
  return { useTranslation: () => ({ t: (key) => catalog[key] ?? key }) };
});
jest.mock('next-i18next/serverSideTranslations', () => ({
  serverSideTranslations: jest.fn(async () => ({ _nextI18Next: {} })),
}));
jest.mock('next/head', () => function MockHead({ children }) {
  return <div data-testid="head">{children}</div>;
});
jest.mock('app/modules/user', () => ({ verifyAccountWithToken: jest.fn() }));

const { verifyAccountWithToken } = require('app/modules/user');
const Redirect = require('pages/account/verify/redirect').default;

beforeEach(() => {
  jest.clearAllMocks();
  mockQuery.current = { objectId: 'link-token' };
  mockReady.current = true;
  verifyAccountWithToken.mockResolvedValue({ ok: true });
});

describe('Verify redirect', () => {
  it('uses the shared frame, with an h1 and a loading status while it works', () => {
    verifyAccountWithToken.mockReturnValue(new Promise(() => {}));
    render(<Redirect />);
    expect(screen.getByRole('main')).toContainElement(screen.getByRole('heading', { level: 1, name: 'Hold On' }));
    expect(screen.getByRole('status')).toHaveTextContent('Loading');
  });

  it('verifies with the token in the link, then moves on to /account/verify', async () => {
    render(<Redirect />);
    await waitFor(() => expect(mockPush).toHaveBeenCalledWith('/account/verify?objectId=link-token'));
    expect(verifyAccountWithToken).toHaveBeenCalledWith('link-token');
  });

  it('sends a link with no account to sign-in without touching any account', async () => {
    mockQuery.current = {};
    render(<Redirect />);
    await waitFor(() => expect(mockPush).toHaveBeenCalledWith('/account/login'));
    expect(verifyAccountWithToken).not.toHaveBeenCalled();
  });

  it('says so, in the reader\'s language, when the link did not work, with a way to sign-in, and stays put', async () => {
    verifyAccountWithToken.mockRejectedValueOnce(new Error('This link is invalid or has expired.'));
    render(<Redirect />);
    expect(await screen.findByRole('alert')).toHaveTextContent("This link didn't work.");
    expect(screen.getByRole('link', { name: 'Back to sign in' })).toHaveAttribute('href', '/account/login');
    expect(mockPush).not.toHaveBeenCalled();
  });

  // The page is static, so its first render has no query string yet.
  it('waits for the address before deciding there is no token', () => {
    mockReady.current = false;
    mockQuery.current = {};
    render(<Redirect />);
    expect(mockPush).not.toHaveBeenCalled();
  });

  it('has no axe violations', async () => {
    verifyAccountWithToken.mockReturnValue(new Promise(() => {}));
    const { container } = render(<Redirect />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
