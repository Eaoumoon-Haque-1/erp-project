/**
 * @file Item Attribute List page (/item/item-attribute).
 */
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getApiErrorMessage } from '../../../../api/errors'
import useAuth from '../../../../auth/useAuth'
import useMenuPermissions from '../../../../auth/useMenuPermissions'
import ListPage from '../../../../components/shared/ListPage'
import ListRowActions from '../../../../components/shared/ListRowActions'
import { showError } from '../../../../components/shared/actionAlerts'
import { itemAttributeApi } from '../api/itemAttributeApi'
import { mapItemAttributeFromApi, mapItemAttributeToApi } from '../data/itemAttributeApiMapper'

const listPath = '/item/item-attribute'

const columns = [
  {
    key: 'ATTRIBUTE_CODE',
    label: 'Attribute Code',
    render: (value) => (
      <span className={'font-mono font-semibold text-teal-800 bg-teal-50 px-2 py-0.5 rounded'}>
        {value || '-'}
      </span>
    ),
  },
  {
    key: 'ATTRIBUTE_NAME',
    label: 'Attribute Name',
    render: (value) => <span className={'font-bold text-gray-900'}>{value || '-'}</span>,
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

function ItemAttributeList() {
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
  const sessionBuId = String(session?.buId ?? '').trim()
  const sessionBgId = String(session?.bgId ?? '').trim()

  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(Boolean(sessionBuId))

  useEffect(() => {
    if (!sessionBuId) return undefined
    let active = true

    itemAttributeApi
      .list({ buId: sessionBuId, bgId: sessionBgId || undefined })
      .then((data) => {
        if (!active) return
        setRows(Array.isArray(data) ? data.map((d) => mapItemAttributeFromApi(d)) : [])
      })
      .catch((err) => {
        if (!active) return
        showError(getApiErrorMessage(err, 'Unable to load item attributes.'))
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
      await itemAttributeApi.remove(row.ID)
      setRows((items) => items.filter((item) => item.ID !== row.ID))
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Unable to delete item attribute.')
      showError(msg)
      throw new Error(msg, { cause: err })
    }
  }

  const handleStatusChange = async (row) => {
    try {
      const current = mapItemAttributeFromApi(await itemAttributeApi.get(row.ID))
      const nextStatus = String(current.STATUS) === '1' ? '0' : '1'
      const updated = await itemAttributeApi.update(
        row.ID,
        mapItemAttributeToApi({ ...current, STATUS: nextStatus }),
      )
      setRows((items) =>
        items.map((item) =>
          item.ID === row.ID
            ? { ...item, STATUS: String(updated.status ?? nextStatus) }
            : item,
        ),
      )
    } catch (error) {
      const msg = getApiErrorMessage(error, 'Unable to update item attribute status.')
      showError(msg)
      throw new Error(msg, { cause: error })
    }
  }

  const attributeNameOptions = useMemo(() => {
    const distinct = Array.from(
      new Set(rows.map((r) => String(r.ATTRIBUTE_NAME ?? '').trim()).filter(Boolean)),
    ).sort((a, b) => a.localeCompare(b))
    return distinct.map((an) => ({ value: an, label: an }))
  }, [rows])

  const attributeCodeOptions = useMemo(() => {
    const distinct = Array.from(
      new Set(rows.map((r) => String(r.ATTRIBUTE_CODE ?? '').trim()).filter(Boolean)),
    ).sort((a, b) => a.localeCompare(b))
    return distinct.map((ac) => ({ value: ac, label: ac }))
  }, [rows])

  const filters = useMemo(
    () => [
      {
        key: 'ATTRIBUTE_NAME',
        label: 'Attribute Name',
        placeholder: '--Select/Write Attribute Name--',
        searchable: true,
        options: attributeNameOptions,
        matches: (row, value) => {
          const q = String(value ?? '').trim().toLowerCase()
          if (!q) return true
          return String(row.ATTRIBUTE_NAME ?? '').toLowerCase().includes(q)
        },
      },
      {
        key: 'ATTRIBUTE_CODE',
        label: 'Attribute Code',
        placeholder: '--Select/Write Attribute Code--',
        searchable: true,
        options: attributeCodeOptions,
        matches: (row, value) => {
          const q = String(value ?? '').trim().toLowerCase()
          if (!q) return true
          return String(row.ATTRIBUTE_CODE ?? '').toLowerCase().includes(q)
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
    [attributeNameOptions, attributeCodeOptions],
  )

  const hasAnyRowAction = canView || canEdit || canDelete || canStatusChange

  return (
    <ListPage
      title={'Item Attribute'}
      createLabel={canCreate ? 'Create New' : undefined}
      createTo={canCreate ? `${listPath}/create` : undefined}
      actions={canBulkEntry ? [{ label: 'Bulk Entry', to: `${listPath}/bulk-create`, variant: 'primary' }] : []}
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
                entityName={'Item Attribute'}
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

export default ItemAttributeList
