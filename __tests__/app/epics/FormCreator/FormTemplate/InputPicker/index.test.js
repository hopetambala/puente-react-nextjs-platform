import '@testing-library/jest-dom';
import { fireEvent, render, screen } from '@testing-library/react';

jest.mock('next-i18next', () => ({ useTranslation: () => ({ t: (k) => k }) }));

jest.mock('react-beautiful-dnd', () => ({
  DragDropContext: ({ children }) => <>{children}</>,
  Droppable: ({ children }) => children({ innerRef: () => {}, droppableProps: {}, placeholder: null }, {}),
  Draggable: ({ children }) => children(
    {
      innerRef: () => {},
      draggableProps: { 'data-rbd-draggable-id': 'test-item' },
      dragHandleProps: { 'data-rbd-drag-handle-draggable-id': 'test-item' },
    },
    {}
  ),
}));

jest.mock('app/epics/FormCreator/FormTemplate/InputPicker/Input', () => jest.fn(() => null));
jest.mock('app/epics/FormCreator/FormTemplate/InputPicker/Select', () => jest.fn(() => null));
jest.mock('app/epics/FormCreator/FormTemplate/InputPicker/Header', () => jest.fn(() => null));
jest.mock('app/epics/FormCreator/FormTemplate/InputPicker/Geolocation', () => () => null);
jest.mock('app/epics/FormCreator/FormTemplate/InputPicker/Loop', () => jest.fn(() => null));
jest.mock('app/epics/FormCreator/FormTemplate/InputPicker/index.module.scss', () => ({ block: 'block' }));

const PaperInputPicker = require('app/epics/FormCreator/FormTemplate/InputPicker').default;

const mockProvided = {
  draggableProps: { 'data-rbd-draggable-id': 'test-item' },
  dragHandleProps: { 'data-rbd-drag-handle-draggable-id': 'test-item' },
};
const mockItem = { id: 'item-1', fieldType: 'input', label: 'Test question' };

function renderComponent(onSelectBlock = jest.fn(), extraProps = {}) {
  return render(
    <PaperInputPicker
      provided={mockProvided}
      innerRef={null}
      item={mockItem}
      formItems={[mockItem]}
      setFormItems={jest.fn()}
      removeValue={jest.fn()}
      onSelectBlock={onSelectBlock}
      {...extraProps}
    />
  );
}

describe('drag handle refactor', () => {
  it('renders a dedicated drag handle element', () => {
    renderComponent();
    expect(screen.getByTestId('drag-handle')).toBeInTheDocument();
  });

  it('drag handle props are on the drag handle element, not the outer block', () => {
    const { container } = renderComponent();
    const outerBlock = container.firstChild;
    expect(outerBlock).not.toHaveAttribute('data-rbd-drag-handle-draggable-id');
    expect(screen.getByTestId('drag-handle')).toHaveAttribute(
      'data-rbd-drag-handle-draggable-id',
      'test-item'
    );
  });

  it('outer block still has draggable props', () => {
    const { container } = renderComponent();
    expect(container.firstChild).toHaveAttribute('data-rbd-draggable-id', 'test-item');
  });
});

describe('drag handle accessibility', () => {
  it('drag handle is a button so it is keyboard-focusable and correctly announced by assistive tech', () => {
    renderComponent();
    expect(screen.getByRole('button', { name: 'form_creator_drag_to_reorder' })).toBeInTheDocument();
  });
});

describe('block selection is reachable without a mouse', () => {
  it('selects the block when keyboard focus enters it', () => {
    const onSelectBlock = jest.fn();
    renderComponent(onSelectBlock);

    fireEvent.focusIn(screen.getByTestId('drag-handle'));

    expect(onSelectBlock).toHaveBeenCalledWith(mockItem);
  });

  // Clicking a block's chrome selects it without moving focus, so the caret can
  // still sit in a different block's input. Typing must re-select the block the
  // caret is actually in, or the Inspector edits the wrong question.
  it('selects the block when a key is pressed inside it', () => {
    const onSelectBlock = jest.fn();
    renderComponent(onSelectBlock);

    fireEvent.keyDown(screen.getByTestId('drag-handle'), { key: 'a' });

    expect(onSelectBlock).toHaveBeenCalledWith(mockItem);
  });

  // The wrapper only exists for drag-and-drop and card styling; its children
  // carry the semantics. Marking it presentational is what makes the selection
  // handlers legitimate instead of a static div with a click handler.
  it('marks the block wrapper as presentational', () => {
    const { container } = renderComponent();
    expect(container.firstChild).toHaveAttribute('role', 'presentation');
  });
});

