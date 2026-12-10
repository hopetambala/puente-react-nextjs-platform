import Billing from 'app/epics/Billing/Billing';
import { loadBilling } from 'app/epics/Billing/loadBilling';
import RateCardPanel from 'app/epics/Billing/RateCardPanel';
import { AppShell, PageHeader } from 'app/impacto-design-system';
import {
  getRateCard, listInvoices, myOrganizationAccess, setOrganizationBilling, updateRateCard,
} from 'app/modules/cloud-code';
import { useRouter } from 'next/router';
import { useTranslation } from 'next-i18next';
import { serverSideTranslations } from 'next-i18next/serverSideTranslations';
import { Parse } from 'parse';
import { useEffect, useState } from 'react';

/**
 * Billing — Puente staff only.
 *
 * Phase 2 of the billing scope ships staff-only by design. The partner-facing
 * half (an organization seeing its own invoices) waits for the ACL work,
 * because before that a client-side role check would let one partner read
 * another's invoices. That is sequencing, not a scope cut.
 *
 * This guard is UX. `myOrganizationAccess` fails closed and never throws — a
 * rejected promise in a route guard blanks the page.
 */
export default function BillingPage() {
  const { t } = useTranslation('common');
  const router = useRouter();
  const [isStaff, setIsStaff] = useState(null);
  const [data, setData] = useState(null);
  const [card, setCard] = useState(null);
  const [cardLoading, setCardLoading] = useState(true);

  useEffect(() => {
    let ignore = false;
    async function check() {
      const access = await myOrganizationAccess().catch(() => null);
      if (ignore) return;
      const staff = Boolean(access && access.isStaff);
      setIsStaff(staff);
      if (!staff) router.push('/');
      else {
        setData(await loadBilling({ Parse, listInvoices }));
        // A failed read leaves the card null, which the panel says it could
        // not read. It was uncaught: the rejection escaped the effect.
        setCard(await getRateCard().catch(() => null));
        setCardLoading(false);
      }
    }
    check();
    return () => { ignore = true; };
  }, [router]);

  // Checking access, or redirecting someone who isn't staff: say so rather
  // than render nothing (design review X13).
  if (!isStaff) {
    return (
      <AppShell breadcrumb={[t('billing_title')]}>
        <p role="status">{t('billing_checking_access')}</p>
      </AppShell>
    );
  }

  return (
    // `breadcrumb` is REQUIRED, and TopBar maps over it - passing `title`
    // instead crashed the whole page with "Cannot read properties of undefined
    // (reading 'map')". The component tests mocked the design system away, so
    // they never touched the shell; only driving the real page found it.
    <AppShell breadcrumb={[t('billing_title')]}>
      <PageHeader title={t('billing_title')} />
      {data ? (
        <>
          <Billing
            organizations={data.organizations}
            invoices={data.invoices}
            // Stripe is not configured until Phase 0 runs, and the create
            // control says so rather than erroring when pressed.
            stripeConfigured={false}
            onSaveOrg={async (next) => {
              await setOrganizationBilling(next);
              setData(await loadBilling({ Parse, listInvoices }));
            }}
          />
          <RateCardPanel
            card={card}
            loading={cardLoading}
            onSave={async (next) => {
              await updateRateCard(next);
              setCard(await getRateCard());
            }}
          />
        </>
      ) : (
        <p role="status">{t('billing_loading')}</p>
      )}
    </AppShell>
  );
}

export async function getStaticProps({ locale }) {
  return { props: { ...await serverSideTranslations(locale, ['common']) } };
}
