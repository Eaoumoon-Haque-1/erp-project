/**
 * @file Controlled Create Menu Form with repeatable Menu Permission block (mirrors HrLookupTypeForm).
 * Layout:
 * - Card 1: Menu details (Module Name*, Menu Name*, Is Top Menu?*, Is Parent Menu?, Parent Menu, Route Name*, Sort Order, Is Active?)
 * - Card 2: Menu Permission block (drag & rearrange, + Add More, permission_name, permission_keyword, Is Active?, Action)
 * - Form Actions: Save / Update / Reset / Back to List / Edit Menu
 * - Card 3: Audit Log Block (when editing or viewing)
 */
import { useId, useRef, useState } from 'react'
import SearchableSelect from '../../../../components/shared/SearchableSelect'

function FieldError({ id, message }) {
  if (!message) return null
  return (
    <p id={id} className={'text-xs text-rose-600 mt-1 font-medium'}>
      {message}
    </p>
  )
}

function inputClass(error, readOnly = false, extraClasses = '') {
  return [
    'w-full h-8 px-2.5 py-1 border rounded text-xs text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-teal-500 focus:border-teal-500 transition-colors',
    readOnly ? 'bg-gray-100 text-gray-700 cursor-not-allowed' : 'bg-white',
    error ? 'border-rose-500 bg-rose-50/20' : 'border-gray-300',
    extraClasses,
  ]
    .filter(Boolean)
    .join(' ')
}

function tableInputClass(error, readOnly = false, extraClasses = '') {
  return [
    'w-full h-7 px-2 py-0.5 border rounded text-xs text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-teal-500 focus:border-teal-500 transition-colors',
    readOnly ? 'bg-gray-100 text-gray-700 cursor-not-allowed' : 'bg-white',
    error ? 'border-rose-500 bg-rose-50/20' : 'border-gray-300',
    extraClasses,
  ]
    .filter(Boolean)
    .join(' ')
}

function formatAuditDateTime(value) {
  if (!value) return '-'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return String(value)
  const day = String(date.getDate()).padStart(2, '0')
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const year = date.getFullYear()
  const time = date.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  })
  return `${day}/${month}/${year} ${time}`
}

const yesNoOptions = [
  { value: '1', label: 'Yes' },
  { value: '0', label: 'No' },
]

