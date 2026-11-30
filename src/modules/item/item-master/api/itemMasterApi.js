/**
 * @file API client for Item Master (ITEM_MASTER).
 * Maps to backend ItemMasterController at /api/v1/item-masters.
 */
import apiClient from '../../../../api/client'
import { createCrudApi, unwrapApiResponse } from '../../../../api/createCrudApi'

const RESOURCE_PATH = '/item-masters'
const crud = createCrudApi(RESOURCE_PATH)

export const itemMasterApi = {
  ...crud,

  /**
   * Retrieves all item masters with optional filtering.
   * @param {object} [params={}] Filter params (bgId, buId, itemName, isAssetItem, isSalesItem, isImportItem, isSetItem, status)
   */
  list: (params = {}) =>
    unwrapApiResponse(
      apiClient.get(RESOURCE_PATH, {
        params:
          typeof params === 'object' && params !== null
            ? params
            : params
            ? { buId: params }
            : undefined,
      }),
    ),
}

export default itemMasterApi
