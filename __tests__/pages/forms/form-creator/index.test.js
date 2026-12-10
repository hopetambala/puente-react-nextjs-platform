import '@testing-library/jest-dom';
import { render } from '@testing-library/react';

jest.mock('next/router', () => ({ useRouter: jest.fn(() => ({ push: jest.fn() })) }));
jest.mock('app/store', () => ({
  useGlobalState: () => ({ contextManagment: { addPropToStore: jest.fn(), store: {} } }),
}));
jest.mock('app/modules/user', () => ({
  parseUserValue: jest.fn(() => ({ organization: 'static-org' })),
}));
jest.mock('app/modules/user/useCurrentUser', () => ({
  __esModule: true,
  default: jest.fn(() => ({ organization: 'hook-org' })),
}));
jest.mock('app/epics/FormCreator', () => jest.fn(() => <div data-testid="form-creator-epic" />));
const mockAppShell = jest.fn(({ children }) => <div>{children}</div>);
jest.mock('app/impacto-design-system', () => ({
  AppShell: (props) => mockAppShell(props),
}));
jest.mock('next-i18next/serverSideTranslations', () => ({
  serverSideTranslations: jest.fn(() => Promise.resolve({})),
}));

const FormCreatorPage = require('pages/forms/form-creator/index').default;

describe('Reactive user', () => {
  it('passes the user from useCurrentUser to the FormCreator epic', () => {
    render(<FormCreatorPage />);
    const FormCreator = require('app/epics/FormCreator');
    expect(FormCreator).toHaveBeenCalledWith(
      expect.objectContaining({ user: expect.objectContaining({ organization: 'hook-org' }) }),
      expect.anything(),
    );
  });
});

// Design review C8: the page was full-bleed, so its heading sat flush against
// the sidebar while every other page had a margin.
describe('Page frame', () => {
  it('keeps the page padding every other route has', () => {
    render(<FormCreatorPage />);
    expect(mockAppShell).toHaveBeenCalledWith(expect.not.objectContaining({ fullBleed: true }));
  });
});
