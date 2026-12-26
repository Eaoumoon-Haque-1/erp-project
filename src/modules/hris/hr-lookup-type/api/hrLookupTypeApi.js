/**
 * @file API client methods for HR Lookup Type and Lookup Values.
 * Maps to backend HrLookupTypeController at /api/v1/hr-lookup-types.
 */
import apiClient from '../../../../api/client'
import { createCrudApi, unwrapApiResponse } from '../../../../api/createCrudApi'

const RESOURCE_PATH = '/hr-lookup-types'
const crud = createCrudApi(RESOURCE_PATH)

export const hrLookupTypesApi = {
  ...crud,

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

  getByCode: (buId, typeCode) =>
    unwrapApiResponse(
      apiClient.get(`${RESOURCE_PATH}/by-code`, {
        params: { buId, typeCode },
      }),
    ),

  getValues: (typeId) =>
    unwrapApiResponse(apiClient.get(`${RESOURCE_PATH}/${typeId}/values`)),

  getValuesByCode: (firstParam, secondParam, status) => {
    let typeCode = firstParam
    let buId = secondParam
    if (typeof firstParam === 'number' || (!isNaN(firstParam) && isNaN(secondParam))) {
      buId = firstParam
      typeCode = secondParam
    }
    return unwrapApiResponse(
      apiClient.get(`${RESOURCE_PATH}/values/by-code`, {
        params: { typeCode, buId: buId || undefined, status },
      }),
    )
  },

  getValuesByTypeCode: (typeCode, buId, status) =>
    unwrapApiResponse(
      apiClient.get(`${RESOURCE_PATH}/values-by-type-code`, {
        params: { typeCode, buId: buId || undefined, status },
      }),
    ),

  addValue: (typeId, payload) =>
    unwrapApiResponse(apiClient.post(`${RESOURCE_PATH}/${typeId}/values`, payload)),

  updateValue: (typeId, valueId, payload) =>
    unwrapApiResponse(
      apiClient.put(`${RESOURCE_PATH}/${typeId}/values/${valueId}`, payload),
    ),

  removeValue: (typeId, valueId) =>
    unwrapApiResponse(
      apiClient.delete(`${RESOURCE_PATH}/${typeId}/values/${valueId}`),
    ),

  syncSetupData: (payload) =>
    unwrapApiResponse(apiClient.post(`${RESOURCE_PATH}/setup-data`, payload)),

  syncLookupValues: (payload) =>
    unwrapApiResponse(apiClient.post(`${RESOURCE_PATH}/lookup-values`, payload)),
}

export const hrLookupApi = hrLookupTypesApi

export default hrLookupTypesApi