describe('keyFrozen prop', () => {
  it('forwards keyFrozen to Input, Select, Header, and Loop', () => {
    const Input = require('app/epics/FormCreator/FormTemplate/InputPicker/Input');
    const Select = require('app/epics/FormCreator/FormTemplate/InputPicker/Select');
    const Header = require('app/epics/FormCreator/FormTemplate/InputPicker/Header');
    const Loop = require('app/epics/FormCreator/FormTemplate/InputPicker/Loop');

    renderComponent(jest.fn(), { keyFrozen: true });

    [Input, Select, Header, Loop].forEach((Component) => {
      expect(Component).toHaveBeenCalledWith(
        expect.objectContaining({ keyFrozen: true }),
        expect.anything(),
      );
    });
  });
});

describe('InputPicker — copy', () => {
  it('routes the drag-handle label through t()', () => {
    renderComponent();
    expect(screen.getByRole('button', { name: 'form_creator_drag_to_reorder' })).toBeInTheDocument();
  });
});

// WCAG 2.5.7: reordering questions needed a drag. Move up / Move down are the
// single-pointer and keyboard path, named for the question they move.
describe('move without dragging', () => {
  const props = (index, total, onMove = jest.fn()) => ({ index, total, onMove });

  it('offers Move up and Move down named for the question', () => {
    renderComponent(jest.fn(), props(1, 3));
    expect(screen.getByRole('button', { name: 'form_creator_move_up Test question' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'form_creator_move_down Test question' })).toBeInTheDocument();
  });

  it('moves the question one place each way', () => {
    const onMove = jest.fn();
    renderComponent(jest.fn(), props(1, 3, onMove));
    fireEvent.click(screen.getByRole('button', { name: 'form_creator_move_up Test question' }));
    expect(onMove).toHaveBeenLastCalledWith('item-1', -1);
    fireEvent.click(screen.getByRole('button', { name: 'form_creator_move_down Test question' }));
    expect(onMove).toHaveBeenLastCalledWith('item-1', 1);
  });

  // aria-disabled rather than disabled: disabling the button that has focus
  // (the one just pressed, now at the top) would drop focus to the page.
  it('says it can go no further at either end, and does nothing', () => {
    const onMove = jest.fn();
    renderComponent(jest.fn(), props(0, 1, onMove));
    const up = screen.getByRole('button', { name: 'form_creator_move_up Test question' });
    const down = screen.getByRole('button', { name: 'form_creator_move_down Test question' });
    expect(up).toHaveAttribute('aria-disabled', 'true');
    expect(down).toHaveAttribute('aria-disabled', 'true');
    fireEvent.click(up);
    fireEvent.click(down);
    expect(onMove).not.toHaveBeenCalled();
  });

  // Reordering can drop focus, so it is put back a frame later. By then, on a
  // slow phone, the person may already be somewhere else.
  describe('focus after a move', () => {
    let frame;
    beforeEach(() => {
      jest.spyOn(window, 'requestAnimationFrame').mockImplementation((f) => { frame = f; return 1; });
    });
    afterEach(() => window.requestAnimationFrame.mockRestore());

    const setup = () => {
      renderComponent(jest.fn(), { ...props(1, 3), onOpenDetails: jest.fn() });
      return {
        down: screen.getByRole('button', { name: 'form_creator_move_down Test question' }),
        settings: screen.getByRole('button', { name: 'form_creator_question_settings Test question' }),
      };
    };

    it('returns to the button when the move dropped it', () => {
      const { down } = setup();
      down.focus();
      fireEvent.click(down);
      down.blur();
      frame();
      expect(down).toHaveFocus();
    });

    it('stays where the person has gone since', () => {
      const { down, settings } = setup();
      down.focus();
      fireEvent.click(down);
      settings.focus();
      frame();
      expect(settings).toHaveFocus();
    });
  });

  it('names an untitled question by its type', () => {
    render(
      <PaperInputPicker
        provided={mockProvided}
        innerRef={null}
        item={{ id: 'item-2', fieldType: 'input', textKey: 'form_creator_type_text', label: '' }}
        formItems={[]}
        setFormItems={jest.fn()}
        removeValue={jest.fn()}
        index={0}
        total={2}
        onMove={jest.fn()}
      />,
    );
    expect(screen.getByRole('button', { name: 'form_creator_move_down form_creator_type_text' })).toBeInTheDocument();
  });
});

describe('question settings on a narrow screen', () => {
  it('offers Settings named for the question when the page asks for it', () => {
    const onOpenDetails = jest.fn();
    renderComponent(jest.fn(), { onOpenDetails });
    fireEvent.click(screen.getByRole('button', { name: 'form_creator_question_settings Test question' }));
    expect(onOpenDetails).toHaveBeenCalledWith(mockItem);
  });

  it('has no Settings button when the Inspector is docked beside the form', () => {
    renderComponent();
    expect(screen.queryByRole('button', { name: /form_creator_question_settings/ })).not.toBeInTheDocument();
  });
});
