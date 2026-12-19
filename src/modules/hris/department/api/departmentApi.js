/**
 * @file API client for Department (HR_DEPT).
 * Maps to backend DepartmentController at /api/v1/departments.
 */
import apiClient from '../../../../api/client'
import { createCrudApi, unwrapApiResponse } from '../../../../api/createCrudApi'

const RESOURCE_PATH = '/departments'
const crud = createCrudApi(RESOURCE_PATH)

export const departmentsApi = {
  ...crud,

  /**
   * Retrieves all departments with optional filtering.
   * Supports object params ({ bgId, buId, departmentName, shortName, status })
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
   * Creates multiple departments in a single ordered batch.
   * @param {Array<object>} payload Ordered list of department payloads
   */
  createBulk: (payload) =>
    unwrapApiResponse(apiClient.post(`${RESOURCE_PATH}/bulk`, payload)),

  /**
   * Retrieves the next sort order for departments.
   * @param {number|string} buId Business Unit ID
   */
  getNextCode: (buId) =>
    unwrapApiResponse(
      apiClient.get(`${RESOURCE_PATH}/next-code`, {
        params: buId ? { buId } : undefined,
      }),
    ),
}

export default departmentsApi
