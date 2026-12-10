import { nextFormikKey, toFormikKey } from 'app/epics/FormCreator/_utils';
import { Button, Stack } from 'app/impacto-design-system';
import { useTranslation } from 'next-i18next';
import React, { useEffect, useState } from 'react';
import { v4 as uuid } from 'uuid';

import ActiveInput from '../Utils';
import styles from './index.module.scss';

// The editor's title for each kind of choice question. The two variants used
// to be two copies of the same markup, and drifted (one kept an English
// follow-up heading).
const TITLE_KEYS = {
  select: 'form_creator_type_single_select',
  selectMulti: 'form_creator_type_multi_select',
};

const Select = (props) => {
  const { t } = useTranslation('common');
  const {
    item, formItems, setFormItems, removeValue, keyFrozen,
  } = props;

  const [options, setOptions] = useState([{
    id: uuid(), label: '', value: '', text: false, textQuestion: '', textKey: '',
  }]);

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

  const populatePreFilledValues = () => {
    const { id } = item;
    const block = formItems.find((element) => element.id === id);
    if (block?.options) {
      setOptions(block.options);
    }
  };

  useEffect(() => {
    populatePreFilledValues();
  }, []);

  // Writes to this block by its own id; it used to read the field's DOM id.
  const setValue = (event) => {
    const { value } = event.target;

    const elementsIndex = formItems.findIndex((element) => element.id === item.id);
    const newArray = [...formItems];
    const current = newArray[elementsIndex];
    const formikKey = nextFormikKey(current.formikKey, current.label, value, keyFrozen);

    const newOptions = [...options];
    let updatedOptions = [];

    // Rewrite option textKeys only when the question key actually changes.
    // Frozen keys (converted geolocation blocks, migrated labels) must keep
    // the historical __key__option titles already stored on FormResults.
    newOptions.forEach((option) => {
      const newOption = { ...option };
      const splitTextKey = option.textKey.split('__');
      if (formikKey !== current.formikKey && splitTextKey.length === 3) {
        newOption.textKey = `__${formikKey}__${splitTextKey[2]}`;
      }
      updatedOptions = updatedOptions.concat(newOption);
    });

    newArray[elementsIndex] = {
      ...current,
      label: value,
      formikKey,
      options: updatedOptions,
    };
    setFormItems(newArray);
  };

  const addOption = () => {
    setOptions([...options, {
      id: uuid(),
      label: '',
      value: '',
      text: false,
      textQuestion: '',
      textKey: '',
    }]);
  };

  const syncOptionsToFormItems = (updatedOptions, questionId) => {
    const elementsFormIndex = formItems.findIndex((element) => element.id === questionId);
    const formArray = [...formItems];
    formArray[elementsFormIndex] = { ...formArray[elementsFormIndex], options: updatedOptions };
    setFormItems(formArray);
  };

  const editOption = (event, questionId, valueToChange, id) => {
    const { value } = event.target;
    const textKeyValue = toFormikKey(value);

    const elementsFormIndex = formItems.findIndex((element) => element.id === questionId);
    const elementsIndex = options.findIndex((element) => element.id === id);

    // const textOption = options[elementsIndex].text
    const newArray = [...options];
    const formArray = [...formItems];
    // handle textKey change from option value perspective
    if (valueToChange === 'optionValue') {
      newArray[elementsIndex] = {
        ...newArray[elementsIndex],
        label: value,
        value,
        textKey: `__${formArray[elementsFormIndex].formikKey}__${textKeyValue}`,
      };
    } else if (valueToChange === 'textQuestion') {
      newArray[elementsIndex] = {
        ...newArray[elementsIndex],
        textQuestion: value,
      };
    }

    setOptions(newArray);
    syncOptionsToFormItems(newArray, questionId);
  };

  const removeOption = (id) => {
    const elementsIndex = options.findIndex((element) => element.id === id);
    const newArray = [...options];
    newArray.splice(elementsIndex, 1);
    setOptions(newArray);
    syncOptionsToFormItems(newArray, item.id);
  };

  const editTextOption = (optionId, val) => {
    const elementsIndex = options.findIndex((element) => element.id === optionId);
    const newArray = [...options];
    newArray[elementsIndex].text = val;
    setOptions(newArray);
  };

  const titleKey = TITLE_KEYS[item?.fieldType];
  if (!titleKey) return <div className={styles.element} />;

  const questionId = `${item.id}-question`;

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
          onChange={setValue}
          placeholder={t('form_creator_question_placeholder')}
        />
        {/* Each option's field is labelled by its number ("Option 2"); it
            was a heading above an unlabelled field. */}
        <div className={styles.options}>
          {options.map((option, index) => {
            const valueId = `${option.id}-value`;
            const followupId = `${option.id}-followup`;
            return (
              <div key={option.id} className={styles.option}>
                <label className={styles.fieldLabel} htmlFor={valueId}>{t('form_creator_option_n', { n: index + 1 })}</label>
                <Stack spacing="small">
                  <input
                    className={styles.input}
                    type="text"
                    value={option.value}
                    id={valueId}
                    onChange={(e) => editOption(e, item.id, 'optionValue', option.id)}
                  />
                  <Button isSmall onClick={addOption} text={t('form_creator_add_option')} />
                  <Button
                    isSmall
                    onClick={() => removeOption(option.id)}
                    text={t('form_creator_remove_option')}
                  />
                  {option.text === false && (
                    <Button
                      isSmall
                      onClick={() => editTextOption(option.id, true)}
                      text={t('form_creator_add_followup')}
                    />
                  )}
                  {option.text === true && (
                    <div>
                      <label className={styles.fieldLabel} htmlFor={followupId}>
                        {t('form_creator_followup_question_n', { n: index + 1 })}
                      </label>
                      <input
                        className={styles.input}
                        type="text"
                        value={option.textQuestion}
                        id={followupId}
                        onChange={(e) => editOption(e, item.id, 'textQuestion', option.id)}
                      />
                      <Button
                        isSmall
                        onClick={() => editTextOption(option.id, false)}
                        text={t('form_creator_remove_followup')}
                      />
                    </div>
                  )}
                </Stack>
              </div>
            );
          })}
        </div>

        <ActiveInput
          id={item.id}
          activeInput={activeInput}
          setActiveInput={setActiveInput}
        />
      </div>
    </div>
  );
};

export default Select;
