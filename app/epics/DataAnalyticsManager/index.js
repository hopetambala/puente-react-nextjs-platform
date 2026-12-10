import {
  Button, EmptyState, Stack, Table,
} from 'app/impacto-design-system';
import { settleWithin } from 'app/modules/async/settleWithin';
import { fact } from 'app/modules/django-etl';
import { useTranslation } from 'next-i18next';
import { useEffect, useState } from 'react';

const columns = [
  {
    accessorKey: 'surveying_organization',
    cell: (info) => info.getValue(),
    header: function OrganizationHeader() {
      const { t } = useTranslation('common');
      return <span>{t('analytics_organization')}</span>;
    },
    meta: { labelKey: 'analytics_organization' },
  },
  {
    accessorFn: (row) => row.question_answer,
    id: 'question_answer',
    cell: (info) => info.getValue(),
    header: function QuestionAnswerHeader() {
      // A component of its own, so it reads the catalog itself rather than
      // closing over a `t` from a scope that is not a React render.
      const { t } = useTranslation('common');
      return <span>{t('analytics_answer_to_question')}</span>;
    },
    meta: { labelKey: 'analytics_answer_to_question' },
  },
];
const DataAnalyticsManager = () => {
  const { t } = useTranslation('common');
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  // A failed read used to reach only console.error, and the table sat there
  // as a header row (design review X13).
  const [failed, setFailed] = useState(false);

  const read = async () => {
    const serverData = await settleWithin(fact.list_filter_sort({
      parameters: {
        sort_by: 'created_at',
        order: 'desc',
        filter_criteria: {
          question_answer: '{Water}',
        },
      },
    }));

    // snake_case because these are the Django ETL service's own field names,
    // read straight off its response. Renaming them to satisfy the linter would
    // break the read — the contract belongs to the Python service, not to us.
    /* eslint-disable camelcase */
    const prunedData = serverData.map(
      ({ surveying_organization, question_answer }) => ({
        surveying_organization,
        question_answer,
      }),
    );
    /* eslint-enable camelcase */
    setData(prunedData);
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      await read();
      setFailed(false);
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  return (
    <Stack isVertical spacing="medium">
      <p className="sr-only" role="status">{loading ? t('analytics_loading') : ''}</p>
      {failed ? (
        <div>
          <p role="alert">{t('analytics_load_failed')}</p>
          <Button text={t('action_try_again')} onClick={fetchData} isLoading={loading} />
        </div>
      ) : (
        <Button text={t('analytics_retrieve')} onClick={fetchData} isLoading={loading} />
      )}
      {!failed && !loading && data.length === 0 && <EmptyState message={t('analytics_empty')} />}
      {!failed && data.length > 0 && (
        <Table data={data} columns={columns} caption={t('analytics_table_caption')} />
      )}
    </Stack>
  );
};

export default DataAnalyticsManager;
