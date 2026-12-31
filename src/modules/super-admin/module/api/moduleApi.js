/**
 * @file API client for Module (ADMIN_MODULES).
 * Maps to backend ModuleController at /api/v1/modules.
 */
import apiClient from '../../../../api/client'
import { createCrudApi, unwrapApiResponse } from '../../../../api/createCrudApi'

const RESOURCE_PATH = '/modules'
const crud = createCrudApi(RESOURCE_PATH)

export const modulesApi = {
  ...crud,

  /**
   * Retrieves all modules with optional filtering.
   * @param {object} [params={}] Filter params (moduleName, status)
   */
  list: (params = {}) =>
    unwrapApiResponse(
      apiClient.get(RESOURCE_PATH, {
        params:
          typeof params === 'object' && params !== null
            ? params
            : undefined,
      }),
    ),

  /**
   * Creates multiple modules in a single ordered batch.
   * @param {Array<object>} payload Ordered list of module payloads
   */
  createBulk: (payload) =>
    unwrapApiResponse(apiClient.post(`${RESOURCE_PATH}/bulk`, payload)),

  /**
   * Retrieves the next sort order for modules.
   */
  getNextCode: () =>
    unwrapApiResponse(apiClient.get(`${RESOURCE_PATH}/next-code`)),
}

export default modulesApi
