import Link from 'next/link';
import PropTypes from 'prop-types';

import packageJson from '../package.json';
import styles from './index.module.scss';

// Puente's docs site (EN/ES), published from puente-dr.github.io.
const DOCS_URL = 'https://puente-dr.github.io/docs/';

const CHART_BARS = [40, 65, 30, 80, 55, 90, 45, 70, 35, 60];

const PILLAR_MANAGE_FEATURES = ['Form Creator', 'Form Manager', 'Form Marketplace', 'Consent & GDPR'];
const PILLAR_COLLECT_FEATURES = ['Works without internet', 'Household locations', 'Extra forms for each visit', 'GDPR consent'];
const PILLAR_CURATE_FEATURES = ['Find and merge duplicates', 'See what is missing', 'Check community names', 'Edit records and export to CSV'];

const MODULES = [
  { platform: 'Puente Manage · Web', mobile: false, title: 'Form Creator', desc: 'Add questions to a form: text, numbers, choices and locations. Then publish it to Puente Collect.', link: '/forms/form-creator', linkLabel: 'Open Form Creator →' },
  { platform: 'Puente Manage · Web', mobile: false, title: 'Form Manager', desc: 'See the records that came back for each form, as cards or a table. Export them to CSV.', link: '/forms/form-manager', linkLabel: 'Open Form Manager →' },
  { platform: 'Puente Manage · Web', mobile: false, title: 'Marketplace', desc: 'Copy forms that other organizations have shared, such as medical evaluation, vitals and environmental health.', link: '/forms/form-marketplace', linkLabel: 'Browse marketplace →' },
  { platform: 'Puente Collect · Mobile', mobile: true, title: 'Data Collection', desc: 'Register a household and fill in its forms. Records stay on the phone until they are sent.', link: '#collect', linkLabel: 'Get the app →' },
  { platform: 'Puente Collect · Mobile', mobile: true, title: 'Find Records', desc: 'Look up a household you have already visited, and edit its record.', link: `${DOCS_URL}collect/find-records/`, linkLabel: 'See how it works →' },
  { platform: 'Puente Manage · Web', mobile: false, title: 'Data Curation', desc: 'Find duplicates, see what is missing and fix records before anyone uses the data.', link: '/data/data-curation', linkLabel: 'Open Data Curation →' },
];

const COMPANION_FEATURES = [
  { icon: '⌁', title: 'Offline by default', desc: 'Forms and records are saved on the phone. Send them when there is signal.' },
  { icon: '⏚', title: 'Your own forms', desc: 'Publish a form in Puente Manage, and it appears on your team\'s phones.' },
  { icon: '◉', title: 'Locations', desc: 'Save where a household is, and link it to its records.' },
  { icon: '⛨', title: 'Consent on record', desc: 'Ask for GDPR consent at each household, and keep the answer with the record.' },
];

const USE_CASES = [
  { tag: 'Health', title: 'Community medical clinics', desc: 'Vitals, medical evaluations and follow-up visits, recorded at the clinic.', colorClass: 'useCaseBlue' },
  { tag: 'Environment', title: 'Water & sanitation surveys', desc: 'Where each household gets its water, how it is treated, and what sanitation it has.', colorClass: 'useCaseYellow' },
  { tag: 'Disaster response', title: 'Rapid needs assessment', desc: 'Record damage and needs after a hurricane, even without signal.', colorClass: 'useCaseGreen' },
  { tag: 'Custom', title: 'Your program', desc: 'Build a form for what you need to know, publish it to phones, and review what comes back.', colorClass: null },
];

export async function getStaticProps() {
  // Read at build time so the hero's version line follows package.json
  // instead of a number someone has to remember to edit. Used only here, so
  // Next strips the import from the client bundle.
  return { props: { appVersion: packageJson.version } };
}

