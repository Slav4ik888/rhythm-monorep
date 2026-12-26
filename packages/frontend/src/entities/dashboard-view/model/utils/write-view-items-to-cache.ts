// packages/frontend/src/entities/dashboard-view/model/utils/write-view-items-to-cache.ts
// Запись view-элементов в локальный кэш bunches и в метки версий (`viewBunchesUpdated`).
// Используется и стором (`store.ts`), и TanStack-хуками (`use-dashboard-view-queries.ts`),
// чтобы создание/сохранение элементов одинаково обновляли кэш.
// Метку версии bunch ставит сервер (приходит в `bunchUpdatedMs` ответа), клиентская — только
// fallback: иначе после чужого сохранения локальный кэш считался бы свежим и элементы
// (графики) не догружались бы с сервера.

import { LS } from 'shared/lib/local-storage';
import type { ViewItem } from '../../types';
import { getBunchesFromViewItems } from './get-bunches-from-viewitems';
import { getBunchesTimestamps } from './get-bunches-timestamps';
import { updateBunches } from './update-bunches';

export const writeViewItemsToCache = (companyId: string, viewItems: ViewItem[], versionMs: number): void => {
  LS.setBunches(companyId, updateBunches(LS.getBunches(companyId), getBunchesFromViewItems(viewItems)));
  LS.setViewBunchesUpdated(companyId, {
    ...LS.getViewBunchesUpdated(companyId),
    ...getBunchesTimestamps(viewItems, versionMs),
  });
};
