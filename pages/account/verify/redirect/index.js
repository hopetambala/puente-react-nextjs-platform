import { AuthLayout, Spinner } from 'app/impacto-design-system';
import { verifyAccountWithToken } from 'app/modules/user';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useTranslation } from 'next-i18next';
import { serverSideTranslations } from 'next-i18next/serverSideTranslations';
import { useEffect, useState } from 'react';

import styles from '../index.module.scss';

/**
 * /account/verify/redirect?objectId=…: the link in the sign-up email. Verifies
 * the account, then moves on to /account/verify. A link that didn't work is
 * said, in the reader's language, instead of leaving "Hold On" up forever.
 */
function VerifyRedirect() {
  const { t } = useTranslation('common');
  const router = useRouter();
  // The sign-up email puts a one-time token in this field, not an account id.
  const { objectId: token } = router.query;
  const [hasFailed, setHasFailed] = useState(false);

  useEffect(() => {
    // Static page: the query string arrives after the first render.
    if (!router.isReady) return;
    if (!token) {
      router.push('/account/login');
      return;
    }
    verifyAccountWithToken(token)
      .then(() => router.push(`/account/verify?objectId=${encodeURIComponent(token)}`))
      .catch(() => setHasFailed(true));
  }, [router.isReady, token]);

  return (
    <AuthLayout title={t('account_hold_on')}>
      <h1 className={styles.heading}>{t('account_hold_on')}</h1>
      {hasFailed ? (
        <>
          <p role="alert" className={styles.body}>{t('account_verify_failed')}</p>
          <Link href="/account/login" passHref>
            <a className={styles.link}>{t('account_back_to_sign_in')}</a>
          </Link>
        </>
      ) : <Spinner />}
    </AuthLayout>
  );
}

export default VerifyRedirect;

// Without this the page ships no catalog, so every `t()` renders its own key.
export async function getStaticProps({ locale }) {
  return { props: { ...(await serverSideTranslations(locale ?? 'eng', ['common'])) } };
}
