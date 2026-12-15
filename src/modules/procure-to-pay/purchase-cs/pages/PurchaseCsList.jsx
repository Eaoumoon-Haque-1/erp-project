/**
 * @file Purchase CS List page.
 */
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getApiErrorMessage } from '../../../../api/errors'
import useAuth from '../../../../auth/useAuth'
import ListPage from '../../../../components/shared/ListPage'
import ListRowActions from '../../../../components/shared/ListRowActions'
import { showError } from '../../../../components/shared/actionAlerts'
import { purchaseCsApi } from '../api/purchaseCsApi'
import { mapPurchaseCsFromApi, mapPurchaseCsToApi } from '../data/purchaseCsApiMapper'

const listPath = '/procure-to-pay/purchase-cs'
const createPath = `${listPath}/create`

function formatDateDdMmYyyy(val) {
  if (!val) return '-'
  if (Array.isArray(val) && val.length >= 3) {
    const dd = String(val[2]).padStart(2, '0')
    const mm = String(val[1]).padStart(2, '0')
    const yyyy = String(val[0]).padStart(4, '0')
    return `${dd}-${mm}-${yyyy}`
  }
  const str = String(val).trim()
  if (!str) return '-'
  const match = str.match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (match) return `${match[3]}-${match[2]}-${match[1]}`
  const dmyMatch = str.match(/^(\d{2})\/(\d{2})\/(\d{4})/)
  if (dmyMatch) return `${dmyMatch[1]}-${dmyMatch[2]}-${dmyMatch[3]}`
  return str
}

