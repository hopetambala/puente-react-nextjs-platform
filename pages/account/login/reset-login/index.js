import { yupResolver } from '@hookform/resolvers';
import { AuthLayout, Button, FormInput } from 'app/impacto-design-system';
import { toast } from 'app/impacto-design-system/toast/notify';
import { sendMessage } from 'app/modules/cloud-code';
import { queryUser, retrieveSignOutFunction } from 'app/modules/user';
import { authErrorKey } from 'app/modules/user/authErrors';
import { useTranslation } from 'next-i18next';
import { serverSideTranslations } from 'next-i18next/serverSideTranslations';
import { useMemo } from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import * as yup from 'yup';

import styles from './index.module.scss';

// Resets go by email only. Text message was offered too, though register
// already said SMS isn't supported; it was removed (Hope, 2026-12-10).
const CHANNEL = 'email';

const buildSchema = (t) => yup.object().shape({
  usernameV: yup.string().required(t('login_error_username_required')),
});

/**
 * /account/login/reset-login: "I can't sign in." The person names their
 * account (email or phone number) and the reset is emailed to it.
 */
function ResetLogin() {
  const { t } = useTranslation('common');
  const schema = useMemo(() => buildSchema(t), [t]);
  const methods = useForm({ resolver: yupResolver(schema) });
  const { handleSubmit, errors } = methods;

  const onSubmit = ({ usernameV }) => queryUser(usernameV)
    .then((user) => sendMessage(user, CHANNEL))
    .then(() => toast({ text: t('account_reset_sent') }))
    .catch(async (e) => {
      await retrieveSignOutFunction();
      // What the person can act on, in their language, not Parse's English.
      toast({ text: t(authErrorKey(e)), isError: true });
    });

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
