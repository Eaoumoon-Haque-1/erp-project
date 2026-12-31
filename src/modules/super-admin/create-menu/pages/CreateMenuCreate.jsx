/**
 * @file Create Menu Create page with repeatable Menu Permission block (mirrors HrLookupTypeCreate).
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getApiErrorMessage } from '../../../../api/errors'
import FormPage from '../../../../components/shared/FormPage'
import { showError, showSuccess } from '../../../../components/shared/actionAlerts'
import { getNextSortOrder } from '../../../../utils/sortOrder'
import { modulesApi } from '../../module/api/moduleApi'
import { menusApi } from '../api/menuApi'
import CreateMenuForm from '../components/CreateMenuForm'
import { mapMenuToApi } from '../data/menuApiMapper'
import {
  createInitialMenuPermissionRow,
  initialMenuValues,
  validateMenu,
} from '../validation/createMenuValidation'

const listPath = '/super-admin/menu-creation/create-menu'

function CreateMenuCreate() {
  const navigate = useNavigate()
  const menuNameRef = useRef(null)
  const [values, setValues] = useState(initialMenuValues)
  const [permissionRows, setPermissionRows] = useState(() => [
    createInitialMenuPermissionRow({}, 1),
  ])
  const [errors, setErrors] = useState({})
  const [moduleOptions, setModuleOptions] = useState([])
  const [parentMenuOptions, setParentMenuOptions] = useState([])
  const [submitting, setSubmitting] = useState(false)
  const [autoSortOrder, setAutoSortOrder] = useState('1')

  useEffect(() => {
    let active = true
    Promise.all([
      modulesApi.list(),
      menusApi.getNextCode().catch(() => null),
      menusApi.list().catch(() => []),
    ])
      .then(([modules, nextCodeRes, menus]) => {
        if (!active) return
        setModuleOptions(
          (Array.isArray(modules) ? modules : [])
            .filter((module) => Number(module.status ?? 1) === 1)
            .map((module) => ({
              value: String(module.id),
              label: module.moduleName,
            })),
        )

        let computedSortOrder = '1'
        if (nextCodeRes?.nextSortOrder != null) {
          computedSortOrder = String(Number(nextCodeRes.nextSortOrder))
        } else if (Array.isArray(menus) && menus.length > 0) {
          computedSortOrder = getNextSortOrder(menus)
        }
        setAutoSortOrder(computedSortOrder)
        setValues((prev) => ({
          ...prev,
          SORT_ORDER: computedSortOrder,
        }))
      })
      .catch((err) => {
        if (active) showError(getApiErrorMessage(err, 'Unable to load menu options.'))
      })
    return () => {
      active = false
    }
  }, [])

  const loadModuleDependencies = useCallback(async (moduleId) => {
    if (!moduleId) {
      setParentMenuOptions([])
      return
    }
    try {
      const [menus, nextCodeRes] = await Promise.all([
        menusApi.listByModule(moduleId),
        menusApi.getNextCode(moduleId).catch(() => null),
      ])
      setParentMenuOptions(
        (Array.isArray(menus) ? menus : [])
          .filter((menu) => (
            (Number(menu.isParent) === 1 || Number(menu.isTopMenu) === 1)
            && Number(menu.status ?? 1) === 1
          ))
          .map((menu) => ({ value: String(menu.id), label: menu.menuName })),
      )
      if (nextCodeRes?.nextSortOrder != null) {
        const nextStr = String(Number(nextCodeRes.nextSortOrder))
        setAutoSortOrder(nextStr)
        setValues((prev) => ({ ...prev, SORT_ORDER: nextStr }))
      }
    } catch (err) {
      showError(getApiErrorMessage(err, 'Unable to load module dependencies.'))
    }
  }, [])

  const handleChange = (field, value) => {
    setValues((prev) => ({
      ...prev,
      [field]: value,
      ...(field === 'MODULE_ID'
        ? { PARENT_MENU_ID: '' }
        : {}),
      ...(field === 'IS_TOP_MENU' && value === '1'
        ? {
            IS_PARENT: '1',
            PARENT_MENU_ID: '',
            ROUTE_NAME: '#',
          }
        : {}),
      ...(field === 'IS_TOP_MENU' && value === '0'
        ? { IS_PARENT: '0', ROUTE_NAME: '' }
        : {}),
    }))

    setErrors((prev) => {
      const copy = { ...prev }
      delete copy[field]
      if (field === 'MODULE_ID') {
        delete copy.PARENT_MENU_ID
      }
      if (field === 'IS_TOP_MENU') {
        delete copy.IS_PARENT
        delete copy.PARENT_MENU_ID
        delete copy.ROUTE_NAME
        delete copy.PERMISSIONS
        delete copy.subRows
      }
      return copy
    })

    if (field === 'MODULE_ID') {
      loadModuleDependencies(value)
    } else if (field === 'IS_TOP_MENU' && value === '0' && values.MODULE_ID) {
      loadModuleDependencies(values.MODULE_ID)
    }
  }

  const handleRowChange = (rowId, field, value) => {
    setPermissionRows((current) =>
      current.map((row) => (row._ROW_ID === rowId ? { ...row, [field]: value } : row)),
    )
    setErrors((current) => {
      if (!current.subRows?.[rowId]?.[field]) return current
      const rowErrors = { ...current.subRows[rowId] }
      delete rowErrors[field]
      const nextSubRows = { ...current.subRows, [rowId]: rowErrors }
      if (Object.keys(rowErrors).length === 0) {
        delete nextSubRows[rowId]
      }
      return { ...current, subRows: nextSubRows }
    })
  }

  const handleAddRow = () => {
    setPermissionRows((current) => [
      ...current,
      createInitialMenuPermissionRow({}, current.length + 1),
    ])
    setErrors((current) => {
      if (!current.PERMISSIONS) return current
      const copy = { ...current }
      delete copy.PERMISSIONS
      return copy
    })
  }

  const handleRemoveRow = (row) => {
    setPermissionRows((current) =>
      current
        .filter((item) => item._ROW_ID !== row._ROW_ID)
        .map((item, idx) => ({ ...item, SORT_ORDER: String(idx + 1) })),
    )
    setErrors((current) => {
      if (!current.subRows?.[row._ROW_ID]) return current
      const nextSubRows = { ...current.subRows }
      delete nextSubRows[row._ROW_ID]
      return { ...current, subRows: nextSubRows }
    })
  }

  const handleReorderRows = (fromIndex, toIndex) => {
    setPermissionRows((current) => {
      const updated = [...current]
      const [moved] = updated.splice(fromIndex, 1)
      updated.splice(toIndex, 0, moved)
      return updated.map((row, idx) => ({
        ...row,
        SORT_ORDER: String(idx + 1),
      }))
    })
  }

  const handleSubmit = async (e) => {
    e?.preventDefault?.()
    const validation = validateMenu(values, [], permissionRows)
    setValues(validation.values)
    setPermissionRows(validation.rows ?? permissionRows)
    if (!validation.isValid) {
      setErrors(validation.errors)
      requestAnimationFrame(() => document.querySelector('[aria-invalid="true"]')?.focus())
      return
    }
    setErrors({})

    setSubmitting(true)
    try {
      await menusApi.create(mapMenuToApi(validation.values, validation.rows))
      showSuccess('Menu created successfully.')
      navigate(listPath)
    } catch (err) {
      showError(getApiErrorMessage(err, 'Unable to create menu.'))
    } finally {
      setSubmitting(false)
    }
  }

  const handleReset = () => {
    setValues({
      ...initialMenuValues,
      SORT_ORDER: autoSortOrder,
    })
    setPermissionRows([createInitialMenuPermissionRow({}, 1)])
    setParentMenuOptions([])
    setErrors({})
    requestAnimationFrame(() => menuNameRef.current?.focus())
  }

  return (
    <FormPage
      title={'Create Menu'}
      subtitle={'Define a new menu, route, permissions, and sort order'}
      backTo={listPath}
      backLabel={'Back to List'}
      actions={[{ label: 'Bulk Entry', to: `${listPath}/bulk-create`, variant: 'primary' }]}
      hideCreate={true}
      hideActions={true}
    >
      <CreateMenuForm
        values={values}
        errors={errors}
        permissionRows={permissionRows}
        moduleOptions={moduleOptions}
        parentMenuOptions={parentMenuOptions}
        submitting={submitting}
        readOnly={false}
        isEdit={false}
        menuNameRef={menuNameRef}
        onChange={handleChange}
        onRowChange={handleRowChange}
        onAddRow={handleAddRow}
        onRemoveRow={handleRemoveRow}
        onReorderRows={handleReorderRows}
        onSubmit={handleSubmit}
        onReset={handleReset}
        onCancel={() => navigate(listPath)}
      />
    </FormPage>
  )
}

export default CreateMenuCreate
