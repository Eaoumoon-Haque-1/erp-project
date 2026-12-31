/**
 * @file Shared collapsible tri-state Module -> Menu -> Sub Menu -> Permission tree component.
 * Used by RoleCreate, RoleEdit, and RoleView so selection, collapse, tooltip,
 * and blue/red module highlighting rules share a single implementation.
 */
import { useEffect, useMemo, useRef, useState } from 'react'

/**
 * Normalizes a permission node's primary key (`id` or `permissionId`) to string form.
 */
export function getPermissionNodeId(perm) {
  const raw = perm?.permissionId ?? perm?.id
  if (raw === null || raw === undefined || raw === '') return null
  return String(raw)
}

/**
 * Recursively collects all permission IDs (as strings) beneath a menu branch.
 */
export function collectMenuPermissionIds(menuNode) {
  if (!menuNode) return []
  const direct = (menuNode.permissions || [])
    .map((p) => getPermissionNodeId(p))
    .filter((id) => id !== null)
  const nested = (menuNode.children || []).flatMap((child) => collectMenuPermissionIds(child))
  return [...direct, ...nested]
}

/**
 * Recursively collects all permission IDs (as strings) beneath a module node.
 */
export function collectModulePermissionIds(moduleNode) {
  if (!moduleNode) return []
  return (moduleNode.menus || []).flatMap((menu) => collectMenuPermissionIds(menu))
}

/**
 * Computes tri-state checkbox state ('checked' | 'indeterminate' | 'unchecked').
 */
export function getSelectionState(permissionIds, selectedSet) {
  if (!permissionIds || permissionIds.length === 0) return 'unchecked'
  let checkedCount = 0
  for (const id of permissionIds) {
    if (selectedSet.has(String(id))) checkedCount += 1
  }
  if (checkedCount === 0) return 'unchecked'
  if (checkedCount === permissionIds.length) return 'checked'
  return 'indeterminate'
}

/**
 * Counts how many Modules, Menus (including nested Sub Menus), and Permissions are currently selected.
 */
export function countTreeSelectionStats(permissionTree, selectedSet) {
  let selectedModuleCount = 0
  let selectedMenuCount = 0

  const countMenus = (menuList) => {
    if (!Array.isArray(menuList)) return
    for (const menuNode of menuList) {
      const permIds = collectMenuPermissionIds(menuNode)
      if (permIds.some((id) => selectedSet.has(id))) {
        selectedMenuCount += 1
      }
      if (Array.isArray(menuNode.children) && menuNode.children.length > 0) {
        countMenus(menuNode.children)
      }
    }
  }

  for (const modNode of permissionTree || []) {
    const modPermIds = collectModulePermissionIds(modNode)
    if (modPermIds.some((id) => selectedSet.has(id))) {
      selectedModuleCount += 1
    }
    countMenus(modNode.menus)
  }

  return {
    selectedModuleCount,
    selectedMenuCount,
    selectedPermissionCount: selectedSet.size,
  }
}

export function TriStateCheckbox({ id, label, state, disabled = false, readOnly = false, onChange, labelClassName = '' }) {
  const inputRef = useRef(null)
  const nonInteractive = disabled || readOnly

  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.indeterminate = state === 'indeterminate'
    }
  }, [state])

  return (
    <label
      htmlFor={id}
      onClick={(e) => {
        if (e.target?.tagName === 'INPUT') return
        if (readOnly || window.getSelection()?.toString()) {
          e.preventDefault()
        }
      }}
      className={[
        'inline-flex items-center gap-2 text-xs select-text',
        disabled ? 'cursor-not-allowed opacity-60' : readOnly ? 'cursor-default' : 'cursor-pointer',
      ].join(' ')}
    >
      <input
        ref={inputRef}
        id={id}
        type={'checkbox'}
        checked={state === 'checked'}
        disabled={nonInteractive}
        aria-readonly={readOnly || undefined}
        onChange={readOnly ? undefined : onChange}
        className={[
          'h-4 w-4 rounded border-gray-300 text-[#1565c0] focus:ring-[#1565c0]',
          disabled ? 'cursor-not-allowed' : readOnly ? 'cursor-default' : 'cursor-pointer',
        ].join(' ')}
      />
      <span className={['select-text', labelClassName].filter(Boolean).join(' ')}>{label}</span>
    </label>
  )
}

