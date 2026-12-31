/** @file Shift CRUD endpoint contract with optional Business Group / Business Unit filtering. */
import apiClient from '../../../../api/client'
import { createCrudApi, unwrapApiResponse } from '../../../../api/createCrudApi'

export const shiftsApi = {
  ...createCrudApi('/shifts'),
  list: (paramsOrBuId) => {
    const params =
      typeof paramsOrBuId === 'object' && paramsOrBuId !== null
        ? paramsOrBuId
        : paramsOrBuId
        ? { buId: paramsOrBuId }
        : undefined
    return unwrapApiResponse(apiClient.get('/shifts', { params }))
  },
}
