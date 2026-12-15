/**
 * @file Purchase Requisition List page.
 */
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getApiErrorMessage } from '../../../../api/errors'
import useAuth from '../../../../auth/useAuth'
import ListPage from '../../../../components/shared/ListPage'
import ListRowActions from '../../../../components/shared/ListRowActions'
import { showError } from '../../../../components/shared/actionAlerts'
import { purchaseReqApi } from '../api/purchaseReqApi'
import { mapPurchaseReqFromApi, mapPurchaseReqToApi } from '../data/purchaseReqApiMapper'

const listPath = '/procure-to-pay/purchase-requisition'
const createPath = `${listPath}/create`

function formatDateDdMmYyyy(val) {
  const str = String(val || '').trim()
  if (!str) return '-'
  const match = str.match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (match) return `${match[3]}-${match[2]}-${match[1]}`
  return str
}

function approvalStatusBadgeClass(status) {
  const s = String(status || 'Draft').trim().toLowerCase()
  if (s === 'approved') return 'bg-emerald-100 text-emerald-800 border-emerald-200'
  if (s === 'rejected') return 'bg-rose-100 text-rose-800 border-rose-200'
  if (s === 'pending' || s === 'submitted') return 'bg-amber-100 text-amber-800 border-amber-200'
  return 'bg-slate-100 text-slate-700 border-slate-200'
}

const columns = [
  {
    key: 'PR_NO',
    label: 'Requisition No',
    render: (value) => <span className={'font-mono font-bold text-teal-800'}>{value || '-'}</span>,
  },
  {
    key: 'ITEMS',
    label: 'Item Name (Qty)',
    render: (value) => {
      const items = Array.isArray(value) ? value : []
      if (items.length === 0) return '-'
      return (
        <div className={'space-y-0.5 text-xs'}>
          {items.map((it, idx) => {
            const name = it.ITEM_NAME || `Item #${it.ITEM_ID || idx + 1}`
            const qty = it.QTY !== '' && it.QTY != null ? Number(it.QTY) : 0
            const unit = it.ITEM_UOM_NAME ? ` ${it.ITEM_UOM_NAME}` : ''
            return (
              <div key={it._key || it.ID || idx} className={'whitespace-nowrap'}>
                <span className={'font-medium text-gray-800'}>{name}</span>{' '}
                <span className={'text-blue-600 font-semibold'}>
                  ({qty}
                  {unit})
                </span>
              </div>
            )
          })}
        </div>
      )
    },
  },
  {
    key: 'ITEM_STORE_NAME',
    label: 'Item Store',
    render: (value) => value || '-',
  },
  {
    key: 'PR_DATE',
    label: 'Requisition Date',
    sortable: true,
    render: (value) => formatDateDdMmYyyy(value),
  },
  {
    key: 'REQUIRED_DATE',
    label: 'Required Date',
    sortable: true,
    sortValue: (row) => {
      const dates = (Array.isArray(row?.ITEMS) ? row.ITEMS : [])
        .map((it) => String(it?.REQUIRED_DATE || '').trim())
        .filter(Boolean)
        .sort()
      return dates[0] || ''
    },
    render: (value, row) => {
      const items = Array.isArray(row?.ITEMS) ? row.ITEMS : []
      if (items.length === 0) return value ? formatDateDdMmYyyy(value) : '-'
      return (
        <div className={'space-y-0.5 text-xs'}>
          {items.map((it, idx) => (
            <div key={it._key || it.ID || idx} className={'whitespace-nowrap'}>
              {formatDateDdMmYyyy(it?.REQUIRED_DATE)}
            </div>
          ))}
        </div>
      )
    },
  },
  {
    key: 'PR_BY_NAME',
    label: 'Requisition By',
    render: (value) => value || '-',
  },
  {
    key: 'PR_APPROVAL_STATUS',
    label: 'Approval Status',
    render: (value) => (
      <span
        className={[
          'inline-flex rounded px-2 py-0.5 text-[11px] font-semibold leading-none border',
          approvalStatusBadgeClass(value),
        ].join(' ')}
      >
        {value || 'Draft'}
      </span>
    ),
  },
  {
    key: 'STATUS',
    label: 'Status',
    render: (value) => (
      <span
        className={[
          'inline-flex rounded-[4px] px-2 py-0.5 text-[11px] font-bold leading-none text-white',
          String(value) === '1' ? 'bg-[#32c497]' : 'bg-[#fa5c70]',
        ].join(' ')}
      >
        {String(value) === '1' ? 'Active' : 'Inactive'}
      </span>
    ),
  },
]

