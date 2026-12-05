/** @file API client for Asset Movement endpoint. */
import apiClient from '../../../../api/client'
import { createCrudApi, unwrapApiResponse } from '../../../../api/createCrudApi'

const resourcePath = '/asset-movements'
const baseCrud = createCrudApi(resourcePath)

export const assetMovementApi = {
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
}
