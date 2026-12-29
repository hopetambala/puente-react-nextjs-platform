import Icon from 'app/impacto-design-system/icon';
import { useTranslation } from 'next-i18next';

import Geolocation from './Geolocation';
import Header from './Header';
import styles from './index.module.scss';
import Input from './Input';
import Loop from './Loop';
import Select from './Select';

const PaperInputPicker = (props) => {
  const { t } = useTranslation('common');
  const {
    provided, innerRef,
    item,
    formItems, setFormItems,
    removeValue,
    onSelectBlock,
    keyFrozen,
    index,
    total,
    onMove,
    onOpenDetails,
  } = props;

  const selectBlock = () => onSelectBlock && onSelectBlock(item);

  // The question's own words, or its type while it has none yet.
  const name = item.label || (item.textKey ? t(item.textKey) : '');
  const canMoveUp = index > 0;
  const canMoveDown = index < total - 1;
  const moveButtonId = (delta) => `move-${delta < 0 ? 'up' : 'down'}-${item.id}`;

  // Reordering moves this block's DOM node, which drops focus in some browsers;
  // focus goes back to the button just pressed, wherever the block now is. Only
  // if it was dropped: on a slow device the person can reach another control
  // before this frame runs, and taking focus back sent their next key press here.
  const move = (delta, allowed) => (event) => {
    event.stopPropagation();
    if (!allowed || !onMove) return;
    onMove(item.id, delta);
    requestAnimationFrame(() => {
      const focused = document.activeElement;
      if (focused && focused !== document.body) return;
      const button = document.getElementById(moveButtonId(delta));
      if (button) button.focus();
    });
  };

  return (
    // This wrapper is the drag-and-drop and card-styling layer; the heading,
    // inputs and buttons inside carry all the semantics, so it is marked
    // presentational rather than given a role that would add a tab stop in front
    // of every block. Selecting a block must not require a mouse: onFocus covers
    // tabbing into it, and onKeyDown covers the case where a click elsewhere
    // moved the selection but left the caret in this block's input.
    <div
      {...provided.draggableProps}
      ref={innerRef}
      className={styles.block}
      role="presentation"
      onClick={selectBlock}
      onFocus={selectBlock}
      onKeyDown={selectBlock}
    >
      <div className={styles.toolbar}>
        <button
          type="button"
          data-testid="drag-handle"
          className={styles.dragHandle}
          aria-label={t('form_creator_drag_to_reorder')}
          onClick={(e) => e.stopPropagation()}
          {...provided.dragHandleProps}
        >
          <Icon name="dragIndicator" size="small" />
        </button>
        {onMove && (
          // The way to reorder without dragging (WCAG 2.5.7). aria-disabled, not
          // disabled, at the ends: disabling the focused button would drop focus.
          <div className={styles.moveButtons}>
            <button
              type="button"
              id={moveButtonId(-1)}
              className={styles.moveButton}
              aria-label={`${t('form_creator_move_up')} ${name}`}
              aria-disabled={!canMoveUp}
              onClick={move(-1, canMoveUp)}
            >
              <Icon name="arrowDropUp" size="small" />
            </button>
            <button
              type="button"
              id={moveButtonId(1)}
              className={styles.moveButton}
              aria-label={`${t('form_creator_move_down')} ${name}`}
              aria-disabled={!canMoveDown}
              onClick={move(1, canMoveDown)}
            >
              <Icon name="arrowDropDown" size="small" />
            </button>
          </div>
        )}
        {/* Only where the Inspector isn't docked beside the form: it opens
            as a sheet from here, never from focus. */}
        {onOpenDetails && (
          <button
            type="button"
            className={`${styles.moveButton} ${styles.settingsButton}`}
            aria-label={`${t('form_creator_question_settings')} ${name}`}
            onClick={(event) => { event.stopPropagation(); onOpenDetails(item); }}
          >
            <Icon name="info" size="small" />
          </button>
        )}
      </div>
      <Input
        item={item}
        formItems={formItems}
        setFormItems={setFormItems}
        removeValue={removeValue}
        keyFrozen={keyFrozen}
      />
      <Select
        item={item}
        formItems={formItems}
        setFormItems={setFormItems}
        removeValue={removeValue}
        keyFrozen={keyFrozen}
      />
      <Header
        item={item}
        formItems={formItems}
        setFormItems={setFormItems}
        removeValue={removeValue}
        keyFrozen={keyFrozen}
      />
      <Geolocation
        item={item}
        formItems={formItems}
        setFormItems={setFormItems}
        removeValue={removeValue}
      />
      <Loop
        item={item}
        formItems={formItems}
        setFormItems={setFormItems}
        removeValue={removeValue}
        keyFrozen={keyFrozen}
      />
    </div>
  );
};

export default PaperInputPicker;
