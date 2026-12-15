/**
 * @file API client for Purchase CS (purchase_cs).
 * Maps to backend PurchaseCsController at /api/v1/purchase-cs.
 */
import apiClient from '../../../../api/client'
import { createCrudApi, unwrapApiResponse } from '../../../../api/createCrudApi'

const RESOURCE_PATH = '/purchase-cs'
const crud = createCrudApi(RESOURCE_PATH)

export const purchaseCsApi = {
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

  addItem: (csId, itemPayload) =>
    unwrapApiResponse(apiClient.post(`${RESOURCE_PATH}/${csId}/items`, itemPayload)),

  updateItem: (csId, dtlsId, itemPayload) =>
    unwrapApiResponse(apiClient.put(`${RESOURCE_PATH}/${csId}/items/${dtlsId}`, itemPayload)),

  deleteItem: (csId, dtlsId) =>
    unwrapApiResponse(apiClient.delete(`${RESOURCE_PATH}/${csId}/items/${dtlsId}`)),

  addSupplierQuotation: (csId, payload) =>
    unwrapApiResponse(apiClient.post(`${RESOURCE_PATH}/${csId}/supplier-quotations`, payload)),

  updateSupplierQuotation: (csId, mapId, payload) =>
    unwrapApiResponse(apiClient.put(`${RESOURCE_PATH}/${csId}/supplier-quotations/${mapId}`, payload)),

  deleteSupplierQuotation: (csId, mapId) =>
    unwrapApiResponse(apiClient.delete(`${RESOURCE_PATH}/${csId}/supplier-quotations/${mapId}`)),

  getItemSupplierQuotations: (csId, dtlsId) =>
    unwrapApiResponse(apiClient.get(`${RESOURCE_PATH}/${csId}/items/${dtlsId}/supplier-quotations`)),

  saveItemSupplierQuotations: (csId, dtlsId, list) =>
    unwrapApiResponse(
      apiClient.put(`${RESOURCE_PATH}/${csId}/items/${dtlsId}/supplier-quotations`, list),
    ),

  approve: (id) => unwrapApiResponse(apiClient.post(`${RESOURCE_PATH}/${id}/approve`)),
}

export default purchaseCsApi
