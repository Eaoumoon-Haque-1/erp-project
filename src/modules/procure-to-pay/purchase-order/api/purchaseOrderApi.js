/**
 * @file API client for Purchase Order (purchase_order).
 * Maps to backend PurchaseOrderController at /api/v1/purchase-orders.
 */
import apiClient from '../../../../api/client'
import { createCrudApi, unwrapApiResponse } from '../../../../api/createCrudApi'

const RESOURCE_PATH = '/purchase-orders'
const crud = createCrudApi(RESOURCE_PATH)

export const purchaseOrderApi = {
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

  addItem: (poId, itemPayload) =>
    unwrapApiResponse(apiClient.post(`${RESOURCE_PATH}/${poId}/items`, itemPayload)),

  updateItem: (poId, dtlsId, itemPayload) =>
    unwrapApiResponse(apiClient.put(`${RESOURCE_PATH}/${poId}/items/${dtlsId}`, itemPayload)),

  deleteItem: (poId, dtlsId) =>
    unwrapApiResponse(apiClient.delete(`${RESOURCE_PATH}/${poId}/items/${dtlsId}`)),
}

export default purchaseOrderApi
