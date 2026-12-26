/**
 * @file Leave Allocation List page (mirrors UserSetupList).
 * Scoped by logged-in user's bg_id and bu_id; Business Group and Business Unit are hidden from display.
 */
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getApiErrorMessage } from '../../../../api/errors'
import useAuth from '../../../../auth/useAuth'
import ListPage from '../../../../components/shared/ListPage'
import ListRowActions from '../../../../components/shared/ListRowActions'
import { showError } from '../../../../components/shared/actionAlerts'
import { leaveAllocationsApi } from '../api/leaveAllocationApi'
import {
  mapLeaveAllocationFromApi,
  mapLeaveAllocationToApi,
} from '../data/leaveAllocationApiMapper'

const listPath = '/hris/leave-settings/leave-allocation'
const createPath = `${listPath}/create`

const columns = [
  {
    key: 'EMPLOYEE_TYPE',
    label: 'Employee Type',
    render: (value) => <span className={'font-bold text-gray-900'}>{value || '-'}</span>,
  },
  {
    key: 'LEAVE_TYPE_NAME',
    label: 'Leave Type',
    render: (value) => <span className={'font-medium text-gray-800'}>{value || '-'}</span>,
  },
  {
    key: 'TOTAL_LEAVE_DAYS',
    label: 'Total Leave Days',
    render: (value) => <span className={'font-mono text-gray-700'}>{value ?? '-'}</span>,
  },
  {
    key: 'LEAVE_YEAR',
    label: 'Year',
    render: (value) => <span className={'font-mono text-gray-700'}>{value ?? '-'}</span>,
  },
  {
    key: 'SANDWICH_LEAVE_APPLICABLE',
    label: 'Sandwich Leave',
    render: (value) => (String(value) === '1' ? 'Yes' : 'No'),
  },
  {
    key: 'WITH_PAY',
    label: 'With Pay',
    render: (value) => (String(value) === '1' ? 'Yes' : 'No'),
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

function LeaveAllocationList() {
  const navigate = useNavigate()
  const { session } = useAuth()
  const sessionBuId = String(session?.buId ?? session?.businessUnitId ?? '').trim()
  const sessionBgId = String(session?.bgId ?? session?.businessGroupId ?? '').trim()

  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    setLoading(true)

    const effectiveBuId = sessionBuId || '1'
    const effectiveBgId = sessionBgId || '1'

    leaveAllocationsApi
      .list({ bgId: effectiveBgId, buId: effectiveBuId })
      .then((data) => {
        if (!active) return
        setRows(
          Array.isArray(data)
            ? data.map((d) => mapLeaveAllocationFromApi(d))
            : [],
        )
      })
      .catch((err) => {
        if (!active) return
        showError(getApiErrorMessage(err, 'Unable to load Leave Allocations.'))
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
      await leaveAllocationsApi.remove(row.ID)
      setRows((items) => items.filter((item) => item.ID !== row.ID))
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Unable to delete Leave Allocation.')
      showError(msg)
      throw new Error(msg, { cause: err })
    }
  }

  const handleStatusChange = async (row) => {
    try {
      const current = mapLeaveAllocationFromApi(await leaveAllocationsApi.get(row.ID))
      const nextStatus = String(current.STATUS) === '1' ? '0' : '1'
      const updated = await leaveAllocationsApi.update(
        row.ID,
        mapLeaveAllocationToApi({
          ...current,
          BG_ID: sessionBgId || current.BG_ID || '1',
          BU_ID: sessionBuId || current.BU_ID || '1',
          STATUS: nextStatus,
        }),
      )
      setRows((items) =>
        items.map((item) =>
          item.ID === row.ID
            ? { ...item, STATUS: String(updated.status ?? nextStatus) }
            : item,
        ),
      )
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Unable to update Leave Allocation status.')
      showError(msg)
      throw new Error(msg, { cause: err })
    }
  }

  const employeeTypeOptions = useMemo(() => {
    const names = Array.from(new Set(rows.map((r) => r.EMPLOYEE_TYPE).filter(Boolean))).sort()
    return names.map((name) => ({ value: name, label: name }))
  }, [rows])

  const leaveTypeOptions = useMemo(() => {
    const names = Array.from(new Set(rows.map((r) => r.LEAVE_TYPE_NAME).filter(Boolean))).sort()
    return names.map((name) => ({ value: name, label: name }))
  }, [rows])

  const yearOptions = useMemo(() => {
    const years = Array.from(
      new Set(rows.map((r) => String(r.LEAVE_YEAR ?? '').trim()).filter(Boolean)),
    ).sort((a, b) => Number(b) - Number(a))
    return years.map((year) => ({ value: year, label: year }))
  }, [rows])

  const filters = useMemo(
    () => [
      {
        key: 'EMPLOYEE_TYPE',
        label: 'Employee Type',
        placeholder: '--Select/Write Employee Type--',
        searchable: true,
        hidePlaceholderOption: true,
        options: employeeTypeOptions,
        matches: (row, value) => {
          const q = String(value ?? '').trim().toLowerCase()
          if (!q) return true
          return String(row.EMPLOYEE_TYPE ?? '').toLowerCase().includes(q)
        },
      },
      {
        key: 'LEAVE_TYPE_NAME',
        label: 'Leave Type',
        placeholder: '--Select/Write Leave Type--',
        searchable: true,
        hidePlaceholderOption: true,
        options: leaveTypeOptions,
        matches: (row, value) => {
          const q = String(value ?? '').trim().toLowerCase()
          if (!q) return true
          return String(row.LEAVE_TYPE_NAME ?? '').toLowerCase().includes(q)
        },
      },
      {
        key: 'LEAVE_YEAR',
        label: 'Year',
        placeholder: '--Select/Write Year--',
        searchable: true,
        hidePlaceholderOption: true,
        options: yearOptions,
        matches: (row, value) => {
          const q = String(value ?? '').trim()
          if (!q) return true
          return String(row.LEAVE_YEAR ?? '').trim().includes(q)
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
    [employeeTypeOptions, leaveTypeOptions, yearOptions],
  )

  return (
    <ListPage
      defaultPageSize={50}
      showPageSizeSelector
      showSearch={false}
      showTotalCount
      hideFilterPlaceholderOptions
      title={'Leave Allocation'}
      createLabel={'Create New'}
      createTo={createPath}
      loading={loading}
      filters={filters}
      columns={columns}
      rows={rows}
      renderActions={(row) => (
        <ListRowActions
          row={row}
          entityName={'Leave Allocation'}
          onView={() => navigate(`${listPath}/${row.ID}/view`)}
          onEdit={() => navigate(`${listPath}/${row.ID}/edit`)}
          onDelete={handleDelete}
          onStatusChange={handleStatusChange}
        />
      )}
    />
  )
}

export default LeaveAllocationList
