import { Link } from 'app/impacto-design-system';
import PropTypes from 'prop-types';

import styles from './index.module.css';

/**
 * Cell renderers for the dashboard's two tables. Defined once, out of the
 * tables, so a re-render updates the cells instead of replacing them.
 */

/** A figure, in digits that line up down the column. */
export function NumberCell({ getValue }) {
  return <span className={styles.number}>{getValue()}</span>;
}

NumberCell.propTypes = { getValue: PropTypes.func.isRequired };

/** A row's name, linking to its records when there is somewhere to open them. */
export function NameCell({ getValue, row }) {
  const { href } = row.original;
  return href ? <Link href={href} className={styles.link}>{getValue()}</Link> : getValue();
}

NameCell.propTypes = {
  getValue: PropTypes.func.isRequired,
  row: PropTypes.shape({
    original: PropTypes.shape({ href: PropTypes.string }).isRequired,
  }).isRequired,
};
