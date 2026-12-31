/**
 * @file Helper utilities for matching active navigation routes and menu items.
 */

export function isPathMatching(item, pathname) {
  if (!item || !pathname) return false

  const target = item.path
  if (target) {
    if (pathname === target || pathname.startsWith(`${target}/`)) {
      return true
    }
  }

  // Support explicitly configured aliases on menu item objects
  if (Array.isArray(item.aliases)) {
    for (const alias of item.aliases) {
      if (pathname === alias || pathname.startsWith(`${alias}/`)) {
        return true
      }
    }
  }

  // Accounts module: Customer Information shortcuts & aliases
  if (target === '/accounts/voucher-setup/customer') {
    if (
      pathname === '/accounts/customer' ||
      pathname.startsWith('/accounts/customer/') ||
      pathname === '/accounts/customer-info' ||
      pathname.startsWith('/accounts/customer-info/')
    ) {
      return true
    }
  }

  // Accounts module: Supplier Information shortcuts & aliases
  if (target === '/accounts/voucher-setup/supplier') {
    if (
      pathname === '/accounts/supplier' ||
      pathname.startsWith('/accounts/supplier/') ||
      pathname === '/accounts/supplier-info' ||
      pathname.startsWith('/accounts/supplier-info/')
    ) {
      return true
    }
  }

  // Accounts module: Chart of Accounts shortcut
  if (target === '/accounts/voucher-setup/chart-of-accounts') {
    if (
      pathname === '/accounts/chart-of-accounts' ||
      pathname.startsWith('/accounts/chart-of-accounts/')
    ) {
      return true
    }
  }

  // Accounts module: Lookup Type shortcut
  if (target === '/accounts/voucher-setup/lookup') {
    if (
      pathname === '/accounts/voucher-setup/lookup-type' ||
      pathname.startsWith('/accounts/voucher-setup/lookup-type/')
    ) {
      return true
    }
  }

  // HRIS module: HR Lookup Value sub-routes belong to HR Lookup Type menu
  if (target === '/hris/hr-lookup-settings/hr-lookup-type') {
    if (
      pathname === '/hris/hr-lookup-settings/hr-lookup-value' ||
      pathname.startsWith('/hris/hr-lookup-settings/hr-lookup-value/')
    ) {
      return true
    }
  }

  // HRIS module: Create User from Employee belongs to Employee Information menu
  if (target === '/hris/hris-forms/employee-information') {
    if (
      pathname === '/hris/hris-forms/user-creation-from-employee' ||
      pathname.startsWith('/hris/hris-forms/user-creation-from-employee/')
    ) {
      return true
    }
  }

  // Super Admin legacy short URLs
  if (target === '/super-admin/role-creation/role') {
    if (pathname === '/super-admin/role' || pathname.startsWith('/super-admin/role/')) {
      return true
    }
  }

  if (target === '/super-admin/user-creation/user') {
    if (pathname === '/super-admin/user' || pathname.startsWith('/super-admin/user/')) {
      return true
    }
  }

  return false
}

function normalizeRoute(value) {
  return String(value ?? '').trim().replace(/\/+$/, '').toLowerCase()
}

function normalizeText(value) {
  return String(value ?? '').trim().replace(/\s+/g, ' ').toLowerCase()
}

function normalizeSlug(value) {
  return String(value ?? '').trim().toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
}

function collectLeafRoutes(items, routes = new Set()) {
  for (const item of items || []) {
    if (item.children?.length) {
      collectLeafRoutes(item.children, routes)
      continue
    }
    if (item.path) routes.add(normalizeRoute(item.path))
    if (Array.isArray(item.aliases)) {
      item.aliases.forEach((alias) => {
        if (alias) routes.add(normalizeRoute(alias))
      })
    }
  }
  return routes
}

const PERMISSION_PROTECTED_CRUD_ROUTES = [
  '/item/item-specification',
  '/item/item-attribute',
  '/item/item-category',
  '/item/item-uom',
  '/item/item-brand',
  '/item/item-store',
  '/item/item-warehouse',
  '/item/item-master',
]

function normalizeKeyword(value) {
  return String(value ?? '').trim().toLowerCase().replace(/[\s-]+/g, '_')
}

export function findAllowedMenuEntry(allowedMenus = [], routeOrName = '') {
  if (!Array.isArray(allowedMenus) || allowedMenus.length === 0) return null
  const normRoute = normalizeRoute(routeOrName)
  const normName = normalizeText(routeOrName)
  const normSlug = normalizeSlug(routeOrName)

  return (
    allowedMenus.find((entry) => normalizeRoute(entry?.routeName) === normRoute)
    || allowedMenus.find(
      (entry) =>
        normalizeText(entry?.menuName) === normName
        || (normSlug && normalizeSlug(entry?.menuName) === normSlug),
    )
    || null
  )
}

export function hasMenuPermission(isAdmin, allowedMenus = [], menuRoute = '', actionKeyword = '') {
  if (isAdmin) return true
  const entry = findAllowedMenuEntry(allowedMenus, menuRoute)
  if (!entry) return false

  const rawActions = Array.isArray(actionKeyword) ? actionKeyword : [actionKeyword]
  const targets = rawActions.map(normalizeKeyword).filter(Boolean)
  if (targets.length === 0) return true

  const keywords = [
    ...String(entry.permissionKeywords ?? '').split(','),
    ...String(entry.permissionNames ?? '').split(','),
  ]
    .map(normalizeKeyword)
    .filter(Boolean)

  return targets.some((target) =>
    keywords.some((kw) => kw === target || kw.endsWith(`_${target}`)),
  )
}

