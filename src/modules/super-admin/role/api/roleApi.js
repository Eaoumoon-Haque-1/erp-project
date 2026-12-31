/** @file Role master CRUD and the single shared Role Permission contract. */
import apiClient from '../../../../api/client'
import { createCrudApi, unwrapApiResponse } from '../../../../api/createCrudApi'

const roleCrudApi = createCrudApi('/roles')

export const rolesApi = {
  ...roleCrudApi,
  list: (params) =>
    unwrapApiResponse(apiClient.get('/roles', params ? { params } : undefined)),
}
const roleDetailCrudApi = createCrudApi('/role-details')

// Both Role Edit and Menu Assign to Role must use this adapter. Role master
// CRUD belongs to Role Controller; every permission relationship operation
// belongs to Role Details Controller.
export const rolePermissionsApi = {
  ...roleDetailCrudApi,
  assignPermissions: (roleId, payload) =>
    unwrapApiResponse(apiClient.post(`/role-details/roles/${roleId}/permissions`, payload)),
  replacePermissions: (roleId, payload) =>
    unwrapApiResponse(apiClient.put(`/role-details/roles/${roleId}/permissions`, payload)),
  getDetails: (roleId) =>
    unwrapApiResponse(apiClient.get(`/role-details/roles/${roleId}/details`)),
  getPermissionTree: () =>
    unwrapApiResponse(apiClient.get('/role-details/permission-tree')),
  saveRolePermissionTree: (roleId, payload) =>
    unwrapApiResponse(apiClient.put(`/role-details/roles/${roleId}/tree`, payload)),
  createRoleWithTree: (payload) =>
    unwrapApiResponse(apiClient.post('/role-details/roles/create-tree', payload)),
  getAvailablePermissions: (roleId, moduleId, menuId) =>
    unwrapApiResponse(apiClient.get(`/role-details/roles/${roleId}/available-permissions`, {
      params: { moduleId, menuId },
    })),
  removeMenuPermissions: (roleId, moduleId, menuId) =>
    unwrapApiResponse(apiClient.delete(`/role-details/roles/${roleId}/menus/${menuId}`, {
      params: { moduleId },
    })),
  removePermission: (roleDetailId, permissionId) =>
    unwrapApiResponse(apiClient.delete(`/role-details/${roleDetailId}/permissions/${permissionId}`)),
}
