// packages/frontend/src/entities/dashboard-view/model/utils/write-view-items-to-cache.ts
// Запись view-элементов в локальный кэш bunches и в метки версий (`viewBunchesUpdated`).
// Используется и стором (`store.ts`), и TanStack-хуками (`use-dashboard-view-queries.ts`),
// чтобы создание/сохранение элементов одинаково обновляли кэш.
// Метку версии bunch ставит сервер (приходит в `bunchUpdatedMs` ответа), клиентская — только
// fallback: иначе после чужого сохранения локальный кэш считался бы свежим и элементы
// (графики) не догружались бы с сервера.
//
// Важно: в кэш нельзя дописывать «огрызки» — частичные элементы из `update`
// (`{ id, bunchId, parentId, order }` без `type/styles/settings`), которых в кэше нет.
// Такой огрызок занимает место настоящего элемента, а метка версии группы при этом становится
// «свежей» — группа больше не перезапрашивается с сервера и элемент пропадает с дашборда
// до ручной чистки кэша (инцидент 26.12.2026, карточка «Кол-во подписчиков в МАХ»).
// Поэтому: пишем только безопасные элементы, а метку группы с огрызком — снимаем.

import { LS } from 'shared/lib/local-storage';
import type { BunchesViewItem, ViewItem } from '../../types';
import { getBunchesFromViewItems } from './get-bunches-from-viewitems';
import { getBunchesTimestamps } from './get-bunches-timestamps';
import { updateBunches } from './update-bunches';

export const writeViewItemsToCache = (companyId: string, viewItems: ViewItem[], versionMs: number): void => {
  const cachedBunches: BunchesViewItem = LS.getBunches(companyId) || {};

  const itemsToCache: ViewItem[] = [];
  const brokenBunchIds = new Set<string>();

  (viewItems || []).forEach((item) => {
    // Элемент уже есть в кэше — merge частичных полей безопасен, огрызка не получится.
    const isInCache = Boolean(cachedBunches?.[item.bunchId]?.[item.id]);
    // Элемент полный (есть type) — так приходят созданные элементы.
    const isFull = Boolean(item?.type);

    if (isInCache || isFull) itemsToCache.push(item);
    else if (item?.bunchId) brokenBunchIds.add(item.bunchId);
  });

  if (itemsToCache.length) {
    LS.setBunches(companyId, updateBunches(cachedBunches, getBunchesFromViewItems(itemsToCache)));
  }

  const nextBunchesUpdated = {
    ...LS.getViewBunchesUpdated(companyId),
    ...getBunchesTimestamps(itemsToCache, versionMs),
  };

  // Группа, чей элемент не попал в кэш (в кэше его нет, а пришёл он частичным), осталась
  // неполной: снимаем её метку версии, чтобы при следующей загрузке страницы
  // `getBunchesToUpdate` вернул эту группу с сервера целиком.
  brokenBunchIds.forEach((bunchId) => delete nextBunchesUpdated[bunchId]);

  LS.setViewBunchesUpdated(companyId, nextBunchesUpdated);
};
