/** @file API client for Asset Book Register endpoint. */
import apiClient from '../../../../api/client'
import { createCrudApi, unwrapApiResponse } from '../../../../api/createCrudApi'

const resourcePath = '/asset-book-registers'
const baseCrud = createCrudApi(resourcePath)

export const assetBookRegisterApi = {
  ...baseCrud,
  list: (buId) =>
    unwrapApiResponse(
      apiClient.get(resourcePath, {
        params: buId ? { buId } : undefined,
      }),
    ),
  get: (id) => baseCrud.get(id),
  create: (payload) => baseCrud.create(payload),
  update: (id, payload) => baseCrud.update(id, payload),
  remove: (id) => baseCrud.remove(id),
  changeStatus: (id, status) =>
    unwrapApiResponse(
      apiClient.patch(`${resourcePath}/${id}/status`, null, {
        params: { status },
      }),
    ),
  approve: (id) => unwrapApiResponse(apiClient.patch(`${resourcePath}/${id}/approve`)),
  createFromMrr: (purchaseMrrId) =>
    unwrapApiResponse(apiClient.post(`${resourcePath}/from-mrr/${purchaseMrrId}`)),
}
