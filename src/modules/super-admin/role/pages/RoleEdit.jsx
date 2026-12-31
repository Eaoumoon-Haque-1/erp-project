/**
 * @file Role edit page matching the Role Create tree interface:
 * Role Name text field, Is Active? switch, and collapsible Module -> Menu -> Sub Menu -> Permission tree.
 * Updates both admin_roles (roleName, status) and admin_role_details.
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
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

function RoleEdit() {
  const { roleId } = useParams()
  const navigate = useNavigate()
  const roleNameRef = useRef(null)
  const { session } = useAuth()
  const sessionBgId = session?.bgId ?? session?.businessGroupId ?? ''
  const sessionBuId = session?.buId ?? session?.businessUnitId ?? ''

  const [roleBgId, setRoleBgId] = useState('')
  const [roleBuId, setRoleBuId] = useState('')
  const [roleName, setRoleName] = useState('')
  const [roleCode, setRoleCode] = useState('')
  const [status, setStatus] = useState('1')
  const [existingRoleNames, setExistingRoleNames] = useState([])
  const [permissionTree, setPermissionTree] = useState([])
  const [selectedPermissionIds, setSelectedPermissionIds] = useState(() => new Set())
  const [loadedSnapshot, setLoadedSnapshot] = useState({
    roleName: '',
    status: '1',
    permissionIds: [],
  })
  const [loadingInitial, setLoadingInitial] = useState(true)
  const [treeError, setTreeError] = useState('')
  const [roleNameError, setRoleNameError] = useState('')
  const [submitError, setSubmitError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let active = true
    setLoadingInitial(true)
    setTreeError('')
    setRoleNameError('')
    setSubmitError('')

    Promise.all([
      rolesApi.get(roleId),
      rolePermissionsApi.getDetails(roleId),
      rolesApi.list().catch(() => []),
      rolePermissionsApi.getPermissionTree(),
    ])
      .then(([roleRecord, details, rolesRes, treeRes]) => {
        if (!active) return

        const resolvedBgId = roleRecord?.bgId ?? details?.bgId ?? ''
        const resolvedBuId = roleRecord?.buId ?? details?.buId ?? ''
        const resolvedName = roleRecord?.roleName ?? details?.roleName ?? ''
        const resolvedCode = roleRecord?.roleCode ?? ''
        const resolvedStatus =
          roleRecord?.status != null
            ? (String(roleRecord.status) === '0' ? '0' : '1')
            : (details?.status === false ? '0' : '1')
        const assignedIds = (details?.assignedPermissions || []).flatMap((group) =>
          (group.permissions || []).map((p) => String(p.id)),
        )

        setRoleBgId(resolvedBgId !== '' && resolvedBgId != null ? String(resolvedBgId) : '')
        setRoleBuId(resolvedBuId !== '' && resolvedBuId != null ? String(resolvedBuId) : '')
        setRoleName(resolvedName)
        setRoleCode(resolvedCode)
        setStatus(resolvedStatus)
        setSelectedPermissionIds(new Set(assignedIds))
        setLoadedSnapshot({
          roleName: resolvedName,
          status: resolvedStatus,
          permissionIds: assignedIds,
        })

        const targetBuId = resolvedBuId !== '' && resolvedBuId != null ? resolvedBuId : sessionBuId
        setExistingRoleNames(buildScopedRoleNames(rolesRes, targetBuId, roleId))
        setPermissionTree(Array.isArray(treeRes) ? treeRes : [])
      })
      .catch((error) => {
        if (!active) return
        const msg = getApiErrorMessage(error, 'Unable to load Role details.')
        setTreeError(msg)
        showError(msg)
      })
      .finally(() => {
        if (active) setLoadingInitial(false)
      })

    return () => {
      active = false
    }
  }, [roleId, sessionBuId])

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
    setRoleName(loadedSnapshot.roleName)
    setStatus(loadedSnapshot.status)
    setSelectedPermissionIds(new Set(loadedSnapshot.permissionIds))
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
      const updatedDetails = await rolePermissionsApi.saveRolePermissionTree(roleId, {
        roleName: trimmedName,
        status: numericStatus,
        permissionIds: permissionIdsPayload,
      })

      // Fallback if running backend has not yet restarted with roleName support on PUT /role-details/roles/{roleId}/tree
      if (!updatedDetails?.roleName || updatedDetails.roleName.trim() !== trimmedName) {
        const fallbackBgId = roleBgId ? Number(roleBgId) : (sessionBgId ? Number(sessionBgId) : undefined)
        const fallbackBuId = roleBuId ? Number(roleBuId) : (sessionBuId ? Number(sessionBuId) : undefined)
        await rolesApi.update(roleId, {
          ...(fallbackBgId ? { bgId: fallbackBgId } : {}),
          ...(fallbackBuId ? { buId: fallbackBuId } : {}),
          roleName: trimmedName,
          roleCode: roleCode || null,
          status: numericStatus,
        })
      }

      const assignedGroups = Array.isArray(updatedDetails?.assignedPermissions)
        ? updatedDetails.assignedPermissions
        : []
      const savedIds = assignedGroups.flatMap((group) =>
        (group.permissions || []).map((p) => String(p.id)),
      )
      const prevIdSet = new Set(loadedSnapshot.permissionIds || [])
      const savedIdSet = new Set(savedIds)
      const removedCount = [...prevIdSet].filter((id) => !savedIdSet.has(id)).length

      const stats = countTreeSelectionStats(permissionTree, savedIdSet)
      const modWord = stats.selectedModuleCount === 1 ? 'Module' : 'Modules'
      const menuWord = stats.selectedMenuCount === 1 ? 'Menu' : 'Menus'
      const permWord = stats.selectedPermissionCount === 1 ? 'Permission' : 'Permissions'
      const removedPart = removedCount > 0 ? `, Removed Permission: ${removedCount}` : ''

      window.dispatchEvent(new Event('cloud-erp:menus-updated'))
      await showSuccess(
        `Role "${trimmedName}" updated successfully. Selected: ${stats.selectedModuleCount} ${modWord}, ${stats.selectedMenuCount} ${menuWord}, ${stats.selectedPermissionCount} ${permWord}${removedPart}.`,
      )
      navigate(listPath)
    } catch (error) {
      const msg = getApiErrorMessage(error, 'Failed to update role and permissions.')
      setSubmitError(msg)
      await showError(msg)
    } finally {
      setSaving(false)
    }
  }

  return (
    <FormPage
      title={'Edit Role'}
      backTo={listPath}
      backLabel={'Back to List'}
      tableName={ROLE_TABLE}
      createTo={'/super-admin/role-creation/role/create'}
      hideActions={true}
      skipConfirm={true}
      onValidate={handleValidate}
      onSubmit={handleSubmit}
      onReset={handleReset}
    >
      <RolePermissionEditorForm
        idPrefix={'role-edit'}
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
        loadingTree={loadingInitial}
        treeError={treeError}
        submitError={submitError}
        saving={saving}
        submitLabel={'Update'}
        savingLabel={'Updating...'}
        onReset={handleReset}
      />
    </FormPage>
  )
}

export default RoleEdit
