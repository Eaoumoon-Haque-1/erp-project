/**
 * @file API client for Department-Designation Mapping (HR_DEPT_DESIG_MAP).
 * Maps to backend DeptDesigMapController at /api/v1/dept-desig-maps.
 */
import apiClient from '../../../../api/client'
import { createCrudApi, unwrapApiResponse } from '../../../../api/createCrudApi'

const RESOURCE_PATH = '/dept-desig-maps'
const crud = createCrudApi(RESOURCE_PATH)

export const designationDepartmentMappingsApi = {
  ...crud,

  /**
   * Retrieves all mappings with optional filtering.
   * Supports object params ({ bgId, buId, deptId, desigId, status })
   * or legacy scalar businessUnitId for backward compatibility.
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
   * Creates multiple mappings in a single ordered batch.
   * @param {Array<object>} payload Ordered list of mapping payloads
   */
  createBulk: (payload) =>
    unwrapApiResponse(apiClient.post(`${RESOURCE_PATH}/bulk`, payload)),

  /** Syncs preset Department & Designation pairs from Setup Data checkboxes. */
  syncSetupData: (payload) =>
    unwrapApiResponse(apiClient.post(`${RESOURCE_PATH}/setup-data`, payload)),

  /** Batch-syncs Department & Designation mappings from the Add New modal. */
  syncBatch: (payload) =>
    unwrapApiResponse(apiClient.post(`${RESOURCE_PATH}/batch-sync`, payload)),
}

export default designationDepartmentMappingsApi
