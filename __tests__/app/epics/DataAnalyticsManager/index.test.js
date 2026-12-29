import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';

jest.mock('next-i18next', () => ({ useTranslation: () => ({ t: (k) => k }) }));

jest.mock('app/impacto-design-system', () => ({
  Button: ({ text, onClick }) => <button type="button" onClick={onClick}>{text}</button>,
  Stack: ({ children }) => <div>{children}</div>,
  Table: () => <table />,
  EmptyState: ({ message }) => <p>{message}</p>,
}));

jest.mock('app/modules/cloud-code', () => ({ basicQuery: jest.fn().mockResolvedValue([]) }));
jest.mock('app/modules/django-etl', () => ({
  fact: { list_filter_sort: jest.fn().mockResolvedValue([]) },
}));

const DataAnalyticsManager = require('app/epics/DataAnalyticsManager').default;

describe('DataAnalyticsManager — copy', () => {
  it('routes the retrieve action through t()', () => {
    render(<DataAnalyticsManager user={{ organization: 'TestOrg' }} />);
    expect(screen.getByRole('button', { name: 'analytics_retrieve' })).toBeInTheDocument();
  });
});

// Design review X13 / C18: a failed read reached only console.error and the
// table sat there as a header row; an empty result looked the same.
describe('DataAnalyticsManager — states', () => {
  const { fireEvent } = require('@testing-library/react');
  const etl = require('app/modules/django-etl');

  beforeEach(() => jest.clearAllMocks());

  it('says it is loading', () => {
    etl.fact.list_filter_sort.mockReturnValue(new Promise(() => {}));
    render(<DataAnalyticsManager />);
    expect(screen.getByRole('status')).toHaveTextContent('analytics_loading');
  });

  it('says the answers did not load, and Try again reads them again', async () => {
    etl.fact.list_filter_sort
      .mockRejectedValueOnce(new Error('404'))
      .mockResolvedValueOnce([{ surveying_organization: 'WOF', question_answer: '{Water}' }]);
    render(<DataAnalyticsManager />);
    expect(await screen.findByRole('alert')).toHaveTextContent('analytics_load_failed');
    fireEvent.click(screen.getByRole('button', { name: 'action_try_again' }));
    expect(await screen.findByRole('table')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('says there is nothing to show instead of an empty table', async () => {
    etl.fact.list_filter_sort.mockResolvedValue([]);
    render(<DataAnalyticsManager />);
    expect(await screen.findByText('analytics_empty')).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });
});
