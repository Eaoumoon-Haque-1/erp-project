/**
 * @file API client for Create Menu (ADMIN_MENUES).
 * Maps to backend MenuController at /api/v1/menus.
 */
import apiClient from '../../../../api/client'
import { createCrudApi, unwrapApiResponse } from '../../../../api/createCrudApi'

const RESOURCE_PATH = '/menus'
const crud = createCrudApi(RESOURCE_PATH)

export const menusApi = {
  ...crud,

  /**
   * Retrieves all menus with optional filtering.
   * @param {object} [params={}] Filter params (moduleId, menuName, routeName, status)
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

  listByModule: (moduleId) =>
    unwrapApiResponse(apiClient.get(`${RESOURCE_PATH}/module/${moduleId}`)),

  /**
   * Creates multiple menus in a single ordered batch.
   * @param {Array<object>} payload Ordered list of menu payloads
   */
  createBulk: (payload) =>
    unwrapApiResponse(apiClient.post(`${RESOURCE_PATH}/bulk`, payload)),

  /**
   * Retrieves the next sort order for menus (optionally per module).
   * @param {number|string} [moduleId] Module ID
   */
  getNextCode: (moduleId) =>
    unwrapApiResponse(
      apiClient.get(`${RESOURCE_PATH}/next-code`, {
        params: moduleId ? { moduleId } : undefined,
      }),
    ),
}

const PERMISSION_RESOURCE_PATH = '/permissions'
const permissionCrud = createCrudApi(PERMISSION_RESOURCE_PATH)

export const permissionsApi = {
  ...permissionCrud,
  list: (params = {}) =>
    unwrapApiResponse(
      apiClient.get(PERMISSION_RESOURCE_PATH, {
        params:
          typeof params === 'object' && params !== null
            ? params
            : undefined,
      }),
    ),
  listByModule: (moduleId) =>
    unwrapApiResponse(apiClient.get(`${PERMISSION_RESOURCE_PATH}/module/${moduleId}`)),
  listByMenu: (menuId) =>
    unwrapApiResponse(apiClient.get(`${PERMISSION_RESOURCE_PATH}/menu/${menuId}`)),
}

export default menusApi
