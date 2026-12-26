import type { BunchesUpdated } from 'shared/lib/structures/bunch';
import type { BunchesViewItem, ViewItem } from '../../../types';
import { getBunchesToUpdate } from '../get-bunches-to-update';

/**
 * Кэш группы неполный: её нет, она пустая или в ней есть «огрызок» — элемент без `type`
 * (такой в кэш попадал из частичных обновлений, см. write-view-items-to-cache).
 */
function isEmptyOrBrokenBunch(bunch?: Record<string, ViewItem>): boolean {
  if (!bunch) return true;

  const items = Object.values(bunch);
  return items.length === 0 || items.some((item) => !item?.type);
}

/**
 * Возвращает bunchId, которые нужно загрузить с сервера.
 * Учитывает не только «устаревшие» по timestamp (getBunchesToUpdate),
 * но и те, чьё содержимое отсутствует/пустое/неполное в LS.
 *
 * Это чинит рассинхрон LS: bunch мог быть помечен «свежим» в viewBunchesUpdated,
 * а его фактическое содержимое в bunches — отсутствовать (пустой {}), быть неполным
 * (в кэше остался «огрызок» элемента без `type`) — из-за чего дашборд оставался пустым
 * или терял карточки (viewItems не из чего собирать). Серверный bunch при загрузке
 * заменяет локальную группу целиком, поэтому испорченный кэш лечится сам.
 */
export function getBunchesForLoad(
  companyBunchesUpdated: BunchesUpdated,
  localBunchesUpdated: BunchesUpdated = {},
  localBunches: BunchesViewItem = {},
): string[] {
  const toUpdate = getBunchesToUpdate(companyBunchesUpdated, localBunchesUpdated);

  const emptyOrBroken = Object.keys(companyBunchesUpdated || {}).filter((bunchId) =>
    isEmptyOrBrokenBunch(localBunches?.[bunchId]),
  );

  return Array.from(new Set([...toUpdate, ...emptyOrBroken]));
}
