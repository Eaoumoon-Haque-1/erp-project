/** @file Assigns or edits menu permissions for a selected role. */
import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { menusApi, permissionsApi } from '../../create-menu/api/menuApi'
import { modulesApi } from '../../module/api/moduleApi'
import { rolePermissionsApi, rolesApi } from '../../role/api/roleApi'
import { getApiErrorMessage } from '../../../../api/errors'
import { runConfirmedAction } from '../../../../components/shared/actionAlerts'
import PageHeader from '../../../../components/shared/PageHeader'
import RolePermissionAssignment from '../../role/components/RolePermissionAssignment'
import RolePermissionTable from '../../role/components/RolePermissionTable'
import { flattenRolePermissions } from '../../role/data/roleApiMapper'
import { initialRoleAssignmentValues, validateRoleAssignment } from '../../role/validation/roleValidation'

const listPath = '/super-admin/role-creation/menu-assign-role'

function groupAssignedPermissions(rows) {
  return Array.from(rows.reduce((groups, row) => {
    const key = `${row.MODULE_ID}:${row.MENU_ID}`
    const group = groups.get(key) || {
      ID: `assigned-${key}`,
      ROLE_DETAIL_ID: row.ROLE_DETAIL_ID,
      MODULE_ID: row.MODULE_ID,
      MODULE_NAME: row.MODULE_NAME,
      MENU_ID: row.MENU_ID,
      MENU_NAME: row.MENU_NAME,
      PERMISSION_NAME: '',
      PERMISSIONS: [],
      IS_STAGED: false,
    }
    group.PERMISSIONS.push({
      ROLE_DETAIL_ID: row.ROLE_DETAIL_ID,
      PERMISSION_ID: row.PERMISSION_ID,
      PERMISSION_NAME: row.PERMISSION_NAME,
    })
    group.PERMISSION_NAME = group.PERMISSIONS.map((permission) => permission.PERMISSION_NAME).join(', ')
    groups.set(key, group)
    return groups
  }, new Map()).values())
}

