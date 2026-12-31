/**
 * @file Create Menu Edit page with repeatable Menu Permission block (mirrors HrLookupTypeEdit).
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { getApiErrorMessage } from '../../../../api/errors'
import FormPage from '../../../../components/shared/FormPage'
import { confirmAction, showError, showSuccess } from '../../../../components/shared/actionAlerts'
import { employeesApi } from '../../../hris/employee-information/api/employeeApi'
import { modulesApi } from '../../module/api/moduleApi'
import { usersApi } from '../../user/api/userApi'
import { menusApi } from '../api/menuApi'
import CreateMenuForm from '../components/CreateMenuForm'
import { mapMenuFromApi, mapMenuToApi } from '../data/menuApiMapper'
import {
  createInitialMenuPermissionRow,
  initialMenuValues,
  validateMenu,
} from '../validation/createMenuValidation'

const listPath = '/super-admin/menu-creation/create-menu'

function CreateMenuEdit() {
  const { menuId } = useParams()
  const navigate = useNavigate()
  const menuNameRef = useRef(null)

  const [values, setValues] = useState(initialMenuValues)
  const [permissionRows, setPermissionRows] = useState([])
  const [moduleOptions, setModuleOptions] = useState([])
  const [parentMenuOptions, setParentMenuOptions] = useState([])
  const [auditLog, setAuditLog] = useState(null)
  const [originalRecord, setOriginalRecord] = useState(null)
  const [loading, setLoading] = useState(true)
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const mapsRef = useRef({
    moduleNames: new Map(),
    menuNames: new Map(),
    userMap: new Map(),
    empMap: new Map(),
  })

  const loadDependencies = useCallback(async (moduleId) => {
    if (!moduleId) {
      setParentMenuOptions([])
      return
    }
    try {
      const menus = await menusApi.listByModule(moduleId)
      setParentMenuOptions(
        (Array.isArray(menus) ? menus : [])
          .filter(
            (menu) =>
              String(menu.id) !== String(menuId)
              && (Number(menu.isParent) === 1 || Number(menu.isTopMenu) === 1)
              && Number(menu.status ?? 1) === 1,
          )
          .map((menu) => ({ value: String(menu.id), label: menu.menuName })),
      )
    } catch (err) {
      showError(getApiErrorMessage(err, 'Unable to load module dependencies.'))
    }
  }, [menuId])

  useEffect(() => {
    let active = true

    Promise.all([
      menusApi.get(menuId),
      modulesApi.list().catch(() => []),
      menusApi.list().catch(() => []),
      usersApi.list().catch(() => []),
      employeesApi.list().catch(() => []),
    ])
      .then(async ([record, modules, allMenus, users, employees]) => {
        if (!active) return
        const modList = Array.isArray(modules) ? modules : []
        const menuList = Array.isArray(allMenus) ? allMenus : []

        const moduleNames = new Map(modList.map((m) => [String(m.id), m.moduleName]))
        const menuNames = new Map(menuList.map((m) => [String(m.id), m.menuName]))

        const userList = Array.isArray(users) ? users : users?.content || users?.data || []
        const userMap = new Map(
          userList.map((u) => {
            const uId = String(u.id ?? u.ID ?? '')
            const userName = u.userName ?? u.user_name ?? u.USER_NAME ?? uId
            return [uId, userName]
          }),
        )
        const empList = Array.isArray(employees) ? employees : employees?.content || employees?.data || []
        const empMap = new Map(
          empList.map((e) => {
            const eId = String(e.id ?? e.ID ?? '')
            const code = String(e.employeeCode ?? e.employee_code ?? e.EMPLOYEE_CODE ?? '').trim()
            const name = String(e.employeeName ?? e.employee_name ?? e.EMPLOYEE_NAME ?? '').trim()
            const display = code && name ? `${code}: ${name}` : code || name || eId
            return [eId, display]
          }),
        )

        mapsRef.current = { moduleNames, menuNames, userMap, empMap }
        setOriginalRecord(record)

        const mapped = mapMenuFromApi(record, {
          moduleNames,
          menuNames,
          userNames: userMap,
          employeeNames: empMap,
        })
        setModuleOptions(
          modList
            .filter((module) => Number(module.status ?? 1) === 1 || String(module.id) === mapped.MODULE_ID)
            .map((module) => ({ value: String(module.id), label: module.moduleName })),
        )
        setValues(mapped)
        setPermissionRows(mapped.MENU_PERMISSIONS)
        setAuditLog(mapped.AUDIT_LOG)
        await loadDependencies(mapped.MODULE_ID)
        if (active) setLoading(false)
      })
      .catch((err) => {
        if (active) {
          showError(getApiErrorMessage(err, 'Unable to load menu.'))
          setLoading(false)
        }
      })

    return () => {
      active = false
    }
  }, [loadDependencies, menuId])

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
      loadDependencies(value)
    } else if (field === 'IS_TOP_MENU' && value === '0' && values.MODULE_ID) {
      loadDependencies(values.MODULE_ID)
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

  const handleRemoveRow = async (row) => {
    if (row.ID && row.IN_USE) {
      await showError(
        `Cannot remove Permission '${row.PERMISSION_NAME || row.ID}' because it is used in Menu Assign to Role.`,
      )
      return
    }
    if (row.ID) {
      const confirmed = await confirmAction({
        action: 'delete',
        entityName: 'Menu Permission',
        title: 'Remove menu permission?',
        text: 'This permission will be permanently removed upon saving.',
      })
      if (!confirmed) return
    }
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
      await menusApi.update(menuId, mapMenuToApi(validation.values, validation.rows))
      showSuccess('Menu updated successfully.')
      navigate(listPath)
    } catch (err) {
      showError(getApiErrorMessage(err, 'Unable to update menu.'))
    } finally {
      setSubmitting(false)
    }
  }

  const handleReset = () => {
    if (originalRecord) {
      const mapped = mapMenuFromApi(originalRecord, {
        moduleNames: mapsRef.current.moduleNames,
        menuNames: mapsRef.current.menuNames,
        userNames: mapsRef.current.userMap,
        employeeNames: mapsRef.current.empMap,
      })
      setValues(mapped)
      setPermissionRows(mapped.MENU_PERMISSIONS)
      setAuditLog(mapped.AUDIT_LOG)
      loadDependencies(mapped.MODULE_ID)
    }
    setErrors({})
    requestAnimationFrame(() => menuNameRef.current?.focus())
  }

  if (loading) {
    return (
      <FormPage
        title={'Edit Menu'}
        backTo={listPath}
        backLabel={'Back to List'}
        hideCreate={true}
        hideActions={true}
      >
        <div className={'p-8 text-center text-gray-500'}>Loading menu details...</div>
      </FormPage>
    )
  }

  return (
    <FormPage
      title={'Edit Menu'}
      subtitle={`Editing menu: ${values.MENU_NAME || menuId}`}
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
        auditLog={auditLog}
        moduleOptions={moduleOptions}
        parentMenuOptions={parentMenuOptions}
        submitting={submitting}
        readOnly={false}
        isEdit={true}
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

export default CreateMenuEdit
