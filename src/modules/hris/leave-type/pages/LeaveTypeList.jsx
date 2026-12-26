/**
 * @file Leave Type List page (mirrors ItemSpecificationList).
 * Displays all leave types scoped to logged-in user's bg_id and bu_id with search filters and actions.
 */
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getApiErrorMessage } from '../../../../api/errors'
import useAuth from '../../../../auth/useAuth'
import ListPage from '../../../../components/shared/ListPage'
import ListRowActions from '../../../../components/shared/ListRowActions'
import { showError } from '../../../../components/shared/actionAlerts'
import { leaveTypesApi } from '../api/leaveTypeApi'
import { mapLeaveTypeFromApi, mapLeaveTypeToApi } from '../data/leaveTypeApiMapper'

const listPath = '/hris/leave-settings/leave-type'
const bulkCreatePath = `${listPath}/bulk-create`

const columns = [
  {
    key: 'LEAVE_TYPE_NAME',
    label: 'Leave Type Name',
    render: (value) => <span className={'font-bold text-gray-900'}>{value || '-'}</span>,
  },
  {
    key: 'LEAVE_TYPE_CODE',
    label: 'Leave Type Code',
    render: (value) => <span className={'font-medium text-gray-700'}>{value || '-'}</span>,
  },
  {
    key: 'SHORT_NAME',
    label: 'Short Name',
    render: (value) => <span className={'font-medium text-gray-700'}>{value || '-'}</span>,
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

function LeaveTypeList() {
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

    leaveTypesApi
      .list(params)
      .then((data) => {
        if (!active) return
        const mapped = Array.isArray(data)
          ? data
              .map((d) => mapLeaveTypeFromApi(d))
              .sort((a, b) => Number(b.ID || 0) - Number(a.ID || 0))
          : []
        setRows(mapped)
      })
      .catch((err) => {
        if (!active) return
        showError(getApiErrorMessage(err, 'Unable to load leave types.'))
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
      await leaveTypesApi.remove(row.ID)
      setRows((items) => items.filter((item) => item.ID !== row.ID))
      return true
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Unable to delete leave type.')
      showError(msg)
      throw new Error(msg, { cause: err })
    }
  }

  const handleStatusChange = async (row) => {
    try {
      const newStatus = String(row.STATUS) === '1' ? '0' : '1'
      const updated = {
        ...row,
        BG_ID: sessionBgId || row.BG_ID || '1',
        BU_ID: sessionBuId || row.BU_ID || '1',
        STATUS: newStatus,
      }
      await leaveTypesApi.update(row.ID, mapLeaveTypeToApi(updated))
      setRows((items) =>
        items.map((item) =>
          item.ID === row.ID
            ? { ...item, BG_ID: updated.BG_ID, BU_ID: updated.BU_ID, STATUS: newStatus }
            : item,
        ),
      )
      return true
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Unable to change status.')
      showError(msg)
      throw new Error(msg, { cause: err })
    }
  }

  const leaveTypeNameOptions = useMemo(() => {
    const names = Array.from(new Set(rows.map((r) => r.LEAVE_TYPE_NAME).filter(Boolean))).sort()
    return names.map((name) => ({ value: name, label: name }))
  }, [rows])

  const leaveTypeCodeOptions = useMemo(() => {
    const codes = Array.from(new Set(rows.map((r) => r.LEAVE_TYPE_CODE).filter(Boolean))).sort()
    return codes.map((code) => ({ value: code, label: code }))
  }, [rows])

  const filters = useMemo(
    () => [
      {
        key: 'LEAVE_TYPE_NAME',
        label: 'Search by Leave Type Name',
        placeholder: '--Select/Write Leave Type Name--',
        searchable: true,
        hidePlaceholderOption: true,
        options: leaveTypeNameOptions,
        matches: (row, value) => {
          const q = String(value ?? '').trim().toLowerCase()
          if (!q) return true
          return String(row.LEAVE_TYPE_NAME ?? '').toLowerCase().includes(q)
        },
      },
      {
        key: 'LEAVE_TYPE_CODE',
        label: 'Search by Leave Type Code',
        placeholder: '--Select/Write Leave Type Code--',
        searchable: true,
        hidePlaceholderOption: true,
        options: leaveTypeCodeOptions,
        matches: (row, value) => {
          const q = String(value ?? '').trim().toLowerCase()
          if (!q) return true
          return String(row.LEAVE_TYPE_CODE ?? '').toLowerCase().includes(q)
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
    [leaveTypeNameOptions, leaveTypeCodeOptions],
  )

  return (
    <ListPage
      title={'Leave Type'}
      actions={[{ label: 'Bulk Entry', to: bulkCreatePath, variant: 'primary' }]}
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
          entityName={'Leave Type'}
          onView={() => navigate(`${listPath}/${row.ID}/view`)}
          onEdit={() => navigate(`${listPath}/${row.ID}/edit`)}
          onDelete={handleDelete}
          onStatusChange={handleStatusChange}
        />
      )}
    />
  )
}

export default LeaveTypeList
