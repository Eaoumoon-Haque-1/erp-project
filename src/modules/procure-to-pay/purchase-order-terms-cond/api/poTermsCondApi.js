/**
 * @file API client for Purchase Order Terms & Conditions (purchase_order_terms_cond).
 * Maps to backend PurchaseOrderTermsCondController at /api/v1/purchase-order-terms-cond.
 */
import apiClient from '../../../../api/client'
import { createCrudApi, unwrapApiResponse } from '../../../../api/createCrudApi'

const RESOURCE_PATH = '/purchase-order-terms-cond'
const crud = createCrudApi(RESOURCE_PATH)

export const poTermsCondApi = {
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

  createBulk: (payloads) =>
    unwrapApiResponse(apiClient.post(`${RESOURCE_PATH}/bulk`, payloads)),
}

export default poTermsCondApi
