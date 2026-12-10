import { nextFormikKey } from 'app/epics/FormCreator/_utils';
import { Button } from 'app/impacto-design-system';
import { useTranslation } from 'next-i18next';
import { useEffect, useState } from 'react';

import ActiveInput from '../Utils';
import styles from './index.module.scss';

const Loop = (props) => {
  const { t } = useTranslation('common');
  const {
    item,
    formItems, setFormItems,
    removeValue,
    keyFrozen,
  } = props;

  const [numberQuestionsToRepeat, setNumberQuestionsToRepeat] = useState(null);
  const [repeatQuestionsExceeded, setRepeatQuestionsExcceeded] = useState(false);
  const [questionsToRepeat, setQuestionsToRepeat] = useState([]);
  const [doubleLoop, setDoubleLoop] = useState(false);
  const [loopCount, setLoopCount] = useState(0);
  const [activeInput, setActiveInput] = useState(item.active !== undefined ? item.active : true);

  useEffect(() => {
    const loopFields = formItems.filter((element) => element.fieldType === 'loop');
    setLoopCount(loopFields.length);
  }, [formItems]);

  const setValue = async (event) => {
    const { value } = event.target;

    const elementsIndex = formItems.findIndex((element) => element.id === item.id);
    const newArray = [...formItems];
    const current = newArray[elementsIndex];
    newArray[elementsIndex] = {
      ...current,
      label: value,
      formikKey: nextFormikKey(current.formikKey, current.label, value, keyFrozen),
    };

    setFormItems(newArray);
  };

  const setQuestionsToRepeatValue = async (event) => {
    setRepeatQuestionsExcceeded(false);
    setDoubleLoop(false);
    const { value } = event.target;
    const { id } = item;

    setNumberQuestionsToRepeat(Number(value));

    const copiedFormItems = JSON.parse(JSON.stringify(formItems));
    copiedFormItems.forEach((formItem, index) => {
      if (formItem.id === id) {
        let repeatItems = [];
        for (let i = index - value; i < index; i += 1) {
          if (i >= 0) {
            // geolocation is only feildtype that does not have a label
            const repeated = copiedFormItems[i];
            if (repeated.fieldType === 'geolocation') {
              repeatItems = repeatItems.concat({ id: repeated.id, label: 'geolocation' });
            } else {
              if (repeated.fieldType === 'loop') {
                setDoubleLoop(true);
              }
              repeatItems = repeatItems.concat({ id: repeated.id, label: repeated.label });
            }
          } else {
            setRepeatQuestionsExcceeded(true);
          }
        }
        setQuestionsToRepeat(repeatItems);
      }
    });

    if (!Number.isNaN(Number(value))) {
      const elementsIndex = formItems.findIndex((element) => element.id === id);
      const newArray = [...formItems];
      newArray[elementsIndex] = {
        ...newArray[elementsIndex],
        numberQuestionsToRepeat: value,
      };

      setFormItems(newArray);
    }
  };

  return (
    <div className={styles.element}>
      {(item.fieldType === 'loop' || item.fieldType === 'loopSameForm') && (
        <div key={item.id}>
          <h3 className={styles.title}>{t('form_creator_loop_title')}</h3>
          <label className={styles.fieldLabel} htmlFor={`${item.id}-question`}>{t('form_creator_loop_name')}</label>
          <input className={styles.input} type="text" value={item.label || ''} id={`${item.id}-question`} onChange={setValue} placeholder={t('form_creator_untitled_loop')} />
          <label className={styles.fieldLabel} htmlFor={`${item.id}-repeat-count`}>{t('form_creator_loop_repeat_count')}</label>
          <input className={styles.input} type="text" inputMode="numeric" value={item.numberQuestionsToRepeat || ''} id={`${item.id}-repeat-count`} onChange={setQuestionsToRepeatValue} placeholder={t('form_creator_loop_count_example')} />
          <Button text={t('form_creator_remove_question')} intent="danger" className={styles.remove} onClick={() => removeValue(item.id)} />

          {/* Said, in the reader's language. They were English h5 headings,
              and the one-per-form warning named geolocation, not loops. */}
          {doubleLoop === true && (
            <p className={styles.error} role="alert">{t('form_creator_loop_nested')}</p>
          )}
          {Number.isNaN(numberQuestionsToRepeat) && (
            <p className={styles.error} role="alert">{t('form_creator_loop_not_a_number')}</p>
          )}
          {repeatQuestionsExceeded === true && (
            <p className={styles.error} role="alert">{t('form_creator_loop_too_many')}</p>
          )}
          {loopCount > 1 && (
            <p className={styles.error} role="alert">{t('form_creator_one_loop')}</p>
          )}
          {questionsToRepeat.length > 0 && (
          <div>
            <p className={styles.fieldLabel}>{t('form_creator_loop_group')}</p>
            <ul className={styles.repeatList}>
              {questionsToRepeat.map((question) => (
                <li key={question.id}>{question.label}</li>
              ))}
            </ul>
          </div>
          )}
          <ActiveInput
            id={item.id}
            activeInput={activeInput}
            setActiveInput={setActiveInput}
          />
        </div>
      )}
    </div>
  );
};

export default Loop;
