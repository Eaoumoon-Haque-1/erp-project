/**
 * @file API client for Employment Type (HR_EMPLOYMENT_TYPE).
 * Maps to backend EmploymentTypeController at /api/v1/employment-types.
 */
import apiClient from '../../../../api/client'
import { createCrudApi, unwrapApiResponse } from '../../../../api/createCrudApi'

const RESOURCE_PATH = '/employment-types'
const crud = createCrudApi(RESOURCE_PATH)

export const employmentTypesApi = {
  ...crud,

  /**
   * Retrieves employment types with optional filtering.
   * Supports object params ({ bgId, buId, category, categoryCode, typeName, typeNameCode, shortName, status, activeOnly })
   * or legacy scalar businessGroupId for backward compatibility.
   */
  list: (params = {}) =>
    unwrapApiResponse(
      apiClient.get(RESOURCE_PATH, {
        params:
          typeof params === 'object' && params !== null
            ? params
            : params
              ? { bgId: params }
              : undefined,
      }),
    ),

  listByGroup: (businessGroupId) =>
    unwrapApiResponse(
      apiClient.get(RESOURCE_PATH, {
        params: businessGroupId ? { bgId: businessGroupId } : undefined,
      }),
    ),

  /**
   * Creates multiple employment types in a single ordered batch.
   * @param {Array<object>} payload Ordered list of employment type payloads
   */
  createBulk: (payload) =>
    unwrapApiResponse(apiClient.post(`${RESOURCE_PATH}/bulk`, payload)),

  syncSetupData: (payload) =>
    unwrapApiResponse(apiClient.post(`${RESOURCE_PATH}/setup-data`, payload)),

  /**
   * Retrieves the next sort order for employment types.
   * @param {number|string} buId Business Unit ID
   * @param {string} [category] Optional category filter (ET / WS / PS / ES)
   */
  getNextCode: (buId, category) => {
    const params = {}
    if (buId) params.buId = buId
    if (category) params.category = category
    return unwrapApiResponse(
      apiClient.get(`${RESOURCE_PATH}/next-code`, {
        params: Object.keys(params).length > 0 ? params : undefined,
      }),
    )
  },
}

export default employmentTypesApi
