import { useTranslation } from 'next-i18next';
import PropTypes from 'prop-types';

import styles from './index.module.css';

/**
 * "Hide this question in Puente Collect", for a question in the form builder.
 *
 * The stored flag is `active`: an inactive question is not shown in Collect,
 * so the box is checked when the question is NOT active. It was labelled
 * "Answer is required", which it never did (design review X5). A native
 * checkbox on the design system's tokens; it was Material-UI's.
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
      <label htmlFor={boxId} className={styles.label}>{t('form_creator_hide_question')}</label>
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
