import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';

// The data-visualization / charts feature was removed and its route now
// redirects to Data Curation. The landing page must highlight the Data Curator,
// not the retired visualization / Quick Insights charts — guards against the
// marketing copy drifting back to a feature that no longer exists.
const { default: Homepage, getStaticProps } = require('pages/index');
const pkg = require('../../package.json');

const DOCS_URL = 'https://puente-dr.github.io/docs/';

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

// Leads from the onboarding guides work (2026-11-16): the landing page had
// dead links, a stale version line, copy for a block the builder doesn't
// offer, and footer links to the wrong places.
describe('Landing page — every link goes somewhere real', () => {
  it('has no dead href="#" links', () => {
    const { container } = render(<Homepage />);
    const dead = [...container.querySelectorAll('a')]
      .filter((a) => a.getAttribute('href') === '#')
      .map((a) => a.textContent.trim());
    expect(dead).toEqual([]);
  });

  it('points "Read the docs" at the docs site', () => {
    render(<Homepage />);
    expect(screen.getByRole('link', { name: 'Read the docs' })).toHaveAttribute('href', DOCS_URL);
  });

  it('points the footer "Documentation" link at the docs site, not the source repo', () => {
    render(<Homepage />);
    expect(screen.getByRole('link', { name: 'Documentation' })).toHaveAttribute('href', DOCS_URL);
  });

  it('sends "Get the app" to the section with both store buttons', () => {
    const { container } = render(<Homepage />);
    const link = screen.getByRole('link', { name: /Get the app/ });
    const target = link.getAttribute('href');
    expect(target).toMatch(/^#.+/);
    const section = container.querySelector(target);
    expect(section).not.toBeNull();
    expect(section.querySelector('a[href^="https://apps.apple.com/"]')).not.toBeNull();
    expect(section.querySelector('a[href^="https://play.google.com/"]')).not.toBeNull();
  });

  it('points "See how it works" at the guide for that screen', () => {
    render(<Homepage />);
    expect(screen.getByRole('link', { name: /See how it works/ })).toHaveAttribute(
      'href',
      'https://puente-dr.github.io/docs/collect/find-records/',
    );
  });

  it('links dlite tokens to the repo npm names for the package', () => {
    render(<Homepage />);
    expect(screen.getByRole('link', { name: 'dlite tokens' }))
      .toHaveAttribute('href', 'https://github.com/hopetambala/style-dictionary-dlite');
  });
});

describe('Landing page — version line', () => {
  it('reads the web version from package.json at build time', async () => {
    const { props } = await getStaticProps();
    expect(props.appVersion).toBe(pkg.version);
  });

  it('shows the version it is given, and no hard-coded mobile version', () => {
    render(<Homepage appVersion="9.9.9" />);
    expect(screen.getByText('v9.9.9')).toBeInTheDocument();
    expect(screen.queryByText(/Mobile \d/)).not.toBeInTheDocument();
  });
});

describe('Landing page — Form Creator copy matches the palette', () => {
  it('does not promise loops, which the block palette does not offer', () => {
    const { container } = render(<Homepage />);
    expect(container.textContent).not.toMatch(/\bloops?\b/i);
  });
});

// Puente's voice guide: say who uses the tools and what they do with them, in
// plain words, and call the products and the people by their names.
describe('Landing page — Puente\'s voice', () => {
  const copy = () => render(<Homepage />).container.textContent;

  it('says in the headline what people do with Puente Manage', () => {
    render(<Homepage />);
    expect(screen.getByRole('heading', { level: 1 }))
      .toHaveTextContent('Build forms, review records, and see what came back from the field.');
  });

  it.each([
    /last mile/i, /field-grade/i, /ship the insights/i, /humanitarian data/i,
    /surveyors?/i, /field (workers?|teams?)/i, /\bWaSH\b/,
  ])('does not say %s', (words) => {
    expect(copy()).not.toMatch(words);
  });

  // Puente Collect sends a record saved offline only when someone taps Retry.
  it('does not promise that offline records sync by themselves', () => {
    expect(copy()).not.toMatch(/records sync when|they sync when|until there is signal|sync(s|ed)? automatically/i);
    expect(copy()).toMatch(/tap Retry to send their records/);
  });

  // Puente Collect shows a consent form, but does not save the answer.
  it('does not say that consent is kept with the record', () => {
    expect(copy()).not.toMatch(/consent on record|keep the answer/i);
    expect(copy()).toMatch(/Show each resident a consent form before you start/);
  });

  it('names community health workers', () => {
    expect(copy()).toMatch(/community health workers \(CHWs\)/i);
  });

  it('never shortens Puente Manage or Puente Collect', () => {
    const { container } = render(<Homepage />);
    container.querySelectorAll('[aria-hidden="true"]').forEach((el) => el.remove());
    const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
    const short = [];
    while (walker.nextNode()) {
      if (/(?<!Puente )\b(Manage|Collect)\b/.test(walker.currentNode.data)) short.push(walker.currentNode.data);
    }
    expect(short).toEqual([]);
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
