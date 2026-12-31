/**
 * @file Business Group List page (mirrors ItemBrandList).
 * Displays all business groups with searchable Group Name & Status filters,
 * upper-left Total Data count, and role-permission-gated row actions.
 */
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getApiErrorMessage } from '../../../../api/errors'
import useMenuPermissions from '../../../../auth/useMenuPermissions'
import ListPage from '../../../../components/shared/ListPage'
import ListRowActions from '../../../../components/shared/ListRowActions'
import { showError } from '../../../../components/shared/actionAlerts'
import { businessGroupsApi } from '../api/businessGroupApi'
import {
  mapBusinessGroupFromApi,
  mapBusinessGroupToApi,
} from '../data/businessGroupApiMapper'

const defaultListPath = '/super-admin/business-group'

const columns = [
  {
    key: 'GROUP_NAME',
    label: 'Group Name',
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

function BusinessGroupList() {
  const navigate = useNavigate()
  const listPath = defaultListPath
  const createPath = `${listPath}/create`

  const {
    isAdmin,
    canCreate,
    canView,
    canEdit,
    canDelete,
    canStatusChange,
  } = useMenuPermissions(defaultListPath)
  const allowDelete = isAdmin === true && canDelete
  const allowStatusChange = isAdmin === true && canStatusChange

  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true

    businessGroupsApi
      .list()
      .then((data) => {
        if (!active) return
        setRows(Array.isArray(data) ? data.map((d) => mapBusinessGroupFromApi(d)) : [])
      })
      .catch((err) => {
        if (!active) return
        showError(getApiErrorMessage(err, 'Unable to load business groups.'))
        setRows([])
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  const handleDelete = async (row) => {
    try {
      await businessGroupsApi.remove(row.ID)
      setRows((items) => items.filter((item) => item.ID !== row.ID))
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Unable to delete business group.')
      showError(msg)
      throw new Error(msg, { cause: err })
    }
  }

  const handleStatusChange = async (row) => {
    try {
      const current = mapBusinessGroupFromApi(await businessGroupsApi.get(row.ID))
      const nextStatus = String(current.STATUS) === '1' ? '0' : '1'
      const updated = await businessGroupsApi.update(
        row.ID,
        await mapBusinessGroupToApi({ ...current, STATUS: nextStatus }),
      )
      setRows((items) =>
        items.map((item) =>
          item.ID === row.ID
            ? { ...item, STATUS: String(updated.status ?? nextStatus) }
            : item,
        ),
      )
    } catch (error) {
      const msg = getApiErrorMessage(error, 'Unable to update business group status.')
      showError(msg)
      throw new Error(msg, { cause: error })
    }
  }

  const groupNameOptions = useMemo(() => {
    const distinct = Array.from(
      new Set(rows.map((r) => String(r.GROUP_NAME ?? '').trim()).filter(Boolean)),
    ).sort((a, b) => a.localeCompare(b))
    return distinct.map((gn) => ({ value: gn, label: gn }))
  }, [rows])

  const filters = useMemo(
    () => [
      {
        key: 'GROUP_NAME',
        label: 'Group Name',
        placeholder: '--Select/Write Group Name--',
        searchable: true,
        options: groupNameOptions,
        matches: (row, value) => {
          const q = String(value ?? '').trim().toLowerCase()
          if (!q) return true
          return String(row.GROUP_NAME ?? '').toLowerCase().includes(q)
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
    [groupNameOptions],
  )

  const hasAnyRowAction = canView || canEdit || allowDelete || allowStatusChange

  return (
    <ListPage
      title={'Business Group'}
      createLabel={canCreate ? 'Create New' : undefined}
      createTo={canCreate ? createPath : undefined}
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
        hasAnyRowAction
          ? (row) => (
              <ListRowActions
                row={row}
                entityName={'Business Group'}
                showUnavailable={false}
                onView={canView ? () => navigate(`${listPath}/${row.ID}/view`) : undefined}
                onEdit={canEdit ? () => navigate(`${listPath}/${row.ID}/edit`) : undefined}
                onDelete={allowDelete ? handleDelete : undefined}
                onStatusChange={allowStatusChange ? handleStatusChange : undefined}
              />
            )
          : undefined
      }
    />
  )
}

export default BusinessGroupList
