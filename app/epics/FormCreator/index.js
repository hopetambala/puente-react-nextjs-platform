import {
  Button,
  EmptyState, Modal, PageHeader, Panel, Sheet,
} from 'app/impacto-design-system';
import useMinWidth from 'app/impacto-design-system/hooks/useMinWidth';
import { toast } from 'app/impacto-design-system/toast/notify';
import { postObjectsToClass, updateObject } from 'app/modules/cloud-code';
import { useTranslation } from 'next-i18next';
import { useCallback, useEffect, useState } from 'react';
import { DragDropContext } from 'react-beautiful-dnd';
import { v4 as uuid } from 'uuid';

import NativeApplicationDrawer from '../NativeApplcationDrawer';
import {
  addBlock, copy, moveBlock, reorder,
} from './_utils';
import FormBlocks from './FormBlocks';
import FormTemplate from './FormTemplate';
import styles from './index.module.scss';
import Inspector from './Inspector';

// Catalog keys, not sentences. `textKey` deliberately reuses the key the
// placed block renders, so the palette entry and the block it creates cannot
// drift apart. Resolved at render — a label built here would be fixed at
// import, before the reader's locale is known.
const COLLECTION = [
  {
    id: uuid(),
    textKey: 'form_creator_type_number',
    fieldType: 'numberInput',
    infoTextKey: 'form_creator_hint_number',
  },
  {
    id: uuid(),
    textKey: 'form_creator_type_text',
    fieldType: 'input',
    infoTextKey: 'form_creator_hint_text',
  },
  {
    id: uuid(),
    textKey: 'form_creator_type_side_label',
    fieldType: 'inputSideLabel',
    infoTextKey: 'form_creator_hint_side_label',
  },
  {
    id: uuid(),
    textKey: 'form_creator_type_single_select',
    fieldType: 'select',
    infoTextKey: 'form_creator_hint_single_select',
  },
  {
    id: uuid(),
    textKey: 'form_creator_type_multi_select',
    fieldType: 'selectMulti',
    infoTextKey: 'form_creator_hint_multi_select',
  },
  {
    id: uuid(),
    textKey: 'form_creator_type_header',
    fieldType: 'header',
    infoTextKey: 'form_creator_hint_header',
  },
  {
    id: uuid(),
    textKey: 'form_creator_type_geolocation',
    fieldType: 'geolocation',
    infoTextKey: 'form_creator_hint_geolocation',
  },
];

// The types the dropdown offers, which are also what Collect downloads
// (typeOfForm "Custom" or "Assets"). Anything else, an empty list included,
// published fine and never reached a phone, while the dropdown showed "Custom".
const FORM_TYPES = ['Custom', 'Assets'];
const DEFAULT_FORM_TYPES = ['Custom'];

/**
 * The form type to start from. A Puente form edit keeps whatever it carries
 * (it is saved as a PuenteFormModifications record, not a custom form).
 * Everything else, including a Marketplace "Duplicate", becomes a form of the
 * author's own: its type if the dropdown offers it, otherwise Custom.
 */
export function initialFormTypes(action, typeOfForm) {
  if (action === 'edit puente form') return typeOfForm || [];
  const [type] = typeOfForm || [];
  return FORM_TYPES.includes(type) ? [type] : DEFAULT_FORM_TYPES;
}

