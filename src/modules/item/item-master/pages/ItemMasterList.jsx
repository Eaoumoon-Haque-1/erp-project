/**
 * @file Item Master List page.
 * Displays all item masters with search filters and row actions.
 */
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getApiErrorMessage } from '../../../../api/errors'
import useAuth from '../../../../auth/useAuth'
import useMenuPermissions from '../../../../auth/useMenuPermissions'
import ListPage from '../../../../components/shared/ListPage'
import ListRowActions from '../../../../components/shared/ListRowActions'
import { showError } from '../../../../components/shared/actionAlerts'
import { itemMasterApi } from '../api/itemMasterApi'
import { mapItemMasterFromApi, mapItemMasterToApi } from '../data/itemMasterApiMapper'

const listPath = '/item/item-master'
const createPath = `${listPath}/create`

const formatItemDisplay = (row) => {
  const name = String(row?.ITEM_NAME || '').trim()
  const code = String(row?.ITEM_CODE || '').trim()
  if (name) return code ? `${name} (${code})` : name
  return code || ''
}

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
    key: 'ITEM_NAME',
    label: 'Item Name',
    render: (_value, row) => (
      <span className={'font-bold text-gray-900'}>{formatItemDisplay(row) || '-'}</span>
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
  const {
    canCreate,
    canView,
    canEdit,
    canDelete,
    canStatusChange,
  } = useMenuPermissions(listPath)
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

    itemMasterApi
      .list(params)
      .then((data) => {
        if (!active) return
        const mappedRows = (Array.isArray(data) ? data : []).map((d) => mapItemMasterFromApi(d))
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
    const displays = Array.from(new Set(rows.map((r) => formatItemDisplay(r)).filter(Boolean))).sort(
      (a, b) => a.localeCompare(b),
    )
    return displays.map((display) => ({ value: display, label: display }))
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
          return (
            formatItemDisplay(row).toLowerCase().includes(q) ||
            String(row.ITEM_NAME ?? '').toLowerCase().includes(q) ||
            String(row.ITEM_CODE ?? '').toLowerCase().includes(q)
          )
        },
      },
      {
        key: 'ITEM_TYPE',
        label: 'Item Type',
        placeholder: '--Select Item Type--',
        options: [
          { value: 'Asset', label: 'Asset' },
          { value: 'Sales', label: 'Sales' },
          { value: 'Import', label: 'Import' },
        ],
        matches: (row, value) => {
          if (!value) return true
          const isYes = (v) => String(v) === '1' || String(v).toLowerCase() === 'yes'
          if (value === 'Asset') return isYes(row.IS_ASSET_ITEM)
          if (value === 'Sales') return isYes(row.IS_SALES_ITEM)
          if (value === 'Import') return isYes(row.IS_IMPORT_ITEM)
          return true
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
    [itemNameOptions],
  )

  const hasAnyRowAction = canView || canEdit || canDelete || canStatusChange

  return (
    <ListPage
      title={'Item Master'}
      createLabel={canCreate ? 'Create New' : undefined}
      createTo={canCreate ? createPath : undefined}
      loading={loading}
      filters={filters}
      hideFilterPlaceholderOptions
      defaultPageSize={50}
      showPageSizeSelector
      showSearch={false}
      showTotalCount
      columns={columns}
      rows={rows}
      renderActions={
        hasAnyRowAction
          ? (row) => (
              <ListRowActions
                row={row}
                entityName={'Item Master'}
                showUnavailable={false}
                onView={canView ? () => navigate(`${listPath}/${row.ID}/view`) : undefined}
                onEdit={canEdit ? () => navigate(`${listPath}/${row.ID}/edit`) : undefined}
                onDelete={canDelete ? handleDelete : undefined}
                onStatusChange={canStatusChange ? handleStatusChange : undefined}
              />
            )
          : undefined
      }
    />
  )
}

export default ItemMasterList
