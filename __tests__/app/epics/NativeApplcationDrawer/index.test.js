import '@testing-library/jest-dom';
import { fireEvent, render, screen, within } from '@testing-library/react';

import { axe } from '../../../../__test-utils__/axe';

// The form preview: what a surveyor will see in Puente Collect, for the
// questions on the Form Creator canvas. It was a fixed 320px drawer holding a
// 400px Material-UI "phone" (it overflowed its own drawer), drawn with
// react-native-web and unlabelled MUI fields. It is a Sheet now, on the design
// system alone, and every question is a labelled, disabled control: a preview
// shows the form, it doesn't collect answers.

jest.mock('next-i18next', () => ({ useTranslation: () => ({ t: (k) => k }) }));
jest.mock('app/impacto-design-system', () => ({
  Sheet: ({
    open, onClose, title, children,
  }) => (open ? (
    <div role="dialog" aria-label={title}>
      <h2>{title}</h2>
      {children}
      <button type="button" onClick={onClose}>action_close</button>
    </div>
  ) : null),
}));

const Drawer = require('app/epics/NativeApplcationDrawer').default;

const ITEMS = [
  { id: 'h', fieldType: 'header', label: 'Household' },
  { id: 'a', fieldType: 'input', label: 'Name', formikKey: 'Name' },
  { id: 'b', fieldType: 'numberInput', label: 'Age', formikKey: 'Age' },
  {
    id: 'c', fieldType: 'inputSideLabel', label: 'Weight', sideLabel: 'kg', formikKey: 'Weight',
  },
  {
    id: 'd',
    fieldType: 'select',
    label: 'Water source',
    formikKey: 'Water',
    options: [{ id: 'o1', label: 'Well', value: 'Well' }, { id: 'o2', label: 'Tap', value: 'Tap' }],
  },
  {
    id: 'e',
    fieldType: 'selectMulti',
    label: 'Symptoms',
    formikKey: 'Symptoms',
    options: [{ id: 'o3', label: 'Fever', value: 'Fever' }],
  },
  { id: 'g', fieldType: 'geolocation', formikKey: 'geolocation_g' },
];

describe('Form preview', () => {
  it('opens as a dialog named Preview, and not before', () => {
    const { rerender } = render(<Drawer isOpen={false} onClose={jest.fn()} formItems={ITEMS} />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    rerender(<Drawer isOpen onClose={jest.fn()} formItems={ITEMS} />);
    expect(screen.getByRole('dialog', { name: 'form_creator_preview' })).toBeInTheDocument();
  });

  it('reports its close', () => {
    const onClose = jest.fn();
    render(<Drawer isOpen onClose={onClose} formItems={ITEMS} />);
    fireEvent.click(screen.getByRole('button', { name: 'action_close' }));
    expect(onClose).toHaveBeenCalled();
  });

  it('shows each text and number question as a labelled, disabled field', () => {
    render(<Drawer isOpen onClose={jest.fn()} formItems={ITEMS} />);
    expect(screen.getByLabelText('Name')).toBeDisabled();
    expect(screen.getByLabelText('Age')).toHaveAttribute('inputmode', 'numeric');
    expect(screen.getByLabelText('Weight')).toBeDisabled();
    expect(screen.getByText('kg')).toBeInTheDocument();
  });

  it('shows choices as a group named by the question, one option each', () => {
    render(<Drawer isOpen onClose={jest.fn()} formItems={ITEMS} />);
    const water = screen.getByRole('group', { name: 'Water source' });
    expect(within(water).getAllByRole('radio').map((r) => r.labels[0].textContent)).toEqual(['Well', 'Tap']);
    const symptoms = screen.getByRole('group', { name: 'Symptoms' });
    expect(within(symptoms).getByRole('checkbox', { name: 'Fever' })).toBeDisabled();
  });

  it('shows a header as a heading under the preview title', () => {
    render(<Drawer isOpen onClose={jest.fn()} formItems={ITEMS} />);
    expect(screen.getByRole('heading', { level: 3, name: 'Household' })).toBeInTheDocument();
  });

  it('names a question it shows by its type when it has no words yet', () => {
    render(<Drawer isOpen onClose={jest.fn()} formItems={ITEMS} />);
    expect(screen.getByRole('button', { name: 'form_creator_preview_get_location' })).toBeDisabled();
  });

  it('says so when there is nothing to preview', () => {
    render(<Drawer isOpen onClose={jest.fn()} formItems={[]} />);
    expect(screen.getByText('form_creator_preview_empty')).toBeInTheDocument();
  });

  it('draws nothing with another UI kit', () => {
    const { baseElement } = render(<Drawer isOpen onClose={jest.fn()} formItems={ITEMS} />);
    expect(baseElement.querySelector('[class*="Mui"], [class*="css-view"], [class*="r-"]')).toBeNull();
  });

  it('has no axe violations', async () => {
    const { baseElement } = render(<Drawer isOpen onClose={jest.fn()} formItems={ITEMS} />);
    expect(await axe(baseElement)).toHaveNoViolations();
  });
});
