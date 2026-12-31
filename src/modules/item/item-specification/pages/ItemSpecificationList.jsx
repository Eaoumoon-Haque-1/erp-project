/**
 * @file Item Specification List page.
 * Displays all item specifications with individual search options, filters, and row actions.
 */
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getApiErrorMessage } from '../../../../api/errors'
import useAuth from '../../../../auth/useAuth'
import useMenuPermissions from '../../../../auth/useMenuPermissions'
import ListPage from '../../../../components/shared/ListPage'
import ListRowActions from '../../../../components/shared/ListRowActions'
import { showError } from '../../../../components/shared/actionAlerts'
import { itemSpecificationApi } from '../api/itemSpecificationApi'
import { mapItemSpecificationFromApi, mapItemSpecificationToApi } from '../data/itemSpecificationApiMapper'

const listPath = '/item/item-specification'
const bulkCreatePath = `${listPath}/bulk-create`

const columns = [
  {
    key: 'SPEC_NAME',
    label: 'Specification Name',
    render: (value) => <span className={'font-bold text-gray-900'}>{value || '-'}</span>,
  },
  {
    key: 'SORT_ORDER',
    label: 'Sort Order',
    render: (value) => <span className={'font-mono text-gray-700'}>{value ?? '-'}</span>,
  },
  {
    key: 'STATUS',
    label: 'Status',
    render: (value) => (
      <span
        className={[
          'inline-flex rounded-[4px] px-2 py-0.5 text-[11px] font-bold leading-none',
          String(value) === '1' ? 'bg-emerald-600 text-white' : 'bg-gray-400 text-white',
        ].join(' ')}
      >
        {String(value) === '1' ? 'Active' : 'Inactive'}
      </span>
    ),
  },
]

function ItemSpecificationList() {
  const navigate = useNavigate()
  const { session } = useAuth()
  const {
    canCreate,
    canBulkEntry,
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

    itemSpecificationApi
      .list(params)
      .then((data) => {
        if (!active) return
        const mapped = Array.isArray(data)
          ? data
              .map((d) => mapItemSpecificationFromApi(d))
              .sort((a, b) => Number(b.ID || 0) - Number(a.ID || 0))
          : []
        setRows(mapped)
      })
      .catch((err) => {
        if (!active) return
        showError(getApiErrorMessage(err, 'Unable to load item specifications.'))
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
      await itemSpecificationApi.remove(row.ID)
      setRows((items) => items.filter((item) => item.ID !== row.ID))
      return true
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Unable to delete item specification.')
      showError(msg)
      throw new Error(msg, { cause: err })
    }
  }

  const handleStatusChange = async (row) => {
    try {
      const newStatus = String(row.STATUS) === '1' ? '0' : '1'
      const updated = { ...row, STATUS: newStatus }
      await itemSpecificationApi.update(row.ID, mapItemSpecificationToApi(updated))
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

  const specNameOptions = useMemo(() => {
    const names = Array.from(new Set(rows.map((r) => r.SPEC_NAME).filter(Boolean))).sort()
    return names.map((name) => ({ value: name, label: name }))
  }, [rows])

  const filters = useMemo(
    () => [
      {
        key: 'SPEC_NAME',
        label: 'Search by Specification Name',
        placeholder: '--Select/Write Specification Name--',
        searchable: true,
        hidePlaceholderOption: true,
        options: specNameOptions,
        matches: (row, value) => {
          const q = String(value ?? '').trim().toLowerCase()
          if (!q) return true
          return String(row.SPEC_NAME ?? '').toLowerCase().includes(q)
        },
      },
      {
        key: 'STATUS',
        label: 'Status',
        placeholder: '--Select Status--',
        hidePlaceholderOption: true,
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
    [specNameOptions],
  )

  return (
    <ListPage
      title={'Item Specification'}
      createLabel={canCreate ? 'Create New' : undefined}
      createTo={canCreate ? `${listPath}/create` : undefined}
      actions={canBulkEntry ? [{ label: 'Bulk Entry', to: bulkCreatePath, variant: 'primary' }] : []}
      loading={loading}
      filters={filters}
      hideFilterPlaceholderOptions
      defaultPageSize={50}
      showPageSizeSelector
      showSearch={false}
      showTotalCount
      totalCountPosition={'top-left'}
      columns={columns}
      rows={rows}
      renderActions={
        (canView || canEdit || canDelete || canStatusChange)
          ? (row) => (
              <ListRowActions
                row={row}
                entityName={'Item Specification'}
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

export default ItemSpecificationList
