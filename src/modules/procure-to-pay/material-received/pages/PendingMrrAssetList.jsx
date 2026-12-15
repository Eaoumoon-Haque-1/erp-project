/**
 * @file Pending MRR for Asset List page.
 * Shows Material Received records containing items where "Is Asset?" (isAssetItem) is Yes (1).
 */
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getApiErrorMessage, normalizeApiError } from '../../../../api/errors'
import useAuth from '../../../../auth/useAuth'
import ListPage from '../../../../components/shared/ListPage'
import ListRowActions from '../../../../components/shared/ListRowActions'
import { confirmAction, showError, showSuccess } from '../../../../components/shared/actionAlerts'
import { assetBookRegisterApi } from '../../../asset/asset-book-register/api/assetBookRegisterApi'
import { materialRcvApi } from '../api/materialRcvApi'
import { mapMaterialRcvFromApi } from '../data/materialRcvApiMapper'

const mrDetailBasePath = '/procure-to-pay/material-received'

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

function PendingMrrAssetList() {
  const navigate = useNavigate()
  const { session } = useAuth()
  const sessionBuId = String(session?.buId ?? session?.businessUnitId ?? '').trim()
  const sessionBgId = String(session?.bgId ?? session?.businessGroupId ?? '').trim()

  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [submittingMrrId, setSubmittingMrrId] = useState(null)

  useEffect(() => {
    let active = true
    setLoading(true)

    const params = {}
    if (sessionBuId) params.buId = sessionBuId
    if (sessionBgId) params.bgId = sessionBgId

    Promise.all([
      materialRcvApi.list(params),
      assetBookRegisterApi.list(sessionBuId || undefined).catch(() => []),
    ])
      .then(([data, assetBooks]) => {
        if (!active) return
        const registeredMrrIds = new Set(
          (Array.isArray(assetBooks) ? assetBooks : [])
            .map((b) => String(b.purchaseMrrId ?? b.purchase_mrr_id ?? '').trim())
            .filter(Boolean),
        )
        const mapped = Array.isArray(data)
          ? data
              .map((d) => mapMaterialRcvFromApi(d))
              .map((row) => ({
                ...row,
                ITEMS: (Array.isArray(row.ITEMS) ? row.ITEMS : []).filter(
                  (it) => String(it?.IS_ASSET_ITEM) === '1',
                ),
              }))
              .filter(
                (row) => row.ITEMS.length > 0 && !registeredMrrIds.has(String(row.ID || '').trim()),
              )
              .sort((a, b) => Number(b.ID || 0) - Number(a.ID || 0))
          : []
        setRows(mapped)
      })
      .catch((err) => {
        if (!active) return
        getApiErrorMessage(err, 'Unable to load pending MRR for asset records.')
        setRows([])
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [sessionBuId, sessionBgId])

  const handleAddToAssetBook = async (row) => {
    if (!row?.ID || submittingMrrId) return
    const mrLabel = row.MR_NO || `#${row.ID}`
    const confirmed = await confirmAction({
      title: `Add "${mrLabel}" to Asset Book Register?`,
      text: 'This will register the asset item(s) from this MRR into Asset Book Register.',
    })
    if (!confirmed) return

    setSubmittingMrrId(row.ID)
    try {
      const created = await assetBookRegisterApi.createFromMrr(row.ID)
      const createdList = Array.isArray(created) ? created : []
      const assetNos = createdList.map((c) => c.assetNo).filter(Boolean).join(', ')
      setRows((prev) => prev.filter((r) => String(r.ID) !== String(row.ID)))
      await showSuccess(
        assetNos
          ? `${mrLabel} added to Asset Book Register (${assetNos}).`
          : `${mrLabel} added to Asset Book Register.`,
      )
    } catch (err) {
      const { message } = normalizeApiError(err, 'Unable to add MRR data to Asset Book Register.')
      await showError(message)
    } finally {
      setSubmittingMrrId(null)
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

  const itemNameOptions = useMemo(() => {
    const set = new Set()
    rows.forEach((r) => {
      if (Array.isArray(r.ITEMS)) {
        r.ITEMS.forEach((it) => {
          const name = String(it?.ITEM_NAME || '').trim()
          if (name) set.add(name)
        })
      }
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
        key: 'ITEM_NAME',
        label: 'Item Name',
        placeholder: '--Select/Write Item Name--',
        searchable: true,
        options: itemNameOptions,
        matches: (row, value) => {
          const q = String(value ?? '').trim().toLowerCase()
          if (!q) return true
          return (
            Array.isArray(row.ITEMS) &&
            row.ITEMS.some((it) => String(it?.ITEM_NAME ?? '').toLowerCase().includes(q))
          )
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
    [mrNoOptions, poNoOptions, mrByOptions, itemNameOptions, storeOptions, supplierOptions],
  )

  return (
    <ListPage
      title={'Pending MRR for Asset'}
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
        <div className={'inline-flex items-center gap-1.5'}>
          <ListRowActions
            row={row}
            entityName={'Pending MRR for Asset'}
            showUnavailable={false}
            onView={() => navigate(`${mrDetailBasePath}/${row.ID}/view`)}
          />
          <button
            type={'button'}
            disabled={submittingMrrId === row.ID}
            onClick={() => handleAddToAssetBook(row)}
            className={[
              'inline-flex h-6 items-center justify-center gap-1 rounded px-2 py-[3px] text-[11px] font-semibold text-white shadow-sm transition cursor-pointer whitespace-nowrap',
              'bg-teal-600 hover:-translate-y-px hover:bg-teal-700 hover:shadow',
              'disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0',
            ].join(' ')}
            aria-label={'Add to Asset Book'}
            title={'Add MRR data to Asset Book Register'}
          >
            <svg
              viewBox={'0 0 24 24'}
              className={'size-3.5'}
              fill={'none'}
              stroke={'currentColor'}
              strokeWidth={'2.2'}
              strokeLinecap={'round'}
              strokeLinejoin={'round'}
              aria-hidden={'true'}
            >
              <path d={'M12 5v14M5 12h14'} />
            </svg>
            <span>{submittingMrrId === row.ID ? 'Adding...' : 'Add to Asset Book'}</span>
          </button>
        </div>
      )}
    />
  )
}

export default PendingMrrAssetList
