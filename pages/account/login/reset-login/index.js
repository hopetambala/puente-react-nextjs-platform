import { yupResolver } from '@hookform/resolvers';
import {
  Button,
  Card,
  FormInput,
  Page, Stack,
  Text,
} from 'app/impacto-design-system';
import { requestPasswordReset } from 'app/modules/user';
import { useTranslation } from 'next-i18next';
import { serverSideTranslations } from 'next-i18next/serverSideTranslations';
import { useState } from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import * as yup from 'yup';

import styles from './index.module.scss';

const validationSchema = yup.object().shape({
  usernameV: yup.string().required('Username or Phone Number is Required'),
});

function ResetLogin() {
  const { t } = useTranslation('common');
  // Email only. Reset by text went to Puente's SMS functions, retired in
  // October 2026 (serverless/README.md): it sent nothing while the page said
  // the message was on its way.
  const methods = useForm({
    resolver: yupResolver(validationSchema),
  });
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
    <Page>
      <div className={styles.paper}>
        <Card padding="extraLarge">
          <Stack isVertical className={styles.stack}>
            <Text text={t('account_reset_title')} element="h2" />
          </Stack>
          <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <FormProvider {...methods}>
            <Stack
              isVertical
              spacing="large"
              className={styles.stack}
            >
              <FormInput
                name="usernameV"
                label={t('account_reset_field')}
                autoComplete="username"
                required
                errorobj={errors}
              />
            </Stack>
          </FormProvider>
          <Stack isVertical spacing="medium">
            <Button
              type="submit"
              intent="primary"
              text={t('account_reset_submit_email')}
              isFullWidth
            />
            {/* In the page, not a toast: this is what to do next, so it has to
                still be there when they come back from their inbox. The empty
                region is always rendered so the text is announced. It reads the
                same for every account, as the server's answer does. */}
            <div role="status" className={styles.outcome}>
              {outcome === 'sent' && <Text text={t('account_reset_sent_body')} />}
            </div>
            {outcome === 'failed' && (
              <div role="alert" className={styles.outcome}><Text text={t('account_reset_failed')} /></div>
            )}
          </Stack>
          </form>
        </Card>
      </div>
    </Page>
  );
}

export default ResetLogin;

// Without this the page ships no catalog, so every `t()` under it — the shell's
// navigation included — renders its own key instead of a word.
export async function getStaticProps({ locale }) {
  return { props: { ...(await serverSideTranslations(locale ?? 'eng', ['common'])) } };
}
