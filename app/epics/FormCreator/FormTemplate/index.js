import { useTranslation } from 'next-i18next';
import { Draggable, Droppable } from 'react-beautiful-dnd';

import styles from './index.module.scss';
import InputPicker from './InputPicker';

const FormTemplate = (props) => {
  const { t } = useTranslation('common');
  const {
    formItems, setFormItems, removeValue, onSelectBlock, keyFrozen, onMove, onOpenDetails,
  } = props;
  return (
    <Droppable droppableId="DROP-AREA" className={styles.formTemplate}>
      {(providedDrop) => (
        <div ref={providedDrop.innerRef} className={styles['drop-area']}>
          {/* Says how to start; it was a blank dashed box. */}
          {formItems.length === 0 && <p className={styles.empty}>{t('form_creator_canvas_empty')}</p>}
          {formItems.map((item, index) => (
            <Draggable key={item.id} draggableId={item.id} index={index}>
              {(providedDrag) => (
                <InputPicker
                  item={item}
                  formItems={formItems}
                  setFormItems={setFormItems}
                  removeValue={removeValue}
                  provided={providedDrag}
                  innerRef={providedDrag.innerRef}
                  onSelectBlock={onSelectBlock}
                  keyFrozen={keyFrozen}
                  index={index}
                  total={formItems.length}
                  onMove={onMove}
                  onOpenDetails={onOpenDetails}
                />
              )}
            </Draggable>
          ))}
          {providedDrop.placeholder}
        </div>
      )}
    </Droppable>
  );
};

export default FormTemplate;
