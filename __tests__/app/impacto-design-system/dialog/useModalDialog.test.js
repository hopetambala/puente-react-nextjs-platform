import '@testing-library/jest-dom';
import {
  act, fireEvent, render, screen,
} from '@testing-library/react';
import { useState } from 'react';

import useModalDialog from 'app/impacto-design-system/dialog/useModalDialog';

// React state is the source of truth for whether a dialog is open. Esc and a
// backdrop click are requests: they report through onClose and the dialog
// closes when the parent sets open to false. A parent may decline, which is
// how a sheet with unsaved edits asks "Discard changes?" instead of vanishing
// with them.

function Harness({ allowClose = true, onRequest = () => {} }) {
  const [open, setOpen] = useState(true);
  const ref = useModalDialog(open, () => {
    onRequest();
    if (allowClose) setOpen(false);
  });
  return (
    <dialog ref={ref} aria-label="Test dialog">
      <p>Body</p>
      <span data-testid="state">{open ? 'open' : 'closed'}</span>
    </dialog>
  );
}

const dialog = () => document.querySelector('dialog');
const pressEsc = () => {
  const event = new Event('cancel', { cancelable: true });
  act(() => { dialog().dispatchEvent(event); });
  return event;
};

describe('useModalDialog — browser closes are requests', () => {
  it('reports Esc through onClose and closes once the parent agrees', () => {
    const onRequest = jest.fn();
    render(<Harness onRequest={onRequest} />);
    pressEsc();
    expect(onRequest).toHaveBeenCalledTimes(1);
    expect(dialog().open).toBe(false);
    expect(screen.getByTestId('state')).toHaveTextContent('closed');
  });

  it('keeps the dialog open on Esc when the parent declines', () => {
    const onRequest = jest.fn();
    render(<Harness allowClose={false} onRequest={onRequest} />);
    const event = pressEsc();
    expect(event.defaultPrevented).toBe(true);
    expect(onRequest).toHaveBeenCalledTimes(1);
    expect(dialog().open).toBe(true);
  });

  it('keeps the dialog open on a backdrop click when the parent declines', () => {
    const onRequest = jest.fn();
    render(<Harness allowClose={false} onRequest={onRequest} />);
    fireEvent.click(dialog());
    expect(onRequest).toHaveBeenCalledTimes(1);
    expect(dialog().open).toBe(true);
  });

  it('closes on a backdrop click when the parent agrees', () => {
    render(<Harness />);
    fireEvent.click(dialog());
    expect(dialog().open).toBe(false);
  });

  it('ignores clicks inside the content', () => {
    const onRequest = jest.fn();
    render(<Harness onRequest={onRequest} />);
    fireEvent.click(screen.getByText('Body'));
    expect(onRequest).not.toHaveBeenCalled();
    expect(dialog().open).toBe(true);
  });

  // A browser may still force a close (Chrome closes on a second Esc with no
  // user activation in between). That close is reported like any other.
  it('reports a close the browser forces', () => {
    const onRequest = jest.fn();
    render(<Harness onRequest={onRequest} />);
    act(() => dialog().close());
    expect(onRequest).toHaveBeenCalledTimes(1);
  });
});

// A parent that closes by removing the dialog (`{selected && <Sheet open />}`)
// never fires `close`: the element just leaves the DOM. Focus has to go back
// to the trigger then too, or it falls to <body> (the curation record
// inspector did this, found by e2e/suites/curation-forms.mjs).
describe('useModalDialog — removed while open', () => {
  function Removable() {
    const [shown, setShown] = useState(false);
    function Inner() {
      const ref = useModalDialog(true, () => setShown(false));
      return (
        <dialog ref={ref} aria-label="Removable dialog">
          <button type="button" onClick={() => setShown(false)}>Done</button>
        </dialog>
      );
    }
    return (
      <>
        <button type="button" onClick={() => setShown(true)}>Open</button>
        {shown && <Inner />}
      </>
    );
  }

  it('returns focus to the trigger when the parent unmounts it', () => {
    render(<Removable />);
    const trigger = screen.getByRole('button', { name: 'Open' });
    trigger.focus();
    fireEvent.click(trigger);
    screen.getByRole('button', { name: 'Done', hidden: true }).focus();
    fireEvent.click(screen.getByRole('button', { name: 'Done', hidden: true }));
    expect(document.querySelector('dialog')).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });
});

// Chromium fires `close` on the next frame. Reopened inside that frame, the
// late event used to read as a close of the new dialog and shut it again
// (Esc then Enter on a drawer button; e2e/suites/shell-overlays.mjs).
describe('useModalDialog — a late close event after a quick reopen', () => {
  function Toggle({ onRequest }) {
    const [open, setOpen] = useState(true);
    const ref = useModalDialog(open, () => { onRequest(); setOpen(false); });
    return (
      <>
        <button type="button" onClick={() => setOpen((o) => !o)}>Toggle</button>
        <dialog ref={ref} aria-label="Quick dialog"><p>Body</p></dialog>
      </>
    );
  }

  it('ignores a close event that arrives once the dialog is open again', () => {
    const onRequest = jest.fn();
    render(<Toggle onRequest={onRequest} />);
    const toggle = screen.getByRole('button', { name: 'Toggle', hidden: true });
    fireEvent.click(toggle); // close
    fireEvent.click(toggle); // reopen before the close event lands
    act(() => { dialog().dispatchEvent(new Event('close')); });
    expect(dialog().open).toBe(true);
    expect(onRequest).not.toHaveBeenCalled();
  });
});
