import '@testing-library/jest-dom';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';

jest.mock('@hookform/resolvers', () => ({
  yupResolver: jest.fn(() => jest.fn()),
}));

jest.mock('yup', () => {
  const chain = () => ({ required: chain, email: chain, matches: chain, string: chain, oneOf: chain, ref: jest.fn(), object: chain, shape: chain });
  return { object: () => ({ shape: () => ({}) }), string: chain, ref: jest.fn() };
});

jest.mock('next/router', () => ({
  useRouter: jest.fn(() => ({ push: jest.fn(), query: {} })),
}));

// Resolves against the REAL English catalog rather than a hand-written stub.
// That keeps the assertions below readable as English AND makes them fail if a
// key is missing from the catalog — t() falls back to returning the key, so a
// typo or an unadded key shows up as a failed query instead of passing quietly.
jest.mock('next-i18next', () => {
  // eslint-disable-next-line global-require
  const catalog = require('../../../../public/locales/eng/common.json');
  return { useTranslation: () => ({ t: (key) => catalog[key] ?? key }) };
});

jest.mock('app/modules/user', () => ({
  retrieveSignUpFunction: jest.fn().mockResolvedValue({}),
}));

// Holds what the form would hand onSubmit. The picker was react-select, which
// handed react-hook-form the whole OPTION OBJECT; it is a native select now
// (the name string), and selectedOrganizationName accepts both, so tests can
// set either shape here to exercise the real submit boundary.
let mockFormValues = {};
jest.mock('react-hook-form', () => ({
  FormProvider: ({ children }) => <>{children}</>,
  useForm: () => ({
    handleSubmit: (fn) => () => fn(mockFormValues),
    register: jest.fn(),
    errors: {},
  }),
}));

jest.mock('app/impacto-design-system/toast/notify', () => ({ toast: jest.fn() }));

jest.mock('parse', () => ({ Parse: {} }));

jest.mock('next/head', () => function MockHead({ children }) {
  return <div data-testid="head">{children}</div>;
});

// Defaults to a successful empty load so tests that are not about the picker
// (the Phase 8 layout tests) do not have to stub it.
const mockLoad = jest.fn().mockResolvedValue({ options: [], unavailable: false });
// Only loadOrganizations is stubbed. selectedOrganizationName stays REAL — it
// is the thing under test at the submit boundary, and mocking the whole module
// is what hid this bug in the first place.
jest.mock('app/modules/organization', () => ({
  ...jest.requireActual('app/modules/organization'),
  loadOrganizations: (...a) => mockLoad(...a),
}));

jest.mock('app/impacto-design-system/form-controls/select', () => ({
  __esModule: true,
  default: ({ name, label, options }) => (
    <div data-testid={`picker-${name}`} aria-label={label}>
      {(options || []).map((o) => <span key={o.id}>{o.label}</span>)}
    </div>
  ),
}));

jest.mock('app/impacto-design-system', () => ({
  // The real frame: its <main>, skip link and title are what's under test.
  AuthLayout: jest.requireActual('app/impacto-design-system/auth-layout').default,
  Button: ({ text, onClick, type = 'button' }) => <button type={type} onClick={onClick}>{text}</button>,
  Card: ({ children }) => <div data-testid="card">{children}</div>,
  FormInput: ({ name, label }) => <input aria-label={label || name} name={name} />,
  Page: ({ children }) => <div data-testid="page">{children}</div>,
  Stack: ({ children }) => <div>{children}</div>,
  Text: ({ text }) => <span>{text}</span>,
  Toast: () => null,
}));

const Register = require('pages/account/register/index').default;

const ORGS = [
  { id: 'a', label: 'Cevicos', shortCode: 'cevicos' },
  { id: 'b', label: 'Puente', shortCode: 'puente' },
];

describe('Phase 8 — Register page redesign', () => {
  it('renders data-testid="auth-brand" (brand column)', () => {
    render(<Register />);
    expect(screen.getByTestId('auth-brand')).toBeInTheDocument();
  });

  it('renders data-testid="auth-form" (form column)', () => {
    render(<Register />);
    expect(screen.getByTestId('auth-form')).toBeInTheDocument();
  });
});

