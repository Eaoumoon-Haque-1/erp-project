/** @file Read-only User Type details and Audit Log view matching HR Lookup Type View. */
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { getApiErrorMessage } from '../../../../api/errors'
import PageHeader from '../../../../components/shared/PageHeader'
import { employeesApi } from '../../../hris/employee-information/api/employeeApi'
import { usersApi } from '../../user/api/userApi'
import UserAuditLogCard from '../../user/components/UserAuditLogCard'
import { userTypesApi } from '../api/userTypeApi'

const listPath = '/super-admin/user-creation/user-type'

function resolveAuditActor(id, directDisplay, lookupMap) {
  if (directDisplay) return String(directDisplay)
  const cleanId = String(id ?? '').trim()
  if (!cleanId || cleanId === '0') return ''
  return lookupMap.get(cleanId) || cleanId
}

function formatEmployeeDisplay(code, name) {
  const cleanCode = String(code ?? '').trim()
  const cleanName = String(name ?? '').trim()
  if (cleanCode && cleanName) return `${cleanCode}: ${cleanName}`
  return cleanCode || cleanName || ''
}

function buildAuditLog(item = {}, userMap = new Map(), empMap = new Map()) {
  const createdUserId = item.createdUserId != null ? String(item.createdUserId) : ''
  const createdEmpId = item.createdEmpId != null ? String(item.createdEmpId) : ''
  const updatedUserId = item.updatedUserId != null ? String(item.updatedUserId) : ''
  const updatedEmpId = item.updatedEmpId != null ? String(item.updatedEmpId) : ''

  return {
    STATUS: String(item.status ?? 1),
    CREATED_USER_ID: createdUserId && createdUserId !== '0' ? createdUserId : '',
    CREATED_USER_NAME: resolveAuditActor(createdUserId, item.createdUserName, userMap),
    CREATED_EMP_ID: createdEmpId && createdEmpId !== '0' ? createdEmpId : '',
    CREATED_EMP_NAME: resolveAuditActor(
      createdEmpId,
      formatEmployeeDisplay(item.createdEmployeeCode, item.createdEmployeeName),
      empMap,
    ),
    CREATED_DATETIME: item.createdDatetime ?? '',
    CREATED_APP: item.createdApp ?? '',
    UPDATED_USER_ID: updatedUserId && updatedUserId !== '0' ? updatedUserId : '',
    UPDATED_USER_NAME: resolveAuditActor(updatedUserId, item.updatedUserName, userMap),
    UPDATED_EMP_ID: updatedEmpId && updatedEmpId !== '0' ? updatedEmpId : '',
    UPDATED_EMP_NAME: resolveAuditActor(
      updatedEmpId,
      formatEmployeeDisplay(item.updatedEmployeeCode, item.updatedEmployeeName),
      empMap,
    ),
    UPDATED_DATETIME: item.updatedDatetime ?? '',
    UPDATED_APP: item.updatedApp ?? '',
  }
}

function UserTypeView() {
  const { userTypeId } = useParams()
  const navigate = useNavigate()
  const [record, setRecord] = useState(null)
  const [auditLog, setAuditLog] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true

    Promise.all([
      userTypesApi.get(userTypeId),
      usersApi.list().catch(() => []),
      employeesApi.list().catch(() => []),
    ])
      .then(([item, users, employees]) => {
        if (!active) return
        const userMap = new Map(
          (users || []).map((u) => {
            const id = String(u.id ?? u.ID ?? '')
            const userName = u.userName ?? u.user_name ?? u.USER_NAME ?? id
            return [id, userName]
          }),
        )
        const empMap = new Map(
          (employees || []).map((e) => {
            const id = String(e.id ?? e.ID ?? '')
            const display = formatEmployeeDisplay(
              e.employeeCode ?? e.employee_code ?? e.EMPLOYEE_CODE,
              e.employeeName ?? e.employee_name ?? e.EMPLOYEE_NAME,
            )
            return [id, display || id]
          }),
        )
        setRecord(item)
        setAuditLog(buildAuditLog(item, userMap, empMap))
      })
      .catch((error) => {
        if (!active) return
        getApiErrorMessage(error, 'Unable to load User Type.')
        navigate(listPath, { replace: true })
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [userTypeId, navigate])

  const headerActions = [
    { label: 'Create New', to: `${listPath}/create`, variant: 'secondary' },
    { label: 'Edit', to: `${listPath}/${userTypeId}/edit`, variant: 'primary' },
  ]

  if (loading) {
    return (
      <div className={'erp-list-page'}>
        <PageHeader
          title={'User Type View'}
          actionLabel={'Back To List'}
          actionTo={listPath}
          actionVariant={'secondary'}
          actions={headerActions}
        />
        <section className={'erp-form-card p-8 text-center text-gray-500'}>
          Loading user type details...
        </section>
      </div>
    )
  }

  if (!record) return null

  const isActive = String(record.status ?? 1) === '1'

  return (
    <div className={'erp-list-page'}>
      <PageHeader
        title={'User Type View'}
        actionLabel={'Back To List'}
        actionTo={listPath}
        actionVariant={'secondary'}
        actions={headerActions}
      />

      <section className={'erp-form-card space-y-6'}>
        <div className={'bg-white p-3.5 rounded border border-gray-200'}>
          <div className={'flex items-center justify-between pb-2 mb-3 border-b border-gray-100'}>
            <div className={'flex items-center gap-2'}>
              <div className={'w-1.5 h-4 bg-[#1565c0] rounded-full'} />
              <h2 className={'text-sm font-semibold text-gray-800'}>
                {record.typeName || 'User Type'}
              </h2>
            </div>
            <span
              className={[
                'inline-flex rounded-[4px] px-[6px] py-[2px] text-[11px] font-bold leading-none text-white',
                isActive ? 'bg-[#32c497]' : 'bg-[#fa5c70]',
              ].join(' ')}
            >
              {isActive ? 'Active' : 'Inactive'}
            </span>
          </div>

          <div className={'grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs'}>
            <div>
              <span className={'block text-gray-400 font-medium'}>Type Name</span>
              <span className={'font-semibold text-gray-800'}>{record.typeName || '-'}</span>
            </div>
            <div>
              <span className={'block text-gray-400 font-medium'}>Short Name</span>
              <span className={'font-semibold text-gray-800'}>{record.shortName || '-'}</span>
            </div>
            <div>
              <span className={'block text-gray-400 font-medium'}>Sort Order</span>
              <span className={'font-semibold text-gray-800'}>
                {record.sortOrder != null ? record.sortOrder : '-'}
              </span>
            </div>
            <div>
              <span className={'block text-gray-400 font-medium'}>Status</span>
              <span className={'font-semibold text-gray-800'}>
                {isActive ? 'Active' : 'Inactive'}
              </span>
            </div>
          </div>
        </div>

        <div className={'flex items-center justify-end gap-3 pt-2'}>
          <Link to={listPath} className={'secondary-button'}>
            Back to List
          </Link>
          <Link to={`${listPath}/${record.id}/edit`} className={'primary-button'}>
            Edit User Type
          </Link>
        </div>

        <UserAuditLogCard auditLog={auditLog} status={String(record.status ?? 1)} />
      </section>
    </div>
  )
}

export default UserTypeView
