/**
 * @file API client for HRIS Global Settings (HR_GLOBAL_SETTINGS).
 * Maps to backend HrGlobalSettingsController at /api/v1/hr-global-settings.
 */
import apiClient from '../../../../api/client'
import { createCrudApi, unwrapApiResponse } from '../../../../api/createCrudApi'

const RESOURCE_PATH = '/hr-global-settings'
const crud = createCrudApi(RESOURCE_PATH)

export const hrGlobalSettingsApi = {
  ...crud,

  /**
   * Retrieves HRIS Global Settings records with optional filtering.
   * Supports object params ({ bgId, buId, category, categoryCode, categoryValue, categoryValueCode, shortName, status, activeOnly })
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
   * Creates multiple HRIS Global Settings records in a single ordered batch.
   * @param {Array<object>} payload Ordered list of HRIS Global Settings payloads
   */
  createBulk: (payload) =>
    unwrapApiResponse(apiClient.post(`${RESOURCE_PATH}/bulk`, payload)),

  syncSetupData: (payload) =>
    unwrapApiResponse(apiClient.post(`${RESOURCE_PATH}/setup-data`, payload)),

  syncCategoryValues: (payload) =>
    unwrapApiResponse(apiClient.post(`${RESOURCE_PATH}/category-values`, payload)),

  /**
   * Retrieves the next sort order for HRIS Global Settings records.
   * @param {number|string} buId Business Unit ID
   * @param {string} [category] Optional category filter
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

export default hrGlobalSettingsApi
