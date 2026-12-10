/**
 * @file API client for Purchase Requisition (purchase_req).
 * Maps to backend PurchaseReqController at /api/v1/purchase-requisitions.
 */
import apiClient from '../../../../api/client'
import { createCrudApi, unwrapApiResponse } from '../../../../api/createCrudApi'

const RESOURCE_PATH = '/purchase-requisitions'
const crud = createCrudApi(RESOURCE_PATH)

export const purchaseReqApi = {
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

  addItem: (purchaseReqId, itemPayload) =>
    unwrapApiResponse(apiClient.post(`${RESOURCE_PATH}/${purchaseReqId}/items`, itemPayload)),

  updateItem: (purchaseReqId, dtlsId, itemPayload) =>
    unwrapApiResponse(
      apiClient.put(`${RESOURCE_PATH}/${purchaseReqId}/items/${dtlsId}`, itemPayload),
    ),

  deleteItem: (purchaseReqId, dtlsId) =>
    unwrapApiResponse(apiClient.delete(`${RESOURCE_PATH}/${purchaseReqId}/items/${dtlsId}`)),

  approve: (id) => unwrapApiResponse(apiClient.post(`${RESOURCE_PATH}/${id}/approve`)),
}

export default purchaseReqApi
