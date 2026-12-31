/** @file Maps RoleDetail records (single Long permissionId FK to admin_permissions.id) to the Menu Assign to Role list/view model. */

export function buildRoleDetailLookups({ roles = [], modules = [], menus = [], permissions = [] }) {
  return {
    roles: new Map(roles.map((role) => [String(role.id), role.roleName])),
    modules: new Map(modules.map((module) => [String(module.id), module.moduleName])),
    menus: new Map(menus.map((menu) => [String(menu.id), menu.menuName])),
    permissions: new Map(permissions.map((permission) => [String(permission.id), permission.permissionName])),
  }
}

export function mapRoleDetailFromApi(record = {}, lookups = {}) {
  const permissionIdStr =
    record.permissionId != null && record.permissionId !== ''
      ? String(record.permissionId)
      : ''
  const permissionIds = permissionIdStr ? [permissionIdStr] : []

  return {
    ID: String(record.id ?? ''),
    ROLE_ID: String(record.roleId ?? ''),
    ROLE_NAME: lookups.roles?.get(String(record.roleId)) || String(record.roleId ?? ''),
    MODULE_ID: String(record.moduleId ?? ''),
    MODULE_NAME: lookups.modules?.get(String(record.moduleId)) || String(record.moduleId ?? ''),
    MENU_ID: String(record.menuId ?? ''),
    MENU_NAME: lookups.menus?.get(String(record.menuId)) || String(record.menuId ?? ''),
    PERMISSION_ID: permissionIdStr,
    PERMISSION_IDS: permissionIds,
    PERMISSION_NAME: permissionIdStr
      ? (lookups.permissions?.get(permissionIdStr) || permissionIdStr)
      : '-',
    STATUS: String(record.status ?? 1),
    API_RECORD: record,
  }
}
