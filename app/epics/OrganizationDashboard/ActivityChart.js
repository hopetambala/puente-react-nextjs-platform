import { Table } from 'app/impacto-design-system';
import { formatMonth } from 'app/modules/i18n/format';
import classNames from 'classnames';
import { useTranslation } from 'next-i18next';
import PropTypes from 'prop-types';
import { useEffect, useMemo, useState } from 'react';

import { NumberCell } from './cells';
import styles from './index.module.css';
import { chartScale, monthTotals, typesWithRecords } from './summary';

// Keeps the tooltip inside the plot at either end.
const tooltipShift = (index, count) => {
  if (index < count / 3) return '0';
  return index >= (count * 2) / 3 ? '-100%' : '-50%';
};

/**
 * Records per month, for the last twelve.
 *
 * The bars are for the eye and hidden from assistive technology; pointing at
 * one breaks that month down by record type. "Show the numbers" opens the same
 * breakdown as a table, which is how a keyboard, a screen reader or a phone
 * reaches it.
 */
export default function ActivityChart({ months, types }) {
  const { t, i18n } = useTranslation('common');
  const [active, setActive] = useState(null);

  const totals = useMemo(() => monthTotals(months), [months]);
  const shown = useMemo(() => typesWithRecords(types), [types]);
  const { max, ticks } = chartScale(Math.max(...totals.map(({ total }) => total)));
  const number = (value) => t('number_value', { value });

  useEffect(() => {
    if (active === null) return undefined;
    const close = (event) => { if (event.key === 'Escape') setActive(null); };
    document.addEventListener('keydown', close);
    return () => document.removeEventListener('keydown', close);
  }, [active]);

  if (!totals.some(({ total }) => total > 0)) {
    return <p className={styles.quiet}>{t('dashboard_chart_empty')}</p>;
  }

  const last = totals.length - 1;
  // The month we are in is still filling up. Unlabelled, it reads as a collapse.
  const monthName = (index) => {
    const name = formatMonth(totals[index].month, i18n?.language, { isLong: true });
    return index === last ? t('dashboard_month_so_far', { month: name }) : name;
  };

  const columns = [
    { id: 'month', header: t('dashboard_month'), accessorFn: (row) => monthName(row.index) },
    {
      id: 'total',
      header: t('dashboard_month_total'),
      accessorFn: (row) => number(row.total),
      cell: NumberCell,
    },
    ...shown.map(({ className, labelKey }) => ({
      id: className,
      header: t(labelKey),
      accessorFn: (row) => number(row.counts[className]),
      cell: NumberCell,
    })),
  ];
  const newestFirst = totals.map((row, index) => ({ ...row, index })).reverse();

  return (
    <>
      <div className={styles.chart} aria-hidden="true">
        <div className={styles.axis}>
          {ticks.map((tick) => (
            <span key={tick} className={styles.tick} style={{ insetBlockEnd: `${(tick / max) * 100}%` }}>
              {number(tick)}
            </span>
          ))}
        </div>
        <div className={styles.plot}>
          {ticks.map((tick) => (
            <span key={tick} className={styles.gridline} style={{ insetBlockEnd: `${(tick / max) * 100}%` }} />
          ))}
          {totals.map(({ month, total }, index) => (
            <div
              key={month}
              className={classNames(styles.column, { [styles.columnActive]: active === index })}
              data-testid={`chart-month-${month}`}
              onPointerEnter={() => setActive(index)}
              // A lifted finger also "leaves". Keep what the tap opened.
              onPointerLeave={(event) => { if (event.pointerType !== 'touch') setActive(null); }}
            >
              <span
                className={classNames(styles.bar, { [styles.barSoFar]: index === last })}
                style={{ blockSize: `${(total / max) * 100}%` }}
              />
            </div>
          ))}
          {active !== null && (
            <div
              className={styles.tooltip}
              data-testid="chart-tooltip"
              style={{
                insetInlineStart: `${((active + 0.5) / totals.length) * 100}%`,
                transform: `translateX(${tooltipShift(active, totals.length)})`,
              }}
            >
              <span className={styles.tooltipMonth}>{monthName(active)}</span>
              <span className={styles.tooltipRow}>
                <strong>{t('dashboard_month_total')}</strong>
                <strong className={styles.number}>{number(totals[active].total)}</strong>
              </span>
              {shown.filter(({ className }) => totals[active].counts[className] > 0).map(({ className, labelKey }) => (
                <span key={className} className={styles.tooltipRow}>
                  <span>{t(labelKey)}</span>
                  <span className={styles.number}>{number(totals[active].counts[className])}</span>
                </span>
              ))}
            </div>
          )}
        </div>
        <div className={styles.months}>
          {totals.map(({ month }) => (
            <span key={month} className={styles.monthLabel}>
              {formatMonth(month, i18n?.language)}
              {month.endsWith('-01') && <span className={styles.year}>{month.slice(0, 4)}</span>}
            </span>
          ))}
        </div>
      </div>
      <details className={styles.numbers}>
        <summary>{t('dashboard_chart_table')}</summary>
        <Table caption={t('dashboard_chart_caption')} columns={columns} data={newestFirst} />
      </details>
    </>
  );
}

ActivityChart.propTypes = {
  months: PropTypes.arrayOf(PropTypes.shape({
    month: PropTypes.string.isRequired,
    counts: PropTypes.objectOf(PropTypes.number).isRequired,
  })).isRequired,
  types: PropTypes.objectOf(PropTypes.shape({})).isRequired,
};
