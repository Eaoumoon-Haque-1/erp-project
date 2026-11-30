/**
 * @file API client for Item Master Set (ITEM_MASTER_SET).
 * Maps to backend ItemMasterSetController at /api/v1/item-master-sets.
 */
import apiClient from '../../../../api/client'
import { createCrudApi, unwrapApiResponse } from '../../../../api/createCrudApi'

const RESOURCE_PATH = '/item-master-sets'
const crud = createCrudApi(RESOURCE_PATH)

export const itemMasterSetApi = {
  ...crud,

  /**
   * Retrieves all item master set rows with optional filtering.
   * @param {object} [params={}] Filter params (buId, itemMasterId)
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

export default itemMasterSetApi
