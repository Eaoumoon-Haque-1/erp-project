/** @file Leave Allocation CRUD endpoint contract with optional list filters. */
import apiClient from '../../../../api/client'
import { createCrudApi, unwrapApiResponse } from '../../../../api/createCrudApi'

const RESOURCE_PATH = '/leave-allocations'
const crud = createCrudApi(RESOURCE_PATH)

export const leaveAllocationsApi = {
  ...crud,
  list: ({ bgId, buId, businessUnitId, empTypeId, leaveTypeId, leaveYear, status } = {}) => {
    const resolvedBuId = buId ?? businessUnitId
    return unwrapApiResponse(
      apiClient.get(RESOURCE_PATH, {
        params: {
          ...(bgId ? { bgId } : {}),
          ...(resolvedBuId ? { buId: resolvedBuId } : {}),
          ...(empTypeId ? { empTypeId } : {}),
          ...(leaveTypeId ? { leaveTypeId } : {}),
          ...(leaveYear ? { leaveYear } : {}),
          ...(status !== undefined && status !== '' ? { status } : {}),
        },
      }),
    )
  },
}

export default leaveAllocationsApi
