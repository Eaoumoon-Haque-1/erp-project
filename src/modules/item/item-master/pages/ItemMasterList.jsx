/**
 * @file Item Master List page.
 * Displays all item masters with search filters and row actions.
 */
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getApiErrorMessage } from '../../../../api/errors'
import useAuth from '../../../../auth/useAuth'
import ListPage from '../../../../components/shared/ListPage'
import ListRowActions from '../../../../components/shared/ListRowActions'
import { showError } from '../../../../components/shared/actionAlerts'
import { assetUnitsOfMeasureApi } from '../../../asset/asset-unit-of-measure/api/assetUnitOfMeasureApi'
import { itemMasterApi } from '../api/itemMasterApi'
import { mapItemMasterFromApi, mapItemMasterToApi } from '../data/itemMasterApiMapper'

const listPath = '/item/item-master'
const createPath = `${listPath}/create`

const badgeYesNo = (val) => {
  const isYes = String(val) === '1' || String(val).toLowerCase() === 'yes'
  return (
    <span
      className={[
        'inline-flex rounded-[4px] px-2 py-0.5 text-[11px] font-bold leading-none',
        isYes ? 'bg-teal-100 text-teal-800' : 'bg-gray-100 text-gray-600',
      ].join(' ')}
    >
      {isYes ? 'Yes' : 'No'}
    </span>
  )
}

const columns = [
  {
    key: 'ITEM_CODE',
    label: 'Item Code',
    render: (value) => <span className={'font-medium text-gray-700'}>{value || '-'}</span>,
  },
  {
    key: 'ITEM_NAME',
    label: 'Item Name',
    render: (value) => <span className={'font-bold text-gray-900'}>{value || '-'}</span>,
  },
  {
    key: 'UOM_ID',
    label: 'Item Unit',
    render: (_value, row) => (
      <span className={'inline-flex items-center px-2 py-0.5 rounded bg-gray-50 border border-gray-200 text-xs font-semibold text-gray-700'}>
        {row.UOM_NAME || '-'}
      </span>
    ),
  },
  {
    key: 'IS_ASSET_ITEM',
    label: 'Is Asset ?',
    render: (value) => badgeYesNo(value),
  },
  {
    key: 'IS_SALES_ITEM',
    label: 'Is Sales Item ?',
    render: (value) => badgeYesNo(value),
  },
  {
    key: 'IS_IMPORT_ITEM',
    label: 'is Import Item ?',
    render: (value) => badgeYesNo(value),
  },
  {
    key: 'IS_SET_ITEM',
    label: 'Is Set Item ?',
    render: (value) => badgeYesNo(value),
  },
  {
    key: 'STATUS',
    label: 'Status',
    render: (value) => (
      <span
        className={[
          'inline-flex rounded-[4px] px-2 py-0.5 text-[11px] font-bold leading-none',
          String(value) === '1' ? 'bg-[#32c497] text-white' : 'bg-[#fa5c70] text-white',
        ].join(' ')}
      >
        {String(value) === '1' ? 'Active' : 'Inactive'}
      </span>
    ),
  },
]

function ItemMasterList() {
  const navigate = useNavigate()
  const { session } = useAuth()
  const sessionBuId = String(session?.buId ?? session?.businessUnitId ?? '').trim()
  const sessionBgId = String(session?.bgId ?? session?.businessGroupId ?? '').trim()

  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [uomOptions, setUomOptions] = useState([])

  useEffect(() => {
    let active = true
    setLoading(true)

    const params = {}
    if (sessionBuId) params.buId = sessionBuId
    if (sessionBgId) params.bgId = sessionBgId

    Promise.all([
      itemMasterApi.list(params),
      assetUnitsOfMeasureApi.list(sessionBuId).catch(() => []),
    ])
      .then(([data, uoms]) => {
        if (!active) return
        const uomList = Array.isArray(uoms) ? uoms : uoms?.content || uoms?.data || []
        const uMap = new Map(uomList.map((u) => [String(u.id), u.unitName || u.name]))
        const opts = uomList
          .filter((u) => String(u.status ?? '1') !== '0')
          .map((u) => ({
            value: String(u.id),
            label: u.unitName || u.name || String(u.id),
          }))
        setUomOptions(opts)

        const mappedRows = (Array.isArray(data) ? data : []).map((d) => {
          const mapped = mapItemMasterFromApi(d)
          if (!mapped.UOM_NAME && mapped.UOM_ID && uMap.has(String(mapped.UOM_ID))) {
            mapped.UOM_NAME = uMap.get(String(mapped.UOM_ID))
          }
          return mapped
        })
        setRows(mappedRows)
      })
      .catch((err) => {
        if (!active) return
        showError(getApiErrorMessage(err, 'Unable to load item masters.'))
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
      await itemMasterApi.remove(row.ID)
      setRows((items) => items.filter((item) => item.ID !== row.ID))
      return true
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Unable to delete item master.')
      showError(msg)
      throw new Error(msg, { cause: err })
    }
  }

  const handleStatusChange = async (row) => {
    try {
      const newStatus = String(row.STATUS) === '1' ? '0' : '1'
      const updated = { ...row, STATUS: newStatus }
      await itemMasterApi.update(row.ID, mapItemMasterToApi(updated))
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

  const itemNameOptions = useMemo(() => {
    const names = Array.from(new Set(rows.map((r) => r.ITEM_NAME).filter(Boolean))).sort()
    return names.map((name) => ({ value: name, label: name }))
  }, [rows])

  const filters = useMemo(
    () => [
      {
        key: 'ITEM_NAME',
        label: 'Search by Item Name',
        placeholder: '--Select/Write Item Name--',
        searchable: true,
        options: itemNameOptions,
        matches: (row, value) => {
          const q = String(value ?? '').trim().toLowerCase()
          if (!q) return true
          return String(row.ITEM_NAME ?? '').toLowerCase().includes(q)
        },
      },
      {
        key: 'UOM_ID',
        label: 'Item Unit',
        placeholder: '--Select Unit--',
        options: uomOptions,
        matches: (row, value) => {
          if (!value) return true
          return String(row.UOM_ID ?? '') === String(value)
        },
      },
      {
        key: 'IS_SET_ITEM',
        label: 'Is Set Item ?',
        placeholder: '--Select Set Item--',
        options: [
          { value: '1', label: 'Yes' },
          { value: '0', label: 'No' },
        ],
        matches: (row, value) => {
          if (value === '' || value == null) return true
          const isYes =
            String(row.IS_SET_ITEM) === '1' || String(row.IS_SET_ITEM).toLowerCase() === 'yes'
          return String(value) === '1' ? isYes : !isYes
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
    [itemNameOptions, uomOptions],
  )

  return (
    <ListPage
      title={'Item Master'}
      createLabel={'Create New'}
      createTo={createPath}
      loading={loading}
      filters={filters}
      columns={columns}
      rows={rows}
      renderActions={(row) => (
        <ListRowActions
          row={row}
          entityName={'Item Master'}
          onView={() => navigate(`${listPath}/${row.ID}/view`)}
          onEdit={() => navigate(`${listPath}/${row.ID}/edit`)}
          onDelete={handleDelete}
          onStatusChange={handleStatusChange}
        />
      )}
    />
  )
}

export default ItemMasterList
