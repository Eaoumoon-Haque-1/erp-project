/**
 * @file Create Menu Bulk Entry page (mirrors ItemSpecificationBulkCreate).
 * Supports selecting a Module, adding multiple menus with drag-to-reorder rows,
 * instant duplicate validation, per-row Menu Permission popup saving to
 * admin_menues & admin_permissions while staying on page, and updating previous saved menus.
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getApiErrorMessage } from '../../../../api/errors'
import FormPage from '../../../../components/shared/FormPage'
import SearchableSelect from '../../../../components/shared/SearchableSelect'
import { confirmAction, showError, showSuccess } from '../../../../components/shared/actionAlerts'
import { getNextSortOrder } from '../../../../utils/sortOrder'
import { modulesApi } from '../../module/api/moduleApi'
import { menusApi } from '../api/menuApi'
import MenuPermissionModal from '../components/MenuPermissionModal'
import { mapMenuToApi } from '../data/menuApiMapper'

const listPath = '/super-admin/menu-creation/create-menu'

let rowKeyCounter = 1
function createRow(sortOrder = 1) {
  rowKeyCounter += 1
  return {
    _key: `bulk-menu-${Date.now()}-${rowKeyCounter}`,
    ID: '',
    MENU_NAME: '',
    IS_TOP_MENU: '0',
    IS_PARENT: '0',
    PARENT_MENU_ID: '',
    ROUTE_NAME: '',
    SORT_ORDER: String(sortOrder),
    STATUS: '1',
    PERMISSIONS: null,
    SAVED_SNAPSHOT: null,
  }
}

function mapPermissionsFromResponse(perms) {
  if (!Array.isArray(perms)) return []
  return perms.map((perm, idx) => ({
    _ROW_ID: perm.id != null ? `perm_${perm.id}` : `perm_row_${idx}_${Date.now()}`,
    ID: perm.id != null ? String(perm.id) : '',
    PERMISSION_NAME: perm.permissionName ?? '',
    PERMISSION_KEYWORD: perm.permissionKeyword ?? '',
    SORT_ORDER: perm.sortOrder != null ? String(Number(perm.sortOrder)) : String(idx + 1),
    STATUS: perm.status != null ? String(perm.status) : '1',
    IN_USE: Boolean(perm.inUse),
  }))
}

function buildRowSnapshot(row, modId) {
  const isTop = String(row.IS_TOP_MENU ?? '0') === '1'
  return JSON.stringify({
    MODULE_ID: String(modId || ''),
    MENU_NAME: String(row.MENU_NAME || '').trim(),
    IS_TOP_MENU: isTop ? '1' : '0',
    IS_PARENT: isTop ? '1' : String(row.IS_PARENT ?? '0'),
    PARENT_MENU_ID: isTop ? '' : String(row.PARENT_MENU_ID || ''),
    ROUTE_NAME: isTop ? '#' : String(row.ROUTE_NAME || '').trim(),
    SORT_ORDER: String(row.SORT_ORDER ?? ''),
    STATUS: String(row.STATUS ?? '1'),
  })
}

function applySavedRecordToRow(row, savedRecord, modId) {
  if (!savedRecord) return row
  const nextRow = {
    ...row,
    ID: savedRecord.id != null ? String(savedRecord.id) : row.ID,
    MENU_NAME: savedRecord.menuName ?? row.MENU_NAME,
    IS_TOP_MENU: savedRecord.isTopMenu != null ? String(savedRecord.isTopMenu) : row.IS_TOP_MENU,
    IS_PARENT: savedRecord.isParent != null ? String(savedRecord.isParent) : row.IS_PARENT,
    PARENT_MENU_ID: savedRecord.parentMenuId != null ? String(savedRecord.parentMenuId) : '',
    ROUTE_NAME: savedRecord.routeName ?? row.ROUTE_NAME,
    SORT_ORDER: savedRecord.sortOrder != null ? String(Number(savedRecord.sortOrder)) : row.SORT_ORDER,
    STATUS: savedRecord.status != null ? String(savedRecord.status) : row.STATUS,
    PERMISSIONS: mapPermissionsFromResponse(savedRecord.permissions),
  }
  nextRow.SAVED_SNAPSHOT = buildRowSnapshot(nextRow, modId)
  return nextRow
}

function inputClass(hasError) {
  return [
    'w-full h-8 px-2.5 py-1 border rounded text-xs text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-1 transition-colors',
    hasError
      ? 'border-rose-500 bg-rose-50/30 focus:ring-rose-500 focus:border-rose-500'
      : 'border-gray-300 bg-white focus:ring-teal-500 focus:border-teal-500',
  ].join(' ')
}

function CreateMenuBulkCreate() {
  const navigate = useNavigate()
  const [moduleId, setModuleId] = useState('')
  const [moduleOptions, setModuleOptions] = useState([])
  const [parentMenuOptions, setParentMenuOptions] = useState([])
  const [baseSortOrder, setBaseSortOrder] = useState(1)
  const [existingMenuMap, setExistingMenuMap] = useState(() => new Map())
  const [rows, setRows] = useState(() => [createRow(1)])
  const [showRequiredErrors, setShowRequiredErrors] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [modalSubmitting, setModalSubmitting] = useState(false)
  const [permissionModalKey, setPermissionModalKey] = useState(null)
  const [draggedIndex, setDraggedIndex] = useState(null)
  const [dragOverIndex, setDragOverIndex] = useState(null)
  const [dragHandleIndex, setDragHandleIndex] = useState(null)
  const lastAddedInputRef = useRef(null)

  useEffect(() => {
    let active = true
    modulesApi
      .list()
      .then((modules) => {
        if (!active) return
        setModuleOptions(
          (Array.isArray(modules) ? modules : [])
            .filter((m) => String(m.status ?? 1) === '1')
            .map((m) => ({ value: String(m.id), label: m.moduleName })),
        )
      })
      .catch((err) => {
        if (active) showError(getApiErrorMessage(err, 'Unable to load modules.'))
      })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    let active = true
    if (!moduleId) {
      setParentMenuOptions([])
      setExistingMenuMap(new Map())
      setBaseSortOrder(1)
      setPermissionModalKey(null)
      setRows((prev) =>
        prev.map((row, idx) => ({
          ...row,
          ID: '',
          PARENT_MENU_ID: '',
          SORT_ORDER: String(1 + idx),
          PERMISSIONS: null,
          SAVED_SNAPSHOT: null,
        })),
      )
      return () => {
        active = false
      }
    }

    Promise.all([
      menusApi.getNextCode(moduleId).catch(() => null),
      menusApi.listByModule(moduleId).catch(() =>
        menusApi.list({ moduleId }).catch(() => []),
      ),
    ]).then(([nextRes, menus]) => {
      if (!active) return

      const rawMenus = Array.isArray(menus) ? menus : menus?.content || menus?.data || []
      const menuList = rawMenus.filter(
        (m) => m.moduleId == null || String(m.moduleId) === String(moduleId),
      )

      const nextMap = new Map()
      menuList.forEach((item) => {
        const clean = String(item.menuName ?? item.menu_name ?? '').trim().toLowerCase()
        if (clean && item.id != null) {
          nextMap.set(clean, String(item.id))
        }
      })
      setExistingMenuMap(nextMap)

      setParentMenuOptions(
        menuList
          .filter((menu) => (
            (Number(menu.isParent) === 1 || Number(menu.isTopMenu) === 1)
            && Number(menu.status ?? 1) === 1
          ))
          .map((menu) => ({ value: String(menu.id), label: menu.menuName })),
      )

      let computedStart = 1
      if (nextRes?.nextSortOrder != null && !Number.isNaN(Number(nextRes.nextSortOrder))) {
        computedStart = Math.max(1, Math.floor(Number(nextRes.nextSortOrder)))
      } else if (menuList.length > 0) {
        const nextStr = getNextSortOrder(menuList)
        if (!Number.isNaN(Number(nextStr))) {
          computedStart = Math.max(1, Math.floor(Number(nextStr)))
        }
      }

      setBaseSortOrder(computedStart)
      setPermissionModalKey(null)
      setRows((prev) =>
        prev.map((row, idx) => ({
          ...row,
          ID: '',
          PARENT_MENU_ID: '',
          SORT_ORDER: String(computedStart + idx),
          PERMISSIONS: null,
          SAVED_SNAPSHOT: null,
        })),
      )
    })

    return () => {
      active = false
    }
  }, [moduleId])

  const selectedModuleLabel = useMemo(
    () => moduleOptions.find((opt) => opt.value === String(moduleId))?.label || '',
    [moduleId, moduleOptions],
  )

  const validateSingleRowFields = (row, index, duplicateOtherIndexMap) => {
    const rowErr = {}
    const trimmedName = String(row.MENU_NAME || '').trim()
    const normalized = trimmedName.toLowerCase()
    const existingId = normalized ? existingMenuMap.get(normalized) : null

    if (!trimmedName) {
      if (showRequiredErrors) {
        rowErr.MENU_NAME = 'Menu Name is required'
      }
    } else if (trimmedName.length < 2) {
      rowErr.MENU_NAME = 'Menu Name must be at least 2 characters'
    } else if (trimmedName.length > 100) {
      rowErr.MENU_NAME = 'Menu Name cannot exceed 100 characters'
    } else if (existingId != null && String(existingId) !== String(row.ID || '')) {
      rowErr.MENU_NAME = `"${trimmedName}" already exists in selected Module.`
    } else if (duplicateOtherIndexMap.has(normalized) && duplicateOtherIndexMap.get(normalized) !== index) {
      const firstIdx = duplicateOtherIndexMap.get(normalized)
      rowErr.MENU_NAME = `Duplicate entry: "${trimmedName}" is already entered in Row #${firstIdx + 1}.`
    }

    const isTopMenu = String(row.IS_TOP_MENU) === '1'
    const trimmedRoute = String(row.ROUTE_NAME || '').trim()
    if (!isTopMenu) {
      if (showRequiredErrors && !String(row.PARENT_MENU_ID || '').trim()) {
        rowErr.PARENT_MENU_ID = 'Parent Menu is required'
      }
      if (!trimmedRoute) {
        if (showRequiredErrors) {
          rowErr.ROUTE_NAME = 'Route Name is required'
        }
      } else if (trimmedRoute.length < 2) {
        rowErr.ROUTE_NAME = 'Route Name must be at least 2 characters'
      } else if (trimmedRoute.length > 100) {
        rowErr.ROUTE_NAME = 'Route Name cannot exceed 100 characters'
      }
    }

    return rowErr
  }

  const moduleError = showRequiredErrors && !moduleId ? 'Module Name is required' : ''

  const rowErrors = useMemo(() => {
    const firstSeenIndexByName = new Map()
    rows.forEach((row, idx) => {
      const normalized = String(row.MENU_NAME || '').trim().toLowerCase()
      if (normalized && !firstSeenIndexByName.has(normalized)) {
        firstSeenIndexByName.set(normalized, idx)
      }
    })

    const errs = {}
    rows.forEach((row, index) => {
      const rowErr = validateSingleRowFields(row, index, firstSeenIndexByName)
      if (Object.keys(rowErr).length > 0) {
        errs[row._key] = rowErr
      }
    })
    return errs
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, existingMenuMap, showRequiredErrors])

  const hasAnyError = Boolean(moduleError) || Object.keys(rowErrors).length > 0

  const syncLocalCachesFromSavedRecords = (savedRecords, previousNamesById = new Map()) => {
    if (!Array.isArray(savedRecords) || savedRecords.length === 0) return

    setExistingMenuMap((prev) => {
      const next = new Map(prev)
      previousNamesById.forEach((oldName, savedId) => {
        const cleanOld = String(oldName || '').trim().toLowerCase()
        if (cleanOld && next.get(cleanOld) === String(savedId)) {
          next.delete(cleanOld)
        }
      })
      savedRecords.forEach((rec) => {
        if (rec?.id != null && rec?.menuName) {
          next.set(String(rec.menuName).trim().toLowerCase(), String(rec.id))
        }
      })
      return next
    })

    setParentMenuOptions((prev) => {
      const map = new Map(prev.map((opt) => [opt.value, opt]))
      savedRecords.forEach((rec) => {
        if (!rec?.id) return
        const idStr = String(rec.id)
        const isEligibleParent =
          (Number(rec.isParent) === 1 || Number(rec.isTopMenu) === 1)
          && Number(rec.status ?? 1) === 1
        if (isEligibleParent) {
          map.set(idStr, { value: idStr, label: rec.menuName })
        } else {
          map.delete(idStr)
        }
      })
      return Array.from(map.values())
    })
  }

  const handleRowChange = (index, field, value) => {
    setRows((prev) =>
      prev.map((row, idx) => {
        if (idx !== index) return row
        if (field === 'IS_TOP_MENU') {
          if (value === '1') {
            return { ...row, IS_TOP_MENU: '1', IS_PARENT: '1', PARENT_MENU_ID: '', ROUTE_NAME: '#' }
          }
          return { ...row, IS_TOP_MENU: '0', IS_PARENT: '0', ROUTE_NAME: row.ROUTE_NAME === '#' ? '' : row.ROUTE_NAME }
        }
        return { ...row, [field]: value }
      }),
    )
  }

  const handleAddRow = () => {
    setRows((prev) => {
      const maxSort = prev.reduce((max, r) => {
        const num = Number(r.SORT_ORDER)
        return Number.isNaN(num) ? max : Math.max(max, num)
      }, baseSortOrder - 1)
      return [...prev, createRow(maxSort + 1)]
    })
    setTimeout(() => {
      lastAddedInputRef.current?.focus()
    }, 30)
  }

  const handleRemoveRow = async (index) => {
    const targetRow = rows[index]
    if (!targetRow) return

    if (targetRow.ID) {
      const confirmed = await confirmAction({
        action: 'delete',
        entityName: 'Menu',
        title: `Delete Menu "${targetRow.MENU_NAME || targetRow.ID}"?`,
        text: 'This menu and its permissions will be permanently deleted from the database.',
      })
      if (!confirmed) return

      setSubmitting(true)
      try {
        await menusApi.delete(targetRow.ID)
        setExistingMenuMap((prev) => {
          const next = new Map(prev)
          for (const [k, v] of next.entries()) {
            if (v === String(targetRow.ID)) next.delete(k)
          }
          return next
        })
        setParentMenuOptions((prev) => prev.filter((opt) => opt.value !== String(targetRow.ID)))
        setRows((prev) => {
          const filtered = prev.filter((_, idx) => idx !== index)
          if (filtered.length === 0) {
            return [createRow(baseSortOrder)]
          }
          return filtered
        })
        showSuccess(`Menu "${targetRow.MENU_NAME}" deleted successfully.`)
      } catch (err) {
        showError(getApiErrorMessage(err, 'Unable to delete menu.'))
      } finally {
        setSubmitting(false)
      }
      return
    }

    setRows((prev) => {
      if (prev.length <= 1) return prev
      const filtered = prev.filter((_, idx) => idx !== index)
      return filtered.map((row, idx) =>
        row.ID
          ? row
          : {
              ...row,
              SORT_ORDER: String(baseSortOrder + idx),
            },
      )
    })
  }

  const handleDrop = (targetIndex) => {
    if (draggedIndex === null || draggedIndex === targetIndex) {
      setDraggedIndex(null)
      setDragOverIndex(null)
      return
    }
    setRows((prev) => {
      const updated = [...prev]
      const [moved] = updated.splice(draggedIndex, 1)
      updated.splice(targetIndex, 0, moved)
      return updated.map((row, idx) => ({
        ...row,
        SORT_ORDER: String(baseSortOrder + idx),
      }))
    })
    setDraggedIndex(null)
    setDragOverIndex(null)
  }

  const handleReset = () => {
    setModuleId('')
    setRows([createRow(1)])
    setShowRequiredErrors(false)
    setPermissionModalKey(null)
    setDraggedIndex(null)
    setDragOverIndex(null)
  }

  const validateStrictRowForSave = (row, index, firstSeenIndexByName) => {
    const msgs = []
    const trimmedName = String(row.MENU_NAME || '').trim()
    const normalized = trimmedName.toLowerCase()
    const existingId = normalized ? existingMenuMap.get(normalized) : null

    if (!trimmedName) {
      msgs.push('Menu Name is required.')
    } else if (trimmedName.length < 2) {
      msgs.push('Menu Name must be at least 2 characters.')
    } else if (trimmedName.length > 100) {
      msgs.push('Menu Name cannot exceed 100 characters.')
    } else if (existingId != null && String(existingId) !== String(row.ID || '')) {
      msgs.push(`Menu "${trimmedName}" already exists in selected Module.`)
    } else if (firstSeenIndexByName.has(normalized) && firstSeenIndexByName.get(normalized) !== index) {
      msgs.push(`Duplicate Menu Name "${trimmedName}".`)
    }

    const isTopMenu = String(row.IS_TOP_MENU) === '1'
    const trimmedRoute = String(row.ROUTE_NAME || '').trim()
    if (!isTopMenu) {
      if (!String(row.PARENT_MENU_ID || '').trim()) {
        msgs.push('Parent Menu is required.')
      }
      if (!trimmedRoute) {
        msgs.push('Route Name is required.')
      } else if (trimmedRoute.length < 2) {
        msgs.push('Route Name must be at least 2 characters.')
      } else if (trimmedRoute.length > 100) {
        msgs.push('Route Name cannot exceed 100 characters.')
      }
    }
    return msgs
  }

  const buildPayloadForRow = (row, idx, overridePermissions = undefined) => {
    const effectivePermissions =
      overridePermissions !== undefined ? overridePermissions : row.PERMISSIONS
    return mapMenuToApi(
      {
        MODULE_ID: moduleId,
        MENU_NAME: row.MENU_NAME,
        IS_TOP_MENU: row.IS_TOP_MENU ?? '0',
        IS_PARENT: String(row.IS_TOP_MENU) === '1' ? '1' : (row.IS_PARENT ?? '0'),
        PARENT_MENU_ID: String(row.IS_TOP_MENU) === '1' ? '' : (row.PARENT_MENU_ID || ''),
        ROUTE_NAME: String(row.IS_TOP_MENU) === '1' ? '#' : row.ROUTE_NAME,
        SORT_ORDER: row.SORT_ORDER !== '' ? row.SORT_ORDER : String(baseSortOrder + idx),
        STATUS: row.STATUS ?? '1',
      },
      Array.isArray(effectivePermissions) ? effectivePermissions : null,
    )
  }

  const handleOpenPermissionModal = (index) => {
    const row = rows[index]
    if (!row || !moduleId || !String(row.MENU_NAME || '').trim()) return
    setPermissionModalKey(row._key)
  }

  const handlePreserveDraftPermissions = (draftRows) => {
    if (!permissionModalKey) return
    setRows((prev) =>
      prev.map((row) =>
        row._key === permissionModalKey
          ? { ...row, PERMISSIONS: draftRows }
          : row,
      ),
    )
  }

  const handleModalSavePermissions = async (draftRows) => {
    if (!permissionModalKey) return { ok: false }
    const targetIdx = rows.findIndex((r) => r._key === permissionModalKey)
    if (targetIdx === -1) return { ok: false }
    const targetRow = rows[targetIdx]

    setShowRequiredErrors(true)
    if (!moduleId) {
      return {
        ok: false,
        preserveDraft: true,
        bannerError: 'Module Name is required before saving.',
      }
    }

    const firstSeenIndexByName = new Map()
    rows.forEach((r, idx) => {
      const normalized = String(r.MENU_NAME || '').trim().toLowerCase()
      if (normalized && !firstSeenIndexByName.has(normalized)) {
        firstSeenIndexByName.set(normalized, idx)
      }
    })

    const targetMsgs = validateStrictRowForSave(targetRow, targetIdx, firstSeenIndexByName)
    if (targetMsgs.length > 0) {
      return {
        ok: false,
        preserveDraft: true,
        bannerError: `Row #${targetIdx + 1}: ${targetMsgs.join(' ')}`,
      }
    }

    // Check any previously saved rows that have unsaved edits
    const dirtySavedIndices = []
    for (let i = 0; i < rows.length; i += 1) {
      if (i === targetIdx) continue
      const r = rows[i]
      if (r.ID && r.SAVED_SNAPSHOT !== buildRowSnapshot(r, moduleId)) {
        const msgs = validateStrictRowForSave(r, i, firstSeenIndexByName)
        if (msgs.length > 0) {
          return {
            ok: false,
            preserveDraft: true,
            bannerError: `Previous saved Row #${i + 1}: ${msgs.join(' ')}`,
          }
        }
        dirtySavedIndices.push(i)
      }
    }

    setModalSubmitting(true)
    try {
      const updatedByIndex = new Map()
      const previousNamesById = new Map()
      const savedRecords = []

      // Update any previously saved rows that were modified before saving this menu
      for (const prevIdx of dirtySavedIndices) {
        const prevRow = rows[prevIdx]
        previousNamesById.set(String(prevRow.ID), prevRow.SAVED_SNAPSHOT ? JSON.parse(prevRow.SAVED_SNAPSHOT).MENU_NAME : prevRow.MENU_NAME)
        const updatedPrev = await menusApi.update(
          prevRow.ID,
          buildPayloadForRow(prevRow, prevIdx),
        )
        updatedByIndex.set(prevIdx, updatedPrev)
        savedRecords.push(updatedPrev)
      }

      // Create or update target menu + its permissions in admin_menues and admin_permissions
      const targetPayload = buildPayloadForRow(targetRow, targetIdx, draftRows)
      let savedTarget
      if (targetRow.ID) {
        previousNamesById.set(String(targetRow.ID), targetRow.SAVED_SNAPSHOT ? JSON.parse(targetRow.SAVED_SNAPSHOT).MENU_NAME : targetRow.MENU_NAME)
        savedTarget = await menusApi.update(targetRow.ID, targetPayload)
      } else {
        savedTarget = await menusApi.create(targetPayload)
      }
      updatedByIndex.set(targetIdx, savedTarget)
      savedRecords.push(savedTarget)

      setRows((prev) =>
        prev.map((row, idx) =>
          updatedByIndex.has(idx)
            ? applySavedRecordToRow(row, updatedByIndex.get(idx), moduleId)
            : row,
        ),
      )
      syncLocalCachesFromSavedRecords(savedRecords, previousNamesById)
      setPermissionModalKey(null)

      const savedCount = Array.isArray(savedTarget?.permissions)
        ? savedTarget.permissions.length
        : draftRows.length
      const permWord = savedCount === 1 ? 'permission' : 'permissions'
      const menuLabel = savedTarget?.menuName || String(targetRow.MENU_NAME || '').trim()
      const moduleLabel = selectedModuleLabel || savedTarget?.moduleName || moduleId
      const prevCount = dirtySavedIndices.length
      const prevNote = prevCount > 0
        ? ` (${prevCount} previous ${prevCount === 1 ? 'menu' : 'menus'} updated)`
        : ''

      await showSuccess(
        `${savedCount} ${permWord} saved successfully against Module "${moduleLabel}" and Menu "${menuLabel}".${prevNote}`,
      )
      return { ok: true }
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Unable to save menu permissions.')
      return {
        ok: false,
        preserveDraft: true,
        bannerError: msg,
      }
    } finally {
      setModalSubmitting(false)
    }
  }

  const handleSubmit = async (e) => {
    e?.preventDefault?.()
    setShowRequiredErrors(true)

    const hasMissingRequired = rows.some(
      (r) =>
        !String(r.MENU_NAME || '').trim()
        || (
          String(r.IS_TOP_MENU) !== '1'
          && (!String(r.PARENT_MENU_ID || '').trim() || !String(r.ROUTE_NAME || '').trim())
        ),
    )
    if (!moduleId || hasMissingRequired || Object.keys(rowErrors).length > 0) {
      showError('Please fix the highlighted errors before saving.')
      return
    }

    const updateEntries = []
    const createEntries = []
    rows.forEach((row, idx) => {
      if (row.ID) {
        updateEntries.push({ idx, row, payload: buildPayloadForRow(row, idx) })
      } else {
        createEntries.push({ idx, row, payload: buildPayloadForRow(row, idx) })
      }
    })

    setSubmitting(true)
    try {
      const resultByIndex = new Map()
      const previousNamesById = new Map()
      const savedRecords = []

      for (const entry of updateEntries) {
        previousNamesById.set(
          String(entry.row.ID),
          entry.row.SAVED_SNAPSHOT ? JSON.parse(entry.row.SAVED_SNAPSHOT).MENU_NAME : entry.row.MENU_NAME,
        )
        const updated = await menusApi.update(entry.row.ID, entry.payload)
        resultByIndex.set(entry.idx, updated)
        savedRecords.push(updated)
      }

      if (createEntries.length > 0) {
        const createPayloads = createEntries.map((entry) => entry.payload)
        let createdList = []
        try {
          const res = await menusApi.createBulk(createPayloads)
          createdList = Array.isArray(res) ? res : []
        } catch (bulkErr) {
          const status = bulkErr?.response?.status
          if (status === 404 || status === 405) {
            for (const payload of createPayloads) {
              const single = await menusApi.create(payload)
              createdList.push(single)
            }
          } else {
            throw bulkErr
          }
        }
        createEntries.forEach((entry, k) => {
          const created = createdList[k]
          if (created) {
            resultByIndex.set(entry.idx, created)
            savedRecords.push(created)
          }
        })
      }

      setRows((prev) =>
        prev.map((row, idx) =>
          resultByIndex.has(idx)
            ? applySavedRecordToRow(row, resultByIndex.get(idx), moduleId)
            : row,
        ),
      )
      syncLocalCachesFromSavedRecords(savedRecords, previousNamesById)

      const createdCount = createEntries.length
      const updatedCount = updateEntries.length
      const parts = []
      if (createdCount > 0) parts.push(`${createdCount} ${createdCount === 1 ? 'menu created' : 'menus created'}`)
      if (updatedCount > 0) parts.push(`${updatedCount} ${updatedCount === 1 ? 'previous menu updated' : 'previous menus updated'}`)
      const moduleNote = selectedModuleLabel ? ` under Module "${selectedModuleLabel}"` : ''
      await showSuccess(`${parts.join(' and ')} successfully${moduleNote}.`)
      navigate(listPath)
    } catch (err) {
      showError(getApiErrorMessage(err, 'Unable to save bulk menus.'))
    } finally {
      setSubmitting(false)
    }
  }

  const activeModalRow = permissionModalKey
    ? rows.find((r) => r._key === permissionModalKey) || null
    : null

  return (
    <FormPage
      title={'Bulk Entry - Create Menu'}
      subtitle={'Add multiple menus in order with drag-to-reorder, instant duplicate check, and inline menu permissions'}
      backTo={listPath}
      backLabel={'Back to List'}
      hideCreate={true}
      hideActions={true}
    >
      <div className={'space-y-4 max-w-7xl'}>
        <div className={'bg-white rounded-lg border border-gray-200 shadow-sm p-5 space-y-4'}>
          {/* Module Selector */}
          <div className={'max-w-sm'}>
            <label className={'block text-xs font-semibold text-gray-700 mb-1'}>
              Module Name<span className={'text-rose-500 ml-0.5'}>*</span>
            </label>
            <SearchableSelect
              id={'bulk-module-id'}
              name={'MODULE_ID'}
              value={moduleId}
              options={moduleOptions}
              placeholder={'--Select/Write Module--'}
              disabled={submitting}
              error={Boolean(moduleError)}
              hidePlaceholderOption
              hideOptionCode
              inputClassName={'!h-8'}
              onChange={(val) => setModuleId(val)}
            />
            {moduleError && (
              <p className={'text-[11px] text-rose-600 mt-1 font-medium'}>{moduleError}</p>
            )}
          </div>

          <div className={'flex flex-wrap items-center justify-between gap-2 pt-1 pb-3 border-b border-gray-100'}>
            <div className={'flex items-center gap-2'}>
              <div className={'w-1.5 h-4 bg-[#1565c0] rounded-full'} />
              <h3 className={'text-sm font-semibold text-gray-800 tracking-tight'}>
                Menus ({rows.length})
              </h3>
              <span className={'text-[11px] text-gray-400'}>
                Drag rows using ≡ to reorder before saving
              </span>
            </div>
          </div>

          {/* Bulk Entry Table */}
          <div className={'overflow-x-auto'}>
            <table className={'w-full text-left border-collapse text-xs'}>
              <thead>
                <tr className={'bg-gray-100/80 border-b border-gray-200 text-gray-700 font-semibold'}>
                  <th className={'py-2.5 px-2 w-10 text-center select-none'} title={'Drag to reorder'}>≡</th>
                  <th className={'py-2.5 px-2 w-14 text-center'}>SL</th>
                  <th className={'py-2.5 px-2 min-w-[175px]'}>
                    Menu Name<span className={'text-rose-500 ml-0.5'}>*</span>
                  </th>
                  <th className={'py-2.5 px-2 w-28 text-center'}>Is Top Menu?</th>
                  <th className={'py-2.5 px-2 w-28 text-center'}>Is Parent Menu?</th>
                  <th className={'py-2.5 px-2 min-w-[150px]'}>
                    Parent Menu<span className={'text-rose-500 ml-0.5'}>*</span>
                  </th>
                  <th className={'py-2.5 px-2 min-w-[180px]'}>
                    Route Name<span className={'text-rose-500 ml-0.5'}>*</span>
                  </th>
                  <th className={'py-2.5 px-2 w-22 text-center'}>Sort Order</th>
                  <th className={'py-2.5 px-2 w-26 text-center'}>Is Active?</th>
                  <th className={'py-2.5 px-2 min-w-[185px] text-center'}>Action</th>
                </tr>
              </thead>
              <tbody className={'divide-y divide-gray-100'}>
                {rows.map((row, index) => {
                  const err = rowErrors[row._key] || {}
                  const isDragging = draggedIndex === index
                  const isDragTarget = dragOverIndex === index && draggedIndex !== index
                  const hasModuleAndMenu = Boolean(moduleId) && Boolean(String(row.MENU_NAME || '').trim())
                  const showAddPermissionBtn = hasModuleAndMenu && String(row.IS_TOP_MENU) !== '1'
                  const permCount = Array.isArray(row.PERMISSIONS) ? row.PERMISSIONS.length : 0

                  return (
                    <tr
                      key={row._key}
                      draggable={!submitting && dragHandleIndex === index}
                      onDragStart={(e) => {
                        setDraggedIndex(index)
                        e.dataTransfer.effectAllowed = 'move'
                      }}
                      onDragOver={(e) => {
                        e.preventDefault()
                        e.dataTransfer.dropEffect = 'move'
                        if (dragOverIndex !== index) setDragOverIndex(index)
                      }}
                      onDragLeave={() => {
                        if (dragOverIndex === index) setDragOverIndex(null)
                      }}
                      onDrop={(e) => {
                        e.preventDefault()
                        handleDrop(index)
                      }}
                      onDragEnd={() => {
                        setDraggedIndex(null)
                        setDragOverIndex(null)
                        setDragHandleIndex(null)
                      }}
                      className={[
                        'transition-colors',
                        isDragging ? 'opacity-45 bg-gray-50' : '',
                        isDragTarget ? 'bg-teal-50/70 border-t-2 border-teal-500' : '',
                      ].join(' ')}
                    >
                      <td
                        className={'py-2 px-2 text-center text-gray-400 hover:text-teal-700 cursor-grab active:cursor-grabbing select-none text-base'}
                        title={'Drag to reorder'}
                        onMouseDown={() => setDragHandleIndex(index)}
                        onMouseUp={() => setDragHandleIndex(null)}
                      >
                        ≡
                      </td>

                      <td className={'py-2 px-2 text-center font-mono font-semibold text-gray-600'}>
                        <div className={'flex flex-col items-center gap-0.5'}>
                          <span>{index + 1}</span>
                          {row.ID && (
                            <span className={'px-1 py-0.2 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[9px] font-sans font-semibold leading-tight'}>
                              Saved
                            </span>
                          )}
                        </div>
                      </td>

                      <td className={'py-2 px-2 align-top'}>
                        <input
                          ref={index === rows.length - 1 ? lastAddedInputRef : null}
                          type={'text'}
                          maxLength={100}
                          value={row.MENU_NAME}
                          onChange={(e) => handleRowChange(index, 'MENU_NAME', e.target.value)}
                          placeholder={'Enter menu name'}
                          className={inputClass(Boolean(err.MENU_NAME))}
                        />
                        {err.MENU_NAME && (
                          <p className={'text-[11px] text-rose-600 mt-1 font-medium'}>{err.MENU_NAME}</p>
                        )}
                      </td>

                      <td className={'py-2 px-2 align-top'}>
                        <div className={'flex items-center justify-center h-8'}>
                          <label className={'erp-switch-field cursor-pointer !h-8 !w-auto !text-xs gap-1.5 flex items-center'}>
                            <input
                              className={'erp-switch-control'}
                              type={'checkbox'}
                              role={'switch'}
                              checked={String(row.IS_TOP_MENU ?? '0') === '1'}
                              disabled={submitting}
                              onChange={(e) =>
                                handleRowChange(index, 'IS_TOP_MENU', e.target.checked ? '1' : '0')
                              }
                            />
                            <span className={'text-xs font-medium text-gray-700 select-none'}>
                              {String(row.IS_TOP_MENU ?? '0') === '1' ? 'Yes' : 'No'}
                            </span>
                          </label>
                        </div>
                      </td>

                      <td className={'py-2 px-2 align-top'}>
                        <div className={'flex items-center justify-center h-8'}>
                          <label
                            className={[
                              'erp-switch-field !h-8 !w-auto !text-xs gap-1.5 flex items-center',
                              submitting || String(row.IS_TOP_MENU) === '1'
                                ? '!cursor-not-allowed opacity-60'
                                : 'cursor-pointer',
                            ].join(' ')}
                          >
                            <input
                              className={'erp-switch-control'}
                              type={'checkbox'}
                              role={'switch'}
                              checked={String(row.IS_TOP_MENU) === '1' || String(row.IS_PARENT ?? '0') === '1'}
                              disabled={submitting || String(row.IS_TOP_MENU) === '1'}
                              onChange={(e) =>
                                handleRowChange(index, 'IS_PARENT', e.target.checked ? '1' : '0')
                              }
                            />
                            <span className={'text-xs font-medium text-gray-700 select-none'}>
                              {String(row.IS_TOP_MENU) === '1' || String(row.IS_PARENT ?? '0') === '1' ? 'Yes' : 'No'}
                            </span>
                          </label>
                        </div>
                      </td>

                      <td className={'py-2 px-2 align-top'}>
                        {String(row.IS_TOP_MENU) === '1' ? (
                          <span className={'block h-8 leading-8 px-2 text-xs text-gray-400'}>-</span>
                        ) : (
                          <>
                            <SearchableSelect
                              id={`bulk-parent-${row._key}`}
                              name={'PARENT_MENU_ID'}
                              value={row.PARENT_MENU_ID}
                              options={parentMenuOptions}
                              placeholder={'--Select/Write Parent Menu--'}
                              disabled={!moduleId || submitting}
                              error={Boolean(err.PARENT_MENU_ID)}
                              hidePlaceholderOption
                              hideOptionCode
                              inputClassName={'!h-8'}
                              onChange={(val) => handleRowChange(index, 'PARENT_MENU_ID', val)}
                            />
                            {err.PARENT_MENU_ID && (
                              <p className={'text-[11px] text-rose-600 mt-1 font-medium'}>{err.PARENT_MENU_ID}</p>
                            )}
                          </>
                        )}
                      </td>

                      <td className={'py-2 px-2 align-top'}>
                        <input
                          type={'text'}
                          maxLength={100}
                          value={row.ROUTE_NAME}
                          disabled={submitting || String(row.IS_TOP_MENU) === '1'}
                          readOnly={String(row.IS_TOP_MENU) === '1'}
                          onChange={(e) => handleRowChange(index, 'ROUTE_NAME', e.target.value)}
                          placeholder={'/module/page'}
                          className={
                            String(row.IS_TOP_MENU) === '1'
                              ? 'w-full h-8 px-2.5 py-1 border border-gray-300 rounded text-xs bg-gray-100 text-gray-600 cursor-not-allowed focus:outline-none'
                              : inputClass(Boolean(err.ROUTE_NAME))
                          }
                        />
                        {err.ROUTE_NAME && (
                          <p className={'text-[11px] text-rose-600 mt-1 font-medium'}>{err.ROUTE_NAME}</p>
                        )}
                      </td>

                      <td className={'py-2 px-2 align-top'}>
                        <input
                          type={'text'}
                          value={row.SORT_ORDER}
                          readOnly
                          tabIndex={-1}
                          className={
                            'w-full h-8 px-2 py-1 border border-gray-300 rounded text-xs text-center font-bold bg-gray-100 text-gray-700 cursor-not-allowed focus:outline-none'
                          }
                        />
                      </td>

                      <td className={'py-2 px-2 align-top'}>
                        <div className={'flex items-center justify-center h-8'}>
                          <label className={'erp-switch-field cursor-pointer !h-8 !w-auto !text-xs gap-1.5 flex items-center'}>
                            <input
                              className={'erp-switch-control'}
                              type={'checkbox'}
                              role={'switch'}
                              checked={String(row.STATUS ?? '1') === '1'}
                              onChange={(e) =>
                                handleRowChange(index, 'STATUS', e.target.checked ? '1' : '0')
                              }
                            />
                            <span className={'text-xs font-medium text-gray-700 select-none'}>
                              {String(row.STATUS ?? '1') === '1' ? 'Active' : 'Inactive'}
                            </span>
                          </label>
                        </div>
                      </td>

                      <td className={'py-2 px-2 align-top text-center'}>
                        <div className={'inline-flex items-center justify-center gap-1.5 whitespace-nowrap'}>
                          {showAddPermissionBtn && (
                            <button
                              type={'button'}
                              onClick={() => handleOpenPermissionModal(index)}
                              disabled={submitting}
                              title={'Add / Edit Menu Permissions'}
                              className={
                                'inline-flex items-center gap-1 h-8 px-2.5 rounded bg-[#1453b8] hover:bg-[#1046a0] text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer disabled:opacity-50'
                              }
                            >
                              <span>Add Permission</span>
                              {permCount > 0 && (
                                <span className={'px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-white/20 text-white leading-none'}>
                                  {permCount}
                                </span>
                              )}
                            </button>
                          )}

                          <button
                            type={'button'}
                            onClick={() => handleRemoveRow(index)}
                            disabled={(!row.ID && rows.length <= 1) || submitting}
                            title={row.ID ? 'Delete saved menu' : 'Remove row'}
                            className={
                              'inline-flex items-center justify-center h-8 w-8 rounded border-2 border-red-700 bg-red-600 text-white font-bold hover:bg-red-700 hover:border-red-800 shadow-xs transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed'
                            }
                          >
                            ✕
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          <div className={'flex items-center justify-between gap-2 pt-3 border-t border-gray-100'}>
            <button
              type={'button'}
              onClick={handleAddRow}
              disabled={submitting}
              className={
                'inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded bg-[#1565c0] hover:bg-[#0e4d9c] text-white shadow-xs transition-colors cursor-pointer disabled:opacity-50'
              }
            >
              + Add More
            </button>

            <div className={'flex items-center gap-2'}>
              <button
                type={'button'}
                onClick={handleReset}
                disabled={submitting}
                className={
                  'px-4 py-1.5 text-xs font-medium text-gray-700 bg-white hover:bg-gray-50 border border-gray-300 rounded shadow-xs transition-colors cursor-pointer disabled:opacity-50'
                }
              >
                Reset
              </button>
              <button
                type={'button'}
                onClick={handleSubmit}
                disabled={submitting || hasAnyError}
                className={
                  'inline-flex items-center px-4 py-1.5 text-xs font-semibold rounded bg-[#1565c0] hover:bg-[#0e4d9c] text-white shadow-xs focus:outline-none transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed'
                }
              >
                {submitting ? 'Saving...' : `Save All (${rows.length})`}
              </button>
            </div>
          </div>
        </div>
      </div>

      <MenuPermissionModal
        isOpen={Boolean(activeModalRow)}
        moduleName={selectedModuleLabel}
        menuName={activeModalRow?.MENU_NAME?.trim() || ''}
        isParentMenu={String(activeModalRow?.IS_PARENT ?? '0') === '1'}
        initialRows={activeModalRow?.PERMISSIONS || []}
        submitting={modalSubmitting}
        onClose={() => setPermissionModalKey(null)}
        onDraftPreserve={handlePreserveDraftPermissions}
        onSave={handleModalSavePermissions}
      />
    </FormPage>
  )
}

export default CreateMenuBulkCreate
