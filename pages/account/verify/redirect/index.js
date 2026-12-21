import { Card, Page, Text } from 'app/impacto-design-system';
import { verifyAccountWithToken } from 'app/modules/user';
import { useRouter } from 'next/router';
import { useTranslation } from 'next-i18next';
import { serverSideTranslations } from 'next-i18next/serverSideTranslations';
import { useEffect, useState } from 'react';

function Verify() {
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
    <Page>
      <Card padding="extraLarge">
        {hasFailed
          ? <div role="alert"><Text text={t('account_verify_failed')} /></div>
          : <Text text={t('account_hold_on')} element="h1" />}
      </Card>
    </Page>
  );
}

export default Verify;

// Without this the page ships no catalog, so every `t()` under it — the shell's
// navigation included — renders its own key instead of a word.
export async function getStaticProps({ locale }) {
  return { props: { ...(await serverSideTranslations(locale ?? 'eng', ['common'])) } };
}
