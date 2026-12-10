import { useTranslation } from 'next-i18next';
import PropTypes from 'prop-types';

import styles from './index.module.css';

/**
 * "Answer required" for a question in the form builder.
 *
 * The stored flag is `active`, and it reads the other way round: the box is
 * checked when the question is NOT active. Saved forms depend on that, so the
 * mapping stays. A native checkbox on the design system's tokens; it was
 * Material-UI's.
 */
const ActiveInput = ({ activeInput, setActiveInput, id }) => {
  const { t } = useTranslation('common');
  const boxId = `${id}-required`;

  return (
    <div className={styles.field}>
      <input
        id={boxId}
        type="checkbox"
        className={styles.box}
        checked={!activeInput}
        onChange={() => setActiveInput(!activeInput)}
      />
      <label htmlFor={boxId} className={styles.label}>{t('form_creator_answer_required')}</label>
    </div>
  );
};

ActiveInput.propTypes = {
  activeInput: PropTypes.bool.isRequired,
  /** The question's id; the checkbox's id is derived from it. */
  id: PropTypes.string,
  setActiveInput: PropTypes.func.isRequired,
};

ActiveInput.defaultProps = {
  id: 'question',
};

export default ActiveInput;