export function MenuTreeBranch({
  menuNode,
  moduleId,
  depth = 0,
  selectedSet,
  disabled,
  readOnly = false,
  onToggleIds,
}) {
  const descendantIds = useMemo(() => collectMenuPermissionIds(menuNode), [menuNode])
  const state = getSelectionState(descendantIds, selectedSet)
  const hasChildren = Array.isArray(menuNode.children) && menuNode.children.length > 0
  const hasPerms = Array.isArray(menuNode.permissions) && menuNode.permissions.length > 0

  return (
    <div className={depth === 0 ? 'ml-6 mt-3 space-y-2' : 'ml-6 mt-2 space-y-1.5'}>
      <TriStateCheckbox
        id={`tree-menu-${moduleId}-${menuNode.menuId}`}
        label={menuNode.menuName}
        state={state}
        disabled={disabled || (!readOnly && descendantIds.length === 0)}
        readOnly={readOnly}
        onChange={() => onToggleIds(descendantIds)}
        labelClassName={
          depth === 0
            ? 'font-semibold text-gray-800 text-[13px]'
            : 'font-medium text-gray-700 text-xs'
        }
      />

      {hasChildren &&
        menuNode.children.map((child) => (
          <MenuTreeBranch
            key={`${moduleId}-menu-${child.menuId}`}
            menuNode={child}
            moduleId={moduleId}
            depth={depth + 1}
            selectedSet={selectedSet}
            disabled={disabled}
            readOnly={readOnly}
            onToggleIds={onToggleIds}
          />
        ))}

      {hasPerms && (
        <div className={'ml-6 mt-1.5 space-y-1.5'}>
          {menuNode.permissions.map((perm) => {
            const permId = getPermissionNodeId(perm)
            if (permId === null) return null
            const checked = selectedSet.has(permId)
            return (
              <div key={`perm-${permId}`}>
                <TriStateCheckbox
                  id={`tree-perm-${permId}`}
                  label={perm.permissionName || perm.permissionKeyword || `Permission #${permId}`}
                  state={checked ? 'checked' : 'unchecked'}
                  disabled={disabled}
                  readOnly={readOnly}
                  onChange={() => onToggleIds([permId])}
                  labelClassName={'text-gray-700 text-xs'}
                />
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

function RolePermissionTreeSection({
  permissionTree = [],
  selectedPermissionIds,
  onToggleIds,
  disabled = false,
  readOnly = false,
  loading = false,
  error = '',
}) {
  const [openModules, setOpenModules] = useState({})

  useEffect(() => {
    if (!Array.isArray(permissionTree) || permissionTree.length === 0) return
    setOpenModules((prev) => {
      const next = { ...prev }
      for (const mod of permissionTree) {
        const key = String(mod.moduleId)
        if (next[key] === undefined) {
          next[key] = true
        }
      }
      return next
    })
  }, [permissionTree])

  const allModulesClosed =
    permissionTree.length > 0
    && permissionTree.every((mod) => !openModules[String(mod.moduleId)])

  const handleOpenAll = () => {
    const next = {}
    permissionTree.forEach((mod) => {
      next[String(mod.moduleId)] = true
    })
    setOpenModules(next)
  }

  const handleCloseAll = () => {
    const next = {}
    permissionTree.forEach((mod) => {
      next[String(mod.moduleId)] = false
    })
    setOpenModules(next)
  }

  const toggleModule = (modKey) => {
    setOpenModules((prev) => ({
      ...prev,
      [modKey]: !prev[modKey],
    }))
  }

  if (loading) {
    return (
      <div className={'bg-white rounded-lg border border-gray-200 shadow-sm p-6 text-center text-xs text-gray-500'}>
        Loading modules, menus, and permissions...
      </div>
    )
  }

  if (error) {
    return (
      <div className={'bg-red-50 rounded-lg border border-red-200 p-4 text-xs text-red-700'}>
        {error}
      </div>
    )
  }

  if (permissionTree.length === 0) {
    return (
      <div className={'bg-white rounded-lg border border-gray-200 shadow-sm p-6 text-center text-xs text-gray-500'}>
        No active permissions found in admin_permissions.
      </div>
    )
  }

  return (
    <div className={'space-y-4'}>
      {/* Open All / Close All Toggle Toolbar */}
      <div className={'flex items-center justify-end gap-2'}>
        {allModulesClosed ? (
          <button
            type={'button'}
            onClick={handleOpenAll}
            className={
              'inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded border border-[#1a73e8] bg-white text-[#1a73e8] hover:bg-blue-50 transition-colors cursor-pointer'
            }
          >
            Open All
          </button>
        ) : (
          <button
            type={'button'}
            onClick={handleCloseAll}
            className={
              'inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 transition-colors cursor-pointer'
            }
          >
            Close All
          </button>
        )}
      </div>

      {/* Module -> Menu -> Sub Menu -> Permission tree cards */}
      {permissionTree.map((modNode) => {
        const modPermIds = collectModulePermissionIds(modNode)
        const modState = getSelectionState(modPermIds, selectedPermissionIds)
        const modSelectedCount = modPermIds.filter((id) => selectedPermissionIds.has(id)).length
        const hasModuleSelection = modSelectedCount > 0
        const modKey = String(modNode.moduleId)
        const isOpen = Boolean(openModules[modKey])
        const tooltipText = isOpen ? 'Click here to close' : 'Click here to open'

        return (
          <div
            key={`tree-module-${modNode.moduleId}`}
            className={[
              'rounded-lg border shadow-sm overflow-hidden transition-colors',
              hasModuleSelection
                ? 'border-[#1453b8] bg-blue-50/20'
                : 'border-rose-500 bg-rose-50/20',
            ].join(' ')}
          >
            <div
              role={'button'}
              tabIndex={0}
              aria-expanded={isOpen}
              aria-label={`${modNode.moduleName} - ${tooltipText}`}
              onClick={(e) => {
                if (e.target.closest('button') || e.target.closest('label') || e.target.closest('input')) return
                if (window.getSelection()?.toString()) return
                toggleModule(modKey)
              }}
              onKeyDown={(e) => {
                if (e.target !== e.currentTarget) return
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  toggleModule(modKey)
                }
              }}
              className={[
                'group relative flex items-center justify-between px-5 py-3 transition-colors cursor-pointer',
                isOpen ? 'border-b' : '',
                hasModuleSelection
                  ? 'bg-[#1453b8] border-[#1046a0] text-white hover:brightness-105'
                  : 'bg-rose-600 border-rose-700 text-white hover:brightness-105',
              ].join(' ')}
            >
              <TriStateCheckbox
                id={`tree-mod-${modNode.moduleId}`}
                label={modNode.moduleName}
                state={modState}
                disabled={disabled || (!readOnly && modPermIds.length === 0)}
                readOnly={readOnly}
                onChange={() => onToggleIds(modPermIds)}
                labelClassName={'font-bold text-white text-sm'}
              />

              <div className={'flex items-center gap-2 shrink-0'}>
                <span
                  role={'tooltip'}
                  className={
                    'pointer-events-none opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-150 bg-slate-900/90 text-white text-[11px] font-medium px-2.5 py-0.5 rounded shadow-sm whitespace-nowrap'
                  }
                >
                  {tooltipText}
                </span>
                <span className={'px-2 py-0.5 text-[11px] font-semibold rounded select-text bg-white/20 text-white'}>
                  {modSelectedCount} / {modPermIds.length} Selected
                </span>
                <button
                  type={'button'}
                  tabIndex={-1}
                  title={tooltipText}
                  aria-label={tooltipText}
                  onClick={(e) => {
                    e.stopPropagation()
                    toggleModule(modKey)
                  }}
                  className={'p-0.5 rounded hover:bg-white/15 cursor-pointer'}
                >
                  <svg
                    className={`w-4 h-4 shrink-0 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
                    viewBox={'0 0 20 20'}
                    fill={'currentColor'}
                    aria-hidden={'true'}
                  >
                    <path
                      fillRule={'evenodd'}
                      d={
                        'M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z'
                      }
                      clipRule={'evenodd'}
                    />
                  </svg>
                </button>
              </div>
            </div>

            {isOpen && (
              <div className={'px-5 pb-4 pt-1 bg-white'}>
                {(modNode.menus || []).map((menuNode) => (
                  <MenuTreeBranch
                    key={`${modNode.moduleId}-root-${menuNode.menuId}`}
                    menuNode={menuNode}
                    moduleId={modNode.moduleId}
                    depth={0}
                    selectedSet={selectedPermissionIds}
                    disabled={disabled}
                    readOnly={readOnly}
                    onToggleIds={onToggleIds}
                  />
                ))}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}

export default RolePermissionTreeSection
