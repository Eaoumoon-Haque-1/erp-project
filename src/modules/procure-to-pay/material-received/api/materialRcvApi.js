/**
 * @file API client for Material Received (purchase_material_rcv).
 * Maps to backend PurchaseMaterialRcvController at /api/v1/purchase-material-rcvs.
 */
import apiClient from '../../../../api/client'
import { createCrudApi, unwrapApiResponse } from '../../../../api/createCrudApi'

const RESOURCE_PATH = '/purchase-material-rcvs'
const crud = createCrudApi(RESOURCE_PATH)

export const materialRcvApi = {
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

  getNextCode: (buId) =>
    unwrapApiResponse(
      apiClient.get(`${RESOURCE_PATH}/next-code`, {
        params: { buId },
      }),
    ),

  updateItem: (mrId, dtlsId, itemPayload) =>
    unwrapApiResponse(apiClient.put(`${RESOURCE_PATH}/${mrId}/items/${dtlsId}`, itemPayload)),

  deleteItem: (mrId, dtlsId) =>
    unwrapApiResponse(apiClient.delete(`${RESOURCE_PATH}/${mrId}/items/${dtlsId}`)),
}

export default materialRcvApi
