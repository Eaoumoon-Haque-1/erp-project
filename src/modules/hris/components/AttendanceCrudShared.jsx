/**
 * @file Shared audit log & form action helpers for Attendance Settings CRUD pages
 * matching the Item Specification layout.
 */

export function formatAuditDateTime(value) {
  if (!value) return '-'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return String(value)
  const day = String(date.getDate()).padStart(2, '0')
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const year = date.getFullYear()
  const time = date.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  })
  return `${day}/${month}/${year} ${time}`
}

export function attendanceInputClass(error, readOnly = false, extraClasses = '') {
  return [
    'w-full h-8 px-2.5 py-1 border rounded text-xs text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-teal-500 focus:border-teal-500 transition-colors',
    readOnly ? 'bg-gray-100 text-gray-700 cursor-not-allowed' : 'bg-white',
    error ? 'border-rose-500 bg-rose-50/20' : 'border-gray-300',
    extraClasses,
  ]
    .filter(Boolean)
    .join(' ')
}

export function buildAuditActorMaps(users = [], employees = []) {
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
  return { userMap, empMap }
}

function resolveAuditActor(id, directDisplay, lookupMap) {
  const directStr = directDisplay ? String(directDisplay).trim() : ''
  if (directStr && directStr.includes(':')) {
    return directStr
  }
  if (id != null && id !== '') {
    const lookedUp = lookupMap?.get?.(String(id))
    if (lookedUp) return String(lookedUp)
  }
  if (directStr) return directStr
  if (id != null && id !== '') return String(id)
  return '-'
}

function formatEmployeeAuditDisplay(code, name) {
  const cleanCode = String(code ?? '').trim()
  const cleanName = String(name ?? '').trim()
  if (cleanCode && cleanName) return `${cleanCode}: ${cleanName}`
  return cleanCode || cleanName || ''
}

export function extractAuditLog(item = {}, userNames = new Map(), empNames = new Map()) {
  const createdUserId = item.createdUserId ?? item.createdByUserId ?? item.CREATED_USER_ID ?? ''
  const createdEmpId = item.createdEmpId ?? item.createdEmployeeId ?? item.CREATED_EMP_ID ?? ''
  const updatedUserId = item.updatedUserId ?? item.updatedByUserId ?? item.UPDATED_USER_ID ?? ''
  const updatedEmpId = item.updatedEmpId ?? item.updatedEmployeeId ?? item.UPDATED_EMP_ID ?? ''

  const directCreatedEmpDisplay = formatEmployeeAuditDisplay(
    item.createdEmployeeCode ?? item.createdEmpCode ?? item.CREATED_EMPLOYEE_CODE,
    item.createdEmployeeName ?? item.createdEmpName ?? item.CREATED_EMPLOYEE_NAME,
  )
  const directUpdatedEmpDisplay = formatEmployeeAuditDisplay(
    item.updatedEmployeeCode ?? item.updatedEmpCode ?? item.UPDATED_EMPLOYEE_CODE,
    item.updatedEmployeeName ?? item.updatedEmpName ?? item.UPDATED_EMPLOYEE_NAME,
  )

  return {
    CREATED_USER_ID: String(createdUserId),
    CREATED_USER_NAME: resolveAuditActor(
      createdUserId,
      item.createdUserName ?? item.createdByUserName ?? item.CREATED_USER_NAME,
      userNames,
    ),
    CREATED_EMP_ID: String(createdEmpId),
    CREATED_EMP_NAME: resolveAuditActor(createdEmpId, directCreatedEmpDisplay, empNames),
    CREATED_DATETIME: item.createdDatetime ?? item.createdDateTime ?? item.createdAt ?? item.CREATED_DATETIME ?? '',
    CREATED_APP: item.createdApp ?? item.createdFrom ?? item.CREATED_APP ?? '-',
    UPDATED_USER_ID: String(updatedUserId),
    UPDATED_USER_NAME: resolveAuditActor(
      updatedUserId,
      item.updatedUserName ?? item.updatedByUserName ?? item.UPDATED_USER_NAME,
      userNames,
    ),
    UPDATED_EMP_ID: String(updatedEmpId),
    UPDATED_EMP_NAME: resolveAuditActor(updatedEmpId, directUpdatedEmpDisplay, empNames),
    UPDATED_DATETIME: item.updatedDatetime ?? item.updatedDateTime ?? item.updatedAt ?? item.UPDATED_DATETIME ?? '',
    UPDATED_APP: item.updatedApp ?? item.updatedFrom ?? item.UPDATED_APP ?? '-',
    STATUS: item.status !== undefined && item.status !== null ? String(item.status) : '1',
  }
}