/**
 * Filters recursive sidebar navigation items when logged-in user is not admin
 * (is_admin === false), matching admin_menues assigned to the user's role_id.
 */
export function filterMenuByAllowedMenus(items, allowedMenus = []) {
  if (!Array.isArray(items) || items.length === 0) return []
  if (!Array.isArray(allowedMenus) || allowedMenus.length === 0) return []

  const knownLeafRoutes = collectLeafRoutes(items)
  const allowedRoutes = new Set()
  const allowedNames = new Set()
  const allowedSlugs = new Set()

  allowedMenus.forEach((entry) => {
    const route = normalizeRoute(entry?.routeName)
    const menuName = normalizeText(entry?.menuName)
    const menuSlug = normalizeSlug(entry?.menuName)
    const hasKnownRoute = Boolean(route) && knownLeafRoutes.has(route)

    if (hasKnownRoute) {
      allowedRoutes.add(route)
    } else {
      if (route) allowedRoutes.add(route)
      if (menuName) allowedNames.add(menuName)
      if (menuSlug) allowedSlugs.add(menuSlug)
    }
  })

  const filterTree = (nodes) => nodes.reduce((result, node) => {
    if (node.children?.length) {
      const nextChildren = filterTree(node.children)
      if (nextChildren.length > 0) {
        result.push({ ...node, children: nextChildren })
      }
      return result
    }

    const candidates = [node.path, ...(Array.isArray(node.aliases) ? node.aliases : [])]
      .map(normalizeRoute)
      .filter(Boolean)
    const routeMatched = candidates.some((candidate) => allowedRoutes.has(candidate))
    const nameMatched =
      allowedNames.has(normalizeText(node.label))
      || allowedSlugs.has(normalizeSlug(node.label))
      || allowedNames.has(normalizeText(node.key))

    if (routeMatched || nameMatched) {
      // If user lacks List permission on a CRUD-permission menu but has Create or Bulk Entry
      // permission, point the sidebar link to the page they are authorized for.
      const matchedBase = PERMISSION_PROTECTED_CRUD_ROUTES.find(
        (base) => normalizeRoute(node.path) === base,
      )
      if (matchedBase) {
        const canList = hasMenuPermission(false, allowedMenus, matchedBase, 'list')
        const canCreate = hasMenuPermission(false, allowedMenus, matchedBase, 'create')
        const canBulkEntry = hasMenuPermission(false, allowedMenus, matchedBase, [
          'bulk_entry',
          'bulk_create',
          'bulk',
        ])
        if (!canList && (canCreate || canBulkEntry)) {
          result.push({
            ...node,
            path: canCreate ? `${matchedBase}/create` : `${matchedBase}/bulk-create`,
            aliases: [matchedBase, ...(Array.isArray(node.aliases) ? node.aliases : [])],
          })
          return result
        }
      }
      result.push(node)
    }
    return result
  }, [])

  return filterTree(items)
}

function checkProtectedCrudSubRoutePermission(normalizedPath, allowedMenus = []) {
  const base = PERMISSION_PROTECTED_CRUD_ROUTES.find(
    (route) => normalizedPath === route || normalizedPath.startsWith(`${route}/`),
  )
  if (!base) {
    return null
  }
  if (normalizedPath === base) {
    return hasMenuPermission(false, allowedMenus, base, 'list')
  }
  if (normalizedPath === `${base}/create`) {
    return hasMenuPermission(false, allowedMenus, base, 'create')
  }
  if (normalizedPath === `${base}/bulk-create`) {
    return hasMenuPermission(false, allowedMenus, base, ['bulk_entry', 'bulk_create', 'bulk'])
  }
  if (normalizedPath.endsWith('/edit') && normalizedPath.startsWith(`${base}/`)) {
    return hasMenuPermission(false, allowedMenus, base, ['edit', 'update'])
  }
  if (normalizedPath.endsWith('/view') && normalizedPath.startsWith(`${base}/`)) {
    return hasMenuPermission(false, allowedMenus, base, 'view')
  }
  return false
}

/**
 * Checks whether a browser pathname is authorized by the user's allowed menu tree
 * or directly by any allowed routeName from admin_role_details -> admin_menues.
 */
export function isRouteAuthorized(visibleMenu = [], pathname = '/', allowedMenus = []) {
  const cleanPath = String(pathname || '/').trim()
  if (cleanPath === '/' || cleanPath === '/change-password') {
    return true
  }

  const normalizedPath = normalizeRoute(cleanPath)
  const crudAuthorized = checkProtectedCrudSubRoutePermission(normalizedPath, allowedMenus)
  if (crudAuthorized !== null) {
    return crudAuthorized
  }

  const walk = (nodes) => {
    for (const node of nodes || []) {
      if (node.children?.length) {
        if (walk(node.children)) return true
        continue
      }
      if (isPathMatching(node, cleanPath)) {
        return true
      }
    }
    return false
  }

  if (walk(visibleMenu)) {
    return true
  }

  return (allowedMenus || []).some((entry) => {
    const route = normalizeRoute(entry?.routeName)
    if (!route) return false
    return normalizedPath === route || normalizedPath.startsWith(`${route}/`)
  })
}

