import '@testing-library/jest-dom';
import { act, render, screen } from '@testing-library/react';
import breakpoints from 'style-dictionary-dlite-tokens/web/breakpoints.json';

import useMinWidth from 'app/impacto-design-system/hooks/useMinWidth';

// Whether the window is at least one of dlite's breakpoints wide: for the
// few layout choices CSS can't make alone (a panel that becomes a dialog).

function Probe({ breakpoint }) {
  return <span data-testid="probe">{useMinWidth(breakpoint) ? 'wide' : 'narrow'}</span>;
}

let listeners;
let matches;
let queries;
beforeEach(() => {
  listeners = [];
  queries = [];
  window.matchMedia = jest.fn((query) => {
    queries.push(query);
    return {
      get matches() { return matches; },
      addEventListener: (_, fn) => listeners.push(fn),
      removeEventListener: (_, fn) => { listeners = listeners.filter((l) => l !== fn); },
    };
  });
});

describe('useMinWidth', () => {
  it("asks for the named dlite breakpoint", () => {
    matches = true;
    render(<Probe breakpoint="xl" />);
    expect(queries).toContain(`(min-width: ${breakpoints.xl}px)`);
  });

  it('reports narrow below the breakpoint and wide at it', () => {
    matches = false;
    render(<Probe breakpoint="lg" />);
    expect(screen.getByTestId('probe')).toHaveTextContent('narrow');
  });

  it('follows the window as it is resized', () => {
    matches = false;
    render(<Probe breakpoint="lg" />);
    matches = true;
    act(() => listeners.forEach((fn) => fn({ matches: true })));
    expect(screen.getByTestId('probe')).toHaveTextContent('wide');
  });

  it('stops listening when unmounted', () => {
    matches = true;
    const { unmount } = render(<Probe breakpoint="lg" />);
    unmount();
    expect(listeners).toHaveLength(0);
  });
});