function PurchaseReqList() {
  const navigate = useNavigate()
  const { session } = useAuth()
  const sessionBuId = String(session?.buId ?? session?.businessUnitId ?? '').trim()
  const sessionBgId = String(session?.bgId ?? session?.businessGroupId ?? '').trim()

  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    setLoading(true)

    const params = {}
    if (sessionBuId) params.buId = sessionBuId
    if (sessionBgId) params.bgId = sessionBgId

    purchaseReqApi
      .list(params)
      .then((data) => {
        if (!active) return
        const mapped = Array.isArray(data)
          ? data
              .map((d) => mapPurchaseReqFromApi(d))
              .sort((a, b) => Number(b.ID || 0) - Number(a.ID || 0))
          : []
        setRows(mapped)
      })
      .catch((err) => {
        if (!active) return
        showError(getApiErrorMessage(err, 'Unable to load purchase requisitions.'))
        setRows([])
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [sessionBuId, sessionBgId])

  const handleDelete = async (row) => {
    try {
      await purchaseReqApi.remove(row.ID)
      setRows((items) => items.filter((item) => item.ID !== row.ID))
      return true
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Unable to delete purchase requisition.')
      showError(msg)
      throw new Error(msg, { cause: err })
    }
  }

  const handleStatusChange = async (row) => {
    try {
      const newStatus = String(row.STATUS) === '1' ? '0' : '1'
      const updated = { ...row, STATUS: newStatus }
      await purchaseReqApi.update(row.ID, mapPurchaseReqToApi(updated))
      setRows((items) =>
        items.map((item) => (item.ID === row.ID ? { ...item, STATUS: newStatus } : item)),
      )
      return true
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Unable to change status.')
      showError(msg)
      throw new Error(msg, { cause: err })
    }
  }

  const handleApprove = async (row) => {
    try {
      const approved = await purchaseReqApi.approve(row.ID)
      const nextStatus = approved?.prApprovalStatus || 'Approved'
      setRows((items) =>
        items.map((item) =>
          item.ID === row.ID ? { ...item, PR_APPROVAL_STATUS: nextStatus } : item,
        ),
      )
      return true
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Unable to approve purchase requisition.')
      showError(msg)
      throw new Error(msg, { cause: err })
    }
  }

  const prNoOptions = useMemo(() => {
    const vals = Array.from(new Set(rows.map((r) => r.PR_NO).filter(Boolean))).sort((a, b) =>
      a.localeCompare(b),
    )
    return vals.map((v) => ({ value: v, label: v }))
  }, [rows])

  const prByOptions = useMemo(() => {
    const vals = Array.from(new Set(rows.map((r) => r.PR_BY_NAME).filter(Boolean))).sort((a, b) =>
      a.localeCompare(b),
    )
    return vals.map((v) => ({ value: v, label: v }))
  }, [rows])

  const storeOptions = useMemo(() => {
    const vals = Array.from(new Set(rows.map((r) => r.ITEM_STORE_NAME).filter(Boolean))).sort(
      (a, b) => a.localeCompare(b),
    )
    return vals.map((v) => ({ value: v, label: v }))
  }, [rows])

  const approvalStatusOptions = useMemo(() => {
    const vals = Array.from(
      new Set(['Draft', ...rows.map((r) => r.PR_APPROVAL_STATUS).filter(Boolean)]),
    ).sort((a, b) => a.localeCompare(b))
    return vals.map((v) => ({ value: v, label: v }))
  }, [rows])

  const filters = useMemo(
    () => [
      {
        key: 'PR_DATE_FROM',
        label: 'Requisition From Date',
        render: ({ key, value, onChange, filterValues, updateFilter }) => (
          <div key={key} className={'flex items-center gap-1.5 min-w-0'}>
            <span className={'text-[11px] font-semibold text-gray-600 whitespace-nowrap'}>From:</span>
            <input
              type={'date'}
              className={'erp-list-control flex-1 min-w-0'}
              aria-label={'Requisition From Date'}
              title={'Requisition From Date'}
              value={value || ''}
              onChange={(e) => {
                const nextFrom = e.target.value
                onChange(nextFrom)
                if (nextFrom && filterValues?.PR_DATE_TO && filterValues.PR_DATE_TO < nextFrom) {
                  updateFilter('PR_DATE_TO', '')
                }
              }}
            />
          </div>
        ),
        matches: (row, value) => {
          const from = String(value ?? '').trim()
          if (!from) return true
          const prDate = String(row.PR_DATE ?? '').trim().slice(0, 10)
          if (!prDate) return false
          return prDate >= from
        },
      },
      {
        key: 'PR_DATE_TO',
        label: 'Requisition To Date',
        render: ({ key, value, onChange, filterValues }) => {
          const fromDate = String(filterValues?.PR_DATE_FROM || '').trim()
          return (
            <div key={key} className={'flex items-center gap-1.5 min-w-0'}>
              <span className={'text-[11px] font-semibold text-gray-600 whitespace-nowrap'}>To:</span>
              <input
                type={'date'}
                className={'erp-list-control flex-1 min-w-0'}
                aria-label={'Requisition To Date'}
                title={'Requisition To Date'}
                min={fromDate || undefined}
                value={value || ''}
                onChange={(e) => {
                  const nextTo = e.target.value
                  if (nextTo && fromDate && nextTo < fromDate) {
                    showError('To Date cannot be smaller than From Date.')
                    return
                  }
                  onChange(nextTo)
                }}
              />
            </div>
          )
        },
        matches: (row, value) => {
          const to = String(value ?? '').trim()
          if (!to) return true
          const prDate = String(row.PR_DATE ?? '').trim().slice(0, 10)
          if (!prDate) return false
          return prDate <= to
        },
      },
      {
        key: 'PR_NO',
        label: 'Requisition No',
        placeholder: '--Select/Write Requisition No--',
        searchable: true,
        options: prNoOptions,
        matches: (row, value) => {
          const q = String(value ?? '').trim().toLowerCase()
          if (!q) return true
          return String(row.PR_NO ?? '').toLowerCase().includes(q)
        },
      },
      {
        key: 'PR_BY_NAME',
        label: 'Requisition By',
        placeholder: '--Select/Write Requisition By--',
        searchable: true,
        options: prByOptions,
        matches: (row, value) => {
          const q = String(value ?? '').trim().toLowerCase()
          if (!q) return true
          return String(row.PR_BY_NAME ?? '').toLowerCase().includes(q)
        },
      },
      {
        key: 'ITEM_STORE_NAME',
        label: 'Item Store',
        placeholder: '--Select/Write Item Store--',
        searchable: true,
        options: storeOptions,
        matches: (row, value) => {
          const q = String(value ?? '').trim().toLowerCase()
          if (!q) return true
          return String(row.ITEM_STORE_NAME ?? '').toLowerCase().includes(q)
        },
      },
      {
        key: 'PR_APPROVAL_STATUS',
        label: 'Approval Status',
        placeholder: '--Select Approval Status--',
        options: approvalStatusOptions,
        matches: (row, value) => {
          if (value === '' || value == null) return true
          return String(row.PR_APPROVAL_STATUS || 'Draft').toLowerCase() === String(value).toLowerCase()
        },
      },
      {
        key: 'STATUS',
        label: 'Status',
        placeholder: '--Select Status--',
        options: [
          { value: '1', label: 'Active' },
          { value: '0', label: 'Inactive' },
        ],
        matches: (row, value) => {
          if (value === '' || value == null) return true
          return String(row.STATUS) === String(value)
        },
      },
    ],
    [prNoOptions, prByOptions, storeOptions, approvalStatusOptions],
  )

  return (
    <ListPage
      title={'Purchase Requisition'}
      createLabel={'Create New'}
      createTo={createPath}
      loading={loading}
      filters={filters}
      hideFilterPlaceholderOptions
      defaultPageSize={50}
      showPageSizeSelector
      showSearch={false}
      showTotalCount
      columns={columns}
      rows={rows}
      renderActions={(row) => {
        const isApproved =
          String(row.PR_APPROVAL_STATUS || '').trim().toLowerCase() === 'approved'
        return (
          <ListRowActions
            row={row}
            entityName={'Purchase Requisition'}
            showApprove={true}
            onView={() => navigate(`${listPath}/${row.ID}/view`)}
            onEdit={isApproved ? undefined : () => navigate(`${listPath}/${row.ID}/edit`)}
            onDelete={isApproved ? undefined : handleDelete}
            onStatusChange={isApproved ? undefined : handleStatusChange}
            onApprove={isApproved ? undefined : handleApprove}
          />
        )
      }}
    />
  )
}

export default PurchaseReqList
