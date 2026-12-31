/**
 * @file Feature UI component for Role: RolePermissionTable.
 * Sections: local display/interaction helpers and the exported controlled component.
 * Keep page navigation and API persistence in the owning page unless this component is the workflow boundary.
 */
import { useMemo, useState } from 'react'

function EditIcon() {
  return (
    <svg viewBox={'0 0 24 24'} className={'size-4'} fill={'none'} stroke={'currentColor'} strokeWidth={'2'} strokeLinecap={'round'} strokeLinejoin={'round'} aria-hidden={'true'}>
      <path d={'M12 20h9'} />
      <path d={'M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4Z'} />
    </svg>
  )
}

function DeleteIcon() {
  return (
    <svg viewBox={'0 0 24 24'} className={'size-4'} fill={'none'} stroke={'currentColor'} strokeWidth={'2'} strokeLinecap={'round'} strokeLinejoin={'round'} aria-hidden={'true'}>
      <path d={'M4 7h16'} />
      <path d={'M9 7V4h6v3M7 7l1 13h8l1-13M10 11v5M14 11v5'} />
    </svg>
  )
}

function SortableHeader({ columnKey, label, sortConfig, onToggle }) {
  const isSorted = sortConfig.key === columnKey
  const ariaSort = isSorted && sortConfig.direction === 'asc'
    ? 'ascending'
    : isSorted && sortConfig.direction === 'desc'
      ? 'descending'
      : 'none'

  return (
    <th aria-sort={ariaSort}>
      <button
        type={'button'}
        onClick={() => onToggle(columnKey)}
        title={`Sort by ${label}`}
        className={'flex w-full items-center justify-between gap-2 font-inherit text-inherit hover:text-blue-700 focus:outline-none cursor-pointer select-none whitespace-nowrap'}
      >
        <span>{label}</span>
        <span className={'inline-flex flex-col text-[9px] leading-[8px]'}>
          <span className={isSorted && sortConfig.direction === 'asc' ? 'text-blue-700 opacity-100' : 'opacity-40'}>▲</span>
          <span className={isSorted && sortConfig.direction === 'desc' ? 'text-blue-700 opacity-100' : 'opacity-40'}>▼</span>
        </span>
      </button>
    </th>
  )
}

function RolePermissionTable({
  rows,
  query = '',
  onQueryChange = () => {},
  onEdit,
  onDelete,
  title = 'Permission List',
  searchPlaceholder = 'Search by Menu Name...',
}) {
  const [sortConfig, setSortConfig] = useState({ key: '', direction: '' })

  const toggleSort = (key) => {
    setSortConfig((current) => {
      if (current.key !== key) return { key, direction: 'asc' }
      if (current.direction === 'asc') return { key, direction: 'desc' }
      return { key: '', direction: '' }
    })
  }

  const normalizedQuery = query.trim().toLowerCase()
  const visibleRows = useMemo(() => {
    const filtered = rows.filter((row) => (
      !normalizedQuery || row.MENU_NAME.toLowerCase().includes(normalizedQuery)
    ))
    if (!sortConfig.key || !sortConfig.direction) return filtered
    const dir = sortConfig.direction === 'asc' ? 1 : -1
    return [...filtered].sort((a, b) => (
      String(a[sortConfig.key] ?? '').localeCompare(String(b[sortConfig.key] ?? ''), undefined, {
        numeric: true,
        sensitivity: 'base',
      }) * dir
    ))
  }, [normalizedQuery, rows, sortConfig])

  return (
    <div className={'erp-role-permission-list'}>
      <div className={'erp-role-list-heading'}>
        <h3>{title}</h3>
        <input className={'erp-list-control'} type={'search'} value={query} placeholder={searchPlaceholder} aria-label={'Search permissions by menu name'} onChange={(event) => onQueryChange(event.target.value)} />
      </div>
      <div className={'erp-table-wrap'}>
        <table className={'erp-table erp-role-permission-table'}>
          <thead>
            <tr>
              <th className={'erp-number-column'}>#</th>
              <SortableHeader columnKey={'MODULE_NAME'} label={'Module Name'} sortConfig={sortConfig} onToggle={toggleSort} />
              <SortableHeader columnKey={'MENU_NAME'} label={'Menu Name'} sortConfig={sortConfig} onToggle={toggleSort} />
              <th>Permission</th>
              <th className={'erp-action-column'}>Action</th>
            </tr>
          </thead>
          <tbody>
            {visibleRows.length === 0 ? (
              <tr><td className={'erp-empty-cell'} colSpan={5}>No data found</td></tr>
            ) : visibleRows.map((row, index) => (
              <tr key={row.ID}>
                <td className={'erp-number-column'}>{index + 1}</td>
                <td>{row.MODULE_NAME}</td>
                <td>{row.MENU_NAME}</td>
                <td>{row.PERMISSION_NAME}</td>
                <td className={'erp-action-column'}>
                  <div className={'inline-flex items-center justify-center gap-1.5'}>
                    {onEdit && (
                      <button
                        type={'button'}
                        className={'inline-flex h-[26px] w-[34px] items-center justify-center rounded border-0 bg-[#1565c0] hover:bg-[#0e4d9c] text-white cursor-pointer transition-colors'}
                        aria-label={`Edit ${row.MENU_NAME} permission`}
                        title={'Edit'}
                        onClick={() => onEdit(row)}
                      >
                        <EditIcon />
                      </button>
                    )}
                    <button type={'button'} className={'erp-role-delete-button'} aria-label={`Delete ${row.MENU_NAME} permission`} title={'Delete'} onClick={() => onDelete(row)}>
                      <DeleteIcon />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default RolePermissionTable
