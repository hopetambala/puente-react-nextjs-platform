import '@testing-library/jest-dom';
import {
  render, screen, waitFor, within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { axe } from '../../../../../__test-utils__/axe';

// /account/login/reset-login: "I can't sign in." The person names their account
// and the reset is emailed to it.
//
// Real react-hook-form, yup and design-system fields (the earlier test mocked the
// design system away). The reset goes by email only.

jest.mock('next/router', () => ({ useRouter: () => ({ push: jest.fn(), query: {} }) }));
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
jest.mock('app/modules/user', () => ({ requestPasswordReset: jest.fn() }));

const { requestPasswordReset } = require('app/modules/user');
const ResetLogin = require('pages/account/login/reset-login').default;

beforeEach(() => {
  jest.clearAllMocks();
  requestPasswordReset.mockResolvedValue({ ok: true });
});

describe('Reset login — page structure', () => {
  it('uses the shared signed-out frame with an h1 and its own title', () => {
    render(<ResetLogin />);
    expect(within(screen.getByRole('main')).getByRole('heading', { level: 1, name: 'Reset your account' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Skip to main content' })).toHaveAttribute('href', '#main');
    expect(screen.getByTestId('head')).toHaveTextContent('Reset your account · Puente');
  });

  it('loads the common catalog server-side', async () => {
    const { getStaticProps } = require('pages/account/login/reset-login');
    const result = await getStaticProps({ locale: 'spa' });
    expect(result.props).toHaveProperty('_nextI18Next');
  });
});

describe('Reset login — email only', () => {
  // Text-message reset is gone (Hope, 2026-12-10): register already said SMS
  // isn't supported, and a choice that can't work is worse than none.
  it('offers no channel choice and no text message', () => {
    render(<ResetLogin />);
    expect(screen.queryByRole('group', { name: 'Send the reset by' })).not.toBeInTheDocument();
    expect(screen.queryByRole('radio')).not.toBeInTheDocument();
    expect(screen.queryByText('Text message')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Send reset email' })).toHaveAttribute('type', 'submit');
  });
});

describe('Reset login — submitting (requestPasswordReset contract)', () => {
  const field = () => screen.getByLabelText(/Phone Number or Email Address/);

  it('explains an empty field in the reader\'s language and sends nothing', async () => {
    render(<ResetLogin />);
    await userEvent.click(screen.getByRole('button', { name: 'Send reset email' }));
    await waitFor(() => expect(field()).toHaveAttribute('aria-invalid', 'true'));
    expect(field()).toHaveAccessibleDescription('Enter your email or phone number.');
    expect(requestPasswordReset).not.toHaveBeenCalled();
  });

  it('asks for a reset email with what the person typed, a phone number too', async () => {
    render(<ResetLogin />);
    await userEvent.type(field(), '8095550100{enter}');
    await waitFor(() => expect(requestPasswordReset).toHaveBeenCalledWith('8095550100'));
  });

  // The server gives one answer for every request, so the page does too: where
  // to look, and what to do if the account has no email. It stays on the page,
  // because it is the instructions for the next step.
  it('says where to look and who to ask, in the page', async () => {
    render(<ResetLogin />);
    await userEvent.type(field(), '8095550100{enter}');
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('If this account has an email address, a reset link is on its way.'));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('says it was not sent when the request fails, not in Parse\'s English', async () => {
    requestPasswordReset.mockRejectedValueOnce(new Error('XMLHttpRequest failed'));
    render(<ResetLogin />);
    await userEvent.type(field(), '8095550100{enter}');
    expect(await screen.findByRole('alert')).toHaveTextContent("The request wasn't sent. Check your connection and try again.");
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  it('drops the last answer while a new request is being sent', async () => {
    render(<ResetLogin />);
    await userEvent.type(field(), '8095550100{enter}');
    await waitFor(() => expect(screen.getByRole('status')).not.toBeEmptyDOMElement());
    requestPasswordReset.mockReturnValueOnce(new Promise(() => {}));
    await userEvent.type(field(), '1{enter}');
    await waitFor(() => expect(screen.getByRole('status')).toBeEmptyDOMElement());
  });
});

describe('Reset login — accessibility', () => {
  it('has no axe violations', async () => {
    const { container } = render(<ResetLogin />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
