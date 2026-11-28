import { FC, memo, useCallback } from 'react';
import { useCanEditTemplates, useDashboardTemplates } from 'entities/dashboard-templates';
import { UnsavedChangesComponent } from 'shared/ui/configurators-components';
import { pxToRem } from 'shared/styles';

export const UnsavedChanges: FC = memo(() => {
  const canEditTemplates = useCanEditTemplates();
  const { loading, selectedTemplate, isUnsaved, cancelUpdateTemplate, serviceUpdateTemplate } = useDashboardTemplates();

  const handleCancel = useCallback(() => {
    cancelUpdateTemplate();
  }, [cancelUpdateTemplate]);

  const handleSubmit = useCallback(() => {
    if (!selectedTemplate) return;

    serviceUpdateTemplate({
      bunchUpdatedMs: Date.now(),
      template: selectedTemplate,
      bunchAction: 'update',
      fullSet: true,
    });
  }, [selectedTemplate, serviceUpdateTemplate]);

  // Без прав на изменение шаблонов сохранять нечего — плашка не показывается
  if (!canEditTemplates) return null;
  if (!isUnsaved) return null;

  return (
    <UnsavedChangesComponent
      loading={loading}
      onClick={handleSubmit}
      onCancel={handleCancel}
      sx={{
        root: {
          top: pxToRem(7),
          right: pxToRem(5),
        },
      }}
    />
  );
});
