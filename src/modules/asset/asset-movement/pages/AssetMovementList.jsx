/** @file API-backed list controller for Asset Movement. */
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getApiErrorMessage } from '../../../../api/errors'
import useAuth from '../../../../auth/useAuth'
import ListPage from '../../../../components/shared/ListPage'
import ListRowActions from '../../../../components/shared/ListRowActions'
import { confirmAction, showError, showSuccess } from '../../../../components/shared/actionAlerts'
import { assetMovementApi } from '../api/assetMovementApi'
import { mapAssetMovementFromApi } from '../data/assetMovementApiMapper'
import {
  loadAssetMovementReferences,
  MOVEMENT_TYPE_OPTIONS,
} from '../data/assetMovementOptions'

const basePath = '/asset/asset-movement'

const columns = [
  { key: 'ASSET_DISPLAY', label: 'Asset Name', render: (val) => val || '-' },
  {
    key: 'MOVEMENT_TYPE',
    label: 'Movement Type',
    render: (val) => (
      <span className={'inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-teal-50 text-teal-700 border border-teal-200'}>
        {val || '-'}
      </span>
    ),
  },
  { key: 'P_ALLOCATION_REF_NAME', label: 'Current Allocation', render: (val) => val || '-' },
  { key: 'M_ALLOCATION_TYPE', label: 'New Allocation Type', render: (val) => val || '-' },
  { key: 'M_ALLOCATION_REF_NAME', label: 'New Allocation Ref', render: (val) => val || '-' },
  { key: 'M_ALLOCATION_DATE', label: 'Movement Date', render: (val) => val || '-' },
  {
    key: 'ASSET_MOVEMENT_APV_STATUS',
    label: 'Approval Status',
    render: (value) => {
      const label = value || 'Draft'
      const normalized = String(label).trim().toLowerCase()
      const badgeClass =
        normalized === 'approved'
          ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
          : normalized === 'rejected'
            ? 'bg-rose-100 text-rose-800 border border-rose-200'
            : 'bg-amber-100 text-amber-800 border border-amber-200'
      return (
        <span className={`inline-flex rounded px-2 py-0.5 text-xs font-semibold leading-none ${badgeClass}`}>
          {label}
        </span>
      )
    },
  },
  {
    key: 'STATUS',
    label: 'Status',
    render: (value) => (
      <span
        className={`inline-flex rounded-[5px] px-[5px] py-[3px] text-xs font-bold leading-none text-white shadow-sm ${
          String(value) === '1' ? 'bg-action-success' : 'bg-action-danger'
        }`}
      >
        {String(value) === '1' ? 'Active' : 'Inactive'}
      </span>
    ),
  },
]

function AssetMovementList() {
  const navigate = useNavigate()
  const { session } = useAuth()
  const sessionBusinessUnitId = String(session?.buId ?? session?.businessUnitId ?? '').trim()
  const sessionGroupId = String(session?.bgId ?? session?.businessGroupId ?? '').trim()

  const [rows, setRows] = useState([])
  const [references, setReferences] = useState({})
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState('')

  useEffect(() => {
    let active = true
    setLoading(true)
    Promise.all([
      loadAssetMovementReferences(sessionBusinessUnitId, sessionGroupId),
      assetMovementApi.list(sessionBusinessUnitId),
    ])
      .then(([refs, records]) => {
        if (!active) return
        setReferences(refs)
        setRows((records || []).map((r) => mapAssetMovementFromApi(r, refs)))
      })
      .catch((error) => {
        if (active) setMessage(getApiErrorMessage(error, 'Unable to load Asset Movements.'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [sessionBusinessUnitId, sessionGroupId])

  const filters = useMemo(
    () => [
      {
        key: 'ASSET_BOOK_ID',
        label: 'Filter by Asset Name',
        placeholder: '--Select Asset--',
        searchable: true,
        options: references.assetOptions || [],
        matches: (row, value) => {
          if (!value) return true
          return String(row.ASSET_BOOK_ID) === String(value)
        },
      },
      {
        key: 'MOVEMENT_TYPE',
        label: 'Filter by Movement Type',
        placeholder: '--Select Movement Type--',
        options: MOVEMENT_TYPE_OPTIONS,
        matches: (row, value) => {
          if (!value) return true
          return String(row.MOVEMENT_TYPE || '').toLowerCase() === String(value).toLowerCase()
        },
      },
      {
        key: 'STATUS',
        label: 'Filter by Status',
        placeholder: '--Search by Status--',
        options: [
          { label: 'Active', value: '1' },
          { label: 'Inactive', value: '0' },
        ],
      },
    ],
    [references.assetOptions],
  )

  const handleDelete = async (row) => {
    try {
      await assetMovementApi.remove(row.ID)
      setRows((current) => current.filter((item) => item.ID !== row.ID))
    } catch (error) {
      setMessage(getApiErrorMessage(error, 'Unable to delete Asset Movement.'))
    }
  }

  const handleStatusChange = async (row) => {
    try {
      const nextStatus = row.STATUS === '1' ? '0' : '1'
      const updated = await assetMovementApi.changeStatus(row.ID, Number(nextStatus))
      setRows((current) =>
        current.map((item) =>
          item.ID === row.ID ? mapAssetMovementFromApi(updated, references) : item,
        ),
      )
    } catch (error) {
      setMessage(getApiErrorMessage(error, 'Unable to update status.'))
    }
  }

  const handleApprove = async (row) => {
    const confirmed = await confirmAction({
      title: 'Approve Asset Movement?',
      text: 'Do you want to approve this Asset Movement?',
    })
    if (!confirmed) return

    try {
      const updated = await assetMovementApi.approve(row.ID)
      setRows((current) =>
        current.map((item) =>
          item.ID === row.ID ? mapAssetMovementFromApi(updated, references) : item,
        ),
      )
      await showSuccess('Asset Movement approved successfully.')
    } catch (error) {
      const errMsg = getApiErrorMessage(error, 'Unable to approve Asset Movement.')
      setMessage(errMsg)
      await showError(errMsg)
    }
  }

  return (
    <ListPage
      title={'Asset Movement List'}
      createLabel={'New'}
      createTo={`${basePath}/create`}
      filters={filters}
      columns={columns}
      rows={rows}
      loading={loading}
      message={message}
      renderActions={(row) => {
        const isApproved =
          String(row.ASSET_MOVEMENT_APV_STATUS || '').trim().toLowerCase() === 'approved'
        return (
          <div className={'inline-flex items-center gap-1'}>
            <ListRowActions
              row={row}
              showUnavailable={false}
              onView={() => navigate(`${basePath}/${row.ID}/view`)}
              onEdit={isApproved ? undefined : () => navigate(`${basePath}/${row.ID}/edit`)}
              onDelete={isApproved ? undefined : handleDelete}
              onStatusChange={isApproved ? undefined : handleStatusChange}
            />
            {!isApproved && (
              <button
                type={'button'}
                title={'Approve'}
                aria-label={'Approve'}
                onClick={() => handleApprove(row)}
                className={
                  'inline-flex h-6 items-center justify-center rounded px-2 py-[3px] text-xs font-semibold text-white bg-[#038b8d] shadow-sm transition hover:-translate-y-px hover:brightness-95 hover:shadow cursor-pointer'
                }
              >
                Approve
              </button>
            )}
          </div>
        )
      }}
    />
  )
}

export default AssetMovementList