describe('organization picker', () => {
  beforeEach(() => mockLoad.mockReset()
    .mockResolvedValue({ options: [], unavailable: false }));

  it('offers a picker of loaded organizations, not a free-text field', async () => {
    // The free-text field is the origin of the whole problem: 82 distinct
    // organization strings in production, and a user who types "puente" sees an
    // empty app with no error.
    mockLoad.mockResolvedValue({ options: ORGS, unavailable: false });

    render(<Register />);

    const picker = await screen.findByTestId('picker-organization');
    // Scoped to the picker: "Puente" is also the brand name in the left column.
    expect(within(picker).getByText('Cevicos')).toBeInTheDocument();
    expect(within(picker).getByText('Puente')).toBeInTheDocument();
  });

  it('says the list could not load rather than showing an empty picker', async () => {
    // An empty dropdown because nothing loaded looks identical to one because no
    // organizations exist. The person must be told which it is.
    mockLoad.mockResolvedValue({ options: [], unavailable: true });

    render(<Register />);

    expect(await screen.findByTestId('organization-unavailable')).toBeInTheDocument();
  });

  it('does not claim unavailable when the list is genuinely empty', async () => {
    mockLoad.mockResolvedValue({ options: [], unavailable: false });

    render(<Register />);

    await screen.findByTestId('picker-organization');
    expect(screen.queryByTestId('organization-unavailable')).not.toBeInTheDocument();
  });
});

