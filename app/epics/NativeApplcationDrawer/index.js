import { Sheet } from 'app/impacto-design-system';
import { useTranslation } from 'next-i18next';
import PropTypes from 'prop-types';

import FormPreview, { questionShape } from './FormPreview';

/**
 * The form preview in Form Creator: the questions on the canvas as a
 * surveyor will see them in Puente Collect.
 *
 * A Sheet (side panel from lg, bottom sheet below it), so it is a real dialog:
 * Esc and the backdrop close it and focus returns to the Preview button. It
 * was a fixed 320px drawer holding a 400px phone that overflowed it, drawn
 * with Material-UI and react-native-web.
 */
const NativeApplicationDrawer = ({ formItems, isOpen, onClose }) => {
  const { t } = useTranslation('common');
  return (
    <Sheet open={Boolean(isOpen)} onClose={onClose} title={t('form_creator_preview')}>
      <FormPreview formItems={formItems || []} />
    </Sheet>
  );
};

NativeApplicationDrawer.propTypes = {
  formItems: PropTypes.arrayOf(questionShape),
  isOpen: PropTypes.bool,
  onClose: PropTypes.func.isRequired,
};

NativeApplicationDrawer.defaultProps = {
  formItems: [],
  isOpen: false,
};

export default NativeApplicationDrawer;
