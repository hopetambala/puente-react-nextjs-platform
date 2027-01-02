import { Link } from 'app/impacto-design-system';
import { useTranslation } from 'next-i18next';
import PropTypes from 'prop-types';

import styles from './index.module.css';

/** The communities with the most people, and how many ways each name is typed. */
export default function Communities({ communities }) {
  const { t } = useTranslation('common');

  if (!communities) return <p className={styles.quiet}>{t('dashboard_communities_failed')}</p>;
  if (!communities.top.length) return <p className={styles.quiet}>{t('dashboard_communities_empty')}</p>;

  const rest = communities.total - communities.top.length;
  return (
    <>
      <ul className={styles.list}>
        {communities.top.map(({ name, people, spellings }) => (
          <li key={name} className={styles.listRow}>
            <span className={styles.listName}>
              {name}
              {spellings > 1 && (
                <span className={styles.note}>{t('dashboard_spellings', { count: spellings })}</span>
              )}
            </span>
            <span className={styles.listFigure}>{t('dashboard_people', { count: people })}</span>
          </li>
        ))}
      </ul>
      <p className={styles.listFooter}>
        {rest > 0 && <span>{t('dashboard_more_communities', { count: rest })}</span>}
        <Link href="/data/data-curation?view=community-audit" className={styles.link}>
          {t('dashboard_check_communities')}
        </Link>
      </p>
    </>
  );
}

Communities.propTypes = {
  communities: PropTypes.shape({
    total: PropTypes.number.isRequired,
    top: PropTypes.arrayOf(PropTypes.shape({
      name: PropTypes.string.isRequired,
      people: PropTypes.number.isRequired,
      spellings: PropTypes.number.isRequired,
    })).isRequired,
  }),
};

Communities.defaultProps = { communities: null };
