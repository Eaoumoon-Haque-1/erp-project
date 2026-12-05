/** @file Read-only Asset Movement details view page. */
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { getApiErrorMessage } from '../../../../api/errors'
import PageHeader from '../../../../components/shared/PageHeader'
import { confirmAction, showError, showSuccess } from '../../../../components/shared/actionAlerts'
import { employeesApi } from '../../../hris/employee-information/api/employeeApi'
import { usersApi } from '../../../super-admin/user/api/userApi'
import { assetMovementApi } from '../api/assetMovementApi'
import { getMovementBlockLabels } from '../components/AssetMovementForm'
import { mapAssetMovementFromApi } from '../data/assetMovementApiMapper'
import { loadAssetMovementReferences } from '../data/assetMovementOptions'

const listPath = '/asset/asset-movement'

function formatAuditDateTime(value) {
  if (!value) return '-'
  let date
  if (Array.isArray(value)) {
    const [year, month = 1, day = 1, hour = 0, minute = 0, second = 0] = value
    date = new Date(year, month - 1, day, hour, minute, second)
  } else {
    const normalized =
      typeof value === 'string' && value.includes(' ') && !value.includes('T')
        ? value.replace(' ', 'T')
        : value
    date = new Date(normalized)
  }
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

function getRefLabel(allocType) {
  const normalized = String(allocType || '').trim().toLowerCase()
  if (normalized.includes('store')) return 'Store Name'
  if (normalized.includes('location')) return 'Location Name'
  if (normalized.includes('department')) return 'Department Name'
  return 'Employee Name'
}

function formatAssetNameDisplay(name, assetNo, fallback = '') {
  const cleanName = String(name || '').trim()
  const cleanNo = String(assetNo || '').trim()
  if (cleanName) return cleanNo ? `${cleanName} (${cleanNo})` : cleanName
  return cleanNo || fallback || '-'
}

function AssetMovementView() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [record, setRecord] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    Promise.all([
      assetMovementApi.get(id),
      usersApi.list().catch(() => []),
      employeesApi.list().catch(() => []),
    ])
      .then(async ([item, users, employees]) => {
        if (!active) return
        const userMap = new Map(
          (users || []).map((u) => [String(u.id ?? u.ID ?? ''), u.userName ?? u.user_name ?? String(u.id ?? '')]),
        )
        const empMap = new Map(
          (employees || []).map((e) => {
            const eId = String(e.id ?? e.ID ?? '')
            const code = String(e.employeeCode ?? e.employee_code ?? '').trim()
            const name = String(e.employeeName ?? e.employee_name ?? '').trim()
            return [eId, code && name ? `${code}: ${name}` : code || name || eId]
          }),
        )
        const refs = await loadAssetMovementReferences(item.buId, item.bgId).catch(() => ({}))
        if (!active) return
        setRecord(mapAssetMovementFromApi(item, refs, userMap, empMap))
      })
      .catch((error) => {
        if (!active) return
        getApiErrorMessage(error, 'Unable to load Asset Movement.')
        navigate(listPath, { replace: true })
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [id, navigate])

  if (loading) {
    return (
      <div className={'erp-list-page'}>
        <PageHeader
          title={'Asset Movement Details'}
          actionLabel={'Back to List'}
          actionTo={listPath}
          actionVariant={'secondary'}
        />
        <section className={'erp-form-card p-8 text-center text-gray-500'}>
          Loading asset movement details...
        </section>
      </div>
    )
  }

  if (!record) return null

  const newBlockLabels = getMovementBlockLabels(record.MOVEMENT_TYPE)
  const isApproved =
    String(record.ASSET_MOVEMENT_APV_STATUS || '').trim().toLowerCase() === 'approved'

  const handleApprove = async () => {
    const confirmed = await confirmAction({
      title: 'Approve Asset Movement?',
      text: 'Do you want to approve this Asset Movement?',
    })
    if (!confirmed) return
    try {
      const updated = await assetMovementApi.approve(id)
      setRecord((current) => ({
        ...current,
        ASSET_MOVEMENT_APV_STATUS: updated.assetMovementApvStatus || 'Approved',
      }))
      await showSuccess('Asset Movement approved successfully.')
    } catch (error) {
      await showError(getApiErrorMessage(error, 'Unable to approve Asset Movement.'))
    }
  }

  const headerActions = [
    { label: 'Create New', to: `${listPath}/create`, variant: 'secondary' },
    ...(!isApproved
      ? [
          { label: 'Edit', to: `${listPath}/${id}/edit`, variant: 'primary' },
          { label: 'Approve', onClick: handleApprove, variant: 'primary' },
        ]
      : []),
  ]

  return (
    <div className={'erp-list-page'}>
      <PageHeader
        title={'Asset Movement Details'}
        actionLabel={'Back to List'}
        actionTo={listPath}
        actionVariant={'secondary'}
        actions={headerActions}
      />

      <section className={'erp-form-card space-y-4'}>
        {/* Top Block */}
        <div className={'bg-white p-4 rounded border border-gray-200 shadow-xs space-y-3'}>
          <div className={'flex items-center gap-2 pb-2 border-b border-gray-100'}>
            <div className={'w-1.5 h-4 bg-[#038b8d] rounded-full'} />
            <h3 className={'text-sm font-semibold text-gray-800 tracking-tight'}>
              Asset Movement
            </h3>
          </div>
          <div className={'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs'}>
            <div>
              <span className={'block text-gray-400 font-medium'}>Asset Name</span>
              <span className={'font-semibold text-teal-800 text-sm'}>
                {formatAssetNameDisplay(record.ASSET_ITEM_NAME, record.ASSET_NO, record.ASSET_DISPLAY)}
              </span>
            </div>
            <div>
              <span className={'block text-gray-400 font-medium'}>Movement Type</span>
              <span className={'font-semibold text-gray-800'}>
                {record.MOVEMENT_TYPE || '-'}
              </span>
            </div>
            <div>
              <span className={'block text-gray-400 font-medium'}>Approval Status</span>
              <span
                className={`inline-flex mt-0.5 rounded px-2 py-0.5 text-xs font-semibold ${
                  isApproved
                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                    : 'bg-amber-100 text-amber-800 border border-amber-200'
                }`}
              >
                {record.ASSET_MOVEMENT_APV_STATUS || 'Draft'}
              </span>
            </div>
          </div>
        </div>

        {/* Side-by-side Allocation Blocks */}
        <div className={'grid grid-cols-1 lg:grid-cols-2 gap-4'}>
          <div className={'bg-white p-4 rounded border border-gray-200 shadow-xs space-y-3'}>
            <div className={'flex items-center gap-2 pb-2 border-b border-gray-100'}>
              <div className={'w-1.5 h-4 bg-amber-500 rounded-full'} />
              <h3 className={'text-sm font-semibold text-gray-800 tracking-tight'}>
                Current Allocation Info.
              </h3>
            </div>
            <div className={'grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs'}>
              <div>
                <span className={'block text-gray-400 font-medium'}>Allocation Type</span>
                <span className={'font-semibold text-gray-800'}>{record.P_ALLOCATION_TYPE || '-'}</span>
              </div>
              <div>
                <span className={'block text-gray-400 font-medium'}>{getRefLabel(record.P_ALLOCATION_TYPE)}</span>
                <span className={'font-semibold text-gray-800'}>{record.P_ALLOCATION_REF_NAME || '-'}</span>
              </div>
              <div>
                <span className={'block text-gray-400 font-medium'}>Usages Status</span>
                <span className={'font-semibold text-gray-800'}>{record.P_USAGE_STATUS || '-'}</span>
              </div>
              <div>
                <span className={'block text-gray-400 font-medium'}>Asset Condition</span>
                <span className={'font-semibold text-gray-800'}>{record.P_ASSET_CONDITION || '-'}</span>
              </div>
              <div>
                <span className={'block text-gray-400 font-medium'}>Asset Status</span>
                <span className={'font-semibold text-gray-800'}>{record.P_ASSET_STATUS || '-'}</span>
              </div>
              <div>
                <span className={'block text-gray-400 font-medium'}>Allocation Date</span>
                <span className={'font-semibold text-gray-800'}>{record.P_ALLOCATION_DATE || '-'}</span>
              </div>
            </div>
          </div>

          <div className={'bg-white p-4 rounded border border-gray-200 shadow-xs space-y-3'}>
            <div className={'flex items-center gap-2 pb-2 border-b border-gray-100'}>
              <div className={'w-1.5 h-4 bg-[#038b8d] rounded-full'} />
              <h3 className={'text-sm font-semibold text-gray-800 tracking-tight'}>
                {newBlockLabels.title}
              </h3>
            </div>
            <div className={'grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs'}>
              <div>
                <span className={'block text-gray-400 font-medium'}>{newBlockLabels.typeLabel}</span>
                <span className={'font-semibold text-gray-800'}>{record.M_ALLOCATION_TYPE || '-'}</span>
              </div>
              <div>
                <span className={'block text-gray-400 font-medium'}>{getRefLabel(record.M_ALLOCATION_TYPE)}</span>
                <span className={'font-semibold text-gray-800'}>{record.M_ALLOCATION_REF_NAME || '-'}</span>
              </div>
              <div>
                <span className={'block text-gray-400 font-medium'}>Usages Status</span>
                <span className={'font-semibold text-gray-800'}>{record.M_USAGE_STATUS || '-'}</span>
              </div>
              <div>
                <span className={'block text-gray-400 font-medium'}>Asset Condition</span>
                <span className={'font-semibold text-gray-800'}>{record.M_ASSET_CONDITION || '-'}</span>
              </div>
              <div>
                <span className={'block text-gray-400 font-medium'}>Asset Status</span>
                <span className={'font-semibold text-gray-800'}>{record.M_ASSET_STATUS || '-'}</span>
              </div>
              <div>
                <span className={'block text-gray-400 font-medium'}>{newBlockLabels.dateLabel}</span>
                <span className={'font-semibold text-gray-800'}>{record.M_ALLOCATION_DATE || '-'}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Remarks Block */}
        <div className={'bg-white p-4 rounded border border-gray-200 shadow-xs space-y-2'}>
          <div className={'flex items-center gap-2 pb-2 border-b border-gray-100'}>
            <div className={'w-1.5 h-4 bg-[#038b8d] rounded-full'} />
            <h3 className={'text-sm font-semibold text-gray-800 tracking-tight'}>
              Remarks
            </h3>
          </div>
          <p className={'text-xs font-medium text-gray-800 whitespace-pre-wrap break-words'}>
            {record.REMARKS || '-'}
          </p>
        </div>

        {/* Audit Log Block */}
        <div className={'bg-white p-3.5 rounded border border-gray-200 shadow-xs'}>
          <div className={'flex items-center justify-between pb-2 mb-3 border-b border-gray-100'}>
            <div className={'flex items-center gap-2'}>
              <div className={'w-1.5 h-4 bg-[#038b8d] rounded-full'} />
              <h3 className={'text-sm font-semibold text-gray-800 tracking-tight'}>
                Audit Log :
              </h3>
            </div>
            <span
              className={[
                'inline-flex rounded-[4px] px-2 py-0.5 text-[11px] font-bold leading-none text-white',
                String(record.STATUS ?? '1') === '1' ? 'bg-[#32c497]' : 'bg-[#fa5c70]',
              ].join(' ')}
            >
              {String(record.STATUS ?? '1') === '1' ? 'Active' : 'Inactive'}
            </span>
          </div>

          <div className={'space-y-3 text-xs'}>
            <div className={'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3'}>
              <div className={'p-2.5 rounded border border-gray-100 bg-gray-50/70'}>
                <span className={'block text-[11px] font-medium text-gray-500 mb-0.5'}>Created By (User):</span>
                <span className={'font-semibold text-gray-800 break-words'}>{record.CREATED_USER_NAME || record.CREATED_USER_ID || '-'}</span>
              </div>
              <div className={'p-2.5 rounded border border-gray-100 bg-gray-50/70'}>
                <span className={'block text-[11px] font-medium text-gray-500 mb-0.5'}>Created By (Employee):</span>
                <span className={'font-semibold text-gray-800 break-words'}>{record.CREATED_EMP_NAME || record.CREATED_EMP_ID || '-'}</span>
              </div>
              <div className={'p-2.5 rounded border border-gray-100 bg-gray-50/70'}>
                <span className={'block text-[11px] font-medium text-gray-500 mb-0.5'}>Created At:</span>
                <span className={'font-semibold text-gray-800'}>{formatAuditDateTime(record.CREATED_DATETIME)}</span>
              </div>
              <div className={'p-2.5 rounded border border-gray-100 bg-gray-50/70'}>
                <span className={'block text-[11px] font-medium text-gray-500 mb-0.5'}>Created From:</span>
                <span className={'font-semibold text-gray-800 break-words'}>{record.CREATED_APP || '-'}</span>
              </div>
            </div>

            <div className={'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3'}>
              <div className={'p-2.5 rounded border border-gray-100 bg-gray-50/70'}>
                <span className={'block text-[11px] font-medium text-gray-500 mb-0.5'}>Updated By (User):</span>
                <span className={'font-semibold text-gray-800 break-words'}>{record.UPDATED_USER_NAME || record.UPDATED_USER_ID || '-'}</span>
              </div>
              <div className={'p-2.5 rounded border border-gray-100 bg-gray-50/70'}>
                <span className={'block text-[11px] font-medium text-gray-500 mb-0.5'}>Updated By (Employee):</span>
                <span className={'font-semibold text-gray-800 break-words'}>{record.UPDATED_EMP_NAME || record.UPDATED_EMP_ID || '-'}</span>
              </div>
              <div className={'p-2.5 rounded border border-gray-100 bg-gray-50/70'}>
                <span className={'block text-[11px] font-medium text-gray-500 mb-0.5'}>Updated At:</span>
                <span className={'font-semibold text-gray-800'}>{formatAuditDateTime(record.UPDATED_DATETIME)}</span>
              </div>
              <div className={'p-2.5 rounded border border-gray-100 bg-gray-50/70'}>
                <span className={'block text-[11px] font-medium text-gray-500 mb-0.5'}>Updated From:</span>
                <span className={'font-semibold text-gray-800 break-words'}>{record.UPDATED_APP || '-'}</span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}

export default AssetMovementView
