import Icon from 'app/impacto-design-system/icon';
import { useTranslation } from 'next-i18next';
import PropTypes from 'prop-types';
import { Draggable, Droppable } from 'react-beautiful-dnd';

import { getRenderItem } from '../_utils';
import styles from './index.module.scss';

/**
 * The block palette. Each block can be dragged onto the form, or added with
 * its Add button: dragging was the only way in (WCAG 2.5.7), which a phone,
 * a switch or a keyboard can't always do.
 *
 * The drag handle, the description and Add are siblings. The handle used to be
 * the whole block with an info button inside it, which axe reports as
 * nested-interactive, and the description lived in a hover-only tooltip that
 * touch and keyboard users never saw.
 */
const FormBlocks = ({ items, onAdd }) => {
  const { t } = useTranslation('common');

  return (
    <Droppable
      renderClone={getRenderItem(items, t)}
      droppableId="BLOCK"
      isDropDisabled
    >
      {(provided, snapshot) => (
        <div ref={provided.innerRef} className={styles.palette}>
          {items.map((item, index) => {
            const name = t(item.textKey);
            if (item.id === snapshot.draggingFromThisWith) {
              return <div key={item.id} className={styles.copy} />;
            }
            return (
              <Draggable key={item.id} draggableId={item.id} index={index}>
                {(drag, dragState) => (
                  <div
                    ref={drag.innerRef}
                    {...drag.draggableProps}
                    // The palette is a source only: the blocks around one being
                    // dragged out keep their place instead of shifting to make
                    // room for a drop that can't happen here.
                    style={dragState.isDragging
                      ? drag.draggableProps.style
                      : { ...drag.draggableProps.style, transform: 'none' }}
                    className={dragState.isDragging ? `${styles.block} ${styles.dragging}` : styles.block}
                  >
                    {/* react-beautiful-dnd makes the handle a focusable button
                        (Space picks it up, arrows move it); the role and tab
                        stop are restated so they hold without the library. */}
                    <span
                      role="button"
                      tabIndex={0}
                      className={styles.handle}
                      aria-label={`${t('form_creator_drag_block')} ${name}`}
                      {...drag.dragHandleProps}
                    >
                      <Icon name="dragIndicator" size="small" />
                    </span>
                    <span className={styles.text}>
                      <span className={styles.name}>{name}</span>
                      <span className={styles.hint}>{t(item.infoTextKey)}</span>
                    </span>
                    {/* Its name starts with the word it shows (WCAG 2.5.3) and
                        says which block, since every row has one. */}
                    <button
                      type="button"
                      className={styles.add}
                      aria-label={`${t('form_creator_add_block')} ${name}`}
                      onClick={() => onAdd && onAdd(item)}
                    >
                      <Icon name="add" size="small" />
                      {t('form_creator_add_block')}
                    </button>
                  </div>
                )}
              </Draggable>
            );
          })}
          {provided.placeholder}
        </div>
      )}
    </Droppable>
  );
};

FormBlocks.propTypes = {
  items: PropTypes.arrayOf(PropTypes.shape({
    id: PropTypes.string.isRequired,
    textKey: PropTypes.string.isRequired,
    infoTextKey: PropTypes.string,
  })).isRequired,
  /** Adds a copy of the block to the end of the form. */
  onAdd: PropTypes.func,
};

FormBlocks.defaultProps = {
  onAdd: undefined,
};

export default FormBlocks;
