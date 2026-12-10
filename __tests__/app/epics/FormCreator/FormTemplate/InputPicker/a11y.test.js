import '@testing-library/jest-dom';
import { fireEvent, render, screen } from '@testing-library/react';

import { axe } from '../../../../../../__test-utils__/axe';

// Every question editor in the form builder, held to the same rules
// (design review X8, C21):
// - each field has a visible label, not just a placeholder that disappears as
//   soon as someone types;
// - no two elements share an id (the side-label and loop blocks gave both of
//   their inputs the block's id, so a label could only ever point at one);
// - the block's title is an h3, under the page's h1 and the builder's h2
//   (they were h4/h5, and "Option 1" was a heading instead of a label);
// - errors are said, in the reader's language.

jest.mock('next-i18next', () => ({
  useTranslation: () => ({
    t: (k, vars) => (vars
      ? `${k}(${Object.entries(vars).map(([n, v]) => `${n}=${v}`).join(',')})`
      : k),
  }),
}));

jest.mock('app/impacto-design-system', () => ({
  Button: ({ text, onClick }) => <button type="button" onClick={onClick}>{text}</button>,
  Stack: ({ children }) => <div>{children}</div>,
  Text: ({ text, element: El = 'span' }) => <El>{text}</El>,
}));

let mockUuid = 0;
jest.mock('uuid', () => ({ v4: () => { mockUuid += 1; return `opt-${mockUuid}`; } }));

const Input = require('app/epics/FormCreator/FormTemplate/InputPicker/Input').default;
const Select = require('app/epics/FormCreator/FormTemplate/InputPicker/Select').default;
const Header = require('app/epics/FormCreator/FormTemplate/InputPicker/Header').default;
const Loop = require('app/epics/FormCreator/FormTemplate/InputPicker/Loop').default;
const Geolocation = require('app/epics/FormCreator/FormTemplate/InputPicker/Geolocation').default;

const EDITORS = [
  ['input', Input],
  ['numberInput', Input],
  ['inputSideLabel', Input],
  ['select', Select],
  ['selectMulti', Select],
  ['header', Header],
  ['loop', Loop],
  ['geolocation', Geolocation],
];

function renderEditor(Editor, fieldType, extra = {}) {
  const item = {
    id: `q-${fieldType}`, fieldType, label: '', formikKey: '', ...extra,
  };
  const setFormItems = jest.fn();
  const utils = render(
    <Editor
      item={item}
      formItems={[item]}
      setFormItems={setFormItems}
      removeValue={jest.fn()}
      keyFrozen={false}
    />,
  );
  return { ...utils, item, setFormItems };
}

const duplicateIds = (container) => {
  const ids = Array.from(container.querySelectorAll('[id]')).map((el) => el.id);
  return ids.filter((id, i) => ids.indexOf(id) !== i);
};

describe.each(EDITORS)('%s editor', (fieldType, Editor) => {
  it('labels every field it shows', () => {
    renderEditor(Editor, fieldType);
    screen.queryAllByRole('textbox').forEach((field) => {
      expect(field).toHaveAccessibleName();
      expect(field.labels.length).toBeGreaterThan(0);
    });
    screen.queryAllByRole('checkbox').forEach((box) => expect(box).toHaveAccessibleName());
  });

  it('gives every element its own id', () => {
    const { container } = renderEditor(Editor, fieldType);
    expect(duplicateIds(container)).toEqual([]);
  });

  it('titles the block with an h3', () => {
    renderEditor(Editor, fieldType);
    expect(screen.getAllByRole('heading', { level: 3 }).length).toBeGreaterThan(0);
    expect(screen.queryAllByRole('heading', { level: 4 })).toHaveLength(0);
    expect(screen.queryAllByRole('heading', { level: 5 })).toHaveLength(0);
  });

  it('has no axe violations', async () => {
    const { container } = renderEditor(Editor, fieldType);
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe('select editors', () => {
  it.each(['select', 'selectMulti'])('labels each option, and its follow-up question, by number (%s)', (fieldType) => {
    renderEditor(Select, fieldType, {
      options: [{
        id: 'o1', label: 'Yes', value: 'Yes', text: true, textQuestion: '', textKey: '',
      }],
    });
    expect(screen.getByLabelText('form_creator_option_n(n=1)')).toHaveValue('Yes');
    expect(screen.getByLabelText('form_creator_followup_question_n(n=1)')).toBeInTheDocument();
  });

  it('still writes an edited question to its own block', () => {
    const { setFormItems } = renderEditor(Select, 'select');
    fireEvent.change(screen.getByLabelText('form_creator_question_label'), { target: { value: 'Water source?' } });
    expect(setFormItems).toHaveBeenLastCalledWith([
      expect.objectContaining({ id: 'q-select', label: 'Water source?' }),
    ]);
  });
});

describe('side label', () => {
  it('writes the side label, not the question, from its own field', () => {
    const { setFormItems } = renderEditor(Input, 'inputSideLabel');
    fireEvent.change(screen.getByLabelText('form_creator_side_label'), { target: { value: 'kg' } });
    expect(setFormItems).toHaveBeenLastCalledWith([
      expect.objectContaining({ id: 'q-inputSideLabel', sideLabel: 'kg', label: '' }),
    ]);
  });
});

describe('errors are said, in the reader language', () => {
  it('warns about a second geolocation question through t(), as an alert', () => {
    const a = { id: 'g1', fieldType: 'geolocation' };
    const b = { id: 'g2', fieldType: 'geolocation' };
    render(
      <Geolocation item={a} formItems={[a, b]} setFormItems={jest.fn()} removeValue={jest.fn()} />,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('form_creator_one_geolocation');
  });

  it('warns about a second repeat group through t(), as an alert', () => {
    const a = { id: 'l1', fieldType: 'loop' };
    const b = { id: 'l2', fieldType: 'loop' };
    render(
      <Loop item={a} formItems={[a, b]} setFormItems={jest.fn()} removeValue={jest.fn()} keyFrozen={false} />,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('form_creator_one_loop');
  });

  it('says a repeat count must be a number through t()', () => {
    renderEditor(Loop, 'loop');
    fireEvent.change(screen.getByLabelText('form_creator_loop_repeat_count'), { target: { value: 'two' } });
    expect(screen.getByRole('alert')).toHaveTextContent('form_creator_loop_not_a_number');
  });
});
