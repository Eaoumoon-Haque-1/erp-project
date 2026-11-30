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
   * @param {object} [params={}] Filter params (bgId, buId, specName, specCode, status)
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
   * Generates the next sequential specification code (e.g. SPEC-00001).
   * @param {number|string} buId Business Unit ID
   */
  getNextCode: (buId) =>
    unwrapApiResponse(
      apiClient.get(`${RESOURCE_PATH}/next-code`, {
        params: { buId },
      }),
    ),
}

export default itemSpecificationApi
