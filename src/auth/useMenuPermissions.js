/**
 * @file Hook to evaluate action permissions (create, view, edit, list, delete, statusChange)
 * for the active menu based on RootLayout's resolved admin/RoleDetail permissions.
 */
import { useOutletContext } from 'react-router-dom'
import { hasMenuPermission } from '../components/shared_layout/menuUtils'

export function useMenuPermissions(menuRoute) {
  const outletCtx = useOutletContext() || {}
  const isAdmin = outletCtx.isAdmin !== false
  const allowedMenus = Array.isArray(outletCtx.allowedMenus)
    ? outletCtx.allowedMenus
    : []

  return {
    isAdmin,
    canCreate: hasMenuPermission(isAdmin, allowedMenus, menuRoute, ['create']),
    canBulkEntry: hasMenuPermission(isAdmin, allowedMenus, menuRoute, [
      'bulk_entry',
      'bulk_create',
      'bulk',
    ]),
    canView: hasMenuPermission(isAdmin, allowedMenus, menuRoute, ['view']),
    canEdit: hasMenuPermission(isAdmin, allowedMenus, menuRoute, ['edit', 'update']),
    canList: hasMenuPermission(isAdmin, allowedMenus, menuRoute, ['list']),
    canDelete: isAdmin && hasMenuPermission(isAdmin, allowedMenus, menuRoute, ['delete']),
    canStatusChange: hasMenuPermission(isAdmin, allowedMenus, menuRoute, [
      'status_change',
      'change_status',
      'status',
    ]),
  }
}

export default useMenuPermissions
