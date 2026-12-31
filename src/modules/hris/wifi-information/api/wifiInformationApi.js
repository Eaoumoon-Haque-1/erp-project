/** @file Wi-Fi Information CRUD endpoint contract with optional BG/BU filtering and bulk creation. */
import apiClient from '../../../../api/client'
import { createCrudApi, unwrapApiResponse } from '../../../../api/createCrudApi'

const RESOURCE_PATH = '/wifi-informations'

export const wifiInformationsApi = {
  ...createCrudApi(RESOURCE_PATH),
  list: (paramsOrBuId = {}) => {
    const params =
      typeof paramsOrBuId === 'object' && paramsOrBuId !== null
        ? paramsOrBuId
        : paramsOrBuId
        ? { buId: paramsOrBuId }
        : undefined
    return unwrapApiResponse(apiClient.get(RESOURCE_PATH, { params }))
  },
  createBulk: (payload) =>
    unwrapApiResponse(apiClient.post(`${RESOURCE_PATH}/bulk`, payload)),
}

export default wifiInformationsApi
