/**
 * @file List-page controller for User.
 * Sections: filter/column/temporary-row configuration, row handlers, and ListPage composition.
 * Edit here when list columns, filters, navigation, API rows, or enabled actions change.
 */
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import useAuth from '../../../../auth/useAuth'
import { businessUnitsApi } from '../../business-unit/api/businessUnitApi'
import { departmentsApi } from '../../../hris/department/api/departmentApi'
import { rolesApi } from '../../role/api/roleApi'
import { userTypesApi } from '../../user-type/api/userTypeApi'
import { usersApi } from '../api/userApi'
import { getApiErrorMessage } from '../../../../api/errors'
import ListPage from '../../../../components/shared/ListPage'
import ListRowActions from '../../../../components/shared/ListRowActions'
import { mapUserFromApi } from '../data/userApiMapper'

const STATUS_OPTIONS = [
  { label: 'Active', value: '1' },
  { label: 'Inactive', value: '0' },
]

const FILTER_DEFINITIONS = [
  {
    key: 'USER_NAME',
    label: 'Search by User Name',
    placeholder: '--Search by User Name--',
  },
  {
    key: 'BUSINESS_UNIT_NAME',
    label: 'Search by Business Unit',
    placeholder: '--Search by Business Unit--',
  },
  {
    key: 'DEPARTMENT_NAME',
    label: 'Search by Department',
    placeholder: '--Search by Department--',
  },
]

function buildUniqueOptions(rows, key) {
  const map = new Map()
  rows.forEach((row) => {
    const val = String(row?.[key] ?? '').trim()
    if (val && val !== '-' && !map.has(val.toLowerCase())) {
      map.set(val.toLowerCase(), { value: val, label: val })
    }
  })
  return Array.from(map.values()).sort((a, b) => a.label.localeCompare(b.label))
}

const columns = [
  { key: 'USER_NAME', label: 'User Name' },
  { key: 'FULL_NAME', label: 'Full Name' },
  { key: 'BUSINESS_UNIT_NAME', label: 'Business Unit' },
  { key: 'DEPARTMENT_NAME', label: 'Department' },
  { key: 'ROLE_NAME', label: 'User Role' },
  { key: 'USER_TYPE_NAME', label: 'User Type' },
  { key: 'STATUS', label: 'Status', render: (value) => <span className={['inline-flex rounded-[5px] px-[5px] py-[3px] text-xs font-bold leading-none text-white shadow-sm', String(value) === '1' ? 'bg-action-success' : 'bg-action-danger'].join(' ')}>{String(value) === '1' ? 'Active' : 'Inactive'}</span> },
]

function UserList() {
  const navigate = useNavigate()
  const { session } = useAuth()
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState('')
  const activeFilters = useMemo(
    () => [
      ...FILTER_DEFINITIONS.map((def) => ({
        ...def,
        options: buildUniqueOptions(rows, def.key),
        searchable: true,
        matches: (row, value) => {
          const query = String(value ?? '').trim().toLowerCase()
          if (!query) return true
          return String(row?.[def.key] ?? '').toLowerCase().includes(query)
        },
      })),
      {
        key: 'STATUS',
        label: 'Search by Status',
        placeholder: '--Search by Status--',
        options: STATUS_OPTIONS,
        searchable: true,
        matches: (row, value) => {
          const query = String(value ?? '').trim().toLowerCase()
          if (!query) return true
          const rawStatus = String(row?.STATUS ?? '')
          if (query === '1' || query === '0') return rawStatus === query
          const statusLabel = rawStatus === '1' ? 'active' : 'inactive'
          return statusLabel.includes(query)
        },
      },
    ],
    [rows],
  )

  useEffect(() => {
    let active = true
    Promise.all([usersApi.list({ scoped: true }), rolesApi.list(), userTypesApi.list(), businessUnitsApi.list(), departmentsApi.list()])
      .then(([users, roles, userTypes, units, departments]) => {
        if (!active) return
        const lookups = {
          businessGroupId: session?.bgId ?? session?.businessGroupId ?? '',
          roles: new Map(roles.map((role) => [String(role.id), role.roleName])),
          userTypes: new Map(userTypes.map((type) => [String(type.id), type.typeName])),
          businessUnits: new Map(units.map((unit) => [String(unit.id), unit.businessUnit])),
          departments: new Map(departments.map((department) => [String(department.id), department.departmentName])),
        }
        setRows(users.map((user) => mapUserFromApi(user, lookups)))
      })
      .catch((error) => {
        if (active) setMessage(getApiErrorMessage(error, 'Unable to load Users.'))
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
      await usersApi.remove(row.ID)
      setRows((current) => current.filter((item) => item.ID !== row.ID))
    } catch (error) {
      setMessage(getApiErrorMessage(error, 'Unable to delete User.'))
    }
  }

  const handleStatusChange = async (row) => {
    try {
      const updated = await usersApi.changeStatus(row.ID, row.STATUS === '1' ? 0 : 1)
      setRows((current) =>
        current.map((item) =>
          item.ID === row.ID
            ? { ...item, STATUS: String(updated.status ?? 1), API_RECORD: updated }
            : item,
        ),
      )
    } catch (error) {
      setMessage(getApiErrorMessage(error, 'Unable to update User status.'))
    }
  }

  return <ListPage title={'User List'} createLabel={'New'} createTo={'/super-admin/user-creation/user/create'} filters={activeFilters} hideFilterPlaceholderOptions columns={columns} rows={rows} loading={loading} message={message} renderActions={(row) => <ListRowActions row={row} onView={() => navigate(`/super-admin/user-creation/user/${row.ID}/view`)} onEdit={() => navigate(`/super-admin/user-creation/user/${row.ID}/edit`)} onDelete={handleDelete} onStatusChange={handleStatusChange} />} />
}

export default UserList
