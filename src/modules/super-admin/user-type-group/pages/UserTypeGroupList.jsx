/** @file API-backed list of User Types available for Business Unit assignment. */
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getApiErrorMessage } from '../../../../api/errors'
import ListPage from '../../../../components/shared/ListPage'
import ListRowActions from '../../../../components/shared/ListRowActions'
import { businessGroupsApi } from '../../business-group/api/businessGroupApi'
import { businessUnitsApi } from '../../business-unit/api/businessUnitApi'
import { userTypesApi } from '../../user-type/api/userTypeApi'
import { userTypeGroupsApi } from '../api/userTypeGroupApi'
import { normalizeUserTypeGroupStatus } from '../data/userTypeGroupApiMapper'

async function getMappingOrEmpty(userType) {
  try {
    return await userTypeGroupsApi.getByUserType(userType.id)
  } catch (error) {
    if (error?.response?.status === 404) {
      return { userTypeId: userType.id, bgId: null, businessUnits: [] }
    }
    throw error
  }
}

function buildUniqueOptions(rows, key) {
  const map = new Map()
  rows.forEach((row) => {
    const val = String(row?.[key] ?? '').trim()
    if (val && !map.has(val.toLowerCase())) {
      map.set(val.toLowerCase(), { value: val, label: val })
    }
  })
  return Array.from(map.values()).sort((a, b) => a.label.localeCompare(b.label))
}

const STATUS_OPTIONS = [
  { label: 'Active', value: '1' },
  { label: 'Inactive', value: '0' },
]

const FILTER_DEFINITIONS = [
  {
    key: 'GROUP_NAME',
    label: 'Search by Business Group',
    placeholder: '--Search by Business Group--',
  },
  {
    key: 'BUSINESS_UNIT_NAME',
    label: 'Search by Business Unit',
    placeholder: '--Search by Business Unit--',
  },
  {
    key: 'USER_TYPE_NAME',
    label: 'Search by Type Name',
    placeholder: '--Search by Type Name--',
  },
]

const columns = [
  { key: 'GROUP_NAME', label: 'Business Group' },
  { key: 'BUSINESS_UNIT_NAME', label: 'Business Unit' },
  { key: 'USER_TYPE_NAME', label: 'Type Name' },
  {
    key: 'STATUS',
    label: 'Status',
    render: (value) => (
      <span
        className={[
          'inline-flex rounded-[5px] px-[6px] py-[3px] text-xs font-bold leading-none text-white shadow-xs',
          String(value) === '1' ? 'bg-[#32c497]' : 'bg-[#fa5c70]',
        ].join(' ')}
      >
        {String(value) === '1' ? 'Active' : 'Inactive'}
      </span>
    ),
  },
]

function UserTypeGroupList() {
  const navigate = useNavigate()
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    Promise.all([userTypesApi.list(), businessGroupsApi.list(), businessUnitsApi.list()])
      .then(async ([types, groups, units]) => {
        if (!active) return
        const groupNames = new Map(groups.map((group) => [String(group.id), group.groupName]))
        const mappings = await Promise.all(types.map(getMappingOrEmpty))
        if (!active) return

        const unitsById = new Map(units.map((unit) => [String(unit.id), unit]))
        const typeById = new Map(types.map((type) => [String(type.id), type]))
        setRows(mappings.flatMap((mapping) => {
          const type = typeById.get(String(mapping.userTypeId))
          if (!type) return []
          return (mapping.businessUnits || []).map((assignment, index) => {
            const unit = unitsById.get(String(assignment.buId))
            const groupId = String(mapping.bgId ?? unit?.bgId ?? '')
            return {
              ROW_ID: assignment.id == null
                ? `${type.id}-${assignment.buId}-${index}`
                : `mapping-${assignment.id}`,
              ID: String(type.id),
              BG_ID: groupId,
              BU_ID: String(assignment.buId),
              MAPPING_ID: assignment.id ?? null,
              GROUP_NAME: groupNames.get(groupId) || 'N/A',
              USER_TYPE_NAME: type.typeName,
              BUSINESS_UNIT_NAME: unit?.businessUnit || `Business Unit #${assignment.buId}`,
              USER_TYPE_STATUS: normalizeUserTypeGroupStatus(type.status),
              STATUS: normalizeUserTypeGroupStatus(assignment.status),
            }
          })
        }))
      })
      .catch((error) => {
        if (active) getApiErrorMessage(error, 'Unable to load User Types.')
      })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  const handleStatusChange = async (row) => {
    try {
      const mapping = await userTypeGroupsApi.getByUserType(row.ID)
      const nextStatus = row.STATUS === '1' ? 0 : 1
      const businessUnits = (mapping.businessUnits || []).map((assignment) => {
        const sameAssignment = row.MAPPING_ID != null && assignment.id != null
          ? String(assignment.id) === String(row.MAPPING_ID)
          : String(assignment.buId) === row.BU_ID
        return {
          id: assignment.id ?? null,
          buId: Number(assignment.buId),
          status: sameAssignment ? nextStatus : Number(assignment.status ?? 1),
        }
      })
      await userTypeGroupsApi.save(row.ID, {
        userTypeId: Number(row.ID),
        bgId: Number(mapping.bgId ?? row.BG_ID),
        businessUnits,
      })
      setRows((current) => current.map((item) => item.ROW_ID === row.ROW_ID
        ? { ...item, STATUS: String(nextStatus) }
        : item))
    } catch (error) {
      throw new Error(
        getApiErrorMessage(error, 'Unable to update assignment status.'),
        { cause: error },
      )
    }
  }

  const handleDelete = async (row) => {
    if (row.MAPPING_ID == null) {
      throw new Error('This assignment does not have a saved mapping ID.')
    }

    try {
      await userTypeGroupsApi.removeMapping(row.MAPPING_ID)
      setRows((current) => current.filter((item) => item.ROW_ID !== row.ROW_ID))
    } catch (error) {
      throw new Error(
        getApiErrorMessage(error, 'Unable to delete the User Type Business Unit assignment.'),
        { cause: error },
      )
    }
  }

  const filters = useMemo(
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

  return (
    <ListPage
      defaultPageSize={50}
      showPageSizeSelector
      showSearch={false}
      showTotalCount
      totalCountPosition={'top-left'}
      hideFilterPlaceholderOptions
      title={'User Type Business Unit Assignments'}
      createLabel={'New'}
      createTo={'/super-admin/user-creation/user-type-group/create'}
      filters={filters}
      columns={columns}
      rows={rows}
      rowKey={'ROW_ID'}
      loading={loading}
      renderActions={(row) => (
        <ListRowActions
          row={row}
          editLabel={'Manage Business Unit assignments'}
          onView={() => navigate(`/super-admin/user-creation/user-type-group/${row.ID}/view`)}
          onEdit={row.USER_TYPE_STATUS === '1'
            ? () => navigate(`/super-admin/user-creation/user-type-group/${row.ID}/edit`)
            : undefined}
          onDelete={row.MAPPING_ID != null ? handleDelete : undefined}
          onStatusChange={row.USER_TYPE_STATUS === '1' ? handleStatusChange : undefined}
          entityName={'User Type Business Unit assignment'}
        />
      )}
    />
  )
}

export default UserTypeGroupList
