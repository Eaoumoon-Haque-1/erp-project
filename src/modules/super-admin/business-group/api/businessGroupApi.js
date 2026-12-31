/**
 * @file API client for Business Group (admin_bg).
 */
import apiClient from '../../../../api/client'
import { createCrudApi, unwrapApiResponse } from '../../../../api/createCrudApi'

const RESOURCE_PATH = '/business-groups'
const crud = createCrudApi(RESOURCE_PATH)

export const businessGroupsApi = {
  ...crud,
  list: (params = {}) =>
    unwrapApiResponse(
      apiClient.get(RESOURCE_PATH, {
        params:
          typeof params === 'object' && params !== null && Object.keys(params).length > 0
            ? params
            : undefined,
      }),
    ),
}

export default businessGroupsApi
