import { useTranslation } from 'next-i18next';
import PropTypes from 'prop-types';

import styles from './FormPreview.module.css';

/**
 * The questions as Puente Collect shows them, one per row of a phone-width
 * frame. Every control is real, labelled and disabled: this shows the form,
 * it doesn't take answers, and a disabled control says so to everyone.
 */

const optionShape = PropTypes.shape({
  id: PropTypes.string,
  label: PropTypes.string,
  value: PropTypes.string,
  textSplit: PropTypes.bool,
});

/** A question as Form Creator holds it (FormSpecificationsV2 `fields[]`). */
export const questionShape = PropTypes.shape({
  id: PropTypes.string,
  fieldType: PropTypes.string,
  formikKey: PropTypes.string,
  label: PropTypes.string,
  sideLabel: PropTypes.string,
  options: PropTypes.arrayOf(optionShape),
});

const TEXT_TYPES = new Set(['input', 'autofill', 'autofillms']);
const NUMBER_TYPES = new Set(['numberInput']);
const SIDE_LABEL_TYPES = new Set([
  'inputSideLabel', 'inputSideLabelNum', 'inputSideLabelTextQuestNumber', 'inputSideBySideLabel',
]);
const MULTI_INPUT_TYPES = new Set(['multiInputRow', 'multiInputRowNum']);
const LOOP_TYPES = new Set(['loop', 'loopSameForm']);

function Question({ item }) {
  const { t } = useTranslation('common');
  const id = `preview-${item.id || item.formikKey}`;
  const label = item.label || '';

  if (item.fieldType === 'header') {
    return <h3 className={styles.header}>{label}</h3>;
  }

  if (TEXT_TYPES.has(item.fieldType) || NUMBER_TYPES.has(item.fieldType)) {
    return (
      <div className={styles.field}>
        <label htmlFor={id} className={styles.label}>{label}</label>
        <input
          id={id}
          className={styles.input}
          type="text"
          inputMode={NUMBER_TYPES.has(item.fieldType) ? 'numeric' : undefined}
          disabled
        />
      </div>
    );
  }

  if (SIDE_LABEL_TYPES.has(item.fieldType)) {
    return (
      <div className={styles.field}>
        <label htmlFor={id} className={styles.label}>{label}</label>
        <div className={styles.withSideLabel}>
          <input
            id={id}
            className={styles.input}
            type="text"
            inputMode={item.fieldType === 'inputSideLabel' ? undefined : 'numeric'}
            disabled
          />
          <span className={styles.sideLabel}>{item.sideLabel}</span>
        </div>
      </div>
    );
  }

  if (item.fieldType === 'select' || item.fieldType === 'selectMulti') {
    const type = item.fieldType === 'select' ? 'radio' : 'checkbox';
    return (
      <fieldset className={styles.choices}>
        <legend className={styles.label}>{label}</legend>
        {(item.options || []).map((option) => {
          const optionId = `${id}-${option.id || option.value}`;
          return (
            <span key={optionId} className={styles.choice}>
              <input id={optionId} type={type} name={id} disabled />
              <label htmlFor={optionId}>{option.label}</label>
            </span>
          );
        })}
      </fieldset>
    );
  }

  if (MULTI_INPUT_TYPES.has(item.fieldType)) {
    return (
      <fieldset className={styles.choices}>
        <legend className={styles.label}>{label}</legend>
        {(item.options || []).map((option) => {
          const optionId = `${id}-${option.id || option.value || option.label}`;
          if (option.textSplit) return <span key={optionId}>{option.label}</span>;
          return (
            <span key={optionId} className={styles.field}>
              <label htmlFor={optionId} className={styles.label}>{option.label}</label>
              <input
                id={optionId}
                className={styles.input}
                type="text"
                inputMode={item.fieldType === 'multiInputRowNum' ? 'numeric' : undefined}
                disabled
              />
            </span>
          );
        })}
      </fieldset>
    );
  }

  if (item.fieldType === 'geolocation') {
    return (
      <div className={styles.field}>
        <span className={styles.label}>{t('form_creator_type_geolocation')}</span>
        <button type="button" className={styles.button} disabled>{t('form_creator_preview_get_location')}</button>
      </div>
    );
  }

  if (LOOP_TYPES.has(item.fieldType)) {
    return (
      <div className={styles.field}>
        <span className={styles.label}>{label || t('form_creator_loop_title')}</span>
        <button type="button" className={styles.button} disabled>{t('form_creator_preview_repeat')}</button>
      </div>
    );
  }

  return null;
}

Question.propTypes = {
  item: questionShape.isRequired,
};

export default function FormPreview({ formItems }) {
  const { t } = useTranslation('common');
  if (!formItems.length) {
    return <p className={styles.empty}>{t('form_creator_preview_empty')}</p>;
  }
  return (
    <div className={styles.phone}>
      {formItems.map((item) => (
        <Question key={item.id || item.formikKey} item={item} />
      ))}
    </div>
  );
}

FormPreview.propTypes = {
  formItems: PropTypes.arrayOf(questionShape).isRequired,
};
