/**
 * @file Read-only Role View page matching the Create/Edit tree layout:
 * Role Name, Is Active?, collapsible Module -> Menu -> Sub Menu -> Permission tree,
 * and Audit Log section.
 */
import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { getApiErrorMessage } from '../../../../api/errors'
import AuditLogSection from '../../../../components/shared/AuditLogSection'
import PageHeader from '../../../../components/shared/PageHeader'
import { showError } from '../../../../components/shared/actionAlerts'
import { rolePermissionsApi, rolesApi } from '../api/roleApi'
import RolePermissionEditorForm from '../components/RolePermissionEditorForm'

const listPath = '/super-admin/role-creation/role'

function RoleView() {
  const { roleId } = useParams()

  const [roleRecord, setRoleRecord] = useState(null)
  const [roleName, setRoleName] = useState('')
  const [status, setStatus] = useState('1')
  const [permissionTree, setPermissionTree] = useState([])
  const [selectedPermissionIds, setSelectedPermissionIds] = useState(() => new Set())
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')

    Promise.all([
      rolesApi.get(roleId),
      rolePermissionsApi.getDetails(roleId),
      rolePermissionsApi.getPermissionTree(),
    ])
      .then(([role, details, treeRes]) => {
        if (!active) return

        const resolvedName = role?.roleName ?? details?.roleName ?? ''
        const resolvedStatus =
          role?.status != null
            ? (String(role.status) === '0' ? '0' : '1')
            : (details?.status === false ? '0' : '1')
        const assignedIds = (details?.assignedPermissions || []).flatMap((group) =>
          (group.permissions || []).map((p) => String(p.id)),
        )

        setRoleRecord(role || null)
        setRoleName(resolvedName)
        setStatus(resolvedStatus)
        setSelectedPermissionIds(new Set(assignedIds))
        setPermissionTree(Array.isArray(treeRes) ? treeRes : [])
      })
      .catch((requestError) => {
        if (!active) return
        const msg = getApiErrorMessage(requestError, 'Unable to load Role details.')
        setError(msg)
        showError(msg)
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [roleId])

  const viewActions = [
    { label: 'Back to List', to: listPath, variant: 'secondary' },
    { label: 'Create New', to: `${listPath}/create`, variant: 'secondary' },
    ...(roleId ? [{ label: 'Edit', to: `${listPath}/${roleId}/edit`, variant: 'primary' }] : []),
  ]

  return (
    <div className={'erp-list-page'}>
      <PageHeader title={'View Role'} actions={viewActions} />

      <section className={'erp-form-card'}>
        {error ? (
          <div className={'rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700'}>
            {error}
          </div>
        ) : (
          <div className={'space-y-4 max-w-4xl'}>
            <RolePermissionEditorForm
              idPrefix={'role-view'}
              roleName={roleName}
              status={status}
              permissionTree={permissionTree}
              selectedPermissionIds={selectedPermissionIds}
              loadingTree={loading}
              readOnly={true}
            />
            {!loading && roleRecord && <AuditLogSection record={roleRecord} />}
          </div>
        )}
      </section>
    </div>
  )
}

export default RoleView
