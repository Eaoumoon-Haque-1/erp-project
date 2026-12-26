/** @file Asset Lookup Type endpoint contract. */
import apiClient from '../../../../api/client'
import { createCrudApi, unwrapApiResponse } from '../../../../api/createCrudApi'

const resourcePath = '/lookup-types'

export const assetLookupTypesApi = {
  ...createCrudApi(resourcePath),
  list: (params) => {
    const query =
      params && typeof params === 'object'
        ? params
        : params
          ? { buId: params }
          : undefined
    return unwrapApiResponse(apiClient.get(resourcePath, { params: query }))
  },
  syncSetupData: (payload) => unwrapApiResponse(
    apiClient.post(`${resourcePath}/setup-data`, payload),
  ),
  syncLookupValues: (payload) => unwrapApiResponse(
    apiClient.post(`${resourcePath}/lookup-values`, payload),
  ),
}
