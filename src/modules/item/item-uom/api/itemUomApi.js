/** @file Item Unit of Measure (ITEM_UOM) endpoint contract. */
import apiClient from '../../../../api/client'
import { createCrudApi, unwrapApiResponse } from '../../../../api/createCrudApi'

const resourcePath = '/item-uoms'

export const itemUomsApi = {
  ...createCrudApi(resourcePath),
  list: (buId) =>
    unwrapApiResponse(
      apiClient.get(resourcePath, {
        params: buId ? { buId } : undefined,
      }),
    ),
}
