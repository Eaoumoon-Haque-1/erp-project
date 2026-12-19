/**
 * @file API client for Designation (HR_DESIG).
 * Maps to backend DesignationController at /api/v1/designations.
 */
import apiClient from '../../../../api/client'
import { createCrudApi, unwrapApiResponse } from '../../../../api/createCrudApi'

const RESOURCE_PATH = '/designations'
const crud = createCrudApi(RESOURCE_PATH)

export const designationsApi = {
  ...crud,

  /**
   * Retrieves all designations with optional filtering.
   * Supports object params ({ bgId, buId, designationName, shortName, status })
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
   * Creates multiple designations in a single ordered batch.
   * @param {Array<object>} payload Ordered list of designation payloads
   */
  createBulk: (payload) =>
    unwrapApiResponse(apiClient.post(`${RESOURCE_PATH}/bulk`, payload)),

  /**
   * Retrieves the next sort order for designations.
   * @param {number|string} buId Business Unit ID
   */
  getNextCode: (buId) =>
    unwrapApiResponse(
      apiClient.get(`${RESOURCE_PATH}/next-code`, {
        params: buId ? { buId } : undefined,
      }),
    ),
}

export default designationsApi