export function AttendanceFormActions({
  readOnly = false,
  isEdit = false,
  submitting = false,
  editLabel = 'Edit',
  onReset,
  onSubmit,
  onEdit,
  onCancel,
}) {
  if (readOnly) {
    return (
      <div className={'flex items-center gap-2 pt-2'}>
        {onCancel && (
          <button
            type={'button'}
            onClick={onCancel}
            className={
              'px-4 py-1.5 text-xs font-medium text-gray-700 bg-white hover:bg-gray-50 border border-gray-300 rounded shadow-xs transition-colors'
            }
          >
            Back to List
          </button>
        )}
        {onEdit && (
          <button
            type={'button'}
            onClick={onEdit}
            className={
              'inline-flex items-center px-4 py-1.5 text-xs font-semibold rounded bg-[#1565c0] hover:bg-[#0e4d9c] text-white shadow-xs focus:outline-none transition-colors'
            }
          >
            {editLabel}
          </button>
        )}
      </div>
    )
  }

  return (
    <div className={'flex items-center gap-2 pt-2'}>
      {onReset && (
        <button
          type={'button'}
          onClick={onReset}
          disabled={submitting}
          className={
            'px-4 py-1.5 text-xs font-medium text-gray-700 bg-white hover:bg-gray-50 border border-gray-300 rounded shadow-xs transition-colors'
          }
        >
          Reset
        </button>
      )}
      <button
        type={'button'}
        onClick={onSubmit}
        disabled={submitting}
        className={
          'inline-flex items-center px-4 py-1.5 text-xs font-semibold rounded bg-[#1565c0] hover:bg-[#0e4d9c] text-white shadow-xs focus:outline-none disabled:opacity-50 transition-colors'
        }
      >
        {isEdit ? (submitting ? 'Updating...' : 'Update') : (submitting ? 'Saving...' : 'Save')}
      </button>
    </div>
  )
}

export function AttendanceAuditLogCard({ auditLog, status }) {
  if (!auditLog) return null

  const effectiveStatus = String(status ?? auditLog.STATUS ?? '1')

  return (
    <div className={'bg-white p-3.5 rounded border border-gray-200 shadow-xs'}>
      <div className={'flex items-center justify-between pb-2 mb-3 border-b border-gray-100'}>
        <div className={'flex items-center gap-2'}>
          <div className={'w-1.5 h-4 bg-[#1565c0] rounded-full'} />
          <h3 className={'text-sm font-semibold text-gray-800 tracking-tight'}>
            Audit Log :
          </h3>
        </div>
        <span
          data-column={'STATUS'}
          className={[
            'inline-flex rounded-[4px] px-2 py-0.5 text-[11px] font-bold leading-none text-white',
            effectiveStatus === '1' ? 'bg-[#32c497]' : 'bg-[#fa5c70]',
          ].join(' ')}
        >
          {effectiveStatus === '1' ? 'Active' : 'Inactive'}
        </span>
      </div>

      <div className={'space-y-3 text-xs'}>
        <div className={'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3'}>
          <div data-column={'CREATED_USER_ID'} className={'p-2.5 rounded border border-gray-100 bg-gray-50/70'}>
            <span className={'block text-[11px] font-medium text-gray-500 mb-0.5'}>
              Created By (User):
            </span>
            <span className={'font-semibold text-gray-800 break-words'}>
              {auditLog.CREATED_USER_NAME || auditLog.CREATED_USER_ID || '-'}
            </span>
          </div>
          <div data-column={'CREATED_EMP_ID'} className={'p-2.5 rounded border border-gray-100 bg-gray-50/70'}>
            <span className={'block text-[11px] font-medium text-gray-500 mb-0.5'}>
              Created By (Employee):
            </span>
            <span className={'font-semibold text-gray-800 break-words'}>
              {auditLog.CREATED_EMP_NAME || auditLog.CREATED_EMP_ID || '-'}
            </span>
          </div>
          <div data-column={'CREATED_DATETIME'} className={'p-2.5 rounded border border-gray-100 bg-gray-50/70'}>
            <span className={'block text-[11px] font-medium text-gray-500 mb-0.5'}>
              Created At:
            </span>
            <span className={'font-semibold text-gray-800'}>
              {formatAuditDateTime(auditLog.CREATED_DATETIME)}
            </span>
          </div>
          <div data-column={'CREATED_APP'} className={'p-2.5 rounded border border-gray-100 bg-gray-50/70'}>
            <span className={'block text-[11px] font-medium text-gray-500 mb-0.5'}>
              Created From:
            </span>
            <span className={'font-semibold text-gray-800 break-words'}>
              {auditLog.CREATED_APP || '-'}
            </span>
          </div>
        </div>

        <div className={'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3'}>
          <div data-column={'UPDATED_USER_ID'} className={'p-2.5 rounded border border-gray-100 bg-gray-50/70'}>
            <span className={'block text-[11px] font-medium text-gray-500 mb-0.5'}>
              Updated By (User):
            </span>
            <span className={'font-semibold text-gray-800 break-words'}>
              {auditLog.UPDATED_USER_NAME || auditLog.UPDATED_USER_ID || '-'}
            </span>
          </div>
          <div data-column={'UPDATED_EMP_ID'} className={'p-2.5 rounded border border-gray-100 bg-gray-50/70'}>
            <span className={'block text-[11px] font-medium text-gray-500 mb-0.5'}>
              Updated By (Employee):
            </span>
            <span className={'font-semibold text-gray-800 break-words'}>
              {auditLog.UPDATED_EMP_NAME || auditLog.UPDATED_EMP_ID || '-'}
            </span>
          </div>
          <div data-column={'UPDATED_DATETIME'} className={'p-2.5 rounded border border-gray-100 bg-gray-50/70'}>
            <span className={'block text-[11px] font-medium text-gray-500 mb-0.5'}>
              Updated At:
            </span>
            <span className={'font-semibold text-gray-800'}>
              {formatAuditDateTime(auditLog.UPDATED_DATETIME)}
            </span>
          </div>
          <div data-column={'UPDATED_APP'} className={'p-2.5 rounded border border-gray-100 bg-gray-50/70'}>
            <span className={'block text-[11px] font-medium text-gray-500 mb-0.5'}>
              Updated From:
            </span>
            <span className={'font-semibold text-gray-800 break-words'}>
              {auditLog.UPDATED_APP || '-'}
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