function FormCreator({ context, user }) {
  const { t } = useTranslation('common');
  const [formName, setFormName] = useState('');
  // Off unless someone decides this form's answers may leave Puente in a
  // de-identified research file. See docs/vision-clinic-research-prd-edd.md.
  const [allowResearchExport, setAllowResearchExport] = useState(false);
  const [formDescription, setFormDescription] = useState('');
  const [formItems, setFormItems] = useState([]);
  const [formTypeNames, setFormTypeNames] = useState(DEFAULT_FORM_TYPES);
  const [formId, setFormId] = useState();

  // const [workflowTypes] = useState(["Puente", "Assets", "Marketplace"]);
  // const [workflowNames, setWorkflowNames] = useState([]);
  // const [newWorkflowValue, setNewWorkflowValue] = useState("");

  const [selectedBlock, setSelectedBlock] = useState(null);
  // From xl the palette and Inspector sit beside the canvas. Below it they
  // stack under it, so the Inspector opens as a sheet over the question being
  // edited instead of a screen away from it.
  const sidePanel = useMinWidth('xl');
  const [detailsOpen, setDetailsOpen] = useState(false);
  const openDetails = (block) => {
    setSelectedBlock(block);
    setDetailsOpen(true);
  };

  const [previewOpen, setPreviewOpen] = useState();
  const [submissionType, setSubmissionType] = useState('');
  const [publishing, setPublishing] = useState(false);
  // Stays until the next attempt: a failure used to be a console.log, and the
  // form looked saved when it wasn't.
  const [publishFailed, setPublishFailed] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  // Said politely after Add and Move, which change the form somewhere the
  // person pressing the button may not be looking.
  const [announcement, setAnnouncement] = useState('');

  useEffect(() => {
    if (context.store['/forms/form-creator']) {
      const { data, action } = context.store['/forms/form-creator'];

      setSubmissionType(action);

      const {
        typeOfForm,
        fields,
        organizations: orgs,
        objectId,
        name,
        description,
        allowResearchExport: allowed,
      } = data;

      setFormId(objectId);
      setFormName(name);
      setFormDescription(description);
      setAllowResearchExport(allowed === true);
      setFormTypeNames(initialFormTypes(action, typeOfForm));
      console.log("Orgs Authorized", orgs); //eslint-disable-line
      setFormItems(fields);
    }
  }, []);

  const handleFormTypesChange = (event) => {
    setFormTypeNames([event.target.value]);
  };

  // const handleWorkflowChange = (event) => {
  //   setWorkflowNames(event.target.value);
  // };

  // const handleTextChange = (event) => {
  //   setNewWorkflowValue(event.target.value);
  // };

  const clearForm = () => {
    setFormId('');
    setFormName('');
    setFormDescription('');
    setAllowResearchExport(false);
    setFormTypeNames(DEFAULT_FORM_TYPES);
    setFormItems([]);
  };

  const buildPayload = () => {
    const formObject = {};
    formObject.fields = formItems;
    formObject.organizations = [user.organization];
    formObject.typeOfForm = formTypeNames;
    formObject.workflows = [];
    formObject.name = formName;
    formObject.class = '';
    formObject.description = formDescription;
    formObject.customForm = true;
    // Puente's own forms have no research file (the route serves custom forms
    // only), so a Puente-form edit never carries the setting.
    if (submissionType !== 'edit puente form') {
      formObject.allowResearchExport = allowResearchExport;
    }
    return { parseClass: 'FormSpecificationsV2', localObject: formObject };
  };

  // One path for every kind of save, so each ends the same way: a toast and a
  // cleared form, or an alert and the form left as it was.
  const save = async (postParams) => {
    if (submissionType === 'edit') {
      await updateObject({ ...postParams, parseClassID: formId });
      return true;
    }
    if (submissionType === 'edit puente form') {
      const activeFields = {};
      formItems.forEach((item) => {
        activeFields[item.formikKey] = item.active;
      });
      const params = {
        ...postParams,
        parseClass: 'PuenteFormModifications',
        parseClassID: formId,
        localObject: { ...postParams.localObject, class: 'PuenteFormModifications', activeFields },
      };
      try {
        await updateObject(params);
        return true;
      } catch {
        // No modification saved for this organization yet: create it. The
        // form is kept on screen either way, as it always was on this path.
        await postObjectsToClass(params);
        return false;
      }
    }
    await postObjectsToClass(postParams);
    return true;
  };

  const submitCustomForm = async () => {
    setPublishing(true);
    setPublishFailed(false);
    try {
      const clear = await save(buildPayload());
      toast({ text: t('form_creator_success') });
      if (clear) clearForm();
    } catch {
      setPublishFailed(true);
    } finally {
      setPublishing(false);
    }
  };

  const removeValue = (id) => {
    const elementsIndex = formItems.findIndex((element) => element.id === id);
    const newArray = [...formItems];
    newArray.splice(elementsIndex, 1);
    setFormItems(newArray);
  };

  const handleAdd = (paletteItem) => {
    setFormItems((prev) => addBlock(prev, paletteItem));
    setAnnouncement(t('form_creator_block_added', { name: t(paletteItem.textKey) }));
  };

  const handleMove = (id, delta) => {
    const next = moveBlock(formItems, id, delta);
    if (next === formItems) return;
    setFormItems(next);
    const position = next.findIndex((item) => item.id === id) + 1;
    const moved = next[position - 1];
    setAnnouncement(t('form_creator_block_moved', {
      name: moved.label || (moved.textKey ? t(moved.textKey) : ''),
      position,
      total: next.length,
    }));
  };

  const updateBlock = (updatedBlock) => {
    setFormItems((prev) =>
      prev.map((item) => (item.id === updatedBlock.id ? updatedBlock : item)),
    );
    setSelectedBlock(updatedBlock);
  };

  const onDragEnd = useCallback(
    (result) => {
      const { source, destination } = result;

      if (!destination) {
        return;
      }

      switch (source.droppableId) {
        case destination.droppableId:
          setFormItems((state) => reorder(state, source.index, destination.index));
          break;
        case 'BLOCK':
          setFormItems((state) => copy(COLLECTION, state, source, destination));
          break;
        default:
          break;
      }
    },
    [setFormItems],
  );

  return (
    <div>
      <p className="sr-only" role="status" data-testid="builder-announcement">{announcement}</p>
      <Modal
        open={resetOpen}
        handleClose={() => setResetOpen(false)}
        text={t('form_creator_reset_confirm')}
        actionText={t('form_creator_reset_action')}
        intent="danger"
        action={() => { setResetOpen(false); clearForm(); }}
      />
      <NativeApplicationDrawer
        isOpen={previewOpen}
        onClose={() => setPreviewOpen(false)}
        formItems={formItems}
      />
      <PageHeader
        title={t('form_creator_title')}
        actions={
          <div className={styles.headerActions}>
            {/* Publish is the goal and goes last, in primary. Reset is quiet and
                asks first: it was the loudest control, filled red, first in
                the row, and cleared the form on one click (design review C8,
                X12). */}
            <Button text={t('form_creator_reset')} onClick={() => setResetOpen(true)} />
            <Button text={t('form_creator_preview')} onClick={() => setPreviewOpen(!previewOpen)} />
            <Button text={t('form_creator_publish')} intent="primary" onClick={submitCustomForm} isLoading={publishing} />
          </div>
        }
      />
      {publishFailed && (
        <p className={styles.publishFailed} role="alert">{t('form_creator_publish_failed')}</p>
      )}
      <DragDropContext onDragEnd={onDragEnd}>
        <div className={styles.canvasGrid}>
          <div className={styles.canvasMain}>
            {/* Form settings card */}
            <div className={styles.settingsCard}>
              <label className={styles.fieldGroup} htmlFor="formType">
                <span className={styles.fieldLabel}>{t('form_creator_type_of_form')}</span>
                <select
                  id="formType"
                  name="formType"
                  value={formTypeNames[0]}
                  onChange={handleFormTypesChange}
                  className={styles.select}
                >
                  {/* The value is written to the form specification, so it
                      stays in English; only the label is read by a person. */}
                  <option value="Custom">{t('form_creator_form_type_custom')}</option>
                  <option value="Assets">{t('form_creator_form_type_assets')}</option>
                </select>
              </label>

              <label className={styles.fieldGroup} htmlFor="formName">
                <span className={styles.fieldLabel}>{t('form_creator_form_name')}</span>
                <input
                  id="formName"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  type="text"
                  placeholder={t('form_creator_form_name_placeholder')}
                  className={styles.input}
                />
              </label>

              <label className={styles.fieldGroup} htmlFor="formDescription">
                <span className={styles.fieldLabel}>{t('form_creator_description')}</span>
                <input
                  id="formDescription"
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  type="text"
                  placeholder={t('form_creator_description_placeholder')}
                  className={styles.input}
                />
              </label>

              {submissionType !== 'edit puente form' && (
              <div className={styles.checkboxGroup}>
                <label className={styles.checkboxLabel} htmlFor="allowResearchExport">
                  <input
                    id="allowResearchExport"
                    type="checkbox"
                    checked={allowResearchExport}
                    onChange={(e) => setAllowResearchExport(e.target.checked)}
                    aria-describedby="allowResearchExportHint"
                  />
                  {t('form_creator_allow_research_export')}
                </label>
                <span id="allowResearchExportHint" className={styles.checkboxHint}>
                  {t('form_creator_allow_research_export_hint')}
                </span>
              </div>
              )}
            </div>

            {/* Form builder canvas */}
            <div className={styles.builderSection}>
              <span className={styles.builderLabel}>{t('form_creator_builder')}</span>
              <FormTemplate
                formItems={formItems}
                setFormItems={setFormItems}
                removeValue={removeValue}
                onSelectBlock={setSelectedBlock}
                selectedBlockId={selectedBlock?.id}
                keyFrozen={Boolean(formId)}
                onMove={handleMove}
                onOpenDetails={sidePanel ? undefined : openDetails}
              />
            </div>
          </div>
          <div className={styles.blocksSidebar}>
            <Panel title={t('form_creator_blocks')}>
              <FormBlocks items={COLLECTION} onAdd={handleAdd} />
            </Panel>
            {sidePanel && (
              <Panel title={t('form_creator_inspector')}>
                {selectedBlock ? (
                  <Inspector
                    block={selectedBlock}
                    onChange={updateBlock}
                    onClose={() => setSelectedBlock(null)}
                  />
                ) : (
                  <EmptyState message={t('form_creator_select_block')} />
                )}
              </Panel>
            )}
          </div>
        </div>
      </DragDropContext>
      {!sidePanel && (
        <Sheet
          open={detailsOpen && Boolean(selectedBlock)}
          onClose={() => setDetailsOpen(false)}
          title={t('form_creator_inspector')}
        >
          {selectedBlock && (
            <Inspector
              block={selectedBlock}
              onChange={updateBlock}
              onClose={() => setDetailsOpen(false)}
            />
          )}
        </Sheet>
      )}
    </div>
  );
}

export default FormCreator;
// https://github.com/atlassian/react-beautiful-dnd/issues/216
