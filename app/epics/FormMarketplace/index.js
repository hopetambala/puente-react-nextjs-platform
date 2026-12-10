import {
  Button, CardAlt, EmptyState, Spinner,
} from 'app/impacto-design-system';
import { settleWithin } from 'app/modules/async/settleWithin';
import { useTranslation } from 'next-i18next';
import { useEffect, useState } from 'react';

import retrieveAllFormSpecs from './_data';
import styles from './index.module.scss';

const FormMarketplace = ({ context, router }) => {
  const { t } = useTranslation('common');
  const [formSpecs, setFormSpecs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [retrying, setRetrying] = useState(false);

  // A load that fails or never answers ends in an alert with Try again; it
  // had no catch, so a failure left the spinner up forever (design review X13).
  // A retry keeps the alert and its button on screen: swapping them for the
  // spinner dropped focus to the page.
  const refreshMarketplace = ({ isRetry = false } = {}) => {
    if (isRetry) setRetrying(true);
    else setLoading(true);
    return settleWithin(retrieveAllFormSpecs({ typeOfForm: 'Marketplace' }))
      .then((records) => {
        setFormSpecs(records || []);
        setFailed(false);
      })
      .catch(() => setFailed(true))
      .finally(() => {
        setLoading(false);
        setRetrying(false);
      });
  };

  const handleRetry = () => refreshMarketplace({ isRetry: true });

  useEffect(() => {
    refreshMarketplace();
  }, []);

  const passDataToFormCreator = (action, data) => {
    const href = '/forms/form-creator';

    const storedData = {
      action,
      data,
    };

    context.addPropToStore(href, storedData); // contextManagement.removeFromGlobalStoreData(key);
    router.push(href);
  };

  // Four mutually exclusive states — loading, failed, empty, populated — as early
  // returns rather than ternaries nested inside the JSX.
  const renderContent = () => {
    if (loading) {
      return (
        <div className={styles.loadingState}>
          <Spinner />
        </div>
      );
    }
    if (failed) {
      return (
        <div className={styles.failed}>
          <p role="alert">{t('form_marketplace_load_failed')}</p>
          <Button isSmall text={t('action_try_again')} onClick={handleRetry} isLoading={retrying} />
        </div>
      );
    }
    if (formSpecs.length === 0) {
      return <EmptyState message={t('form_marketplace_empty')} />;
    }
    return (
      <div className={styles.cards}>
        {formSpecs.map((form) => (
          <CardAlt
            key={form.objectId}
            title={form.name}
            description={form.description}
            actions={[
              {
                text: t('form_marketplace_duplicate'),
                accessibleName: `${t('form_marketplace_duplicate')} ${form.name}`,
                action: () => passDataToFormCreator('duplicate', form),
              },
            ]}
          />
        ))}
      </div>
    );
  };

  return (
    <div className={styles.formMarketplace}>
      {renderContent()}
    </div>
  );
};

export default FormMarketplace;
