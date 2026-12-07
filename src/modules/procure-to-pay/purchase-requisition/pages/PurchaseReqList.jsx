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

const columns = [
  {
    key: 'PR_NO',
    label: 'Requisition No',
    render: (value) => <span className={'font-mono font-bold text-teal-800'}>{value || '-'}</span>,
  },
  {
    key: 'PR_DATE',
    label: 'Requisition Date',
    render: (value) => formatDateDdMmYyyy(value),
  },
  {
    key: 'PR_BY_NAME',
    label: 'Requisition By',
    render: (value) => value || '-',
  },
  {
    key: 'ITEM_STORE_NAME',
    label: 'Item Store',
    render: (value) => value || '-',
  },
  {
    key: 'REMARKS',
    label: 'Remark',
    render: (value) => (
      <span className={'block max-w-xs truncate'} title={value || ''}>
        {value || '-'}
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

  const filters = useMemo(
    () => [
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
    [prNoOptions, prByOptions, storeOptions],
  )

  return (
    <ListPage
      title={'Purchase Requisition'}
      createLabel={'Create New'}
      createTo={createPath}
      loading={loading}
      filters={filters}
      hideFilterPlaceholderOptions
      defaultPageSize={10}
      showPageSizeSelector
      showTotalCount
      columns={columns}
      rows={rows}
      renderActions={(row) => (
        <ListRowActions
          row={row}
          entityName={'Purchase Requisition'}
          onView={() => navigate(`${listPath}/${row.ID}/view`)}
          onEdit={() => navigate(`${listPath}/${row.ID}/edit`)}
          onDelete={handleDelete}
          onStatusChange={handleStatusChange}
        />
      )}
    />
  )
}

export default PurchaseReqList
