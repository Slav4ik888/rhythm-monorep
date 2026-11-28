import { FC, memo, useCallback } from 'react';
import CollectionsBookmarkIcon from '@mui/icons-material/CollectionsBookmark';
import { ActivatedCopiedType } from 'entities/dashboard-view';
import { useCanEditTemplates } from 'entities/dashboard-templates';
import { AddBtn } from 'shared/ui/configurators-components';
import { useTheme } from 'app/providers/theme';
import { useTemplateActions } from '../../model/hooks/use-template-actions';

interface Props {
  type: ActivatedCopiedType;
}

/** Кнопка копирования выбранного SelectedItem в шаблоны */
export const CopyToTemplatesBtn: FC<Props> = memo(({ type }) => {
  const { createTemplate } = useTemplateActions();
  const canEditTemplates = useCanEditTemplates();

  const theme = useTheme();
  const isAll = (type as any) === 'copyItemsAll';

  const handleCreateTemplate = useCallback(() => {
    createTemplate(type);
  }, [type, createTemplate]);

  // Шаблоны — общие примеры для всех компаний: пополнять их может только владелец
  // и привилегированные роли (на бэкенде — assertCanEditTemplates)
  if (!canEditTemplates) return null;

  return (
    <AddBtn
      toolTitle={`Добавить ${isAll ? '' : 'только'} этот элемент ${isAll ? '(со всеми вложенными элементами) ' : ''}в "Шаблоны"`}
      title={isAll ? 'All' : '1'}
      color={theme.palette.template.color}
      startIcon={CollectionsBookmarkIcon}
      onClick={handleCreateTemplate}
    />
  );
});
