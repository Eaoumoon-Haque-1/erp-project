/** @file Role API mapping and grouped-permission response flattening. */
export function mapRoleFromApi(record = {}) {
  return {
    ID: String(record.id ?? ''),
    BG_ID: record.bgId != null ? String(record.bgId) : '',
    BU_ID: record.buId != null ? String(record.buId) : '',
    PERMISSION_NAME: record.roleName ?? '',
    ROLE_CODE: record.roleCode ?? '',
    STATUS: String(record.status ?? 1),
  }
}

export function mapRoleToApi(values) {
  const parsedBgId = values.BG_ID !== '' && values.BG_ID != null ? Number(values.BG_ID) : null
  const parsedBuId = values.BU_ID !== '' && values.BU_ID != null ? Number(values.BU_ID) : null
  return {
    ...(parsedBgId && !Number.isNaN(parsedBgId) ? { bgId: parsedBgId } : {}),
    ...(parsedBuId && !Number.isNaN(parsedBuId) ? { buId: parsedBuId } : {}),
    roleName: values.PERMISSION_NAME,
    roleCode: values.ROLE_CODE ? String(values.ROLE_CODE).trim() : null,
    status: Number(values.STATUS),
  }
}

export function flattenRolePermissions(response = {}) {
  return (response.assignedPermissions || []).flatMap((group) =>
    (group.permissions || []).map((permission) => ({
      ID: `${permission.roleDetailId ?? group.id}-${permission.id}`,
      ROLE_DETAIL_ID: String(permission.roleDetailId ?? group.id),
      MODULE_ID: String(group.moduleId),
      MODULE_NAME: group.moduleName,
      MENU_ID: String(group.menuId),
      MENU_NAME: group.menuName,
      PERMISSION_ID: String(permission.id),
      PERMISSION_NAME: permission.permissionName,
    })),
  )
}
