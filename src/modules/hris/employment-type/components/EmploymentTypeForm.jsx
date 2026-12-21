/**
 * @file Controlled Employment Type Form (mirrors DepartmentForm layout).
 * Layout:
 * - Category (required select: ET / WS / PS / ES)
 * - Type Name (required text input)
 * - Short Name (optional text input)
 * - Sort Order (numeric text input)
 * - Is Date Field Required? (switch) + conditional Date Field Label (required when enabled)
 * - Is Active? (Active / Inactive switch)
 * - Action buttons: Save, Update, Reset, Back to List / Edit Employment Type
 * - Audit Log Block (when editing or viewing)
 */
import { useId } from 'react'
import {
  EMPLOYMENT_TYPE_CATEGORY_LABELS,
  EMPLOYMENT_TYPE_CATEGORY_OPTIONS,
} from '../validation/employmentTypeValidation'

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

function EmploymentTypeForm({
  values,
  errors = {},
  auditLog = null,
  submitting = false,
  readOnly = false,
  isEdit = false,
  onChange = () => {},
  onSubmit = () => {},
  onReset,
  onEdit,
  onCancel,
}) {
  const formId = useId()
  const isDateRequired = String(values.IS_DATE_FIELD_REQUIRED ?? '0') === '1'
  const categoryDisplay =
    EMPLOYMENT_TYPE_CATEGORY_LABELS[String(values.CATEGORY || '').toUpperCase()] ||
    values.CATEGORY ||
    '-'

  return (
    <div className={'space-y-5 max-w-4xl'}>
      {/* Employment Type Form Card (bg_id and bu_id are hidden and resolved from login session) */}
      <div className={'bg-white rounded-lg border border-gray-200 shadow-sm p-5 space-y-4'}>
        {/* Category */}
        <div>
          <label className={'block text-xs font-semibold text-gray-700 mb-1'}>
            Category<span className={'text-rose-500 ml-0.5'}>*</span>
          </label>
          {readOnly ? (
            <input
              type={'text'}
              value={categoryDisplay}
              readOnly
              className={inputClass(null, true)}
            />
          ) : (
            <select
              value={values.CATEGORY || ''}
              onChange={(e) => onChange('CATEGORY', e.target.value)}
              className={inputClass(errors.CATEGORY, false)}
            >
              <option value={''}>--Select Category--</option>
              {EMPLOYMENT_TYPE_CATEGORY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
              {values.CATEGORY &&
                !EMPLOYMENT_TYPE_CATEGORY_OPTIONS.some(
                  (opt) => opt.value.toUpperCase() === String(values.CATEGORY).toUpperCase(),
                ) && (
                  <option value={values.CATEGORY}>
                    {EMPLOYMENT_TYPE_CATEGORY_LABELS[values.CATEGORY] || values.CATEGORY}
                  </option>
                )}
            </select>
          )}
          <FieldError id={`${formId}-cat-err`} message={errors.CATEGORY} />
        </div>

        {/* Category Code */}
        <div>
          <label className={'block text-xs font-semibold text-gray-700 mb-1'}>
            Category Code
          </label>
          {readOnly ? (
            <input
              type={'text'}
              value={values.CATEGORY_CODE || '-'}
              readOnly
              className={inputClass(null, true)}
            />
          ) : (
            <input
              type={'text'}
              maxLength={50}
              value={values.CATEGORY_CODE || ''}
              onChange={(e) => onChange('CATEGORY_CODE', e.target.value)}
              placeholder={'Enter category code (optional)'}
              className={inputClass(errors.CATEGORY_CODE, false)}
            />
          )}
          <FieldError id={`${formId}-catcode-err`} message={errors.CATEGORY_CODE} />
        </div>

        {/* Type Name */}
        <div>
          <label className={'block text-xs font-semibold text-gray-700 mb-1'}>
            Type Name<span className={'text-rose-500 ml-0.5'}>*</span>
          </label>
          {readOnly ? (
            <input
              type={'text'}
              value={values.TYPE_NAME || '-'}
              readOnly
              className={inputClass(null, true)}
            />
          ) : (
            <input
              type={'text'}
              maxLength={150}
              value={values.TYPE_NAME || ''}
              onChange={(e) => onChange('TYPE_NAME', e.target.value)}
              placeholder={'Enter type name (e.g. Permanent, Contractual, Full Time)'}
              className={inputClass(errors.TYPE_NAME, false)}
            />
          )}
          <FieldError id={`${formId}-tname-err`} message={errors.TYPE_NAME} />
        </div>

        {/* Type Name Code */}
        <div>
          <label className={'block text-xs font-semibold text-gray-700 mb-1'}>
            Type Name Code
          </label>
          {readOnly ? (
            <input
              type={'text'}
              value={values.TYPE_NAME_CODE || '-'}
              readOnly
              className={inputClass(null, true)}
            />
          ) : (
            <input
              type={'text'}
              maxLength={50}
              value={values.TYPE_NAME_CODE || ''}
              onChange={(e) => onChange('TYPE_NAME_CODE', e.target.value)}
              placeholder={'Enter type name code (optional)'}
              className={inputClass(errors.TYPE_NAME_CODE, false)}
            />
          )}
          <FieldError id={`${formId}-tnamecode-err`} message={errors.TYPE_NAME_CODE} />
        </div>

        {/* Short Name */}
        <div>
          <label className={'block text-xs font-semibold text-gray-700 mb-1'}>
            Short Name
          </label>
          {readOnly ? (
            <input
              type={'text'}
              value={values.SHORT_NAME || '-'}
              readOnly
              className={inputClass(null, true)}
            />
          ) : (
            <input
              type={'text'}
              maxLength={100}
              value={values.SHORT_NAME || ''}
              onChange={(e) => onChange('SHORT_NAME', e.target.value)}
              placeholder={'Enter short name (optional)'}
              className={inputClass(errors.SHORT_NAME, false)}
            />
          )}
          <FieldError id={`${formId}-short-err`} message={errors.SHORT_NAME} />
        </div>

        {/* Sort Order */}
        <div>
          <label className={'block text-xs font-semibold text-gray-700 mb-1'}>
            Sort Order
          </label>
          {readOnly ? (
            <input
              type={'text'}
              value={values.SORT_ORDER ?? '-'}
              readOnly
              className={inputClass(null, true)}
            />
          ) : (
            <input
              type={'number'}
              step={'1'}
              min={'0'}
              value={values.SORT_ORDER ?? ''}
              onChange={(e) => onChange('SORT_ORDER', e.target.value)}
              placeholder={'Auto-generated sequential number'}
              className={inputClass(errors.SORT_ORDER, false)}
            />
          )}
          <FieldError id={`${formId}-sort-err`} message={errors.SORT_ORDER} />
        </div>

        {/* Is Date Field Required? */}
        <div>
          <label className={'block text-xs font-semibold text-gray-700 mb-1'}>
            Is Date Field Required?
          </label>
          {readOnly ? (
            <input
              type={'text'}
              value={isDateRequired ? 'Yes' : 'No'}
              readOnly
              className={inputClass(null, true)}
            />
          ) : (
            <div className={'flex items-center h-8'}>
              <label className={'erp-switch-field cursor-pointer !h-8 !w-auto !text-xs gap-2 flex items-center'}>
                <input
                  id={`${formId}-date-req`}
                  className={'erp-switch-control'}
                  type={'checkbox'}
                  role={'switch'}
                  name={'IS_DATE_FIELD_REQUIRED'}
                  checked={isDateRequired}
                  onChange={(e) => {
                    const checked = e.target.checked ? '1' : '0'
                    onChange('IS_DATE_FIELD_REQUIRED', checked)
                    if (checked === '0') {
                      onChange('DATE_FIELD_LABEL', '')
                    }
                  }}
                />
                <span className={'text-xs font-medium text-gray-700 select-none'}>
                  {isDateRequired ? 'Yes' : 'No'}
                </span>
              </label>
            </div>
          )}
        </div>

        {/* Date Field Label (shown when Is Date Field Required? is Yes) */}
        {isDateRequired && (
          <div>
            <label className={'block text-xs font-semibold text-gray-700 mb-1'}>
              Date Field Label<span className={'text-rose-500 ml-0.5'}>*</span>
            </label>
            {readOnly ? (
              <input
                type={'text'}
                value={values.DATE_FIELD_LABEL || '-'}
                readOnly
                className={inputClass(null, true)}
              />
            ) : (
              <input
                type={'text'}
                maxLength={100}
                value={values.DATE_FIELD_LABEL || ''}
                onChange={(e) => onChange('DATE_FIELD_LABEL', e.target.value)}
                placeholder={'Enter date field label (e.g. Confirmation Date, Contract End Date)'}
                className={inputClass(errors.DATE_FIELD_LABEL, false)}
              />
            )}
            <FieldError id={`${formId}-dlabel-err`} message={errors.DATE_FIELD_LABEL} />
          </div>
        )}

        {/* Is Active? */}
        <div>
          <label className={'block text-xs font-semibold text-gray-700 mb-1'}>
            Is Active?
          </label>
          {readOnly ? (
            <input
              type={'text'}
              value={String(values.STATUS ?? '1') === '1' ? 'Active' : 'Inactive'}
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

        {/* Buttons / Actions */}
        {readOnly && (
          <div className={'flex items-center gap-2 pt-2'}>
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
                Edit Employment Type
              </button>
            )}
          </div>
        )}

        {!readOnly && isEdit && (
          <div className={'flex items-center gap-2 pt-2'}>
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
          <div className={'flex items-center gap-2 pt-2'}>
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
      </div>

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
            {/* Row 1: Created Audit Info */}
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

            {/* Row 2: Updated Audit Info */}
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

export default EmploymentTypeForm
