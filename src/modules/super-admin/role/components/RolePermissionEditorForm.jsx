/**
 * @file Shared presentation and state helpers for Role Create and Role Edit tree pages.
 */
import RolePermissionTreeSection from './RolePermissionTreeSection'

export function extractRoleRows(response) {
  if (Array.isArray(response)) return response
  if (Array.isArray(response?.content)) return response.content
  if (Array.isArray(response?.data)) return response.data
  return []
}

export function buildScopedRoleNames(response, targetBuId = '', excludeRoleId = '') {
  const rows = extractRoleRows(response)
  const normalizedBuId = targetBuId != null ? String(targetBuId).trim() : ''
  const normalizedExcludeId = excludeRoleId != null ? String(excludeRoleId).trim() : ''

  return rows
    .filter((row) => !normalizedExcludeId || String(row?.id ?? '') !== normalizedExcludeId)
    .filter((row) => !normalizedBuId || row?.buId == null || String(row.buId) === normalizedBuId)
    .map((row) => String(row?.roleName ?? row?.name ?? '').trim().toLowerCase())
    .filter(Boolean)
}

export function validateRoleNameValue(name, existingRoleNames) {
  const trimmed = String(name || '').trim()
  if (!trimmed) return 'Role Name is required.'
  if (trimmed.length < 2) return 'Role Name must be at least 2 characters.'
  if (trimmed.length > 100) return 'Role Name cannot exceed 100 characters.'
  if (existingRoleNames.includes(trimmed.toLowerCase())) {
    return 'Role Name already exists.'
  }
  return ''
}

export function togglePermissionIdSet(prevSet, ids) {
  if (!ids || ids.length === 0) return prevSet
  const next = new Set(prevSet)
  const allSelected = ids.every((id) => next.has(id))
  if (allSelected) {
    ids.forEach((id) => next.delete(id))
  } else {
    ids.forEach((id) => next.add(id))
  }
  return next
}

export function toNumericPermissionIds(selectedSet) {
  return Array.from(selectedSet)
    .map(Number)
    .filter((n) => !Number.isNaN(n))
}

function RolePermissionEditorForm({
  idPrefix = 'role',
  roleName,
  onRoleNameChange,
  roleNameRef,
  roleNameError,
  status,
  onStatusChange,
  permissionTree,
  selectedPermissionIds,
  onToggleIds,
  loadingTree,
  treeError,
  submitError,
  saving = false,
  readOnly = false,
  submitLabel = 'Submit',
  savingLabel = 'Submitting...',
  onReset,
}) {
  return (
    <div className={'space-y-4 max-w-4xl'}>
      {submitError && (
        <div className={'rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700'}>
          {submitError}
        </div>
      )}

      {/* Top Card: Role Name Text Field & Is Active ? switch */}
      <div className={'bg-white rounded-lg border border-gray-200 shadow-sm p-5'}>
        <div className={'grid grid-cols-1 md:grid-cols-2 gap-6 items-start'}>
          <div>
            <label
              htmlFor={`${idPrefix}-name`}
              className={'block text-xs font-semibold text-gray-700 mb-1.5 select-text'}
            >
              Role Name {!readOnly && <span className={'text-red-500'}>*</span>}
            </label>
            <input
              ref={roleNameRef}
              id={`${idPrefix}-name`}
              name={'roleName'}
              type={'text'}
              maxLength={100}
              value={roleName}
              readOnly={readOnly}
              placeholder={'Enter Role Name'}
              aria-invalid={Boolean(roleNameError)}
              aria-describedby={roleNameError ? `${idPrefix}-name-error` : undefined}
              onChange={readOnly ? undefined : (e) => onRoleNameChange?.(e.target.value)}
              className={[
                'erp-form-control',
                readOnly ? 'bg-gray-50 text-gray-800 cursor-default' : '',
                roleNameError ? 'erp-form-control-invalid' : '',
              ]
                .filter(Boolean)
                .join(' ')}
            />
            {roleNameError && (
              <p id={`${idPrefix}-name-error`} className={'erp-field-error'}>
                {roleNameError}
              </p>
            )}
          </div>

          <div>
            <span className={'block text-xs font-semibold text-gray-700 mb-1.5 select-text'}>
              Is Active ?
            </span>
            <label
              className={[
                'erp-switch-field !h-8 !w-auto !text-xs gap-2 flex items-center',
                readOnly ? 'cursor-default' : 'cursor-pointer',
              ].join(' ')}
            >
              <input
                id={`${idPrefix}-status`}
                className={'erp-switch-control'}
                type={'checkbox'}
                role={'switch'}
                name={'STATUS'}
                checked={status === '1'}
                disabled={readOnly}
                aria-readonly={readOnly || undefined}
                onChange={readOnly ? undefined : (e) => onStatusChange?.(e.target.checked ? '1' : '0')}
              />
              <span className={'text-xs font-medium text-gray-700 select-text'}>
                {status === '1' ? 'Active' : 'Inactive'}
              </span>
            </label>
          </div>
        </div>
      </div>

      {/* Collapsible Module -> Menu -> Sub Menu -> Permission Tree */}
      <RolePermissionTreeSection
        permissionTree={permissionTree}
        selectedPermissionIds={selectedPermissionIds}
        onToggleIds={onToggleIds || (() => { })}
        disabled={saving}
        readOnly={readOnly}
        loading={loadingTree}
        error={treeError}
      />

      {/* Footer Actions */}
      {!readOnly && (
        <div className={'flex items-center justify-end gap-2 pt-2'}>
          <button
            type={'button'}
            onClick={onReset}
            disabled={saving}
            className={'px-4 py-1.5 text-xs font-medium text-gray-700 bg-white hover:bg-gray-50 border border-gray-300 rounded shadow-xs transition-colors cursor-pointer disabled:opacity-50'}
          >
            Reset
          </button>
          <button
            type={'submit'}
            disabled={saving || loadingTree}
            className={'inline-flex items-center px-5 py-1.5 text-xs font-semibold rounded bg-[#1565c0] hover:bg-[#0e4d9c] text-white shadow-xs transition-colors cursor-pointer disabled:opacity-50'}
          >
            {saving ? savingLabel : submitLabel}
          </button>
        </div>
      )}
    </div>
  )
}

export default RolePermissionEditorForm
