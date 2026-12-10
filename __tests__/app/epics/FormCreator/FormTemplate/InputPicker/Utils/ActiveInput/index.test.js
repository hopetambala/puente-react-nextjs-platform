import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import React from 'react';

jest.mock('next-i18next', () => ({ useTranslation: () => ({ t: (k) => k }) }));

const ActiveInput = require('app/epics/FormCreator/FormTemplate/InputPicker/Utils/ActiveInput').default;

describe('ActiveInput — copy', () => {
  it('routes the required-answer checkbox label through t()', () => {
    render(<ActiveInput activeInput setActiveInput={jest.fn()} />);
    expect(screen.getByLabelText('form_creator_hide_question')).toBeInTheDocument();
  });
});

// A native checkbox on the design system's tokens (it was Material-UI's).
// It is checked when the question is NOT active, which hides it in Collect.
// It was labelled "Answer is required", which it never did (design review X5).
describe('ActiveInput — behaviour', () => {
  const { fireEvent } = require('@testing-library/react');
  const { axe } = require('../../../../../../../../__test-utils__/axe');

  it('is a native checkbox, checked when the question is not active', () => {
    render(<ActiveInput activeInput={false} setActiveInput={jest.fn()} id="q1" />);
    const box = screen.getByRole('checkbox', { name: 'form_creator_hide_question' });
    expect(box).toBeChecked();
    expect(box.closest('[class*="Mui"]')).toBeNull();
  });

  it('flips the stored flag when toggled', () => {
    const setActiveInput = jest.fn();
    render(<ActiveInput activeInput setActiveInput={setActiveInput} id="q1" />);
    fireEvent.click(screen.getByRole('checkbox', { name: 'form_creator_hide_question' }));
    expect(setActiveInput).toHaveBeenCalledWith(false);
  });

  it('takes its id from the question, so two questions never share one', () => {
    render(<ActiveInput activeInput setActiveInput={jest.fn()} id="q1" />);
    expect(screen.getByRole('checkbox')).toHaveAttribute('id', 'q1-required');
  });

  it('has no axe violations', async () => {
    const { container } = render(<ActiveInput activeInput setActiveInput={jest.fn()} id="q1" />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
