/**
 * @file API client for Item Specification (ITEM_SPECIFICATION).
 * Maps to backend ItemSpecificationController at /api/v1/item-specifications.
 */
import apiClient from '../../../../api/client'
import { createCrudApi, unwrapApiResponse } from '../../../../api/createCrudApi'

const RESOURCE_PATH = '/item-specifications'
const crud = createCrudApi(RESOURCE_PATH)

export const itemSpecificationApi = {
  ...crud,

  /**
   * Retrieves all item specifications with optional filtering.
   * @param {object} [params={}] Filter params (bgId, buId, specName, status)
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
   * Creates multiple item specifications in a single ordered batch.
   * @param {Array<object>} payload Ordered list of item specification payloads
   */
  createBulk: (payload) =>
    unwrapApiResponse(apiClient.post(`${RESOURCE_PATH}/bulk`, payload)),

  /**
   * Retrieves the next sort order for item specifications.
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

export default itemSpecificationApi