describe('"my organization isn\'t listed"', () => {
  beforeEach(() => mockLoad.mockReset()
    .mockResolvedValue({ options: ORGS, unavailable: false }));

  it('offers a way forward when the organization is missing from the list', async () => {
    // Without this, replacing free text with a picker trades one failure for
    // another: a user whose organization was never created simply cannot
    // register, and the page gives them no idea why or what to do.
    render(<Register />);
    await screen.findByTestId('picker-organization');

    expect(
      screen.getByRole('button', { name: /organization isn't listed/i }),
    ).toBeInTheDocument();
  });
});

describe('the missing-organization escape hatch', () => {
  beforeEach(() => mockLoad.mockReset()
    .mockResolvedValue({ options: ORGS, unavailable: false }));

  it('routes the request to a human instead of a dead end', async () => {
    // Organizations are created by Puente staff by hand. So the honest answer
    // is a contact route, not a form field — and the page has to say so, or a
    // blocked user has no idea the path exists.
    render(<Register />);
    await screen.findByTestId('picker-organization');

    fireEvent.click(screen.getByRole('button', { name: /organization isn't listed/i }));

    const help = await screen.findByTestId('organization-not-listed-help');
    const link = within(help).getByRole('link');

    // The address lives in the href, not the link text: the visible label is
    // translated copy, and putting a bare email address in the sentence forces
    // every translator into English word order.
    expect(link).toHaveAttribute('href', expect.stringContaining('mailto:info@puente-dr.org'));
    expect(link).toHaveAccessibleName("Email us your organization's name");
  });
});

describe('the escape hatch as an accessible disclosure', () => {
  beforeEach(() => mockLoad.mockReset()
    .mockResolvedValue({ options: ORGS, unavailable: false }));

  it('reports its expanded state and can be closed again', async () => {
    // A screen-reader user is told nothing by a button that silently reveals
    // text below it, and a one-way disclosure leaves the help wedged open
    // between the picker and the rest of the form.
    render(<Register />);
    await screen.findByTestId('picker-organization');

    const toggle = screen.getByRole('button', { name: /organization isn't listed/i });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');

    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');

    fireEvent.click(toggle);
    expect(screen.queryByTestId('organization-not-listed-help')).not.toBeInTheDocument();
  });
});

describe('what the picker actually submits', () => {
  const { retrieveSignUpFunction } = require('app/modules/user');

  beforeEach(() => {
    mockLoad.mockReset().mockResolvedValue({ options: ORGS, unavailable: false });
    retrieveSignUpFunction.mockClear();
    mockFormValues = {};
  });

  it('sends the canonical organization NAME, not the react-select option object', async () => {
    // cloudcode's signup does `user.set('organization', String(organization))`.
    // Hand it an object and every account is stored as the literal string
    // "[object Object]" — which is exactly the empty-app-with-no-error bug the
    // picker was built to kill. Collect also renders _User.organization straight
    // into JSX, and matches records on it with an exact equalTo.
    mockFormValues = {
      email: 'someone@example.org',
      organization: { label: 'Puente', value: 'b' },
    };

    render(<Register />);
    await screen.findByTestId('picker-organization');

    fireEvent.click(screen.getByRole('button', { name: 'Register' }));

    expect(retrieveSignUpFunction).toHaveBeenCalledWith(
      expect.objectContaining({ organization: 'Puente' }),
      expect.anything(),
    );
  });
});

describe('register is translated', () => {
  beforeEach(() => mockLoad.mockReset()
    .mockResolvedValue({ options: ORGS, unavailable: false }));

  it('loads translations for the requested locale', async () => {
    // The page had no useTranslation and no getStaticProps at all, while login
    // next door ships a language switcher — so choosing Spanish there landed you
    // on a fully English page. Without getStaticProps the catalog never reaches
    // the page and every string silently falls back to its key.
    const { getStaticProps } = require('pages/account/register/index');

    const result = await getStaticProps({ locale: 'spa' });

    expect(result.props).toHaveProperty('_nextI18Next');
  });

  it('renders labels from the catalog, not literals', async () => {
    // The mock returns the KEY when a key is missing, so this fails loudly if
    // register_field_first_name was never added to public/locales/eng.
    render(<Register />);
    await screen.findByTestId('picker-organization');

    expect(screen.getByLabelText('First Name')).toBeInTheDocument();
    expect(screen.queryByLabelText('register_field_first_name')).not.toBeInTheDocument();
  });
});

describe('Register — confirmation is email only', () => {
  // SMS confirmation is no longer supported. Offering a control that cannot
  // work is worse than offering none: someone picks it, registers, and waits
  // for a text that will never arrive.
  it('does not offer confirmation via text', async () => {
    render(<Register />);
    await waitFor(() => expect(screen.getByTestId('auth-form')).toBeInTheDocument());
    // Matched loosely: the mock resolves keys through a catalog, so the rendered
    // string may be the English copy rather than the key.
    expect(screen.queryByText(/via text/i)).not.toBeInTheDocument();
    expect(screen.queryByText('register_confirm_text')).not.toBeInTheDocument();
  });

  it('does not present email as a choice either, since it is the only option', async () => {
    // A picker with one option is not a choice, it is a decoration that implies
    // an alternative exists.
    render(<Register />);
    await waitFor(() => expect(screen.getByTestId('auth-form')).toBeInTheDocument());
    expect(screen.queryByText(/via email/i)).not.toBeInTheDocument();
    expect(screen.queryByText('register_confirm_email')).not.toBeInTheDocument();
  });
});

// Every account form submits like a form: its main action is the form's submit
// button, so Enter works and nothing depends on a click handler. The sign-in
// page shipped without this and Enter silently did nothing.
describe('form semantics', () => {
  it('Register is the submit button of a form', async () => {
    mockLoad.mockResolvedValue({ options: ORGS, unavailable: false });
    render(<Register />);
    const button = await screen.findByRole('button', { name: 'Register' });
    expect(button).toHaveAttribute('type', 'submit');
    expect(button.closest('form')).not.toBeNull();
  });
});

describe('Legal', () => {
  it('links the privacy policy', () => {
    render(<Register />);
    expect(screen.getByRole('link', { name: 'Privacy Policy' }))
      .toHaveAttribute('href', 'https://www.puente-dr.org/privacy-policy/');
  });
});


// ─── The shared signed-out frame and its errors (overhaul PR 4) ─────────────
describe('Register — page structure', () => {
  it('puts the form in a <main> with a skip link, an h1 and its own document title', async () => {
    render(<Register />);
    const main = await screen.findByRole('main');
    expect(within(main).getByRole('heading', { level: 1, name: 'Create an account' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Skip to main content' })).toHaveAttribute('href', '#main');
    expect(screen.getByTestId('head')).toHaveTextContent('Create an account · Puente');
  });

  it('announces that the organization list did not load (WCAG 4.1.3)', async () => {
    mockLoad.mockResolvedValueOnce({ options: [], unavailable: true });
    render(<Register />);
    expect(await screen.findByRole('alert')).toHaveTextContent('We could not load the list of organizations');
  });
});

describe('Register — sign-up errors in the reader\'s language', () => {
  const { toast } = require('app/impacto-design-system/toast/notify');
  const { retrieveSignUpFunction } = require('app/modules/user');

  it('says the account already exists instead of Parse\'s English', async () => {
    retrieveSignUpFunction.mockRejectedValueOnce(Object.assign(new Error('Account already exists for this username.'), { code: 202 }));
    mockFormValues = { email: 'ada@example.org', organization: 'Puente' };
    render(<Register />);
    const form = (await screen.findByRole('main')).querySelector('form');
    fireEvent.submit(form);
    await waitFor(() => expect(toast).toHaveBeenCalledWith({
      text: 'An account already uses that email or phone number. Sign in instead, or reset your password.',
      isError: true,
    }));
  });
});
