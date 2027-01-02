import { Button, Table } from 'app/impacto-design-system';
import { formatSyncDay } from 'app/modules/i18n/format';
import { useTranslation } from 'next-i18next';
import PropTypes from 'prop-types';
import { useState } from 'react';

import { NameCell, NumberCell } from './cells';
import styles from './index.module.css';
import { buildRecordRows } from './summary';

// A long-running partner has dozens of forms, most of them finished with. The
// record types always show; forms past this wait behind a button.
const FORMS_SHOWN = 5;

/** Every record type and form the organization collects, busiest now first. */
export default function RecordTypes({ types, forms, asOf }) {
  const { t, i18n } = useTranslation('common');
  const [isExpanded, setIsExpanded] = useState(false);

  const rows = buildRecordRows({ types, forms });
  const formRows = rows.filter((row) => row.isForm);
  const held = new Set(formRows.slice(FORMS_SHOWN).map((row) => row.id));
  const visible = isExpanded ? rows : rows.filter((row) => !held.has(row.id));

  const label = (row) => (row.isForm
    ? t('dashboard_form_row', { name: row.name || t('data_curation_source_untitled_form') })
    : t(row.labelKey));
  const number = (value) => (value === null
    ? t('dashboard_unreadable')
    : t('number_value', { value }));

  const columns = [
    { id: 'type', header: t('dashboard_col_type'), accessorFn: label, cell: NameCell },
    { id: 'last30', header: t('dashboard_col_last30'), accessorFn: (row) => number(row.last30Days), cell: NumberCell },
    { id: 'total', header: t('dashboard_col_total'), accessorFn: (row) => number(row.total), cell: NumberCell },
    {
      id: 'last',
      header: t('dashboard_col_last'),
      accessorFn: (row) => formatSyncDay(row.lastSyncedAt, i18n?.language, new Date(asOf)),
    },
  ];

  return (
    <>
      <Table caption={t('dashboard_types_caption')} columns={columns} data={visible} />
      {held.size > 0 && (
        <div className={styles.more}>
          <Button
            isSmall
            text={isExpanded ? t('dashboard_fewer_forms') : t('dashboard_more_forms', { count: held.size })}
            onClick={() => setIsExpanded((current) => !current)}
          />
        </div>
      )}
    </>
  );
}

RecordTypes.propTypes = {
  asOf: PropTypes.string.isRequired,
  forms: PropTypes.arrayOf(PropTypes.shape({ formId: PropTypes.string.isRequired })),
  types: PropTypes.objectOf(PropTypes.shape({})).isRequired,
};

RecordTypes.defaultProps = { forms: null };
