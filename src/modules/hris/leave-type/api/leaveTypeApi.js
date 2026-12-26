/**
 * @file API client for Leave Type (hr_leave_type).
 * Maps to backend LeaveTypeController at /api/v1/leave-types.
 */
import apiClient from '../../../../api/client'
import { createCrudApi, unwrapApiResponse } from '../../../../api/createCrudApi'

const RESOURCE_PATH = '/leave-types'
const crud = createCrudApi(RESOURCE_PATH)

export const leaveTypesApi = {
  ...crud,

  list: (params = {}) => {
    const queryParams =
      params && typeof params === 'object'
        ? params
        : params
          ? { bgId: params }
          : undefined
    return unwrapApiResponse(apiClient.get(RESOURCE_PATH, { params: queryParams }))
  },

  listByGroup: (businessGroupId) =>
    unwrapApiResponse(
      apiClient.get(RESOURCE_PATH, {
        params: { bgId: businessGroupId },
      }),
    ),

  createBulk: (payload) =>
    unwrapApiResponse(apiClient.post(`${RESOURCE_PATH}/bulk`, payload)),

  getNextCode: (buId) =>
    unwrapApiResponse(
      apiClient.get(`${RESOURCE_PATH}/next-code`, {
        params: buId ? { buId } : undefined,
      }),
    ),

  syncSetupData: (payload) =>
    unwrapApiResponse(apiClient.post(`${RESOURCE_PATH}/setup-data`, payload)),

  syncBatch: (payload) =>
    unwrapApiResponse(apiClient.post(`${RESOURCE_PATH}/batch-sync`, payload)),
}

export default leaveTypesApi
