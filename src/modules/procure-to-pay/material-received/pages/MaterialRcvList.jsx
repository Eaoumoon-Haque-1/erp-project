/**
 * @file Material Received List page.
 */
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getApiErrorMessage } from '../../../../api/errors'
import useAuth from '../../../../auth/useAuth'
import ListPage from '../../../../components/shared/ListPage'
import ListRowActions from '../../../../components/shared/ListRowActions'
import { showError } from '../../../../components/shared/actionAlerts'
import { materialRcvApi } from '../api/materialRcvApi'
import { mapMaterialRcvFromApi, mapMaterialRcvToApi } from '../data/materialRcvApiMapper'

const listPath = '/procure-to-pay/material-received'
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
  return str
}

function formatStoreNameOnly(val) {
  const str = String(val || '').trim()
  if (!str) return '-'
  return str.replace(/\s*\([^)]+\)\s*$/, '').trim() || str
}

const columns = [
  {
    key: 'MR_NO',
    label: 'MR No',
    render: (value) => <span className={'font-mono font-bold text-teal-800'}>{value || '-'}</span>,
  },
  {
    key: 'MR_DATE',
    label: 'MR Date',
    sortable: true,
    render: (value) => formatDateDdMmYyyy(value),
  },
  {
    key: 'MR_BY_NAME',
    label: 'Received By',
    render: (value) => value || '-',
  },
  {
    key: 'ITEMS',
    label: 'Item Name (Order Qty) (PO No)',
    render: (value, row) => {
      const items = Array.isArray(value) ? value : []
      const isPoRef =
        String(row?.REFERENCE_TYPE || '').trim().toLowerCase() === 'purchase order' ||
        Boolean(row?.PURCHASE_ORDER_ID)
      const fallbackPoNo = isPoRef ? String(row?.PO_NO || '').trim() : ''
      if (items.length === 0) {
        return fallbackPoNo ? (
          <span className={'font-bold font-mono'} style={{ color: 'oklch(0.74 0.21 151.05)' }}>
            [{fallbackPoNo}]
          </span>
        ) : (
          '-'
        )
      }
      return (
        <div className={'space-y-0.5 text-xs'}>
          {items.map((it, idx) => {
            const name = it.ITEM_NAME || `Item #${it.ITEM_ID || idx + 1}`
            const poNo = String(it.PO_NO || '').trim() || fallbackPoNo
            const qty = it.QTY !== '' && it.QTY != null ? Number(it.QTY) : 0
            const unit = it.ITEM_UOM_NAME ? ` ${it.ITEM_UOM_NAME}` : ''
            return (
              <div key={it._key || it.ID || idx} className={'whitespace-nowrap'}>
                <span className={'font-medium text-gray-800'}>{name}</span>{' '}
                <span className={'text-blue-600 font-semibold'}>
                  ({qty}
                  {unit})
                </span>
                {poNo && (
                  <span
                    className={'font-bold font-mono ml-1'}
                    style={{ color: 'oklch(0.74 0.21 151.05)' }}
                  >
                    [{poNo}]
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
    key: 'ITEM_STORE_NAME',
    label: 'Item Store',
    render: (value) => formatStoreNameOnly(value),
  },
  {
    key: 'SUPPLIER_NAME',
    label: 'Supplier',
    render: (value) => value || '-',
  },
  {
    key: 'CHALLAN_NO',
    label: 'Challan No',
    render: (value) => value || '-',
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

function MaterialRcvList() {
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

    materialRcvApi
      .list(params)
      .then((data) => {
        if (!active) return
        const mapped = Array.isArray(data)
          ? data
              .map((d) => mapMaterialRcvFromApi(d))
              .sort((a, b) => Number(b.ID || 0) - Number(a.ID || 0))
          : []
        setRows(mapped)
      })
      .catch((err) => {
        if (!active) return
        showError(getApiErrorMessage(err, 'Unable to load material received records.'))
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
      await materialRcvApi.remove(row.ID)
      setRows((items) => items.filter((item) => item.ID !== row.ID))
      return true
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Unable to delete material received record.')
      showError(msg)
      throw new Error(msg, { cause: err })
    }
  }

  const handleStatusChange = async (row) => {
    try {
      const newStatus = String(row.STATUS) === '1' ? '0' : '1'
      const updated = { ...row, STATUS: newStatus }
      await materialRcvApi.update(row.ID, mapMaterialRcvToApi(updated))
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

  const mrNoOptions = useMemo(() => {
    const vals = Array.from(new Set(rows.map((r) => r.MR_NO).filter(Boolean))).sort((a, b) =>
      a.localeCompare(b),
    )
    return vals.map((v) => ({ value: v, label: v }))
  }, [rows])

  const poNoOptions = useMemo(() => {
    const set = new Set()
    rows.forEach((r) => {
      const isPoRef =
        String(r.REFERENCE_TYPE ?? '').trim().toLowerCase() === 'purchase order' ||
        Boolean(r.PURCHASE_ORDER_ID)
      if (isPoRef && r.PO_NO) {
        set.add(String(r.PO_NO).trim())
      }
      if (Array.isArray(r.ITEMS)) {
        r.ITEMS.forEach((it) => {
          if (it?.PO_NO && (isPoRef || it?.PURCHASE_ORDER_DTLS_ID)) {
            set.add(String(it.PO_NO).trim())
          }
        })
      }
    })
    return Array.from(set)
      .filter(Boolean)
      .sort((a, b) => a.localeCompare(b))
      .map((v) => ({ value: v, label: v }))
  }, [rows])

  const mrByOptions = useMemo(() => {
    const vals = Array.from(new Set(rows.map((r) => r.MR_BY_NAME).filter(Boolean))).sort((a, b) =>
      a.localeCompare(b),
    )
    return vals.map((v) => ({ value: v, label: v }))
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

  const supplierOptions = useMemo(() => {
    const vals = Array.from(new Set(rows.map((r) => r.SUPPLIER_NAME).filter(Boolean))).sort((a, b) =>
      a.localeCompare(b),
    )
    return vals.map((v) => ({ value: v, label: v }))
  }, [rows])

  const filters = useMemo(
    () => [
      {
        key: 'MR_DATE_FROM',
        label: 'From Date',
        render: ({ key, value, onChange, filterValues, updateFilter }) => (
          <div key={key} className={'flex items-center gap-1.5 min-w-0'}>
            <span className={'text-[11px] font-semibold text-gray-600 whitespace-nowrap'}>From:</span>
            <input
              type={'date'}
              className={'erp-list-control flex-1 min-w-0'}
              aria-label={'Material Received From Date'}
              title={'Material Received From Date'}
              value={value || ''}
              onChange={(e) => {
                const nextFrom = e.target.value
                onChange(nextFrom)
                if (nextFrom && filterValues?.MR_DATE_TO && filterValues.MR_DATE_TO < nextFrom) {
                  updateFilter('MR_DATE_TO', '')
                }
              }}
            />
          </div>
        ),
        matches: (row, value) => {
          const from = String(value ?? '').trim()
          if (!from) return true
          const mrDate = String(row.MR_DATE ?? '').trim().slice(0, 10)
          if (!mrDate) return false
          return mrDate >= from
        },
      },
      {
        key: 'MR_DATE_TO',
        label: 'To Date',
        render: ({ key, value, onChange, filterValues }) => {
          const fromDate = String(filterValues?.MR_DATE_FROM || '').trim()
          return (
            <div key={key} className={'flex items-center gap-1.5 min-w-0'}>
              <span className={'text-[11px] font-semibold text-gray-600 whitespace-nowrap'}>To:</span>
              <input
                type={'date'}
                className={'erp-list-control flex-1 min-w-0'}
                aria-label={'Material Received To Date'}
                title={'Material Received To Date'}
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
          const mrDate = String(row.MR_DATE ?? '').trim().slice(0, 10)
          if (!mrDate) return false
          return mrDate <= to
        },
      },
      {
        key: 'MR_NO',
        label: 'MR No',
        placeholder: '--Select/Write MR No--',
        searchable: true,
        options: mrNoOptions,
        matches: (row, value) => {
          const q = String(value ?? '').trim().toLowerCase()
          if (!q) return true
          return String(row.MR_NO ?? '').toLowerCase().includes(q)
        },
      },
      {
        key: 'PO_NO',
        label: 'PO No',
        placeholder: '--Select/Write PO No--',
        searchable: true,
        options: poNoOptions,
        matches: (row, value) => {
          const q = String(value ?? '').trim().toLowerCase()
          if (!q) return true
          const isPoRef =
            String(row.REFERENCE_TYPE ?? '').trim().toLowerCase() === 'purchase order' ||
            Boolean(row.PURCHASE_ORDER_ID)
          if (isPoRef && String(row.PO_NO ?? '').toLowerCase().includes(q)) {
            return true
          }
          return (
            Array.isArray(row.ITEMS) &&
            row.ITEMS.some(
              (it) =>
                (isPoRef || it?.PURCHASE_ORDER_DTLS_ID) &&
                String(it?.PO_NO ?? '').toLowerCase().includes(q),
            )
          )
        },
      },
      {
        key: 'MR_BY_NAME',
        label: 'Received By',
        placeholder: '--Select/Write Received By--',
        searchable: true,
        options: mrByOptions,
        matches: (row, value) => {
          const q = String(value ?? '').trim().toLowerCase()
          if (!q) return true
          return String(row.MR_BY_NAME ?? '').toLowerCase().includes(q)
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
        key: 'SUPPLIER_NAME',
        label: 'Supplier',
        placeholder: '--Select/Write Supplier--',
        searchable: true,
        options: supplierOptions,
        matches: (row, value) => {
          const q = String(value ?? '').trim().toLowerCase()
          if (!q) return true
          return String(row.SUPPLIER_NAME ?? '').toLowerCase().includes(q)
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
    [mrNoOptions, poNoOptions, mrByOptions, storeOptions, supplierOptions],
  )

  return (
    <ListPage
      title={'Material Received'}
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
      renderActions={(row) => (
        <ListRowActions
          row={row}
          entityName={'Material Received'}
          onView={() => navigate(`${listPath}/${row.ID}/view`)}
          onEdit={() => navigate(`${listPath}/${row.ID}/edit`)}
          onDelete={handleDelete}
          onStatusChange={handleStatusChange}
        />
      )}
    />
  )
}

export default MaterialRcvList