export default function Homepage({ appVersion }) {
  return (
    <div className={styles.page}>
      {/* The first stop: this page has no app shell, so it carries its own
          skip link and <main> (WCAG 2.4.1). */}
      <a href="#main" className={styles.skipLink}>Skip to content</a>
      {/* ── top nav ── */}
      <header>
      <nav className={styles.nav} aria-label="Puente">
        <Link href="/" passHref>
          <a className={styles.navBrand}>
            <div className={styles.navBrandMark}>P</div>
            <span className={styles.navBrandName}>Puente</span>
          </a>
        </Link>
        <div className={styles.navLinks}>
          <Link href="/account/login" passHref>
            <a className={styles.navLink}>Sign in →</a>
          </Link>
          <a href="https://apps.apple.com/us/app/puente-collect/id1362371696" target="_blank" rel="noreferrer" className={styles.navLink}>Download Puente Collect</a>
        </div>
      </nav>
      </header>

      <main id="main">
      {/* ── hero ── */}
      <section className={styles.hero}>
        <div className={styles.container}>
          <div className={styles.heroGrid}>
            <div>
              <span className={styles.eyebrow}>Puente Manage</span>
              <h1 className={styles.heroHeadline}>
                Build forms, review records, and{' '}
                <em>see what came back from the field.</em>
              </h1>
              <p className={styles.heroSub}>
                Puente is the bridge between data and development. We train residents to collect
                data about their own communities, then use it to plan, fund and track{' '}
                <span className={styles.heroHighlight}>the projects that matter most to them</span>.
              </p>
              <div className={styles.heroCta}>
                <Link href="/account/login" passHref>
                  <a className={`${styles.btn} ${styles.btnPrimary}`}>Open Puente Manage →</a>
                </Link>
                <a href="https://apps.apple.com/us/app/puente-collect/id1362371696" target="_blank" rel="noreferrer" className={`${styles.btn} ${styles.btnGhost}`}>Download Puente Collect</a>
              </div>
              <div className={styles.heroMeta}>
                <span className={styles.heroMetaItem}>Service operational</span>
                {appVersion && <span className={styles.heroMetaMono}>{`v${appVersion}`}</span>}
              </div>
            </div>

            {/* Decorative mock screens: their figures are illustration, not data,
                so screen readers skip them. */}
            <div className={styles.heroIllustration} aria-hidden="true">
              <div className={styles.heroIllustrationInner}>
                {/* dashboard window mock */}
                <div className={styles.previewWindow}>
                  <div className={styles.previewChrome}>
                    <div className={styles.previewChromeDot} />
                    <div className={styles.previewChromeDot} />
                    <div className={styles.previewChromeDot} />
                  </div>
                  <div className={styles.previewTitle}>Puente Manage · Data Curation</div>
                  <div className={styles.previewH3}>Environmental health · record review</div>
                  <div className={styles.previewStats}>
                    {[['1,284', 'Records'], ['62%', 'Treated water'], ['14', 'Communities']].map(([num, label]) => (
                      <div key={label} className={styles.previewStat}>
                        <div className={styles.previewStatNum}>{num}</div>
                        <div className={styles.previewStatLabel}>{label}</div>
                      </div>
                    ))}
                  </div>
                  <div className={styles.previewChart}>
                    {CHART_BARS.map((h, i) => (
                      <div
                        key={i} // eslint-disable-line react/no-array-index-key
                        className={i === CHART_BARS.length - 1 ? styles.previewBarLast : styles.previewBar}
                        style={{ height: `${h}%` }}
                      />
                    ))}
                  </div>
                </div>

                {/* phone mock */}
                <div className={styles.previewPhone}>
                  <div className={styles.phoneScreen}>
                    <div className={styles.phoneTitle}>Home</div>
                    <div className={styles.phoneWelcome}>Welcome, Yolanda</div>
                    <div className={styles.phoneCard}>
                      <div className={styles.phoneCardHead}>
                        <span>Recent activity</span>
                        <span>⟲</span>
                      </div>
                      <div className={styles.phoneCardCount}>42</div>
                      <div className={styles.phoneTrend}>↑ +18%</div>
                    </div>
                    <div className={styles.phoneGrid}>
                      {[['My surveys', '18'], ['Org surveys', '218']].map(([label, count]) => (
                        <div key={label} className={styles.phoneCard}>
                          <div className={styles.phoneCardHead}><span>{label}</span></div>
                          <div className={styles.phoneCardCount} style={{ fontSize: 13 }}>{count}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── how it works ── */}
      <section className={styles.how}>
        <div className={styles.container}>
          <div className={styles.howHead}>
            <span className={styles.eyebrow}>How Puente works</span>
            <h2 className={styles.sectionTitle}>
              One workflow, <em>three people.</em>
            </h2>
            <p className={styles.sectionSub}>
              One builds the form, one visits households, and one reviews the records.
            </p>
          </div>

          <div className={styles.pillars}>
            <div className={styles.pillar}>
              <div className={styles.pillarNum}>01 / Build</div>
              <div className={styles.pillarIcon}>M</div>
              <div className={styles.pillarTitle}>The organization lead</div>
              <div className={styles.pillarPlatform}>Works in Puente Manage · Web</div>
              <p className={styles.pillarBody}>
                Builds the form, publishes it to phones, and sees records as they arrive.
              </p>
              <ul className={styles.pillarFeatures}>
                {PILLAR_MANAGE_FEATURES.map((f) => <li key={f} className={styles.pillarFeature}>{f}</li>)}
              </ul>
            </div>

            <div className={styles.pillar}>
              <div className={styles.pillarNum}>02 / Survey</div>
              <div className={`${styles.pillarIcon} ${styles.pillarIconCollect}`}>C</div>
              <div className={styles.pillarTitle}>The community health worker</div>
              {/* Yellow text failed contrast (and the brand keeps yellow for
                  fields, never text): the platform label reads like the others. */}
              <div className={styles.pillarPlatform}>Works in Puente Collect · iOS & Android</div>
              <p className={styles.pillarBody}>
                Community health workers (CHWs) go house to house and fill in the form on a phone,
                even without signal. Once they are back online, they tap Retry to send their records.
              </p>
              <ul className={styles.pillarFeatures}>
                {PILLAR_COLLECT_FEATURES.map((f) => <li key={f} className={styles.pillarFeature}>{f}</li>)}
              </ul>
            </div>

            <div className={styles.pillar}>
              <div className={styles.pillarNum}>03 / Review</div>
              <div className={`${styles.pillarIcon} ${styles.pillarIconAnalyze}`}>D</div>
              <div className={styles.pillarTitle}>The data manager</div>
              <div className={styles.pillarPlatform}>Back in Puente Manage · Web</div>
              <p className={styles.pillarBody}>
                Merges duplicates, fills gaps and corrects community names, then exports the
                records for the people who will use them.
              </p>
              <ul className={styles.pillarFeatures}>
                {PILLAR_CURATE_FEATURES.map((f) => <li key={f} className={styles.pillarFeature}>{f}</li>)}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* ── modules grid ── */}
      <section className={styles.modules}>
        <div className={styles.container}>
          <div className={styles.modulesHead}>
            <h2>One set of tools <em>for the whole team.</em></h2>
            <p>
              Use Puente Manage at a desk in San Juan, and Puente Collect house to house
              outside Las Matas.
            </p>
          </div>
          <div className={styles.modulesGrid}>
            {MODULES.map((m) => (
              <div key={m.title} className={styles.module}>
                <div className={m.mobile ? `${styles.modulePlatform} ${styles.modulePlatformMobile}` : styles.modulePlatform}>
                  {m.platform}
                </div>
                <h3 className={styles.moduleTitle}>{m.title}</h3>
                <p className={styles.moduleDesc}>{m.desc}</p>
                {m.link && <a href={m.link} className={styles.moduleLink}>{m.linkLabel}</a>}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── companion ── */}
      <section id="collect" className={styles.companion}>
        <div className={styles.container}>
          <div className={styles.companionGrid}>
            <div>
              <span className={styles.eyebrow}>Puente Collect · iOS & Android</span>
              <h2 className={styles.companionTitle}>
                Survey households <em>without internet.</em>
              </h2>
              <p className={styles.companionSub}>
                Puente Collect is our phone app for community health workers. Use it in English,
                Spanish or Kreyòl.
              </p>
              <div className={styles.companionFeatures}>
                {COMPANION_FEATURES.map((f) => (
                  <div key={f.title} className={styles.companionFeature}>
                    <div className={styles.companionFeatureIcon} aria-hidden="true">{f.icon}</div>
                    <div className={styles.companionFeatureText}>
                      <span className={styles.companionFeatureTitle}>{f.title}</span>
                      <span className={styles.companionFeatureDesc}>{f.desc}</span>
                    </div>
                  </div>
                ))}
              </div>
              <div className={styles.storeButtons}>
                <a
                  href="https://apps.apple.com/us/app/puente-collect/id1362371696"
                  target="_blank"
                  rel="noreferrer"
                  className={`${styles.btn} ${styles.btnGhost}`}
                >
                  App Store
                </a>
                <a
                  href="https://play.google.com/store/apps/details?id=puente.collect&hl=en_US"
                  target="_blank"
                  rel="noreferrer"
                  className={`${styles.btn} ${styles.btnGhost}`}
                >
                  Google Play
                </a>
              </div>
            </div>

            <div className="cl-dlite-flex cl-dlite-justify-center" aria-hidden="true">
              <div className={styles.phoneLarge}>
                <div className={styles.phoneLargeTitle}>Home</div>
                <div className={styles.phoneLargeWelcome}>Welcome back, Yolanda</div>
                <div className={styles.phoneLargeCard}>
                  <div className={styles.phoneLargeCardHead}>
                    <span>Recent activity</span><span>⟲</span>
                  </div>
                  <div className={styles.phoneLargeCardCount}>42</div>
                  <div className={styles.phoneLargeTrend}>↑ +18%</div>
                </div>
                <div className={styles.phoneLargeGrid}>
                  {[['My surveys', '18', '↑ +12%'], ['Org surveys', '218', '↑ +34%'], ['My vitals', '12', '↓ −4%'], ['Org vitals', '86', '↑ +8%']].map(([label, count, trend]) => (
                    <div key={label} className={styles.phoneLargeCard}>
                      <div className={styles.phoneLargeCardHead}><span>{label}</span></div>
                      <div className={styles.phoneLargeCardCount} style={{ fontSize: 18 }}>{count}</div>
                      <div className={styles.phoneLargeTrend}>{trend}</div>
                    </div>
                  ))}
                </div>
                <div className={styles.phoneLargeTabbar}>
                  {[['⌂', 'Home', true], ['⊟', 'Collect', false], ['⌕', 'Find', false], ['◉', 'Assets', false], ['◌', 'More', false]].map(([icon, label, active]) => (
                    <div key={label} className={active ? `${styles.phoneLargeTab} ${styles.phoneLargeTabActive}` : styles.phoneLargeTab}>
                      <span className={styles.phoneLargeTabIcon}>{icon}</span>
                      <span>{label}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── use cases ── */}
      <section className={styles.useCases}>
        <div className={styles.container}>
          <div className={styles.useCasesHead}>
            <span className={styles.eyebrow}>Built for</span>
            <h2 className={styles.sectionTitle}>
              Health, water <em>and disaster response.</em>
            </h2>
          </div>
          <div className={styles.useCasesGrid}>
            {USE_CASES.map((uc) => (
              <div
                key={uc.title}
                className={`${styles.useCase} ${uc.colorClass ? styles[uc.colorClass] : ''}`}
              >
                <div className={styles.useCaseTag}>{uc.tag}</div>
                <div>
                  <h3 className={styles.useCaseTitle}>{uc.title}</h3>
                  <p className={styles.useCaseDesc}>{uc.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── cta band ── */}
      <section className={styles.ctaBand}>
        <div className={styles.container}>
          <h2 className={styles.ctaTitle}>Ready to <em>build a form?</em></h2>
          <p className={styles.ctaSub}>
            Sign in to Puente Manage, build your form, and publish it to your team&apos;s phones.
          </p>
          <div className={styles.ctaButtons}>
            <Link href="/account/login" passHref>
              <a className={`${styles.btn} ${styles.btnPrimary}`}>Sign in to Puente Manage</a>
            </Link>
            <a href={DOCS_URL} className={`${styles.btn} ${styles.btnGhost} ${styles.ctaBtnGhost}`}>
              Read the docs
            </a>
          </div>
        </div>
      </section>

      </main>

      {/* ── footer ── */}
      <footer className={styles.footer}>
        <div className={styles.container}>
          <div className={styles.footerGrid}>
            <div className={styles.footerBrand}>
              <div className={styles.footerBrandRow}>
                <div className={styles.footerBrandMark}>P</div>
                Puente
              </div>
              <p className={styles.footerTagline}>
                Puente Desarrollo Internacional is a 501(c)(3) nonprofit. This software is
                source-available under the BSL 1.1 license.
              </p>
            </div>
            <div>
              <h2 className={styles.footerColTitle}>Product</h2>
              <ul className={styles.footerLinks}>
                {[
                  { label: 'Puente Collect', href: 'https://apps.apple.com/us/app/puente-collect/id1362371696' },
                  { label: 'dlite tokens', href: 'https://github.com/hopetambala/style-dictionary-dlite' },
                ].map((link) => (
                  <li key={link.label}>
                    <a
                      href={link.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={styles.footerLink}
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h2 className={styles.footerColTitle}>Resources</h2>
              <ul className={styles.footerLinks}>
                {[
                  { label: 'Documentation', href: DOCS_URL },
                  { label: 'Changelog', href: 'https://github.com/hopetambala/puente-react-nextjs-platform/blob/master/CHANGELOG.md' },
                  { label: 'Contributing', href: 'https://github.com/hopetambala/puente-react-nextjs-platform/blob/master/CONTRIBUTING.md' },
                ].map((link) => (
                  <li key={link.label}>
                    <a
                      href={link.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={styles.footerLink}
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h2 className={styles.footerColTitle}>Organization</h2>
              <ul className={styles.footerLinks}>
                {[
                  { label: 'puente-dr.org', href: 'https://www.puente-dr.org/', external: true },
                  { label: 'GitHub', href: 'https://github.com/hopetambala/puente-react-nextjs-platform', external: true },
                  { label: 'Contact', href: 'mailto:info@puente-dr.org', external: false },
                ].map((link) => (
                  <li key={link.label}>
                    {link.external !== false ? (
                      <a
                        href={link.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={styles.footerLink}
                      >
                        {link.label}
                      </a>
                    ) : (
                      <a href={link.href} className={styles.footerLink}>
                        {link.label}
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <div className={styles.footerBottom}>© 2026 Puente · BSL 1.1 License</div>
        </div>
      </footer>
    </div>
  );
}

Homepage.defaultProps = {
  appVersion: null,
};

Homepage.propTypes = {
  appVersion: PropTypes.string,
};
