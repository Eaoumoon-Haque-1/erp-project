/**
 * @file Business Unit List page.
 * Mirrors Business Group list design & behavior:
 * - Individual searchable write-enabled dropdown filters (Group Name, Unit Name, Status)
 * - Top-left total record count
 * - Permission-aware Create New, View, Edit, Delete (isAdmin only), Status Change actions
 */
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getApiErrorMessage } from '../../../../api/errors'
import useMenuPermissions from '../../../../auth/useMenuPermissions'
import ListPage from '../../../../components/shared/ListPage'
import ListRowActions from '../../../../components/shared/ListRowActions'
import { showError } from '../../../../components/shared/actionAlerts'
import { businessUnitsApi } from '../api/businessUnitApi'
import {
  mapBusinessUnitFromApi,
  mapBusinessUnitToApi,
} from '../data/businessUnitApiMapper'
import {
  BUSINESS_UNIT_STATUS_OPTIONS,
  BUSINESS_UNIT_TYPE_MULTIPLE,
  BUSINESS_UNIT_TYPE_OPTIONS,
} from '../validation/businessUnitValidation'

const defaultListPath = '/super-admin/business-unit'

function getDisplayedGroupName(row) {
  if (row?.BUSINESS_UNIT_TYPE === BUSINESS_UNIT_TYPE_MULTIPLE) {
    return String(row.GROUP_NAME ?? '').trim() || 'N/A'
  }
  return 'N/A'
}

const columns = [
  {
    key: 'GROUP_NAME',
    label: 'Group Name',
    render: (_value, row) => {
      const displayGroup = getDisplayedGroupName(row)
      return (
        <span
          className={
            displayGroup === 'N/A'
              ? 'font-medium text-gray-500'
              : 'font-semibold text-gray-900'
          }
        >
          {displayGroup}
        </span>
      )
    },
  },
  {
    key: 'BUSINESS_UNIT',
    label: 'Unit Name',
    render: (value) => (
      <span className={'font-bold text-gray-900'}>{value || '-'}</span>
    ),
  },
  {
    key: 'EMAIL',
    label: 'Email',
    render: (value) => value || '-',
  },
  {
    key: 'MOBILE_NO',
    label: 'Mobile No',
    render: (value) => value || '-',
  },
  {
    key: 'STATUS',
    label: 'Status',
    render: (value) => (
      <span
        className={[
          'inline-flex rounded-[4px] px-2 py-0.5 text-[11px] font-bold leading-none',
          String(value) === '1'
            ? 'bg-emerald-600 text-white'
            : 'bg-gray-400 text-white',
        ].join(' ')}
      >
        {String(value) === '1' ? 'Active' : 'Inactive'}
      </span>
    ),
  },
]

function BusinessUnitList() {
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

    businessUnitsApi
      .list()
      .then((data) => {
        if (!active) return
        setRows(
          Array.isArray(data) ? data.map((item) => mapBusinessUnitFromApi(item)) : [],
        )
      })
      .catch((err) => {
        if (!active) return
        showError(getApiErrorMessage(err, 'Unable to load business units.'))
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
      await businessUnitsApi.remove(row.ID)
      setRows((items) => items.filter((item) => item.ID !== row.ID))
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Unable to delete business unit.')
      showError(msg)
      throw new Error(msg, { cause: err })
    }
  }

  const handleStatusChange = async (row) => {
    try {
      const current = mapBusinessUnitFromApi(await businessUnitsApi.get(row.ID))
      const nextStatus = String(current.STATUS) === '1' ? '0' : '1'
      const payload = await mapBusinessUnitToApi({ ...current, STATUS: nextStatus })
      const updated = await businessUnitsApi.update(row.ID, payload)
      setRows((items) =>
        items.map((item) =>
          item.ID === row.ID
            ? {
                ...item,
                STATUS: String(updated?.status ?? nextStatus),
                IS_ACTIVE: String(updated?.status ?? nextStatus) === '1',
              }
            : item,
        ),
      )
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Unable to update business unit status.')
      showError(msg)
      throw new Error(msg, { cause: err })
    }
  }

  const groupNameOptions = useMemo(() => {
    const distinct = Array.from(
      new Set(rows.map((r) => getDisplayedGroupName(r)).filter(Boolean)),
    ).sort((a, b) => a.localeCompare(b))
    return distinct.map((name) => ({ value: name, label: name }))
  }, [rows])

  const unitNameOptions = useMemo(() => {
    const distinct = Array.from(
      new Set(rows.map((r) => String(r.BUSINESS_UNIT ?? '').trim()).filter(Boolean)),
    ).sort((a, b) => a.localeCompare(b))
    return distinct.map((name) => ({ value: name, label: name }))
  }, [rows])

  const emailOptions = useMemo(() => {
    const distinct = Array.from(
      new Set(rows.map((r) => String(r.EMAIL ?? '').trim()).filter(Boolean)),
    ).sort((a, b) => a.localeCompare(b))
    return distinct.map((email) => ({ value: email, label: email }))
  }, [rows])

  const filters = useMemo(
    () => [
      {
        key: 'BUSINESS_UNIT_TYPE',
        label: 'Business Unit Type',
        placeholder: '--Select/Write Business Unit Type--',
        searchable: true,
        options: BUSINESS_UNIT_TYPE_OPTIONS,
        matches: (row, value) => {
          const q = String(value ?? '').trim().toLowerCase()
          if (!q) return true
          return String(row.BUSINESS_UNIT_TYPE ?? '').toLowerCase().includes(q)
        },
      },
      {
        key: 'GROUP_NAME',
        label: 'Group Name',
        placeholder: '--Select/Write Group Name--',
        searchable: true,
        options: groupNameOptions,
        matches: (row, value) => {
          const q = String(value ?? '').trim().toLowerCase()
          if (!q) return true
          return getDisplayedGroupName(row).toLowerCase().includes(q)
        },
      },
      {
        key: 'BUSINESS_UNIT',
        label: 'Unit Name',
        placeholder: '--Select/Write Unit Name--',
        searchable: true,
        options: unitNameOptions,
        matches: (row, value) => {
          const q = String(value ?? '').trim().toLowerCase()
          if (!q) return true
          return String(row.BUSINESS_UNIT ?? '').toLowerCase().includes(q)
        },
      },
      {
        key: 'EMAIL',
        label: 'Email',
        placeholder: '--Select/Write Email--',
        searchable: true,
        options: emailOptions,
        matches: (row, value) => {
          const q = String(value ?? '').trim().toLowerCase()
          if (!q) return true
          return String(row.EMAIL ?? '').toLowerCase().includes(q)
        },
      },
      {
        key: 'STATUS',
        label: 'Status',
        placeholder: '--Select Status--',
        options: BUSINESS_UNIT_STATUS_OPTIONS,
        matches: (row, value) => {
          if (value === '' || value == null) return true
          return String(row.STATUS) === String(value)
        },
      },
    ],
    [groupNameOptions, unitNameOptions, emailOptions],
  )

  const hasAnyRowAction = canView || canEdit || allowDelete || allowStatusChange

  return (
    <ListPage
      title={'Business Unit'}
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
                entityName={'Business Unit'}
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

export default BusinessUnitList