function formatStoreNameOnly(val) {
  const str = String(val || '').trim()
  if (!str) return '-'
  return str.replace(/\s*\([^)]+\)\s*$/, '').trim() || str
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
    key: 'CS_DATE',
    label: 'CS Date',
    sortable: true,
    render: (value) => formatDateDdMmYyyy(value),
  },
  {
    key: 'CS_NO',
    label: 'CS No',
    render: (value) => <span className={'font-mono font-bold text-teal-800'}>{value || '-'}</span>,
  },
  {
    key: 'ITEM_STORE_NAME',
    label: 'Item Store',
    render: (value) => formatStoreNameOnly(value),
  },
  {
    key: 'ITEMS',
    label: 'Item Name (Qty)',
    render: (value, row) => {
      const items = Array.isArray(value) ? value : []
      if (items.length === 0) return '-'
      const isPrRef =
        String(row?.REFERENCE_TYPE || '').trim().toLowerCase() === 'purchase requisition'
      const fallbackPrNo = String(row?.PURCHASE_REQ_NO || '').trim()
      return (
        <div className={'space-y-0.5 text-xs'}>
          {items.map((it, idx) => {
            const name = it.ITEM_NAME || `Item #${it.ITEM_ID || idx + 1}`
            const prNo = String(it.PURCHASE_REQ_NO || '').trim() || fallbackPrNo
            const qty = it.QTY !== '' && it.QTY != null ? Number(it.QTY) : 0
            const unit = it.ITEM_UOM_NAME ? ` ${it.ITEM_UOM_NAME}` : ''
            return (
              <div key={it._key || it.ID || idx} className={'whitespace-nowrap'}>
                <span className={'font-medium text-gray-800'}>{name}</span>{' '}
                <span className={'text-blue-600 font-semibold'}>
                  ({qty}
                  {unit})
                </span>
                {isPrRef && prNo && (
                  <span
                    className={'font-bold font-mono ml-1'}
                    style={{ color: 'oklch(0.74 0.21 151.05)' }}
                  >
                    [{prNo}]
                  </span>
                )}
              </div>
            )
          })}
        </div>
      )
    },
  },
  {
    key: 'NET_AMOUNT',
    label: 'Total Price',
    render: (value, row) => {
      if (value === '' || value == null) return '-'
      const currency = String(row?.CURRENCY || 'BDT').trim()
      const formatted = Number(value).toLocaleString(undefined, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })
      return (
        <span className={'font-mono font-semibold text-gray-800 whitespace-nowrap'}>
          {currency ? `${currency} ${formatted}` : formatted}
        </span>
      )
    },
  },
  {
    key: 'CS_APPROVAL_STATUS',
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

function PurchaseCsList() {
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

    purchaseCsApi
      .list(params)
      .then((data) => {
        if (!active) return
        const mapped = Array.isArray(data)
          ? data
              .map((d) => mapPurchaseCsFromApi(d))
              .sort((a, b) => Number(b.ID || 0) - Number(a.ID || 0))
          : []
        setRows(mapped)
      })
      .catch((err) => {
        if (!active) return
        showError(getApiErrorMessage(err, 'Unable to load CS records.'))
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
      await purchaseCsApi.remove(row.ID)
      setRows((items) => items.filter((item) => item.ID !== row.ID))
      return true
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Unable to delete CS.')
      showError(msg)
      throw new Error(msg, { cause: err })
    }
  }

  const handleStatusChange = async (row) => {
    try {
      const newStatus = String(row.STATUS) === '1' ? '0' : '1'
      const updated = { ...row, STATUS: newStatus }
      await purchaseCsApi.update(row.ID, mapPurchaseCsToApi(updated))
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
      const approved = await purchaseCsApi.approve(row.ID)
      const nextStatus = approved?.csApprovalStatus || 'Approved'
      setRows((items) =>
        items.map((item) =>
          item.ID === row.ID ? { ...item, CS_APPROVAL_STATUS: nextStatus } : item,
        ),
      )
      return true
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Unable to approve CS.')
      showError(msg)
      throw new Error(msg, { cause: err })
    }
  }

  const csNoOptions = useMemo(() => {
    const vals = Array.from(new Set(rows.map((r) => r.CS_NO).filter(Boolean))).sort((a, b) =>
      a.localeCompare(b),
    )
    return vals.map((v) => ({ value: v, label: v }))
  }, [rows])

  const prNoOptions = useMemo(() => {
    const set = new Set()
    rows.forEach((r) => {
      String(r.PURCHASE_REQ_NO || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .forEach((pr) => set.add(pr))
    })
    return Array.from(set)
      .sort((a, b) => a.localeCompare(b))
      .map((v) => ({ value: v, label: v }))
  }, [rows])

  const storeOptions = useMemo(() => {
    const vals = Array.from(
      new Set(
        rows
          .map((r) => (r.ITEM_STORE_NAME ? formatStoreNameOnly(r.ITEM_STORE_NAME) : ''))
          .filter((v) => v && v !== '-'),
      ),
    ).sort((a, b) => a.localeCompare(b))
    return vals.map((v) => ({ value: v, label: v }))
  }, [rows])

  const approvalStatusOptions = useMemo(() => {
    const vals = Array.from(
      new Set(['Draft', ...rows.map((r) => r.CS_APPROVAL_STATUS).filter(Boolean)]),
    ).sort((a, b) => a.localeCompare(b))
    return vals.map((v) => ({ value: v, label: v }))
  }, [rows])

  const filters = useMemo(
    () => [
      {
        key: 'CS_DATE_FROM',
        label: 'CS From Date',
        render: ({ key, value, onChange, filterValues, updateFilter }) => (
          <div key={key} className={'flex items-center gap-1.5 min-w-0'}>
            <span className={'text-[11px] font-semibold text-gray-600 whitespace-nowrap'}>From:</span>
            <input
              type={'date'}
              className={'erp-list-control flex-1 min-w-0'}
              aria-label={'CS From Date'}
              title={'CS From Date'}
              value={value || ''}
              onChange={(e) => {
                const nextFrom = e.target.value
                onChange(nextFrom)
                if (nextFrom && filterValues?.CS_DATE_TO && filterValues.CS_DATE_TO < nextFrom) {
                  updateFilter('CS_DATE_TO', '')
                }
              }}
            />
          </div>
        ),
        matches: (row, value) => {
          const from = String(value ?? '').trim()
          if (!from) return true
          const csDate = String(row.CS_DATE ?? '').trim().slice(0, 10)
          if (!csDate) return false
          return csDate >= from
        },
      },
      {
        key: 'CS_DATE_TO',
        label: 'CS To Date',
        render: ({ key, value, onChange, filterValues }) => {
          const fromDate = String(filterValues?.CS_DATE_FROM || '').trim()
          return (
            <div key={key} className={'flex items-center gap-1.5 min-w-0'}>
              <span className={'text-[11px] font-semibold text-gray-600 whitespace-nowrap'}>To:</span>
              <input
                type={'date'}
                className={'erp-list-control flex-1 min-w-0'}
                aria-label={'CS To Date'}
                title={'CS To Date'}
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
          const csDate = String(row.CS_DATE ?? '').trim().slice(0, 10)
          if (!csDate) return false
          return csDate <= to
        },
      },
      {
        key: 'CS_NO',
        label: 'CS No',
        placeholder: '--Select/Write CS No--',
        searchable: true,
        options: csNoOptions,
        matches: (row, value) => {
          const q = String(value ?? '').trim().toLowerCase()
          if (!q) return true
          return String(row.CS_NO ?? '').toLowerCase().includes(q)
        },
      },
      {
        key: 'PURCHASE_REQ_NO',
        label: 'Requisition No',
        placeholder: '--Select/Write Requisition No--',
        searchable: true,
        options: prNoOptions,
        matches: (row, value) => {
          const q = String(value ?? '').trim().toLowerCase()
          if (!q) return true
          return String(row.PURCHASE_REQ_NO ?? '').toLowerCase().includes(q)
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
        key: 'CS_APPROVAL_STATUS',
        label: 'Approval Status',
        placeholder: '--Select Approval Status--',
        options: approvalStatusOptions,
        matches: (row, value) => {
          const q = String(value ?? '').trim().toLowerCase()
          if (!q) return true
          return String(row.CS_APPROVAL_STATUS ?? 'Draft').trim().toLowerCase() === q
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
    [csNoOptions, prNoOptions, storeOptions, approvalStatusOptions],
  )

  return (
    <ListPage
      title={'Purchase CS'}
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
          String(row?.CS_APPROVAL_STATUS || '').trim().toLowerCase() === 'approved'
        return (
          <ListRowActions
            row={row}
            entityName={'CS'}
            showUnavailable={true}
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

export default PurchaseCsList
