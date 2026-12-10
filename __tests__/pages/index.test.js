import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';

// The data-visualization / charts feature was removed and its route now
// redirects to Data Curation. The landing page must highlight the Data Curator,
// not the retired visualization / Quick Insights charts — guards against the
// marketing copy drifting back to a feature that no longer exists.
const Homepage = require('pages/index').default;

describe('Landing page — highlights Data Curation', () => {
  it('markets Data Curation', () => {
    render(<Homepage />);
    expect(screen.getAllByText(/Data Curation/i).length).toBeGreaterThan(0);
  });

  it('no longer markets the removed Data Visualization / Quick Insights / charts feature', () => {
    render(<Homepage />);
    expect(screen.queryByText(/Data Visualization/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Quick Insights/i)).not.toBeInTheDocument();
  });

  it('uses no em dashes in copy (they read as AI-generated)', () => {
    const { container } = render(<Homepage />);
    expect(container.textContent).not.toMatch(/—/);
  });

  it('links changelog to the master branch', () => {
    render(<Homepage />);
    const changelogLink = screen.getByRole('link', { name: 'Changelog' });
    expect(changelogLink).toHaveAttribute(
      'href',
      'https://github.com/hopetambala/puente-react-nextjs-platform/blob/master/CHANGELOG.md',
    );
  });
});

// PR 7 of docs/responsive-a11y-overhaul.md: the landing page doesn't use the
// app shell, so it had no skip link, no <main>, footer h5s with no h2 above
// them, "#" links, and mock screens whose invented figures ("Welcome,
// Yolanda", "↑ +18%") screen readers read out as if they were data.
describe('Landing page — structure', () => {
  const userEvent = require('@testing-library/user-event').default;
  const { axe } = require('../../__test-utils__/axe');

  it('makes a skip link to <main> the first stop', async () => {
    render(<Homepage />);
    await userEvent.tab();
    const skip = screen.getByRole('link', { name: 'Skip to content' });
    expect(skip).toHaveFocus();
    expect(skip).toHaveAttribute('href', '#main');
    expect(screen.getByRole('main')).toHaveAttribute('id', 'main');
  });

  it('names its navigation', () => {
    render(<Homepage />);
    expect(screen.getByRole('navigation', { name: 'Puente' })).toBeInTheDocument();
  });

  it('hides the decorative mock screens from assistive tech', () => {
    render(<Homepage />);
    screen.getAllByText(/Yolanda/).forEach((el) => {
      expect(el.closest('[aria-hidden="true"]')).not.toBeNull();
    });
  });

  it('has no link that goes nowhere', () => {
    const { container } = render(<Homepage />);
    expect(container.querySelectorAll('a[href="#"], a:not([href])')).toHaveLength(0);
  });

  it('never skips a heading level', () => {
    render(<Homepage />);
    const levels = screen.getAllByRole('heading').map((h) => Number(h.tagName[1]));
    expect(levels[0]).toBe(1);
    levels.slice(1).forEach((level, i) => expect(level).toBeLessThanOrEqual(levels[i] + 1));
  });

  it('has no axe violations', async () => {
    const { container } = render(<Homepage />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