function MenuAssignRoleCreate() {
  const [searchParams] = useSearchParams()
  const lockedRoleId = searchParams.get('roleId') || ''
  const isEditMode = Boolean(lockedRoleId)

  const [roleId, setRoleId] = useState(lockedRoleId)
  const [roleDisplayName, setRoleDisplayName] = useState('')
  const [roleOptions, setRoleOptions] = useState([])
  const [assignmentValues, setAssignmentValues] = useState(initialRoleAssignmentValues)
  const [assignmentErrors, setAssignmentErrors] = useState({})
  const [assignments, setAssignments] = useState([])
  const [editingTarget, setEditingTarget] = useState(null)
  const [moduleOptions, setModuleOptions] = useState([])
  const [menuOptions, setMenuOptions] = useState([])
  const [permissionOptions, setPermissionOptions] = useState([])
  const [query, setQuery] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    setRoleId(lockedRoleId)
    setAssignmentValues(initialRoleAssignmentValues)
    setAssignmentErrors({})
    setEditingTarget(null)
    setMenuOptions([])
    setPermissionOptions([])
  }, [lockedRoleId])

  useEffect(() => {
    let active = true
    Promise.all([rolesApi.list(), modulesApi.list()])
      .then(([roles, modules]) => {
        if (!active) return
        setRoleOptions(roles.map((role) => ({ value: String(role.id), label: role.roleName })))
        setModuleOptions(
          modules
            .filter((module) => Number(module.status ?? 1) === 1)
            .map((module) => ({ value: String(module.id), label: module.moduleName })),
        )
      })
      .catch((error) => { if (active) getApiErrorMessage(error, 'Unable to load assignment options.') })
    return () => { active = false }
  }, [])

  useEffect(() => {
    if (!roleId) {
      setRoleDisplayName('')
      setAssignments([])
      return undefined
    }
    let active = true
    rolePermissionsApi.getDetails(roleId)
      .then((details) => {
        if (!active) return
        if (details?.roleName) setRoleDisplayName(details.roleName)
        setAssignments(flattenRolePermissions(details))
      })
      .catch((error) => { if (active) getApiErrorMessage(error, 'Unable to load assigned permissions.') })
    return () => { active = false }
  }, [roleId])

  const reloadAssignments = async () => {
    const details = await rolePermissionsApi.getDetails(roleId)
    if (details?.roleName) setRoleDisplayName(details.roleName)
    setAssignments(flattenRolePermissions(details))
  }

  const resolvedRoleName =
    roleDisplayName
    || roleOptions.find((option) => option.value === String(roleId))?.label
    || (roleId ? `Role #${roleId}` : '')

  const changeRole = (event) => {
    if (isEditMode) return
    const value = event.target.value
    setRoleId(value)
    setAssignmentValues(initialRoleAssignmentValues)
    setAssignmentErrors({})
    setAssignments([])
    setEditingTarget(null)
    setMenuOptions([])
    setPermissionOptions([])
  }

  const getExistingForValidation = (editInfo = editingTarget) => (
    assignments.filter((assignment) => {
      if (editInfo?.roleDetailId && String(assignment.ROLE_DETAIL_ID) === String(editInfo.roleDetailId)) {
        return false
      }
      if (
        editInfo
        && String(assignment.MODULE_ID) === String(editInfo.moduleId)
        && String(assignment.MENU_ID) === String(editInfo.menuId)
      ) {
        return false
      }
      return true
    })
  )

  const loadMenusForModule = async (targetModuleId, includeMenuId = '', includeMenuName = '') => {
    if (!targetModuleId) {
      setMenuOptions([])
      return
    }
    const menus = await menusApi.listByModule(targetModuleId)
    const options = menus
      .filter((menu) => (
        (Number(menu.isParent ?? 0) === 0 && Number(menu.isTopMenu ?? 0) === 0 && Number(menu.status ?? 1) === 1)
        || String(menu.id) === String(includeMenuId)
      ))
      .map((menu) => ({ value: String(menu.id), label: menu.menuName }))

    if (includeMenuId && !options.some((opt) => opt.value === String(includeMenuId))) {
      options.push({ value: String(includeMenuId), label: includeMenuName || String(includeMenuId) })
    }
    setMenuOptions(options)
  }

  const changeAssignment = async (event) => {
    const { name, value } = event.target
    setAssignmentValues((current) => ({
      ...current,
      [name]: value,
      ...(name === 'MODULE_ID' ? { MENU_ID: '', PERMISSION_ID: [] } : {}),
      ...(name === 'MENU_ID' ? { PERMISSION_ID: [] } : {}),
    }))
    setAssignmentErrors((current) => ({ ...current, [name]: undefined }))

    if (name === 'MODULE_ID' || name === 'MENU_ID') {
      setEditingTarget(null)
    }

    try {
      if (name === 'MODULE_ID') {
        await loadMenusForModule(value)
        setPermissionOptions([])
      } else if (name === 'MENU_ID') {
        if (value && roleId) {
          const available = await rolePermissionsApi.getAvailablePermissions(roleId, assignmentValues.MODULE_ID, value)
          setPermissionOptions(
            available.map((permission) => ({ value: String(permission.id), label: permission.permissionName })),
          )
        } else {
          setPermissionOptions([])
        }
      }
    } catch (error) { getApiErrorMessage(error, 'Unable to load permission options.') }
  }

  const handleEditRow = async (row) => {
    const targetModuleId = String(row.MODULE_ID)
    const targetMenuId = String(row.MENU_ID)
    const currentPermissionIds = (row.PERMISSIONS || []).map((p) => String(p.PERMISSION_ID))
    const fallbackPerms = (row.PERMISSIONS || []).map((p) => ({
      value: String(p.PERMISSION_ID),
      label: p.PERMISSION_NAME || String(p.PERMISSION_ID),
    }))

    try {
      const [, menuPermissions, availablePermissions] = await Promise.all([
        loadMenusForModule(targetModuleId, targetMenuId, row.MENU_NAME),
        permissionsApi.listByMenu(targetMenuId).catch(() => []),
        roleId
          ? rolePermissionsApi.getAvailablePermissions(roleId, targetModuleId, targetMenuId).catch(() => [])
          : Promise.resolve([]),
      ])

      const combinedMap = new Map()

      if (Array.isArray(menuPermissions)) {
        menuPermissions
          .filter((p) => Number(p.status ?? 1) === 1 || currentPermissionIds.includes(String(p.id)))
          .forEach((p) => {
            combinedMap.set(String(p.id), { value: String(p.id), label: p.permissionName })
          })
      }

      if (Array.isArray(availablePermissions)) {
        availablePermissions.forEach((p) => {
          if (!combinedMap.has(String(p.id))) {
            combinedMap.set(String(p.id), { value: String(p.id), label: p.permissionName })
          }
        })
      }

      fallbackPerms.forEach((p) => {
        if (!combinedMap.has(p.value)) {
          combinedMap.set(p.value, p)
        }
      })

      setPermissionOptions([...combinedMap.values()])
      setEditingTarget({
        roleDetailId: row.ROLE_DETAIL_ID ? String(row.ROLE_DETAIL_ID) : null,
        moduleId: targetModuleId,
        menuId: targetMenuId,
      })
      setAssignmentValues({
        MODULE_ID: targetModuleId,
        MENU_ID: targetMenuId,
        PERMISSION_ID: currentPermissionIds,
      })
      setAssignmentErrors({})
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (error) {
      getApiErrorMessage(error, 'Unable to load menu permissions for editing.')
    }
  }

  const handleSaveAssignment = async () => {
    if (submitting) return
    if (!roleId) {
      setAssignmentErrors((current) => ({ ...current, ROLE_ID: 'Role Name is required.' }))
      return
    }

    const result = validateRoleAssignment(
      assignmentValues,
      getExistingForValidation(editingTarget),
    )
    setAssignmentValues(result.values)
    setAssignmentErrors(result.errors)
    if (!result.isValid) return

    const isUpdatingMenuPermissions = Boolean(
      editingTarget
      && editingTarget.moduleId === result.values.MODULE_ID
      && editingTarget.menuId === result.values.MENU_ID,
    )

    setSubmitting(true)
    try {
      await runConfirmedAction(
        {
          action: isUpdatingMenuPermissions ? 'update' : 'create',
          entityName: 'Permission assignment',
          successText: isUpdatingMenuPermissions
            ? 'Permission assignment updated successfully.'
            : 'Permission assignment saved successfully.',
        },
        async () => {
          try {
            const payload = {
              moduleId: Number(result.values.MODULE_ID),
              menuId: Number(result.values.MENU_ID),
              permissionIds: result.values.PERMISSION_ID.map(Number),
            }
            if (isUpdatingMenuPermissions) {
              await rolePermissionsApi.replacePermissions(roleId, payload)
            } else {
              await rolePermissionsApi.assignPermissions(roleId, payload)
            }
            await reloadAssignments()
            window.dispatchEvent(new Event('cloud-erp:menus-updated'))
            setEditingTarget(null)
            setAssignmentValues(initialRoleAssignmentValues)
            setAssignmentErrors({})
            setMenuOptions([])
            setPermissionOptions([])
            return true
          } catch (error) {
            getApiErrorMessage(error, 'Unable to save Permission assignment.')
            return false
          }
        },
      )
    } finally {
      setSubmitting(false)
    }
  }

  const remove = async (row) => {
    await runConfirmedAction(
      {
        action: 'delete',
        entityName: 'Permission assignment',
        successText: 'Permission assignment deleted successfully.',
      },
      async () => {
        try {
          await rolePermissionsApi.removeMenuPermissions(roleId, row.MODULE_ID, row.MENU_ID)
          if (
            editingTarget
            && String(editingTarget.moduleId) === String(row.MODULE_ID)
            && String(editingTarget.menuId) === String(row.MENU_ID)
          ) {
            setEditingTarget(null)
            setAssignmentValues(initialRoleAssignmentValues)
            setMenuOptions([])
            setPermissionOptions([])
          }
          await reloadAssignments()
          window.dispatchEvent(new Event('cloud-erp:menus-updated'))
        } catch (error) {
          getApiErrorMessage(error, 'Unable to remove Permission assignment.')
          return false
        }
        return true
      },
    )
  }

  const permissionRows = groupAssignedPermissions(assignments)

  return (
    <div className={'erp-list-page'}>
      <PageHeader title={isEditMode ? 'Menu Assign to Role Edit' : 'Menu Assign to Role Create'} actionLabel={'List'} actionTo={listPath} />
      <section className={'erp-form-card erp-role-edit-card'}>
        <form onSubmit={(event) => { event.preventDefault(); handleSaveAssignment() }} noValidate>
          <div className={'max-w-md'}>
            <label className={'erp-field-label'} htmlFor={'ROLE_ID'}>
              Role Name<span className={'erp-required'}>*</span>
            </label>
            {isEditMode ? (
              <input
                id={'ROLE_ID'}
                type={'text'}
                readOnly
                value={resolvedRoleName}
                className={'erp-form-control bg-gray-100 text-gray-700 cursor-not-allowed'}
              />
            ) : (
              <select
                id={'ROLE_ID'}
                name={'ROLE_ID'}
                className={['erp-form-control', assignmentErrors.ROLE_ID ? 'erp-form-control-invalid' : ''].filter(Boolean).join(' ')}
                value={roleId}
                aria-required={'true'}
                aria-invalid={Boolean(assignmentErrors.ROLE_ID)}
                aria-describedby={assignmentErrors.ROLE_ID ? 'ROLE_ID-error' : undefined}
                onChange={changeRole}
              >
                <option value={''}>--Select Role--</option>
                {roleOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            )}
            {assignmentErrors.ROLE_ID && (
              <p id={'ROLE_ID-error'} className={'erp-field-error'}>
                {assignmentErrors.ROLE_ID}
              </p>
            )}
          </div>
          <div className={'erp-role-divider'} />
          <RolePermissionAssignment
            values={assignmentValues}
            errors={assignmentErrors}
            moduleOptions={moduleOptions}
            menuOptions={menuOptions}
            permissionOptions={permissionOptions}
            onChange={changeAssignment}
            onAdd={handleSaveAssignment}
            saveLabel={'Save'}
            saving={submitting}
          />
          <RolePermissionTable
            rows={permissionRows}
            query={query}
            onQueryChange={setQuery}
            onEdit={handleEditRow}
            onDelete={remove}
            title={'Permission List'}
          />
        </form>
      </section>
    </div>
  )
}

export default MenuAssignRoleCreate
