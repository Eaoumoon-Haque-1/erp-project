/**
 * @file Role create page with Role Name text field, Is Active? switch,
 * and collapsible Module -> Menu -> Sub Menu -> Permission checkbox tree.
 * Submitting inserts into both admin_roles and admin_role_details.
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import useAuth from '../../../../auth/useAuth'
import { getApiErrorMessage } from '../../../../api/errors'
import FormPage from '../../../../components/shared/FormPage'
import { showError, showSuccess } from '../../../../components/shared/actionAlerts'
import { rolePermissionsApi, rolesApi } from '../api/roleApi'
import RolePermissionEditorForm, {
  buildScopedRoleNames,
  toNumericPermissionIds,
  togglePermissionIdSet,
  validateRoleNameValue,
} from '../components/RolePermissionEditorForm'
import { countTreeSelectionStats } from '../components/RolePermissionTreeSection'
import { ROLE_TABLE } from '../validation/roleValidation'

const listPath = '/super-admin/role-creation/role'

function RoleCreate() {
  const navigate = useNavigate()
  const roleNameRef = useRef(null)
  const { session } = useAuth()
  const sessionBuId = session?.buId ?? session?.businessUnitId ?? ''

  const [roleName, setRoleName] = useState('')
  const [status, setStatus] = useState('1')
  const [existingRoleNames, setExistingRoleNames] = useState([])
  const [permissionTree, setPermissionTree] = useState([])
  const [selectedPermissionIds, setSelectedPermissionIds] = useState(() => new Set())
  const [loadingTree, setLoadingTree] = useState(true)
  const [treeError, setTreeError] = useState('')
  const [roleNameError, setRoleNameError] = useState('')
  const [submitError, setSubmitError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let active = true
    setLoadingTree(true)
    setTreeError('')

    Promise.all([
      rolesApi.list().catch(() => []),
      rolePermissionsApi.getPermissionTree(),
    ])
      .then(([rolesRes, treeRes]) => {
        if (!active) return
        setExistingRoleNames(buildScopedRoleNames(rolesRes, sessionBuId))
        setPermissionTree(Array.isArray(treeRes) ? treeRes : [])
      })
      .catch((error) => {
        if (!active) return
        setTreeError(getApiErrorMessage(error, 'Failed to load modules and permissions.'))
      })
      .finally(() => {
        if (active) setLoadingTree(false)
      })

    return () => {
      active = false
    }
  }, [sessionBuId])

  const handleToggleIds = useCallback((ids) => {
    setSelectedPermissionIds((prev) => togglePermissionIdSet(prev, ids))
  }, [])

  const handleValidate = () => {
    const message = validateRoleNameValue(roleName, existingRoleNames)
    if (message) {
      setRoleNameError(message)
      roleNameRef.current?.focus()
      return false
    }
    setRoleNameError('')
    return true
  }

  const handleReset = () => {
    setRoleName('')
    setStatus('1')
    setSelectedPermissionIds(new Set())
    setRoleNameError('')
    setSubmitError('')
    roleNameRef.current?.focus()
  }

  const handleSubmit = async () => {
    const trimmedName = roleName.trim()
    const numericStatus = status === '0' ? 0 : 1
    const permissionIdsPayload = toNumericPermissionIds(selectedPermissionIds)

    setSubmitError('')
    setSaving(true)

    try {
      try {
        await rolePermissionsApi.createRoleWithTree({
          roleName: trimmedName,
          status: numericStatus,
          permissionIds: permissionIdsPayload,
        })
      } catch (primaryError) {
        const httpStatus = primaryError?.response?.status
        if (httpStatus !== 404 && httpStatus !== 405) {
          throw primaryError
        }
        // Fallback if backend server has not yet been restarted with POST /role-details/roles/create-tree
        const createdRole = await rolesApi.create({
          roleName: trimmedName,
          status: numericStatus,
        })
        if (!createdRole?.id) {
          throw new Error('Role created without an ID; could not assign permissions.')
        }
        await rolePermissionsApi.saveRolePermissionTree(createdRole.id, {
          status: numericStatus,
          permissionIds: permissionIdsPayload,
        })
      }

      const stats = countTreeSelectionStats(permissionTree, selectedPermissionIds)
      const modWord = stats.selectedModuleCount === 1 ? 'Module' : 'Modules'
      const menuWord = stats.selectedMenuCount === 1 ? 'Menu' : 'Menus'
      const permWord = stats.selectedPermissionCount === 1 ? 'Permission' : 'Permissions'

      window.dispatchEvent(new Event('cloud-erp:menus-updated'))
      await showSuccess(
        `Role "${trimmedName}" created successfully. Selected: ${stats.selectedModuleCount} ${modWord}, ${stats.selectedMenuCount} ${menuWord}, ${stats.selectedPermissionCount} ${permWord}.`,
      )
      navigate(listPath)
    } catch (error) {
      const msg = getApiErrorMessage(error, 'Failed to create role and permissions.')
      setSubmitError(msg)
      await showError(msg)
    } finally {
      setSaving(false)
    }
  }

  return (
    <FormPage
      title={'Create Role'}
      backTo={listPath}
      backLabel={'Back to List'}
      tableName={ROLE_TABLE}
      hideCreate={true}
      hideActions={true}
      skipConfirm={true}
      onValidate={handleValidate}
      onSubmit={handleSubmit}
      onReset={handleReset}
    >
      <RolePermissionEditorForm
        idPrefix={'role-create'}
        roleName={roleName}
        onRoleNameChange={(value) => {
          setRoleName(value)
          if (roleNameError) setRoleNameError('')
        }}
        roleNameRef={roleNameRef}
        roleNameError={roleNameError}
        status={status}
        onStatusChange={setStatus}
        permissionTree={permissionTree}
        selectedPermissionIds={selectedPermissionIds}
        onToggleIds={handleToggleIds}
        loadingTree={loadingTree}
        treeError={treeError}
        submitError={submitError}
        saving={saving}
        submitLabel={'Submit'}
        savingLabel={'Submitting...'}
        onReset={handleReset}
      />
    </FormPage>
  )
}

export default RoleCreate