function CreateMenuForm({
  values,
  errors = {},
  permissionRows = [],
  auditLog = null,
  moduleOptions = [],
  parentMenuOptions = [],
  submitting = false,
  readOnly = false,
  isEdit = false,
  menuNameRef,
  onChange = () => {},
  onRowChange = () => {},
  onAddRow = () => {},
  onRemoveRow = () => {},
  onReorderRows = () => {},
  onSubmit = () => {},
  onReset,
  onEdit,
  onCancel,
}) {
  const formId = useId()
  const isTopMenu = String(values.IS_TOP_MENU) === '1'
  const [draggedIndex, setDraggedIndex] = useState(null)
  const [dragOverIndex, setDragOverIndex] = useState(null)
  const lastRowInputRef = useRef(null)

  const handleAddPermissionRow = () => {
    onAddRow()
    setTimeout(() => {
      lastRowInputRef.current?.focus()
    }, 30)
  }

  const handleDrop = (targetIndex) => {
    if (draggedIndex === null || draggedIndex === targetIndex) {
      setDraggedIndex(null)
      setDragOverIndex(null)
      return
    }
    onReorderRows(draggedIndex, targetIndex)
    setDraggedIndex(null)
    setDragOverIndex(null)
  }

  return (
    <div className={'space-y-4 max-w-6xl'}>
      {/* Section 1: Create Menu Master Card */}
      <div className={'bg-white rounded-lg border border-gray-200 shadow-sm p-5'}>
        <div className={'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4'}>
          <div>
            <label className={'block text-xs font-semibold text-gray-700 mb-1'}>
              Module Name<span className={'text-rose-500 ml-0.5'}>*</span>
            </label>
            {readOnly ? (
              <input
                type={'text'}
                value={values.MODULE_NAME || '-'}
                readOnly
                className={inputClass(null, true)}
              />
            ) : (
              <SearchableSelect
                id={`${formId}-mod`}
                name={'MODULE_ID'}
                value={values.MODULE_ID || ''}
                options={moduleOptions}
                placeholder={'--Select/Write Module--'}
                error={Boolean(errors.MODULE_ID)}
                hidePlaceholderOption
                hideOptionCode
                inputClassName={'!h-8'}
                onChange={(val) => onChange('MODULE_ID', val)}
              />
            )}
            <FieldError id={`${formId}-mod-err`} message={errors.MODULE_ID} />
          </div>

          <div>
            <label className={'block text-xs font-semibold text-gray-700 mb-1'}>
              Menu Name<span className={'text-rose-500 ml-0.5'}>*</span>
            </label>
            {readOnly ? (
              <input
                type={'text'}
                value={values.MENU_NAME || '-'}
                readOnly
                className={inputClass(null, true)}
              />
            ) : (
              <input
                ref={menuNameRef}
                type={'text'}
                maxLength={100}
                value={values.MENU_NAME || ''}
                aria-invalid={Boolean(errors.MENU_NAME)}
                onChange={(e) => onChange('MENU_NAME', e.target.value)}
                placeholder={'Enter menu name (e.g. Chart of Accounts, Bank Information)'}
                className={inputClass(errors.MENU_NAME, false)}
              />
            )}
            <FieldError id={`${formId}-mname-err`} message={errors.MENU_NAME} />
          </div>

          <div>
            <label className={'block text-xs font-semibold text-gray-700 mb-1'}>
              Is Top Menu?<span className={'text-rose-500 ml-0.5'}>*</span>
            </label>
            {readOnly ? (
              <input
                type={'text'}
                value={isTopMenu ? 'Yes' : 'No'}
                readOnly
                className={inputClass(null, true)}
              />
            ) : (
              <div className={'flex items-center gap-6 h-8'}>
                {yesNoOptions.map((option) => (
                  <label key={option.value} className={'inline-flex items-center gap-1.5 text-xs text-gray-700 cursor-pointer'}>
                    <input
                      type={'radio'}
                      name={'IS_TOP_MENU'}
                      value={option.value}
                      checked={String(values.IS_TOP_MENU ?? '0') === option.value}
                      onChange={() => onChange('IS_TOP_MENU', option.value)}
                    />
                    <span>{option.label}</span>
                  </label>
                ))}
              </div>
            )}
          </div>

          <div>
            <label className={'block text-xs font-semibold text-gray-700 mb-1'}>
              Is Parent Menu?<span className={'text-rose-500 ml-0.5'}>*</span>
            </label>
            {readOnly ? (
              <input
                type={'text'}
                value={isTopMenu || String(values.IS_PARENT) === '1' ? 'Yes' : 'No'}
                readOnly
                className={inputClass(null, true)}
              />
            ) : (
              <div className={'flex items-center gap-6 h-8'}>
                {yesNoOptions.map((option) => (
                  <label
                    key={option.value}
                    className={[
                      'inline-flex items-center gap-1.5 text-xs',
                      isTopMenu ? 'text-gray-500 cursor-not-allowed opacity-75' : 'text-gray-700 cursor-pointer',
                    ].join(' ')}
                  >
                    <input
                      type={'radio'}
                      name={'IS_PARENT'}
                      value={option.value}
                      checked={(isTopMenu ? '1' : String(values.IS_PARENT ?? '0')) === option.value}
                      disabled={isTopMenu}
                      onChange={() => {
                        if (!isTopMenu) onChange('IS_PARENT', option.value)
                      }}
                    />
                    <span>{option.label}</span>
                  </label>
                ))}
              </div>
            )}
          </div>

          {!isTopMenu && (
            <>
              <div>
                <label className={'block text-xs font-semibold text-gray-700 mb-1'}>
                  Parent Menu<span className={'text-rose-500 ml-0.5'}>*</span>
                </label>
                {readOnly ? (
                  <input
                    type={'text'}
                    value={values.PARENT_MENU_NAME || '-'}
                    readOnly
                    className={inputClass(null, true)}
                  />
                ) : (
                  <SearchableSelect
                    id={`${formId}-parent`}
                    name={'PARENT_MENU_ID'}
                    value={values.PARENT_MENU_ID || ''}
                    options={parentMenuOptions}
                    placeholder={
                      values.MODULE_ID
                        ? '--Select/Write Parent Menu--'
                        : '--Select Module first--'
                    }
                    disabled={!values.MODULE_ID}
                    error={Boolean(errors.PARENT_MENU_ID)}
                    hidePlaceholderOption
                    hideOptionCode
                    inputClassName={'!h-8'}
                    onChange={(val) => onChange('PARENT_MENU_ID', val)}
                  />
                )}
                <FieldError id={`${formId}-parent-err`} message={errors.PARENT_MENU_ID} />
              </div>

              <div>
                <label className={'block text-xs font-semibold text-gray-700 mb-1'}>
                  Route Name<span className={'text-rose-500 ml-0.5'}>*</span>
                </label>
                {readOnly ? (
                  <input
                    type={'text'}
                    value={values.ROUTE_NAME || '-'}
                    readOnly
                    className={inputClass(null, true)}
                  />
                ) : (
                  <input
                    type={'text'}
                    maxLength={100}
                    value={values.ROUTE_NAME || ''}
                    aria-invalid={Boolean(errors.ROUTE_NAME)}
                    onChange={(e) => onChange('ROUTE_NAME', e.target.value)}
                    placeholder={'Enter route name (e.g. /accounts/voucher-setup/bank)'}
                    className={inputClass(errors.ROUTE_NAME, false)}
                  />
                )}
                <FieldError id={`${formId}-route-err`} message={errors.ROUTE_NAME} />
              </div>
            </>
          )}

          <div>
            <label className={'block text-xs font-semibold text-gray-700 mb-1'}>
              Sort Order
            </label>
            {readOnly ? (
              <input
                type={'text'}
                value={values.SORT_ORDER || '1'}
                readOnly
                className={inputClass(null, true)}
              />
            ) : (
              <input
                type={'number'}
                value={values.SORT_ORDER || ''}
                aria-invalid={Boolean(errors.SORT_ORDER)}
                onChange={(e) => onChange('SORT_ORDER', e.target.value)}
                placeholder={'Enter sort order (e.g. 1, 2, 3)'}
                className={inputClass(errors.SORT_ORDER, false)}
              />
            )}
            <FieldError id={`${formId}-sorder-err`} message={errors.SORT_ORDER} />
          </div>

          <div>
            <label className={'block text-xs font-semibold text-gray-700 mb-1'}>
              Is Active?
            </label>
            {readOnly ? (
              <input
                type={'text'}
                value={String(values.STATUS) === '1' ? 'Active' : 'Inactive'}
                readOnly
                className={inputClass(null, true)}
              />
            ) : (
              <div className={'flex items-center h-8'}>
                <label className={'erp-switch-field cursor-pointer !h-8 !w-auto !text-xs gap-2 flex items-center'}>
                  <input
                    id={`${formId}-status`}
                    className={'erp-switch-control'}
                    type={'checkbox'}
                    role={'switch'}
                    name={'STATUS'}
                    checked={String(values.STATUS ?? '1') === '1'}
                    onChange={(e) => onChange('STATUS', e.target.checked ? '1' : '0')}
                  />
                  <span className={'text-xs font-medium text-gray-700 select-none'}>
                    {String(values.STATUS ?? '1') === '1' ? 'Active' : 'Inactive'}
                  </span>
                </label>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Section 2: Menu Permission (Repeatable Table Block, mirrors Lookup Values) */}
      {!isTopMenu && (
        <div className={'bg-white p-3.5 rounded-lg border border-gray-200 shadow-sm'}>
          <div className={'flex items-center justify-between pb-2 mb-2.5 border-b border-gray-100'}>
            <div className={'flex items-center gap-2'}>
              <div className={'w-1.5 h-4 bg-[#1453b8] rounded-full'} />
              <h3 className={'text-sm font-semibold text-gray-800 tracking-tight'}>
                Menu Permission
              </h3>
              <span className={'ml-2 px-1.5 py-0.5 text-[11px] font-medium bg-teal-50 text-teal-700 border border-teal-200 rounded'}>
                {permissionRows.length} {permissionRows.length === 1 ? 'Permission' : 'Permissions'}
              </span>
            </div>
          </div>

          <FieldError id={`${formId}-perms-err`} message={errors.PERMISSIONS} />

          <div className={'erp-table-wrap overflow-x-auto rounded border border-gray-200 mt-1'}>
            <table className={'w-full text-xs text-left border-collapse'} data-table={'PERMISSIONS'}>
              <thead className={'bg-[#1453b8] text-white font-semibold select-none'}>
                <tr>
                  {!readOnly && (
                    <th className={'w-10 px-2 py-1.5 text-center border-r border-[#1046a0]'} title={'Drag to rearrange'}>
                      ≡
                    </th>
                  )}
                  <th className={'w-12 px-2 py-1.5 text-center border-r border-[#1046a0]'}>#</th>
                  <th className={'min-w-[200px] px-2.5 py-1.5 border-r border-[#1046a0]'}>
                    Permission name {!readOnly && <span className={'text-amber-300 font-bold'}>*</span>}
                  </th>
                  <th className={'min-w-[200px] px-2.5 py-1.5 border-r border-[#1046a0]'}>
                    Permission keyword {!readOnly && <span className={'text-amber-300 font-bold'}>*</span>}
                  </th>
                  <th className={'min-w-[120px] w-32 px-2 py-1.5 text-center border-r border-[#1046a0]'}>
                    Is Active?
                  </th>
                  {!readOnly && (
                    <th className={'w-28 px-2 py-1.5 text-center'}>Action</th>
                  )}
                </tr>
              </thead>
              <tbody className={'divide-y divide-gray-200 bg-white'}>
                {permissionRows.length === 0 ? (
                  <tr>
                    <td colSpan={readOnly ? 4 : 6} className={'px-3 py-6 text-center text-gray-500 bg-gray-50/50'}>
                      <p className={'text-xs font-medium text-gray-600'}>No Menu Permission added yet.</p>
                      {!readOnly && (
                        <p className={'text-[11px] text-gray-400 mt-0.5'}>
                          Click &quot;+ Add More&quot; below to add permissions for this menu.
                        </p>
                      )}
                    </td>
                  </tr>
                ) : (
                  permissionRows.map((row, index) => {
                    const rowErrors = errors.subRows?.[row._ROW_ID] || {}
                    const isDragging = draggedIndex === index
                    const isDragTarget = dragOverIndex === index && draggedIndex !== index

                    return (
                      <tr
                        key={row._ROW_ID}
                        draggable={!readOnly && !submitting}
                        onDragStart={(e) => {
                          setDraggedIndex(index)
                          e.dataTransfer.effectAllowed = 'move'
                        }}
                        onDragOver={(e) => {
                          if (readOnly) return
                          e.preventDefault()
                          e.dataTransfer.dropEffect = 'move'
                          if (dragOverIndex !== index) setDragOverIndex(index)
                        }}
                        onDragLeave={() => {
                          if (dragOverIndex === index) setDragOverIndex(null)
                        }}
                        onDrop={(e) => {
                          if (readOnly) return
                          e.preventDefault()
                          handleDrop(index)
                        }}
                        onDragEnd={() => {
                          setDraggedIndex(null)
                          setDragOverIndex(null)
                        }}
                        className={[
                          'transition-colors',
                          index % 2 === 1 ? 'bg-gray-50/40' : 'bg-white',
                          !readOnly ? 'hover:bg-teal-50/20' : '',
                          isDragging ? 'opacity-45 bg-gray-100' : '',
                          isDragTarget ? 'bg-teal-50/70 border-t-2 border-teal-500' : '',
                        ].join(' ')}
                      >
                        {!readOnly && (
                          <td
                            className={'px-2 py-1 text-center text-gray-400 hover:text-[#1453b8] cursor-grab active:cursor-grabbing select-none text-base border-r border-gray-100'}
                            title={'Drag to rearrange'}
                          >
                            ≡
                          </td>
                        )}

                        <td className={'px-2 py-1 text-center text-gray-500 font-mono text-xs border-r border-gray-100'}>
                          {index + 1}
                        </td>

                        <td className={'px-1.5 py-1 border-r border-gray-100 align-top'}>
                          {readOnly ? (
                            <span className={'block py-1 px-1 text-xs font-medium text-gray-800'}>
                              {row.PERMISSION_NAME || '-'}
                            </span>
                          ) : (
                            <>
                              <input
                                ref={index === permissionRows.length - 1 ? lastRowInputRef : null}
                                id={`PERM_NAME-${row._ROW_ID}`}
                                name={'PERMISSION_NAME'}
                                type={'text'}
                                maxLength={100}
                                className={tableInputClass(rowErrors.PERMISSION_NAME)}
                                value={row.PERMISSION_NAME || ''}
                                placeholder={'e.g. Bank List'}
                                aria-label={`Permission Name ${index + 1}`}
                                aria-invalid={Boolean(rowErrors.PERMISSION_NAME)}
                                aria-describedby={rowErrors.PERMISSION_NAME ? `PERM_NAME-${row._ROW_ID}-error` : undefined}
                                onChange={(e) => onRowChange(row._ROW_ID, 'PERMISSION_NAME', e.target.value)}
                              />
                              <FieldError id={`PERM_NAME-${row._ROW_ID}-error`} message={rowErrors.PERMISSION_NAME} />
                            </>
                          )}
                        </td>

                        <td className={'px-1.5 py-1 border-r border-gray-100 align-top'}>
                          {readOnly ? (
                            <span className={'block py-1 px-1 text-xs font-mono text-gray-700'}>
                              {row.PERMISSION_KEYWORD || '-'}
                            </span>
                          ) : (
                            <>
                              <input
                                id={`PERM_KEYWORD-${row._ROW_ID}`}
                                name={'PERMISSION_KEYWORD'}
                                type={'text'}
                                maxLength={100}
                                className={tableInputClass(rowErrors.PERMISSION_KEYWORD)}
                                value={row.PERMISSION_KEYWORD || ''}
                                placeholder={'e.g. bank_list'}
                                aria-label={`Permission Keyword ${index + 1}`}
                                aria-invalid={Boolean(rowErrors.PERMISSION_KEYWORD)}
                                aria-describedby={rowErrors.PERMISSION_KEYWORD ? `PERM_KEYWORD-${row._ROW_ID}-error` : undefined}
                                onChange={(e) => onRowChange(row._ROW_ID, 'PERMISSION_KEYWORD', e.target.value)}
                              />
                              <FieldError id={`PERM_KEYWORD-${row._ROW_ID}-error`} message={rowErrors.PERMISSION_KEYWORD} />
                            </>
                          )}
                        </td>

                        <td className={'px-1.5 py-1 text-center border-r border-gray-100'}>
                          {readOnly ? (
                            <span
                              className={[
                                'inline-flex rounded-[4px] px-2 py-0.5 text-[11px] font-bold leading-none text-white',
                                String(row.STATUS ?? '1') === '1' ? 'bg-emerald-600' : 'bg-gray-400',
                              ].join(' ')}
                            >
                              {String(row.STATUS ?? '1') === '1' ? 'Active' : 'Inactive'}
                            </span>
                          ) : (
                            <div className={'flex items-center justify-center'}>
                              <label className={'erp-switch-field justify-center cursor-pointer !h-auto !w-auto !text-xs gap-2'}>
                                <input
                                  id={`PERM_STATUS-${row._ROW_ID}`}
                                  name={`PERM_STATUS-${row._ROW_ID}`}
                                  className={'erp-switch-control'}
                                  type={'checkbox'}
                                  role={'switch'}
                                  checked={String(row.STATUS ?? '1') === '1'}
                                  aria-label={`Menu permission row ${index + 1} status`}
                                  onChange={(e) =>
                                    onRowChange(row._ROW_ID, 'STATUS', e.target.checked ? '1' : '0')
                                  }
                                />
                                <span className={'text-xs font-medium text-gray-700 select-none'}>
                                  {String(row.STATUS ?? '1') === '1' ? 'Active' : 'Inactive'}
                                </span>
                              </label>
                            </div>
                          )}
                        </td>

                        {!readOnly && (
                          <td className={'px-1.5 py-1 text-center'}>
                            <button
                              type={'button'}
                              aria-disabled={Boolean(row.ID && row.IN_USE)}
                              className={[
                                'inline-flex items-center justify-center gap-1 h-6 px-2 rounded text-white font-medium text-xs transition-colors shadow-xs',
                                row.ID && row.IN_USE
                                  ? 'bg-gray-400 cursor-not-allowed opacity-75'
                                  : 'bg-rose-500 hover:bg-rose-600 cursor-pointer',
                              ].join(' ')}
                              aria-label={`Remove menu permission row ${index + 1}`}
                              title={
                                row.ID && row.IN_USE
                                  ? 'Cannot remove: this Permission is used in Menu Assign to Role'
                                  : 'Remove'
                              }
                              onClick={() => onRemoveRow(row)}
                            >
                              <span className={'text-sm leading-none font-bold'}>
                                {row.ID && row.IN_USE ? '🔒' : '❌'}
                              </span>
                              <span>{row.ID && row.IN_USE ? 'In Use' : 'Remove'}</span>
                            </button>
                          </td>
                        )}
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>

          {!readOnly && (
            <div className={'mt-2.5 flex flex-wrap items-center justify-between gap-2'}>
              <button
                type={'button'}
                disabled={submitting}
                className={'inline-flex items-center gap-1 h-7 px-3 bg-[#1453b8] hover:bg-[#1046a0] text-white rounded text-xs font-medium cursor-pointer transition-colors shadow-xs disabled:opacity-50'}
                onClick={handleAddPermissionRow}
              >
                <span className={'text-sm font-bold'}>+</span> Add More
              </button>
              <span className={'text-[11px] text-gray-400'}>
                Drag rows using ≡ to rearrange order. Click &quot;❌ Remove&quot; to delete any row.
              </span>
            </div>
          )}
        </div>
      )}

      {/* Action Buttons */}
      {readOnly && (
        <div className={'flex items-center gap-2 pt-1'}>
          {onCancel && (
            <button
              type={'button'}
              onClick={onCancel}
              className={
                'px-4 py-1.5 text-xs font-medium text-gray-700 bg-white hover:bg-gray-50 border border-gray-300 rounded shadow-xs transition-colors'
              }
            >
              Back to List
            </button>
          )}
          {onEdit && (
            <button
              type={'button'}
              onClick={onEdit}
              className={
                'inline-flex items-center px-4 py-1.5 text-xs font-semibold rounded bg-[#1565c0] hover:bg-[#0e4d9c] text-white shadow-xs focus:outline-none transition-colors'
              }
            >
              Edit Menu
            </button>
          )}
        </div>
      )}

      {!readOnly && isEdit && (
        <div className={'flex items-center gap-2 pt-1'}>
          {onReset && (
            <button
              type={'button'}
              onClick={onReset}
              disabled={submitting}
              className={
                'px-4 py-1.5 text-xs font-medium text-gray-700 bg-white hover:bg-gray-50 border border-gray-300 rounded shadow-xs transition-colors'
              }
            >
              Reset
            </button>
          )}
          <button
            type={'button'}
            onClick={onSubmit}
            disabled={submitting}
            className={
              'inline-flex items-center px-4 py-1.5 text-xs font-semibold rounded bg-[#1565c0] hover:bg-[#0e4d9c] text-white shadow-xs focus:outline-none disabled:opacity-50 transition-colors'
            }
          >
            {submitting ? 'Updating...' : 'Update'}
          </button>
        </div>
      )}

      {!readOnly && !isEdit && (
        <div className={'flex items-center gap-2 pt-1'}>
          {onReset && (
            <button
              type={'button'}
              onClick={onReset}
              disabled={submitting}
              className={
                'px-4 py-1.5 text-xs font-medium text-gray-700 bg-white hover:bg-gray-50 border border-gray-300 rounded shadow-xs transition-colors'
              }
            >
              Reset
            </button>
          )}
          <button
            type={'button'}
            onClick={onSubmit}
            disabled={submitting}
            className={
              'inline-flex items-center px-4 py-1.5 text-xs font-semibold rounded bg-[#1565c0] hover:bg-[#0e4d9c] text-white shadow-xs focus:outline-none disabled:opacity-50 transition-colors'
            }
          >
            {submitting ? 'Saving...' : 'Save'}
          </button>
        </div>
      )}

      {/* Audit Log Block */}
      {auditLog && (
        <div className={'bg-white p-3.5 rounded border border-gray-200 shadow-xs'}>
          <div className={'flex items-center justify-between pb-2 mb-3 border-b border-gray-100'}>
            <div className={'flex items-center gap-2'}>
              <div className={'w-1.5 h-4 bg-[#1565c0] rounded-full'} />
              <h3 className={'text-sm font-semibold text-gray-800 tracking-tight'}>
                Audit Log :
              </h3>
            </div>
            <span
              data-column={'STATUS'}
              className={[
                'inline-flex rounded-[4px] px-2 py-0.5 text-[11px] font-bold leading-none text-white',
                String(values.STATUS ?? auditLog.STATUS ?? '1') === '1'
                  ? 'bg-[#32c497]'
                  : 'bg-[#fa5c70]',
              ].join(' ')}
            >
              {String(values.STATUS ?? auditLog.STATUS ?? '1') === '1'
                ? 'Active'
                : 'Inactive'}
            </span>
          </div>

          <div className={'space-y-3 text-xs'}>
            <div className={'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3'}>
              <div
                data-column={'CREATED_USER_ID'}
                className={'p-2.5 rounded border border-gray-100 bg-gray-50/70'}
              >
                <span className={'block text-[11px] font-medium text-gray-500 mb-0.5'}>
                  Created By (User):
                </span>
                <span className={'font-semibold text-gray-800 break-words'}>
                  {auditLog.CREATED_USER_NAME || auditLog.CREATED_USER_ID || '-'}
                </span>
              </div>

              <div
                data-column={'CREATED_EMP_ID'}
                className={'p-2.5 rounded border border-gray-100 bg-gray-50/70'}
              >
                <span className={'block text-[11px] font-medium text-gray-500 mb-0.5'}>
                  Created By (Employee):
                </span>
                <span className={'font-semibold text-gray-800 break-words'}>
                  {auditLog.CREATED_EMP_NAME || auditLog.CREATED_EMP_ID || '-'}
                </span>
              </div>

              <div
                data-column={'CREATED_DATETIME'}
                className={'p-2.5 rounded border border-gray-100 bg-gray-50/70'}
              >
                <span className={'block text-[11px] font-medium text-gray-500 mb-0.5'}>
                  Created At:
                </span>
                <span className={'font-semibold text-gray-800'}>
                  {formatAuditDateTime(auditLog.CREATED_DATETIME)}
                </span>
              </div>

              <div
                data-column={'CREATED_APP'}
                className={'p-2.5 rounded border border-gray-100 bg-gray-50/70'}
              >
                <span className={'block text-[11px] font-medium text-gray-500 mb-0.5'}>
                  Created From:
                </span>
                <span className={'font-semibold text-gray-800 break-words'}>
                  {auditLog.CREATED_APP || '-'}
                </span>
              </div>
            </div>

            <div className={'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3'}>
              <div
                data-column={'UPDATED_USER_ID'}
                className={'p-2.5 rounded border border-gray-100 bg-gray-50/70'}
              >
                <span className={'block text-[11px] font-medium text-gray-500 mb-0.5'}>
                  Updated By (User):
                </span>
                <span className={'font-semibold text-gray-800 break-words'}>
                  {auditLog.UPDATED_USER_NAME || auditLog.UPDATED_USER_ID || '-'}
                </span>
              </div>

              <div
                data-column={'UPDATED_EMP_ID'}
                className={'p-2.5 rounded border border-gray-100 bg-gray-50/70'}
              >
                <span className={'block text-[11px] font-medium text-gray-500 mb-0.5'}>
                  Updated By (Employee):
                </span>
                <span className={'font-semibold text-gray-800 break-words'}>
                  {auditLog.UPDATED_EMP_NAME || auditLog.UPDATED_EMP_ID || '-'}
                </span>
              </div>

              <div
                data-column={'UPDATED_DATETIME'}
                className={'p-2.5 rounded border border-gray-100 bg-gray-50/70'}
              >
                <span className={'block text-[11px] font-medium text-gray-500 mb-0.5'}>
                  Updated At:
                </span>
                <span className={'font-semibold text-gray-800'}>
                  {formatAuditDateTime(auditLog.UPDATED_DATETIME)}
                </span>
              </div>

              <div
                data-column={'UPDATED_APP'}
                className={'p-2.5 rounded border border-gray-100 bg-gray-50/70'}
              >
                <span className={'block text-[11px] font-medium text-gray-500 mb-0.5'}>
                  Updated From:
                </span>
                <span className={'font-semibold text-gray-800 break-words'}>
                  {auditLog.UPDATED_APP || '-'}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default CreateMenuForm
