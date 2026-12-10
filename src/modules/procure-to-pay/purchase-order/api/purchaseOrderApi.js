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

  addTerms: (poId, termsList) =>
    unwrapApiResponse(apiClient.post(`${RESOURCE_PATH}/${poId}/terms`, termsList)),

  updateTerm: (poId, termId, termPayload) =>
    unwrapApiResponse(apiClient.put(`${RESOURCE_PATH}/${poId}/terms/${termId}`, termPayload)),

  deleteTerm: (poId, termId) =>
    unwrapApiResponse(apiClient.delete(`${RESOURCE_PATH}/${poId}/terms/${termId}`)),

  reorderTerms: (poId, orderedTermIds) =>
    unwrapApiResponse(apiClient.put(`${RESOURCE_PATH}/${poId}/terms/reorder`, orderedTermIds)),

  approve: (id) => unwrapApiResponse(apiClient.post(`${RESOURCE_PATH}/${id}/approve`)),
}

export default purchaseOrderApi
