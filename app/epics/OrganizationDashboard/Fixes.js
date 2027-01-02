import { Link } from 'app/impacto-design-system';
import { useTranslation } from 'next-i18next';
import PropTypes from 'prop-types';

import styles from './index.module.css';
import { buildFixes } from './summary';

/** Problems someone can fix, each linking to the records that have it. */
export default function Fixes({ fixes }) {
  const { t } = useTranslation('common');
  const rows = buildFixes(fixes);

  if (!rows.length) return <p className={styles.quiet}>{t('dashboard_fixes_none')}</p>;

  return (
    <ul className={styles.list}>
      {rows.map(({ id, labelKey, count, href }) => (
        <li key={id} className={styles.listRow}>
          {count === null
            ? <span className={styles.note}>{t(`${labelKey}_unknown`)}</span>
            : <Link href={href} className={styles.link}>{t(labelKey, { count })}</Link>}
        </li>
      ))}
    </ul>
  );
}

Fixes.propTypes = {
  fixes: PropTypes.objectOf(PropTypes.number).isRequired,
};
