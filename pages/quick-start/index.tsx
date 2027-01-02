import ActivityChart from 'app/epics/OrganizationDashboard/ActivityChart';
import Communities from 'app/epics/OrganizationDashboard/Communities';
import Fixes from 'app/epics/OrganizationDashboard/Fixes';
import RecordTypes from 'app/epics/OrganizationDashboard/RecordTypes';
import { summarizeActivity } from 'app/epics/OrganizationDashboard/summary';
import {
  AppShell, Button, EmptyState, PageHeader, Skeleton,
} from 'app/impacto-design-system';
import { settleWithin } from 'app/modules/async/settleWithin';
import { loadOrganizationDashboard } from 'app/modules/cloud-code/organization-dashboard';
import { formatSyncTime } from 'app/modules/i18n/format';
import { retrieveCurrentUserAsyncFunction } from 'app/modules/user';
import { useRouter } from 'next/router';
import { useTranslation } from 'next-i18next';
import { serverSideTranslations } from 'next-i18next/serverSideTranslations';
import { ReactNode, useEffect, useState } from 'react';

import styles from './index.module.scss';

/** One record type's (or form's) figures. */
type Figures = {
  total: number;
  last30Days: number;
  previous30Days: number;
  lastSyncedAt: string | null;
};

/** What the server answers. null anywhere means "could not be read", not zero. */
type DashboardData = {
  organization: string;
  asOf: string;
  types: Record<string, Figures | null>;
  months: { month: string; counts: Record<string, number | null> }[];
  forms: (Figures & { formId: string; name: string })[] | null;
  communities: {
    total: number;
    top: { name: string; people: number; spellings: number }[];
  } | null;
  fixes: Record<string, number | null>;
};

function Section({ id, title, note, children }: {
  id: string; title: string; note?: string; children: ReactNode;
}) {
  return (
    <section className={styles.section} aria-labelledby={id}>
      <h2 id={id} className={styles.sectionTitle}>{title}</h2>
      {note && <p className={styles.sectionNote}>{note}</p>}
      {children}
    </section>
  );
}

/**
 * The first screen after signing in. It answers, in order: is our data
 * arriving, is it more or less than usual, what is it, where is it from, and
 * what needs fixing. Every figure covers every record type the organization
 * collects, and every row leads to the records behind it.
 */
export default function Dashboard() {
  const { t, i18n } = useTranslation('common');
  const router = useRouter();

  const [org, setOrg] = useState<string | null>(null);
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  // Bumped by Try again, which reruns the load below.
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const user = retrieveCurrentUserAsyncFunction();
    // A stored login with no Parse session can't load anything (design review
    // C7): send the person to sign in.
    if (!user) {
      router.push('/account/login');
      return;
    }
    setOrg(user.get('organization') || '');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (org === null) return undefined;
    if (!org) {
      setLoading(false);
      return undefined;
    }
    let ignore = false;
    setLoading(true);
    setLoadFailed(false);
    settleWithin(loadOrganizationDashboard())
      .then((answer: DashboardData) => {
        if (ignore) return;
        // An answer in which nothing could be read is a failed load. Shown as
        // data it would say this organization has collected nothing.
        setLoadFailed(summarizeActivity(answer.types).isUnreadable);
        setData(answer);
      })
      .catch(() => { if (!ignore) setLoadFailed(true); })
      .finally(() => { if (!ignore) setLoading(false); });
    return () => { ignore = true; };
  }, [org, attempt]);

  const loaded = data && !loading && !loadFailed
    ? { ...data, summary: summarizeActivity(data.types) }
    : null;
  const isEmpty = !!loaded && loaded.summary.total === 0 && !loaded.summary.isPartial;
  const figures = isEmpty ? null : loaded;

  const tryAgain = (
    <Button isSmall text={t('action_try_again')} onClick={() => setAttempt((n) => n + 1)} />
  );

  const compare = ({ last30Days, previous30Days }: Pick<Figures, 'last30Days' | 'previous30Days'>) => {
    const change = last30Days - previous30Days;
    if (change === 0) return t('dashboard_compare_same');
    return change > 0
      ? t('dashboard_compare_more', { count: change })
      : t('dashboard_compare_fewer', { count: -change });
  };

  return (
    <AppShell breadcrumb={[t('breadcrumb_dashboard')]}>
      <PageHeader
        title={data?.organization || org || t('breadcrumb_dashboard')}
        sub={loaded?.summary.lastSyncedAt ? t('dashboard_last_arrival', {
          when: formatSyncTime(loaded.summary.lastSyncedAt, i18n?.language, new Date(loaded.asOf)),
        }) : undefined}
        actions={figures ? (
          <>
            <Button text={t('dashboard_export')} href="/forms/form-manager" />
            <Button text={t('dashboard_review')} href="/data/data-curation" intent="primary" />
          </>
        ) : undefined}
      />

      {/* Said once the figures are in (WCAG 4.1.3). */}
      <p className="sr-only" role="status">{loaded ? t('dashboard_announce_loaded') : ''}</p>

      {loading && (
        <div className={styles.loading} data-testid="dashboard-loading">
          <Skeleton width="min(24rem, 80%)" height="2rem" />
          <Skeleton width="min(18rem, 60%)" height="1rem" />
          <Skeleton width="100%" height="14rem" />
          <Skeleton width="100%" height="16rem" />
        </div>
      )}

      {!loading && loadFailed && (
        <div className={styles.notice}>
          <p role="alert">{t('dashboard_load_failed')}</p>
          {tryAgain}
        </div>
      )}

      {!loading && org === '' && (
        <EmptyState message={t('dashboard_no_organization')} sub={t('dashboard_no_organization_sub')} />
      )}

      {isEmpty && <EmptyState message={t('dashboard_empty')} sub={t('dashboard_empty_sub')} />}

      {figures && (
        <div className={styles.body}>
          {figures.summary.isPartial && (
            <div className={styles.notice}>
              <p role="alert">{t('dashboard_partial')}</p>
              {tryAgain}
            </div>
          )}

          <div>
            <p className={styles.headline}>
              {figures.summary.last30Days === 0
                ? t('dashboard_headline_none')
                : t('dashboard_headline', { count: figures.summary.last30Days })}
            </p>
            <p className={styles.headlineSub}>
              {`${compare(figures.summary)} ${t('dashboard_total', { count: figures.summary.total })}`}
            </p>
          </div>

          <Section id="dashboard-months" title={t('dashboard_chart_title')} note={t('dashboard_chart_note')}>
            <ActivityChart months={figures.months} types={figures.types} />
          </Section>

          <Section id="dashboard-types" title={t('dashboard_types_title')}>
            <RecordTypes types={figures.types} forms={figures.forms} asOf={figures.asOf} />
          </Section>

          <div className={styles.columns}>
            <Section id="dashboard-communities" title={t('dashboard_communities_title')}>
              <Communities communities={figures.communities} />
            </Section>
            <Section id="dashboard-fixes" title={t('dashboard_fixes_title')}>
              <Fixes fixes={figures.fixes} />
            </Section>
          </div>
        </div>
      )}
    </AppShell>
  );
}

export async function getStaticProps({ locale }: { locale: string }) {
  return {
    props: {
      ...(await serverSideTranslations(locale, ['common'])),
    },
  };
}
