import { yupResolver } from '@hookform/resolvers';
import { AuthLayout, Button, FormInput } from 'app/impacto-design-system';
import { requestPasswordReset } from 'app/modules/user';
import { useTranslation } from 'next-i18next';
import { serverSideTranslations } from 'next-i18next/serverSideTranslations';
import { useMemo, useState } from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import * as yup from 'yup';

import styles from './index.module.scss';

const buildSchema = (t) => yup.object().shape({
  usernameV: yup.string().required(t('login_error_username_required')),
});

/**
 * /account/login/reset-login: "I can't sign in." The person names their
 * account (email or phone number) and the server emails it a reset link. Email
 * only: text message was removed (Hope, 2026-12-10).
 */
function ResetLogin() {
  const { t } = useTranslation('common');
  const schema = useMemo(() => buildSchema(t), [t]);
  const methods = useForm({ resolver: yupResolver(schema) });
  const { handleSubmit, errors } = methods;

  // null, 'sent' or 'failed'
  const [outcome, setOutcome] = useState(null);

  const onSubmit = async ({ usernameV }) => {
    setOutcome(null);
    try {
      await requestPasswordReset(usernameV);
      setOutcome('sent');
    } catch (e) {
      setOutcome('failed');
    }
  };

  return (
    <AuthLayout title={t('account_reset_title')}>
      <h1 className={styles.heading}>{t('account_reset_title')}</h1>
      <FormProvider {...methods}>
        <form onSubmit={handleSubmit(onSubmit)} noValidate className={styles.form}>
          <FormInput
            name="usernameV"
            label={t('account_reset_field')}
            autoComplete="username"
            required
            errorobj={errors}
          />
          <Button type="submit" intent="primary" text={t('account_reset_submit_email')} isFullWidth />
          {/* In the page, not a toast: this is what to do next, so it has to
              still be there when they come back from their inbox. The empty
              region is always rendered so the text is announced. It reads the
              same for every account, as the server's answer does. */}
          <div role="status">
            {outcome === 'sent' && <p className={styles.outcome}>{t('account_reset_sent_body')}</p>}
          </div>
          {outcome === 'failed' && <p role="alert" className={styles.outcome}>{t('account_reset_failed')}</p>}
        </form>
      </FormProvider>
    </AuthLayout>
  );
}

export default ResetLogin;

// Without this the page ships no catalog, so every `t()` renders its own key.
export async function getStaticProps({ locale }) {
  return { props: { ...(await serverSideTranslations(locale ?? 'eng', ['common'])) } };
}
