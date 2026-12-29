import '@testing-library/jest-dom';
import { fireEvent, render, screen } from '@testing-library/react';

import { axe } from '../../../../../__test-utils__/axe';

jest.mock('next-i18next', () => ({ useTranslation: () => ({ t: (k) => k }) }));

jest.mock('react-beautiful-dnd', () => ({
  Droppable: ({ children }) => children(
    { innerRef: jest.fn(), droppableProps: {}, placeholder: null },
    { isDraggingOver: false },
  ),
  Draggable: ({ children }) => children(
    { innerRef: jest.fn(), draggableProps: {}, dragHandleProps: {} },
    { isDragging: false },
  ),
}));

const FormBlocks = require('app/epics/FormCreator/FormBlocks').default;

// COLLECTION uses object properties (`textKey:` / `infoTextKey:`), not JSX
// props, so the design-check detector's regex never saw the originals: the
// whole block palette rendered in English beside a fully translated
// form-settings card, and only a screenshot of the Creole page found it.
const items = [
  { id: 'b1', textKey: 'form_creator_type_number', fieldType: 'numberInput', infoTextKey: 'form_creator_hint_number' },
  { id: 'b2', textKey: 'form_creator_type_geolocation', fieldType: 'geolocation', infoTextKey: 'form_creator_hint_geolocation' },
];

describe('FormBlocks — palette copy', () => {
  it('routes each block label through t()', () => {
    render(<FormBlocks items={items} />);
    expect(screen.getByText('form_creator_type_number')).toBeInTheDocument();
    expect(screen.getByText('form_creator_type_geolocation')).toBeInTheDocument();
  });

  // It was an info icon inside a hover-only MUI tooltip: touch and keyboard
  // users never saw it, and the icon button sat inside the draggable block,
  // which axe reports as nested-interactive.
  it('says what each block is for in visible text', () => {
    render(<FormBlocks items={items} />);
    expect(screen.getByText('form_creator_hint_number')).toBeVisible();
    expect(screen.queryByTitle('form_creator_hint_number')).not.toBeInTheDocument();
  });
});

// WCAG 2.5.7: dragging was the only way to put a question on the form.
describe('FormBlocks — add without dragging', () => {
  it('offers an Add button per block, named for the block', () => {
    render(<FormBlocks items={items} onAdd={jest.fn()} />);
    expect(screen.getByRole('button', { name: 'form_creator_add_block form_creator_type_number' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'form_creator_add_block form_creator_type_geolocation' })).toBeInTheDocument();
  });

  it('adds that block when pressed', () => {
    const onAdd = jest.fn();
    render(<FormBlocks items={items} onAdd={onAdd} />);
    fireEvent.click(screen.getByRole('button', { name: 'form_creator_add_block form_creator_type_geolocation' }));
    expect(onAdd).toHaveBeenCalledWith(items[1]);
  });

  it('keeps the drag handle a sibling of the Add button, not a wrapper around it', () => {
    render(<FormBlocks items={items} onAdd={jest.fn()} />);
    const handle = screen.getByRole('button', { name: 'form_creator_drag_block form_creator_type_number' });
    const add = screen.getByRole('button', { name: 'form_creator_add_block form_creator_type_number' });
    expect(handle).not.toContainElement(add);
  });

  it('has no axe violations', async () => {
    const { container } = render(<FormBlocks items={items} onAdd={jest.fn()} />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
