/**
 * @file API client for Item Attribute (ITEM_ATTRIBUTE).
 * Maps to backend ItemAttributeController at /api/v1/item-attributes.
 */
import apiClient from '../../../../api/client'
import { createCrudApi, unwrapApiResponse } from '../../../../api/createCrudApi'

const RESOURCE_PATH = '/item-attributes'
const crud = createCrudApi(RESOURCE_PATH)

export const itemAttributeApi = {
  ...crud,

  /**
   * Retrieves all item attributes with optional filtering.
   * @param {object} [params={}] Filter params (bgId, buId, attributeName, attributeCode, status)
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

  /**
   * Creates multiple item attributes in a single ordered batch.
   * @param {Array<object>} payload Ordered list of item attribute payloads
   */
  createBulk: (payload) =>
    unwrapApiResponse(apiClient.post(`${RESOURCE_PATH}/bulk`, payload)),

  /**
   * Generates the next sequential attribute code (e.g. ATTR-00001).
   * @param {number|string} buId Business Unit ID
   */
  getNextCode: (buId) =>
    unwrapApiResponse(
      apiClient.get(`${RESOURCE_PATH}/next-code`, {
        params: { buId },
      }),
    ),

  syncSetupData: (payload) =>
    unwrapApiResponse(apiClient.post(`${RESOURCE_PATH}/setup-data`, payload)),

  syncBatch: (payload) =>
    unwrapApiResponse(apiClient.post(`${RESOURCE_PATH}/batch-sync`, payload)),
}

export default itemAttributeApi
