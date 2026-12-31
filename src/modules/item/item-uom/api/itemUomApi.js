/** @file Item Unit of Measure (ITEM_UOM) endpoint contract. */
import apiClient from '../../../../api/client'
import { createCrudApi, unwrapApiResponse } from '../../../../api/createCrudApi'

const resourcePath = '/item-uoms'

export const itemUomsApi = {
  ...createCrudApi(resourcePath),
  list: (params) =>
    unwrapApiResponse(
      apiClient.get(resourcePath, {
        params:
          params && typeof params === 'object'
            ? params
            : params
              ? { buId: params }
              : undefined,
      }),
    ),
  syncSetupData: (payload) =>
    unwrapApiResponse(apiClient.post(`${resourcePath}/setup-data`, payload)),
  syncBatch: (payload) =>
    unwrapApiResponse(apiClient.post(`${resourcePath}/batch-sync`, payload)),
}
