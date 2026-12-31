/** @file Business Unit endpoint contract. */
import apiClient from '../../../../api/client'
import { createCrudApi, unwrapApiResponse } from '../../../../api/createCrudApi'

const crud = createCrudApi('/business-units')

export const businessUnitsApi = {
  ...crud,
  list: (params = {}) => {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(
        ([, value]) => value !== undefined && value !== null && String(value).trim() !== '',
      ),
    )
    return unwrapApiResponse(
      apiClient.get(
        '/business-units',
        Object.keys(cleanParams).length ? { params: cleanParams } : undefined,
      ),
    )
  },
  listByGroup: (businessGroupId) =>
    unwrapApiResponse(apiClient.get(`/business-units/group/${businessGroupId}`)),
}

export default businessUnitsApi
