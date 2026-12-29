import { Button } from 'app/impacto-design-system';
import { useTranslation } from 'next-i18next';
import { useEffect, useState } from 'react';

import ActiveInput from '../Utils';
import styles from './index.module.scss';

const Input = (props) => {
  const { t } = useTranslation('common');
  const {
    item,
    formItems, setFormItems,
    removeValue,
  } = props;

  const [geolocationCount, setGeolocationCount] = useState(0);
  const [activeInput, setActiveInput] = useState(item.active !== undefined ? item.active : true);

  useEffect(() => {
    const elementsIndex = formItems.findIndex((element) => element.id === item.id);
    const newArray = [...formItems];
    newArray[elementsIndex] = {
      ...newArray[elementsIndex],
      active: activeInput,
      formikKey: `geolocation_${item?.id?.slice(0, 4)}`,
    };
    setFormItems(newArray);
  }, [activeInput]);

  useEffect(() => {
    const geolocationFields = formItems.filter((element) => element.fieldType === 'geolocation');
    setGeolocationCount(geolocationFields.length);
  }, [formItems]);

  return (
    <div className={styles.element}>
      {item.fieldType === 'geolocation' && (
        <div key={item.id}>
          <div className="ids-flex-space-between">
            <h3 className={styles.title}>{t('form_creator_type_geolocation')}</h3>
            <Button
              text={t('form_creator_remove_question')}
              intent="danger"
              className={styles.remove}
              onClick={() => removeValue(item.id)}
              isIconOnly
              icon="delete"
            />
          </div>

          <ActiveInput
            id={item.id}
            activeInput={activeInput}
            setActiveInput={setActiveInput}
          />
          {geolocationCount > 1 && (
            <p className={styles.error} role="alert">{t('form_creator_one_geolocation')}</p>
          )}
        </div>
      )}
    </div>
  );
};

export default Input;
