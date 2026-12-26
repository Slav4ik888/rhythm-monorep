// packages/frontend/src/shared/api/hooks/use-dashboard-view-queries.ts
// TanStack Query-хуки для работы с view-элементами дашборда
// Заменяет ручные API-вызовы в Zustand-сторе dashboard-view

import { useQuery, useMutation } from '@tanstack/react-query';
import { useDashboardViewStore } from 'entities/dashboard-view';
import { LS } from 'shared/lib/local-storage';
import { getPayloadError as getError } from 'shared/lib/errors';
import { updateEntities } from 'entities/base';
import { api, API_PATHS } from 'shared/api';
import cfg from 'app/config';
import { queryKeys } from '../query-keys';
import { getViewitemsFromBunches } from 'entities/dashboard-view/model/utils/get-viewitems-from-bunches';
import { getBunchesTimestamps } from 'entities/dashboard-view/model/utils/get-bunches-timestamps';
import { removeViewItemsFromBunches } from 'entities/dashboard-view/model/utils/remove-view-items-from-bunches';
import { writeViewItemsToCache } from 'entities/dashboard-view/model/utils/write-view-items-to-cache';
import type { BunchesViewItem, ViewItem } from 'entities/dashboard-view/types/view-item';
import type { CreateGroupViewItems, UpdateViewItems, DeleteViews } from '../features/dashboard-view';

/** Аргументы для получения bunches */
export interface GetBunchesArgs {
  companyId: string;
  bunchIds: string[];
  bunchesUpdated?: Record<string, number>;
  dashboardSheetId?: string;
  /** Отключить автоматическую загрузку (для TanStack Query enabled) */
  enabled?: boolean;
}

/**
 * Хук для получения bunches дашборда.
 * Автоматически обновляет Zustand-стор dashboard-view при успешном ответе.
 */
export const useGetBunchesQuery = ({ companyId, bunchIds, bunchesUpdated, enabled: queryEnabled }: GetBunchesArgs) => {
  const store = useDashboardViewStore;

  return useQuery({
    queryKey: queryKeys.dashboard.bunches(companyId, bunchIds),
    queryFn: async ({ signal }): Promise<BunchesViewItem> => {
      store.setState({ loading: true, errors: {} });

      let bunches: BunchesViewItem;
      let compId: string;

      if (cfg.IS_DEV) {
        compId = LS.getLastCompanyId() || '';
        bunches = LS.getBunches(compId);
      } else {
        const { data } = await api.post(API_PATHS.dashboard.bunch.get, { companyId, bunchIds }, { signal });
        // Бэкенд отдаёт `{ bunches: BunchesViewItem }` (ResGetBunches), а не сам объект bunches.
        // Берём именно поле bunches — иначе viewItems распакуются некорректно и дашборд останется пустым.
        bunches = (data as { bunches?: BunchesViewItem })?.bunches || {};
        compId = companyId;
      }

      LS.setBunches(compId, { ...LS.getBunches(compId), ...bunches });
      if (bunchesUpdated) {
        // Отмечаем «свежими» только реально загруженные bunch (bunchIds),
        // а не все из paramsBunchesUpdated — иначе можно пометить свежими bunch,
        // чьё содержимое в LS отсутствует/пустое (рассинхрон → пустой дашборд).
        const fetchedTimestamps: Record<string, number> = {};
        bunchIds.forEach((bunchId) => {
          if (bunchesUpdated[bunchId] !== undefined) fetchedTimestamps[bunchId] = bunchesUpdated[bunchId];
        });
        LS.setViewBunchesUpdated(compId, { ...LS.getViewBunchesUpdated(compId), ...fetchedTimestamps });
      }

      const state = store.getState();
      store.setState({
        entities: updateEntities(state.entities, getViewitemsFromBunches(bunches)),
        _isLoaded: true,
        activatedMovementId: '',
        activatedCopied: undefined,
        bright: false,
        isUnsaved: false,
        loading: false,
        errors: {},
      });

      return bunches;
    },
    enabled: queryEnabled ?? (!!companyId && bunchIds.length > 0),
    staleTime: 30 * 1000,
  });
};

/**
 * Хук для создания группы view-элементов.
 */
