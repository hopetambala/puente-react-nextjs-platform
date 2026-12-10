import { nextFormikKey } from 'app/epics/FormCreator/_utils';
import { Button } from 'app/impacto-design-system';
import { useTranslation } from 'next-i18next';
import { useEffect, useState } from 'react';

import ActiveInput from '../Utils';
import styles from './index.module.scss';

// The editor's title for each kind of text question.
const TITLE_KEYS = {
  input: 'form_creator_type_text',
  numberInput: 'form_creator_type_number',
  inputSideLabel: 'form_creator_type_side_label',
};

const Input = (props) => {
  const { t } = useTranslation('common');
  const {
    item,
    formItems, setFormItems,
    removeValue,
    keyFrozen,
  } = props;
  const [activeInput, setActiveInput] = useState(item.active !== undefined ? item.active : true);

  useEffect(() => {
    setFormItems((prev) => {
      const elementsIndex = prev.findIndex((element) => element.id === item.id);
      const newArray = [...prev];
      newArray[elementsIndex] = {
        ...newArray[elementsIndex],
        active: activeInput,
      };
      return newArray;
    });
  }, [activeInput]);

  // Writes to this block by its own id. It used to read the target's DOM id,
  // which is why the side-label field had to share the question's id.
  const setValue = (value, type) => {
    const elementsIndex = formItems.findIndex((element) => element.id === item.id);
    const newArray = [...formItems];
    const current = newArray[elementsIndex];
    if (type !== 'sideLabel') {
      newArray[elementsIndex] = {
        ...current,
        label: value,
        formikKey: nextFormikKey(current.formikKey, current.label, value, keyFrozen),
      };
    } else {
      newArray[elementsIndex] = {
        ...current,
        sideLabel: value.replace(/[,]+|_/g, ''),
      };
    }

    setFormItems(newArray);
  };

  const titleKey = TITLE_KEYS[item.fieldType];
  if (!titleKey) return <div className={styles.element} />;

  const questionId = `${item.id}-question`;
  const sideLabelId = `${item.id}-side-label`;

  return (
    <div className={styles.element}>
      <div key={item.id}>
        <div className="ids-flex-space-between">
          <h3 className={styles.title}>{t(titleKey)}</h3>
          <Button
            text={t('form_creator_remove_question')}
            intent="danger"
            className={styles.remove}
            onClick={() => removeValue(item.id)}
            isIconOnly
            icon="delete"
          />
        </div>
        <label className={styles.fieldLabel} htmlFor={questionId}>{t('form_creator_question_label')}</label>
        <input
          className={styles.input}
          type="text"
          value={item.label || ''}
          id={questionId}
          onChange={(event) => setValue(event.target.value)}
          placeholder={t('form_creator_question_placeholder')}
        />
        {item.fieldType === 'inputSideLabel' && (
          <>
            <label className={styles.fieldLabel} htmlFor={sideLabelId}>{t('form_creator_side_label')}</label>
            <input
              className={styles.input}
              type="text"
              value={item.sideLabel || ''}
              id={sideLabelId}
              onChange={(event) => setValue(event.target.value, 'sideLabel')}
            />
          </>
        )}

        <ActiveInput
          id={item.id}
          activeInput={activeInput}
          setActiveInput={setActiveInput}
        />
      </div>
    </div>
  );
};

export default Input;
