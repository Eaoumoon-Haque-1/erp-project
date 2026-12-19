/**
 * @file Audit Log block matching the Department Edit/View Audit Log card layout.
 */

function formatAuditDateTime(value) {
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

function UserAuditLogCard({ auditLog = null, status }) {
  if (!auditLog) return null

  const effectiveStatus = String(status ?? auditLog.STATUS ?? '1')

  return (
    <div className={'bg-white p-3.5 rounded border border-gray-200 shadow-xs mt-5'}>
      <div className={'flex items-center justify-between pb-2 mb-3 border-b border-gray-100'}>
        <div className={'flex items-center gap-2'}>
          <div className={'w-1.5 h-4 bg-[#038b8d] rounded-full'} />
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
        {/* Row 1: Created Audit Info */}
        <div className={'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3'}>
          <div
            data-column={'CREATED_USER_ID'}
            className={'p-2.5 rounded border border-gray-100 bg-gray-50/70'}
          >
            <span className={'block text-[11px] font-medium text-gray-500 mb-0.5'}>
              Created By (User):
            </span>
            <span className={'font-semibold text-gray-800 break-words'}>
              {auditLog.CREATED_USER_NAME || auditLog.CREATED_USER_ID || '-'}
            </span>
          </div>

          <div
            data-column={'CREATED_EMP_ID'}
            className={'p-2.5 rounded border border-gray-100 bg-gray-50/70'}
          >
            <span className={'block text-[11px] font-medium text-gray-500 mb-0.5'}>
              Created By (Employee):
            </span>
            <span className={'font-semibold text-gray-800 break-words'}>
              {auditLog.CREATED_EMP_NAME || auditLog.CREATED_EMP_ID || '-'}
            </span>
          </div>

          <div
            data-column={'CREATED_DATETIME'}
            className={'p-2.5 rounded border border-gray-100 bg-gray-50/70'}
          >
            <span className={'block text-[11px] font-medium text-gray-500 mb-0.5'}>
              Created At:
            </span>
            <span className={'font-semibold text-gray-800'}>
              {formatAuditDateTime(auditLog.CREATED_DATETIME)}
            </span>
          </div>

          <div
            data-column={'CREATED_APP'}
            className={'p-2.5 rounded border border-gray-100 bg-gray-50/70'}
          >
            <span className={'block text-[11px] font-medium text-gray-500 mb-0.5'}>
              Created From:
            </span>
            <span className={'font-semibold text-gray-800 break-words'}>
              {auditLog.CREATED_APP || '-'}
            </span>
          </div>
        </div>

        {/* Row 2: Updated Audit Info */}
        <div className={'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3'}>
          <div
            data-column={'UPDATED_USER_ID'}
            className={'p-2.5 rounded border border-gray-100 bg-gray-50/70'}
          >
            <span className={'block text-[11px] font-medium text-gray-500 mb-0.5'}>
              Updated By (User):
            </span>
            <span className={'font-semibold text-gray-800 break-words'}>
              {auditLog.UPDATED_USER_NAME || auditLog.UPDATED_USER_ID || '-'}
            </span>
          </div>

          <div
            data-column={'UPDATED_EMP_ID'}
            className={'p-2.5 rounded border border-gray-100 bg-gray-50/70'}
          >
            <span className={'block text-[11px] font-medium text-gray-500 mb-0.5'}>
              Updated By (Employee):
            </span>
            <span className={'font-semibold text-gray-800 break-words'}>
              {auditLog.UPDATED_EMP_NAME || auditLog.UPDATED_EMP_ID || '-'}
            </span>
          </div>

          <div
            data-column={'UPDATED_DATETIME'}
            className={'p-2.5 rounded border border-gray-100 bg-gray-50/70'}
          >
            <span className={'block text-[11px] font-medium text-gray-500 mb-0.5'}>
              Updated At:
            </span>
            <span className={'font-semibold text-gray-800'}>
              {formatAuditDateTime(auditLog.UPDATED_DATETIME)}
            </span>
          </div>

          <div
            data-column={'UPDATED_APP'}
            className={'p-2.5 rounded border border-gray-100 bg-gray-50/70'}
          >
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

export default UserAuditLogCard
