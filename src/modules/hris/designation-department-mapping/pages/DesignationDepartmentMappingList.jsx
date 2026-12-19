/**
 * @file Designation Department Mapping List page (mirrors DepartmentList / DesignationList).
 * Displays all mappings scoped to logged-in user's bg_id and bu_id with search filters and actions.
 */
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getApiErrorMessage } from '../../../../api/errors'
import useAuth from '../../../../auth/useAuth'
import ListPage from '../../../../components/shared/ListPage'
import ListRowActions from '../../../../components/shared/ListRowActions'
import { showError } from '../../../../components/shared/actionAlerts'
import { designationDepartmentMappingsApi } from '../api/designationDepartmentMappingApi'
import {
  mapDesignationDepartmentMappingFromApi,
  mapDesignationDepartmentMappingToApi,
} from '../data/designationDepartmentMappingApiMapper'

const listPath = '/hris/employee-settings/designation-department-mapping'
const bulkCreatePath = `${listPath}/bulk-create`

const columns = [
  {
    key: 'DEPARTMENT_NAME',
    label: 'Department Name',
    render: (value) => <span className={'font-bold text-gray-900'}>{value || '-'}</span>,
  },
  {
    key: 'DESIGNATION_NAME',
    label: 'Designation Name',
    render: (value) => <span className={'font-medium text-gray-800'}>{value || '-'}</span>,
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

function DesignationDepartmentMappingList() {
  const navigate = useNavigate()
  const { session } = useAuth()
  const sessionBuId = String(session?.buId ?? session?.businessUnitId ?? '').trim()
  const sessionBgId = String(session?.bgId ?? session?.businessGroupId ?? '').trim()

  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!sessionBgId || !sessionBuId) {
      setRows([])
      setLoading(false)
      return undefined
    }

    let active = true
    setLoading(true)

    const params = { bgId: sessionBgId, buId: sessionBuId }

    designationDepartmentMappingsApi
      .list(params)
      .then((data) => {
        if (!active) return
        const mapped = Array.isArray(data)
          ? data
              .filter(
                (d) =>
                  String(d.bgId ?? '') === sessionBgId &&
                  String(d.buId ?? '') === sessionBuId,
              )
              .map((d) => mapDesignationDepartmentMappingFromApi(d))
              .sort((a, b) => Number(b.ID || 0) - Number(a.ID || 0))
          : []
        setRows(mapped)
      })
      .catch((err) => {
        if (!active) return
        showError(getApiErrorMessage(err, 'Unable to load designation department mappings.'))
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
      await designationDepartmentMappingsApi.remove(row.ID)
      setRows((items) => items.filter((item) => item.ID !== row.ID))
      return true
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Unable to delete mapping.')
      showError(msg)
      throw new Error(msg, { cause: err })
    }
  }

  const handleStatusChange = async (row) => {
    try {
      const newStatus = String(row.STATUS) === '1' ? '0' : '1'
      const updated = { ...row, STATUS: newStatus }
      await designationDepartmentMappingsApi.update(
        row.ID,
        mapDesignationDepartmentMappingToApi(updated),
      )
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

  const deptNameOptions = useMemo(() => {
    const names = Array.from(new Set(rows.map((r) => r.DEPARTMENT_NAME).filter(Boolean))).sort()
    return names.map((name) => ({ value: name, label: name }))
  }, [rows])

  const desigNameOptions = useMemo(() => {
    const names = Array.from(new Set(rows.map((r) => r.DESIGNATION_NAME).filter(Boolean))).sort()
    return names.map((name) => ({ value: name, label: name }))
  }, [rows])

  const filters = useMemo(
    () => [
      {
        key: 'DEPARTMENT_NAME',
        label: 'Search by Department Name',
        placeholder: '--Select/Write Department Name--',
        searchable: true,
        hidePlaceholderOption: true,
        options: deptNameOptions,
        matches: (row, value) => {
          const q = String(value ?? '').trim().toLowerCase()
          if (!q) return true
          return String(row.DEPARTMENT_NAME ?? '').toLowerCase().includes(q)
        },
      },
      {
        key: 'DESIGNATION_NAME',
        label: 'Search by Designation Name',
        placeholder: '--Select/Write Designation Name--',
        searchable: true,
        hidePlaceholderOption: true,
        options: desigNameOptions,
        matches: (row, value) => {
          const q = String(value ?? '').trim().toLowerCase()
          if (!q) return true
          return String(row.DESIGNATION_NAME ?? '').toLowerCase().includes(q)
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
    [deptNameOptions, desigNameOptions],
  )

  return (
    <ListPage
      title={'Designation Department Mapping'}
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
          entityName={'Mapping'}
          onView={() => navigate(`${listPath}/${row.ID}/view`)}
          onEdit={() => navigate(`${listPath}/${row.ID}/edit`)}
          onDelete={handleDelete}
          onStatusChange={handleStatusChange}
        />
      )}
    />
  )
}

export default DesignationDepartmentMappingList
