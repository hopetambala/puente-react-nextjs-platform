import '@testing-library/jest-dom';
import {
  act, fireEvent, render, screen,
} from '@testing-library/react';

// Toasts end to end (the earmark in docs/responsive-a11y-overhaul.md): a page's
// toast() reaching the one ToastRegion mounted in the REAL pages/_app.js, in the
// right live region, with Dismiss and the auto-dismiss policy. The unit tests
// cover toast() and ToastRegion apart; this is the seam between them and the
// app shell that mounts the region.

jest.mock('next-i18next', () => ({
  appWithTranslation: (Component) => Component,
  useTranslation: () => ({ t: (k) => k }),
}));
const mockRouter = {
  asPath: '/quick-start',
  push: jest.fn(),
  events: { on: jest.fn(), off: jest.fn() },
};
jest.mock('next/router', () => ({ useRouter: () => mockRouter }));
jest.mock('next/head', () => function MockHead() { return null; });
jest.mock('app/services/parse', () => ({ initialize: jest.fn() }));
jest.mock('app/modules/user', () => ({ parseUserValue: () => ({ objectId: 'USR1' }) }));
jest.mock('app/store', () => ({ AppWrapper: ({ children }) => children }));

const { toast } = require('app/impacto-design-system/toast/notify');
const { resetToastsForTests } = require('app/impacto-design-system/toast/notify');
const App = require('pages/_app').default;

function SavePage() {
  return (
    <>
      <button type="button" onClick={() => toast({ text: 'Form published.' })}>publish</button>
      <button type="button" onClick={() => toast({ text: "The form wasn't published.", isError: true })}>fail</button>
    </>
  );
}

beforeEach(() => {
  jest.useFakeTimers();
  act(() => resetToastsForTests());
});
afterEach(() => jest.useRealTimers());

const renderApp = () => render(<App Component={SavePage} pageProps={{}} />);

describe('toasts through the real _app', () => {
  it("puts a page's success in the polite status region", () => {
    renderApp();
    fireEvent.click(screen.getByRole('button', { name: 'publish' }));
    expect(screen.getByRole('status')).toHaveTextContent('Form published.');
    expect(screen.getByRole('alert')).not.toHaveTextContent('Form published.');
  });

  it('puts an error in the assertive alert region', () => {
    renderApp();
    fireEvent.click(screen.getByRole('button', { name: 'fail' }));
    expect(screen.getByRole('alert')).toHaveTextContent("The form wasn't published.");
  });

  it('dismisses on Dismiss', () => {
    renderApp();
    fireEvent.click(screen.getByRole('button', { name: 'publish' }));
    fireEvent.click(screen.getByRole('button', { name: 'action_dismiss' }));
    expect(screen.getByRole('status')).not.toHaveTextContent('Form published.');
  });

  it('lets a success go after a while, and keeps an error until dismissed', () => {
    renderApp();
    fireEvent.click(screen.getByRole('button', { name: 'publish' }));
    fireEvent.click(screen.getByRole('button', { name: 'fail' }));
    act(() => { jest.advanceTimersByTime(60000); });
    expect(screen.getByRole('status')).not.toHaveTextContent('Form published.');
    expect(screen.getByRole('alert')).toHaveTextContent("The form wasn't published.");
  });
});
