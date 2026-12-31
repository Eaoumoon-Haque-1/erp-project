/**
 * @file Create Menu List page (mirrors ItemSpecificationList).
 * Displays all menus with searchable dropdown filters and row actions.
 */
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getApiErrorMessage } from '../../../../api/errors'
import ListPage from '../../../../components/shared/ListPage'
import ListRowActions from '../../../../components/shared/ListRowActions'
import { showError } from '../../../../components/shared/actionAlerts'
import { modulesApi } from '../../module/api/moduleApi'
import { menusApi } from '../api/menuApi'
import { mapMenuFromApi, mapMenuToApi } from '../data/menuApiMapper'

const listPath = '/super-admin/menu-creation/create-menu'
const bulkCreatePath = `${listPath}/bulk-create`

const columns = [
  {
    key: 'MODULE_NAME',
    label: 'Module Name',
    render: (value) => <span className={'font-semibold text-gray-800'}>{value || '-'}</span>,
  },
  {
    key: 'PARENT_MENU_NAME',
    label: 'Parent Menu',
    render: (value) => <span className={'text-gray-700'}>{value || '-'}</span>,
  },
  {
    key: 'MENU_NAME',
    label: 'Menu Name',
    render: (value) => <span className={'font-bold text-gray-900'}>{value || '-'}</span>,
  },
  {
    key: 'PERMISSION_NAME',
    label: 'Permission',
    render: (value) => <span className={'text-gray-700'}>{value || '-'}</span>,
  },
  {
    key: 'ROUTE_NAME',
    label: 'Route Name',
    render: (value) => <span className={'font-mono text-gray-700'}>{value || '-'}</span>,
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

function buildDistinctOptions(rows, key) {
  const unique = new Map()
  rows.forEach((row) => {
    const clean = String(row?.[key] ?? '').trim()
    if (clean && clean !== '-' && !unique.has(clean.toLowerCase())) {
      unique.set(clean.toLowerCase(), { value: clean, label: clean })
    }
  })
  return Array.from(unique.values()).sort((a, b) => a.label.localeCompare(b.label))
}

function CreateMenuList() {
  const navigate = useNavigate()
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    setLoading(true)

    Promise.all([
      menusApi.list(),
      modulesApi.list().catch(() => []),
    ])
      .then(([menus, modules]) => {
        if (!active) return
        const menuList = Array.isArray(menus) ? menus : []
        const modNames = new Map((Array.isArray(modules) ? modules : []).map((m) => [String(m.id), m.moduleName]))
        const menuNames = new Map(menuList.map((m) => [String(m.id), m.menuName]))

        const mapped = menuList
          .map((d) => mapMenuFromApi(d, { moduleNames: modNames, menuNames }))
          .sort((a, b) => Number(b.ID || 0) - Number(a.ID || 0))
        setRows(mapped)
      })
      .catch((err) => {
        if (!active) return
        showError(getApiErrorMessage(err, 'Unable to load menus.'))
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
      await menusApi.remove(row.ID)
      setRows((items) => items.filter((item) => item.ID !== row.ID))
      return true
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Unable to delete menu.')
      showError(msg)
      throw new Error(msg, { cause: err })
    }
  }

  const handleStatusChange = async (row) => {
    try {
      const newStatus = String(row.STATUS) === '1' ? '0' : '1'
      const updated = { ...row, STATUS: newStatus }
      await menusApi.update(row.ID, mapMenuToApi(updated))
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

  const moduleNameOptions = useMemo(() => buildDistinctOptions(rows, 'MODULE_NAME'), [rows])
  const statusOptions = useMemo(() => {
    const present = new Set(rows.map((r) => String(r?.STATUS ?? '1')))
    return [
      ...(present.has('1') ? [{ value: '1', label: 'Active' }] : []),
      ...(present.has('0') ? [{ value: '0', label: 'Inactive' }] : []),
    ]
  }, [rows])

  const filters = useMemo(
    () => [
      {
        key: 'MODULE_NAME',
        label: 'Search by Module Name',
        placeholder: '--Select/Write Module Name--',
        searchable: true,
        hidePlaceholderOption: true,
        options: moduleNameOptions,
        matches: (row, value) => {
          const q = String(value ?? '').trim().toLowerCase()
          if (!q) return true
          return String(row.MODULE_NAME ?? '').toLowerCase().includes(q)
        },
      },
      {
        key: 'PARENT_MENU_NAME',
        label: 'Search by Parent Menu',
        placeholder: '--Select/Write Parent Menu--',
        searchable: true,
        hidePlaceholderOption: true,
        dependsOn: 'MODULE_NAME',
        disabled: () => false,
        options: (filterValues) => {
          const moduleQuery = String(filterValues?.MODULE_NAME ?? '').trim().toLowerCase()
          const matchingRows = moduleQuery
            ? rows.filter((row) => String(row.MODULE_NAME ?? '').toLowerCase().includes(moduleQuery))
            : rows
          return buildDistinctOptions(matchingRows, 'PARENT_MENU_NAME')
        },
        matches: (row, value) => {
          const q = String(value ?? '').trim().toLowerCase()
          if (!q) return true
          return String(row.PARENT_MENU_NAME ?? '').toLowerCase().includes(q)
        },
      },
      {
        key: 'MENU_NAME',
        label: 'Search by Menu Name',
        placeholder: '--Select/Write Menu Name--',
        searchable: true,
        hidePlaceholderOption: true,
        dependsOn: 'PARENT_MENU_NAME',
        resetOn: ['MODULE_NAME', 'PARENT_MENU_NAME'],
        disabled: () => false,
        options: (filterValues) => {
          const moduleQuery = String(filterValues?.MODULE_NAME ?? '').trim().toLowerCase()
          const parentQuery = String(filterValues?.PARENT_MENU_NAME ?? '').trim().toLowerCase()
          const matchingRows = rows.filter((row) => {
            if (moduleQuery && !String(row.MODULE_NAME ?? '').toLowerCase().includes(moduleQuery)) return false
            if (parentQuery && !String(row.PARENT_MENU_NAME ?? '').toLowerCase().includes(parentQuery)) return false
            return true
          })
          return buildDistinctOptions(matchingRows, 'MENU_NAME')
        },
        matches: (row, value) => {
          const q = String(value ?? '').trim().toLowerCase()
          if (!q) return true
          return String(row.MENU_NAME ?? '').toLowerCase().includes(q)
        },
      },
      {
        key: 'STATUS',
        label: 'Search by Status',
        placeholder: '--Select/Write Status--',
        searchable: true,
        hidePlaceholderOption: true,
        options: statusOptions,
        matches: (row, value) => {
          const q = String(value ?? '').trim().toLowerCase()
          if (!q) return true
          if (q === '1' || q === '0') return String(row.STATUS) === q
          const label = String(row.STATUS) === '1' ? 'active' : 'inactive'
          return label.includes(q)
        },
      },
    ],
    [moduleNameOptions, rows, statusOptions],
  )

  return (
    <ListPage
      title={'Menu'}
      actions={[{ label: 'Bulk Entry', to: bulkCreatePath, variant: 'primary' }]}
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
      renderActions={(row) => (
        <ListRowActions
          row={row}
          entityName={'Menu'}
          onView={() => navigate(`${listPath}/${row.ID}/view`)}
          onEdit={() => navigate(`${listPath}/${row.ID}/edit`)}
          onDelete={handleDelete}
          onStatusChange={handleStatusChange}
        />
      )}
    />
  )
}

export default CreateMenuList
