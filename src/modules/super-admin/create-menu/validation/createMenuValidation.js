/**
 * @file Validation schema and constants for Create Menu (ADMIN_MENUES).
 */

export const MENU_TABLE = 'MENUES'

export const initialMenuValues = {
  MENU_NAME: '',
  IS_PARENT: '0',
  PARENT_MENU_ID: '',
  PARENT_MENU_NAME: '',
  IS_TOP_MENU: '0',
  MODULE_ID: '',
  MODULE_NAME: '',
  PERMISSION_NAME: '',
  SORT_ORDER: '1',
  ROUTE_NAME: '',
  STATUS: '1',
}

export function createInitialMenuPermissionRow(overrides = {}, defaultIndex = 1) {
  return {
    _ROW_ID: `perm_row_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
    ID: '',
    PERMISSION_NAME: '',
    PERMISSION_KEYWORD: '',
    SORT_ORDER: String(defaultIndex),
    STATUS: '1',
    IN_USE: false,
    ...overrides,
  }
}

export function validateMenu(values, existingMenuNames = [], permissionRows = null) {
  const normalizedValues = {
    MENU_NAME: String(values.MENU_NAME ?? '').trim(),
    IS_PARENT: String(values.IS_PARENT) === '1' ? '1' : '0',
    PARENT_MENU_ID: String(values.PARENT_MENU_ID ?? '').trim(),
    PARENT_MENU_NAME: String(values.PARENT_MENU_NAME ?? '').trim(),
    IS_TOP_MENU: String(values.IS_TOP_MENU) === '1' ? '1' : '0',
    MODULE_ID: String(values.MODULE_ID ?? '').trim(),
    MODULE_NAME: String(values.MODULE_NAME ?? '').trim(),
    PERMISSION_NAME: String(values.PERMISSION_NAME ?? '').trim(),
    SORT_ORDER: values.SORT_ORDER != null ? String(values.SORT_ORDER).trim() : '',
    ROUTE_NAME: String(values.ROUTE_NAME ?? '').trim(),
    STATUS: String(values.STATUS) === '0' ? '0' : '1',
  }
  const errors = {}

  if (normalizedValues.IS_TOP_MENU === '1') {
    normalizedValues.IS_PARENT = '1'
    normalizedValues.PARENT_MENU_ID = ''
    normalizedValues.ROUTE_NAME = '#'
  }

  if (!normalizedValues.MODULE_ID) {
    errors.MODULE_ID = 'Module Name is required.'
  }

  if (!normalizedValues.MENU_NAME) {
    errors.MENU_NAME = 'Menu Name is required.'
  } else if (normalizedValues.MENU_NAME.length < 2) {
    errors.MENU_NAME = 'Menu Name must be at least 2 characters.'
  } else if (normalizedValues.MENU_NAME.length > 100) {
    errors.MENU_NAME = 'Menu Name must not exceed 100 characters.'
  } else if (
    existingMenuNames.some(
      (name) => String(name).trim().toLowerCase() === normalizedValues.MENU_NAME.toLowerCase(),
    )
  ) {
    errors.MENU_NAME = 'Menu Name must be unique.'
  }

  let normalizedRows = permissionRows
  if (normalizedValues.IS_TOP_MENU === '0') {
    if (!normalizedValues.PARENT_MENU_ID) {
      errors.PARENT_MENU_ID = 'Parent Menu is required.'
    }
    if (Array.isArray(permissionRows)) {
      const subRows = {}
      const seenNames = new Map()
      const duplicateNameRowIds = new Set()

      permissionRows.forEach((row) => {
        const cleanName = String(row.PERMISSION_NAME ?? '').trim().toLowerCase()
        if (cleanName) {
          if (seenNames.has(cleanName)) {
            duplicateNameRowIds.add(row._ROW_ID)
            duplicateNameRowIds.add(seenNames.get(cleanName))
          } else {
            seenNames.set(cleanName, row._ROW_ID)
          }
        }
      })

      normalizedRows = permissionRows.map((row, idx) => {
        const rowErrors = {}
        const pName = String(row.PERMISSION_NAME ?? '').trim()
        const pKeyword = String(row.PERMISSION_KEYWORD ?? '').trim()
        const pStatus = String(row.STATUS) === '0' ? '0' : '1'

        if (!pName) {
          rowErrors.PERMISSION_NAME = 'Permission Name is required.'
        } else if (pName.length < 2) {
          rowErrors.PERMISSION_NAME = 'Permission Name must be at least 2 characters.'
        } else if (pName.length > 100) {
          rowErrors.PERMISSION_NAME = 'Permission Name must not exceed 100 characters.'
        } else if (duplicateNameRowIds.has(row._ROW_ID)) {
          rowErrors.PERMISSION_NAME = 'Permission Name must be unique in this menu.'
        }

        if (!pKeyword) {
          rowErrors.PERMISSION_KEYWORD = 'Permission Keyword is required.'
        } else if (pKeyword.length > 100) {
          rowErrors.PERMISSION_KEYWORD = 'Permission Keyword must not exceed 100 characters.'
        }

        if (Object.keys(rowErrors).length > 0) {
          subRows[row._ROW_ID] = rowErrors
        }

        return {
          ...row,
          PERMISSION_NAME: pName,
          PERMISSION_KEYWORD: pKeyword,
          SORT_ORDER: String(idx + 1),
          STATUS: pStatus,
        }
      })

      if (normalizedValues.IS_PARENT === '0' && normalizedRows.length === 0) {
        errors.PERMISSIONS = 'Add at least one Menu Permission row.'
      }
      if (Object.keys(subRows).length > 0) {
        errors.subRows = subRows
      }
    }

    if (!normalizedValues.ROUTE_NAME) {
      errors.ROUTE_NAME = 'Route Name is required.'
    } else if (normalizedValues.ROUTE_NAME.length < 2) {
      errors.ROUTE_NAME = 'Route Name must be at least 2 characters.'
    } else if (normalizedValues.ROUTE_NAME.length > 100) {
      errors.ROUTE_NAME = 'Route Name must not exceed 100 characters.'
    }
  } else if (Array.isArray(permissionRows)) {
    normalizedRows = []
  }

  if (normalizedValues.SORT_ORDER !== '') {
    const num = Number(normalizedValues.SORT_ORDER)
    if (Number.isNaN(num) || num < 0) {
      errors.SORT_ORDER = 'Sort Order must be a positive number'
    }
  }

  return {
    values: normalizedValues,
    rows: normalizedRows,
    errors,
    isValid: Object.keys(errors).length === 0 && (!errors.subRows || Object.keys(errors.subRows).length === 0),
  }
}
