/**
 * @file API client for Item Specification Map (ITEM_SPECICATION_MAP).
 * Maps to backend ItemSpecicationMapController at /api/v1/item-specication-maps.
 */
import apiClient from '../../../../api/client'
import { createCrudApi, unwrapApiResponse } from '../../../../api/createCrudApi'

const RESOURCE_PATH = '/item-specication-maps'
const crud = createCrudApi(RESOURCE_PATH)

export const itemSpecicationMapApi = {
  ...crud,

  /**
   * Retrieves all item specification map rows with optional filtering.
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

export default itemSpecicationMapApi
