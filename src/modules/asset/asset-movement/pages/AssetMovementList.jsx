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

const formatAssetNameDisplay = (name, assetNo, fallback = '') => {
  const cleanName = String(name || '').trim()
  const cleanNo = String(assetNo || '').trim()
  if (cleanName) return cleanNo ? `${cleanName} (${cleanNo})` : cleanName
  return cleanNo || fallback || '-'
}

const normalizeIsoDate = (val) => {
  const str = String(val || '').trim()
  if (!str) return ''
  const isoMatch = str.match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (isoMatch) return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`
  const dmyMatch = str.match(/^(\d{2})[-/](\d{2})[-/](\d{4})/)
  if (dmyMatch) return `${dmyMatch[3]}-${dmyMatch[2]}-${dmyMatch[1]}`
  return ''
}

const formatDateDdMmYyyy = (val) => {
  const iso = normalizeIsoDate(val)
  if (!iso) return val ? String(val) : '-'
  const [yyyy, mm, dd] = iso.split('-')
  return `${dd}-${mm}-${yyyy}`
}

const columns = [
  {
    key: 'ASSET_DISPLAY',
    label: 'Asset Name',
    render: (_val, row) => formatAssetNameDisplay(row?.ASSET_ITEM_NAME, row?.ASSET_NO, row?.ASSET_DISPLAY),
  },
  {
    key: 'MOVEMENT_TYPE',
    label: 'Movement Type',
    render: (val) => (
      <span className={'inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-teal-50 text-teal-700 border border-teal-200'}>
        {val || '-'}
      </span>
    ),
  },
  { key: 'P_ALLOCATION_REF_NAME', label: 'Movement From', render: (val) => val || '-' },
  { key: 'M_ALLOCATION_REF_NAME', label: 'Movement To', render: (val) => val || '-' },
  { key: 'M_ALLOCATION_DATE', label: 'Movement Date', render: (val) => formatDateDdMmYyyy(val) },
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
        setRows(
          (records || []).map((r) => {
            const mapped = mapAssetMovementFromApi(r, refs)
            return {
              ...mapped,
              ASSET_DISPLAY: formatAssetNameDisplay(
                mapped.ASSET_ITEM_NAME,
                mapped.ASSET_NO,
                mapped.ASSET_DISPLAY,
              ),
            }
          }),
        )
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

  const assetNameOptions = useMemo(() => {
    const optionMap = new Map()
    ;(references.assetOptions || []).forEach((opt) => {
      const id = String(opt.value || '').trim()
      if (!id) return
      const label = formatAssetNameDisplay(opt.assetName, opt.assetNo, opt.label)
      optionMap.set(id, { value: id, label })
    })
    ;(rows || []).forEach((row) => {
      const id = String(row.ASSET_BOOK_ID || '').trim()
      if (!id || optionMap.has(id)) return
      const label = formatAssetNameDisplay(row.ASSET_ITEM_NAME, row.ASSET_NO, row.ASSET_DISPLAY)
      optionMap.set(id, { value: id, label })
    })
    return Array.from(optionMap.values()).sort((a, b) => a.label.localeCompare(b.label))
  }, [references.assetOptions, rows])

  const filters = useMemo(
    () => [
      {
        key: 'ASSET_BOOK_ID',
        label: 'Filter by Asset Name',
        placeholder: '--Select/Write Asset Name--',
        searchable: true,
        options: assetNameOptions,
        matches: (row, value) => {
          const q = String(value ?? '').trim().toLowerCase()
          if (!q) return true
          if (String(row.ASSET_BOOK_ID ?? '').trim().toLowerCase() === q) return true
          const display = formatAssetNameDisplay(
            row.ASSET_ITEM_NAME,
            row.ASSET_NO,
            row.ASSET_DISPLAY,
          ).toLowerCase()
          return (
            display.includes(q) ||
            String(row.ASSET_ITEM_NAME ?? '').toLowerCase().includes(q) ||
            String(row.ASSET_NO ?? '').toLowerCase().includes(q)
          )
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
        key: 'MOVEMENT_DATE_FROM',
        label: 'Movement Date From',
        render: ({ key, value, onChange, disabled, label }) => (
          <div key={key} className={'flex items-center gap-1.5 min-w-0'}>
            <span className={'text-xs font-semibold text-gray-600 whitespace-nowrap'}>From</span>
            <input
              type={'date'}
              className={'erp-list-control min-w-0 flex-1'}
              aria-label={label}
              title={'Movement Date From'}
              value={value}
              disabled={disabled}
              onChange={(event) => onChange(event.target.value)}
            />
          </div>
        ),
        matches: (row, value) => {
          const fromDate = normalizeIsoDate(value)
          if (!fromDate) return true
          const rowDate = normalizeIsoDate(row.M_ALLOCATION_DATE)
          if (!rowDate) return false
          return rowDate >= fromDate
        },
      },
      {
        key: 'MOVEMENT_DATE_TO',
        label: 'Movement Date To',
        render: ({ key, value, onChange, disabled, label }) => (
          <div key={key} className={'flex items-center gap-1.5 min-w-0'}>
            <span className={'text-xs font-semibold text-gray-600 whitespace-nowrap'}>To</span>
            <input
              type={'date'}
              className={'erp-list-control min-w-0 flex-1'}
              aria-label={label}
              title={'Movement Date To'}
              value={value}
              disabled={disabled}
              onChange={(event) => onChange(event.target.value)}
            />
          </div>
        ),
        matches: (row, value) => {
          const toDate = normalizeIsoDate(value)
          if (!toDate) return true
          const rowDate = normalizeIsoDate(row.M_ALLOCATION_DATE)
          if (!rowDate) return false
          return rowDate <= toDate
        },
      },
      {
        key: 'ASSET_MOVEMENT_APV_STATUS',
        label: 'Filter by Approval Status',
        placeholder: '--Select Approval Status--',
        options: [
          { label: 'Draft', value: 'Draft' },
          { label: 'Approved', value: 'Approved' },
        ],
        matches: (row, value) => {
          if (!value) return true
          return (
            String(row.ASSET_MOVEMENT_APV_STATUS || 'Draft').trim().toLowerCase() ===
            String(value).trim().toLowerCase()
          )
        },
      },
      {
        key: 'STATUS',
        label: 'Filter by Active Status',
        placeholder: '--Select Active Status--',
        options: [
          { label: 'Active', value: '1' },
          { label: 'Inactive', value: '0' },
        ],
      },
    ],
    [assetNameOptions],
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
      hideFilterPlaceholderOptions
      defaultPageSize={50}
      showPageSizeSelector
      showSearch={false}
      showTotalCount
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