export const useCreateGroupViewItemsMutation = () => {
  const store = useDashboardViewStore;

  return useMutation({
    mutationFn: async (payload: CreateGroupViewItems): Promise<{ bunchUpdatedMs?: number }> => {
      store.setState({ loading: true, errors: {} });
      const res = await api.post(API_PATHS.dashboard.view.createGroupItems, payload as any);
      return (res?.data as { bunchUpdatedMs?: number }) || {};
    },
    onSuccess: (data, variables) => {
      const { viewItems = [], companyId, bunchUpdatedMs } = variables;
      if (!companyId) return;
      // Метку версии bunch ставит сервер (ответ createGroupItems), клиентская — только fallback
      const versionMs = data?.bunchUpdatedMs ?? bunchUpdatedMs ?? 0;

      // Созданные элементы сразу в кэш и в entities: иначе они появлялись на дашборде
      // только после перезагрузки страницы (стор и хук должны вести себя одинаково)
      writeViewItemsToCache(companyId, viewItems as ViewItem[], versionMs);

      const state = store.getState();
      store.setState({
        entities: updateEntities(state.entities, viewItems),
        activatedMovementId: '',
        activatedCopied: undefined,
        bright: false,
        loading: false,
        errors: {},
      });
    },
    onError: (e: any) => {
      store.setState({
        errors: getError(e?.response?.data || { general: 'Error in createGroupViewItems' }),
        loading: false,
      });
    },
  });
};

/**
 * Хук для сохранения изменений view-элементов.
 * После успешного сохранения обновляет entities и LS.
 */
export const useUpdateViewItemsMutation = () => {
  const store = useDashboardViewStore;

  return useMutation({
    mutationFn: async (payload: UpdateViewItems): Promise<{ bunchUpdatedMs?: number }> => {
      store.setState({ loading: true, errors: {} });
      const res = await api.patch(API_PATHS.dashboard.view.update, payload);
      return (res?.data as { bunchUpdatedMs?: number }) || {};
    },
    onSuccess: (data, variables) => {
      const { viewItems, companyId, bunchUpdatedMs } = variables;
      const currentState = store.getState();
      // Метку версии bunch ставит сервер (ответ update), клиентская — только fallback
      const versionMs = data?.bunchUpdatedMs ?? bunchUpdatedMs ?? 0;

      writeViewItemsToCache(companyId, (viewItems || []) as ViewItem[], versionMs);

      store.setState({
        entities: updateEntities(currentState.entities, viewItems),
        activatedMovementId: '',
        activatedCopied: undefined,
        bright: false,
        isUnsaved: false,
        loading: false,
        errors: {},
      });
    },
    onError: (e: any) => {
      store.setState({
        prevStoredViewItem: store.getState().newStoredViewItem,
        newStoredViewItem: undefined,
        errors: getError(e?.response?.data || { general: 'Error in saveUpdateViewItems' }),
        loading: false,
      });
    },
  });
};

/**
 * Хук для удаления view-элементов.
 */
export const useDeleteViewItemMutation = () => {
  const store = useDashboardViewStore;

  return useMutation({
    mutationFn: async (payload: DeleteViews): Promise<{ bunchUpdatedMs?: number }> => {
      store.setState({ loading: true, errors: {} });
      const res = await api.post(API_PATHS.dashboard.view.delete, payload);
      return (res?.data as { bunchUpdatedMs?: number }) || {};
    },
    onSuccess: (data, variables) => {
      const { companyId, viewItems, bunchUpdatedMs } = variables;
      const currentState = store.getState();
      // Метку версии bunch ставит сервер (ответ delete), клиентская — только fallback
      const versionMs = data?.bunchUpdatedMs ?? bunchUpdatedMs ?? 0;

      const newEntities = { ...currentState.entities };
      viewItems?.forEach((item: any) => delete newEntities[item.id]);

      // В кэше удаляем только удалённые элементы: перезапись кэша набором из entities теряла
      // элементы, которых в сторе в этот момент не было (не догружены / сброшены)
      LS.setBunches(companyId, removeViewItemsFromBunches(LS.getBunches(companyId), viewItems || []));
      LS.setViewBunchesUpdated(companyId, {
        ...LS.getViewBunchesUpdated(companyId),
        ...getBunchesTimestamps((viewItems || []) as any[], versionMs),
      });

      store.setState({
        entities: newEntities,
        selectedId: '',
        newStoredViewItem: undefined,
        prevStoredViewItem: undefined,
        activatedMovementId: '',
        activatedCopied: undefined,
        bright: false,
        isUnsaved: false,
        loading: false,
        errors: {},
      });
    },
    onError: (e: any) => {
      store.setState({
        prevStoredViewItem: store.getState().newStoredViewItem,
        errors: getError(e?.response?.data || { general: 'Error in saveDeleteViewItem' }),
        loading: false,
      });
    },
  });
};
