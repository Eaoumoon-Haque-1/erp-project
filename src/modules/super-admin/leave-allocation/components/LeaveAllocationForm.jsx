/**
 * @file Controlled Leave Allocation (hr_leave_allocation) form mirroring UserSetupForm.
 * bg_id and bu_id are hidden and populated from login user's session.
 */
import SearchableSelect from '../../../../components/shared/SearchableSelect'
import { LEAVE_ALLOCATION_YES_NO_OPTIONS } from '../validation/leaveAllocationValidation'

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

function LeaveAllocationForm({
  values,
  errors = {},
  employeeTypeOptions = [],
  leaveTypeOptions = [],
  optionsLoading = false,
  isEdit = false,
  readOnly = false,
  auditLog = null,
  submitLabel = 'Save',
  submitting = false,
  onChange,
  onSubmit,
  onReset,
}) {
  const handleFieldChange = (name, value) => {
    onChange?.({ target: { name, value } })
  }

  return (
    <div className={'space-y-4 text-xs sm:text-sm'}>
      {/* 1. Entry Fields Card */}
      <div className={'bg-white p-4 rounded border border-gray-200 shadow-xs'}>
        <div className={'flex flex-col gap-4 max-w-2xl'}>
          {/* Employee Type */}
          <div>
            <label className={'erp-field-label'} htmlFor={'EMP_TYPE_ID'}>
              Employee Type<span className={'text-rose-500 ml-0.5'}>*</span>
            </label>
            {readOnly ? (
              <input
                id={'EMP_TYPE_ID'}
                type={'text'}
                readOnly
                disabled
                className={inputClass(false, true)}
                value={
                  values.EMPLOYEE_TYPE ||
                  employeeTypeOptions.find((o) => String(o.value) === String(values.EMP_TYPE_ID))?.label ||
                  '-'
                }
              />
            ) : (
              <SearchableSelect
                hidePlaceholderOption
                id={'EMP_TYPE_ID'}
                name={'EMP_TYPE_ID'}
                disabled={optionsLoading || submitting}
                placeholder={optionsLoading ? 'Loading Employee Types...' : '--Select Employee Type--'}
                options={employeeTypeOptions}
                value={String(values.EMP_TYPE_ID || '')}
                fallbackDisplay={values.EMPLOYEE_TYPE || ''}
                error={Boolean(errors.EMP_TYPE_ID)}
                onChange={(val) => handleFieldChange('EMP_TYPE_ID', val || '')}
              />
            )}
            <FieldError id={'EMP_TYPE_ID-error'} message={errors.EMP_TYPE_ID} />
          </div>

          {/* Leave Type */}
          <div>
            <label className={'erp-field-label'} htmlFor={'LEAVE_TYPE_ID'}>
              Leave Type<span className={'text-rose-500 ml-0.5'}>*</span>
            </label>
            {readOnly ? (
              <input
                id={'LEAVE_TYPE_ID'}
                type={'text'}
                readOnly
                disabled
                className={inputClass(false, true)}
                value={
                  values.LEAVE_TYPE_NAME ||
                  leaveTypeOptions.find((o) => String(o.value) === String(values.LEAVE_TYPE_ID))?.label ||
                  '-'
                }
              />
            ) : (
              <SearchableSelect
                hidePlaceholderOption
                id={'LEAVE_TYPE_ID'}
                name={'LEAVE_TYPE_ID'}
                disabled={optionsLoading || submitting}
                placeholder={optionsLoading ? 'Loading Leave Types...' : '--Select Leave Type--'}
                options={leaveTypeOptions}
                value={String(values.LEAVE_TYPE_ID || '')}
                fallbackDisplay={values.LEAVE_TYPE_NAME || ''}
                error={Boolean(errors.LEAVE_TYPE_ID)}
                onChange={(val) => handleFieldChange('LEAVE_TYPE_ID', val || '')}
              />
            )}
            <FieldError id={'LEAVE_TYPE_ID-error'} message={errors.LEAVE_TYPE_ID} />
          </div>

          {/* Year */}
          <div>
            <label className={'erp-field-label'} htmlFor={'LEAVE_YEAR'}>
              Year<span className={'text-rose-500 ml-0.5'}>*</span>
            </label>
            {readOnly ? (
              <input
                id={'LEAVE_YEAR'}
                type={'text'}
                readOnly
                disabled
                className={inputClass(false, true)}
                value={values.LEAVE_YEAR || '-'}
              />
            ) : (
              <input
                id={'LEAVE_YEAR'}
                name={'LEAVE_YEAR'}
                type={'text'}
                maxLength={4}
                inputMode={'numeric'}
                pattern={'[0-9]{4}'}
                className={inputClass(errors.LEAVE_YEAR, false)}
                value={values.LEAVE_YEAR || ''}
                placeholder={'Enter 4-digit year (e.g. 2026)'}
                onChange={(event) => {
                  const clean = event.target.value.replace(/\D/g, '').slice(0, 4)
                  handleFieldChange('LEAVE_YEAR', clean)
                }}
              />
            )}
            <FieldError id={'LEAVE_YEAR-error'} message={errors.LEAVE_YEAR} />
          </div>

          {/* Total Leave Days per Year */}
          <div>
            <label className={'erp-field-label'} htmlFor={'TOTAL_LEAVE_DAYS'}>
              Total Leave Days per Year<span className={'text-rose-500 ml-0.5'}>*</span>
            </label>
            {readOnly ? (
              <input
                id={'TOTAL_LEAVE_DAYS'}
                type={'text'}
                readOnly
                disabled
                className={inputClass(false, true)}
                value={values.TOTAL_LEAVE_DAYS || '-'}
              />
            ) : (
              <input
                id={'TOTAL_LEAVE_DAYS'}
                name={'TOTAL_LEAVE_DAYS'}
                type={'number'}
                min={'0.5'}
                max={'366'}
                step={'0.5'}
                inputMode={'decimal'}
                className={inputClass(errors.TOTAL_LEAVE_DAYS, false)}
                value={values.TOTAL_LEAVE_DAYS ?? ''}
                placeholder={'Enter total leave days (e.g. 10, 14, 20)'}
                onChange={onChange}
              />
            )}
            <FieldError id={'TOTAL_LEAVE_DAYS-error'} message={errors.TOTAL_LEAVE_DAYS} />
          </div>

          {/* Sandwich Leave Applicable */}
          <div>
            <label className={'erp-field-label'} htmlFor={'SANDWICH_LEAVE_APPLICABLE'}>
              Sandwich Leave Applicable<span className={'text-rose-500 ml-0.5'}>*</span>
            </label>
            {readOnly ? (
              <input
                id={'SANDWICH_LEAVE_APPLICABLE'}
                type={'text'}
                readOnly
                disabled
                className={inputClass(false, true)}
                value={String(values.SANDWICH_LEAVE_APPLICABLE) === '1' ? 'Yes' : 'No'}
              />
            ) : (
              <SearchableSelect
                hidePlaceholderOption
                id={'SANDWICH_LEAVE_APPLICABLE'}
                name={'SANDWICH_LEAVE_APPLICABLE'}
                disabled={submitting}
                placeholder={'--Select--'}
                options={LEAVE_ALLOCATION_YES_NO_OPTIONS}
                value={String(values.SANDWICH_LEAVE_APPLICABLE ?? '0')}
                error={Boolean(errors.SANDWICH_LEAVE_APPLICABLE)}
                onChange={(val) => handleFieldChange('SANDWICH_LEAVE_APPLICABLE', val || '0')}
              />
            )}
            <FieldError
              id={'SANDWICH_LEAVE_APPLICABLE-error'}
              message={errors.SANDWICH_LEAVE_APPLICABLE}
            />
          </div>

          {/* With Pay? */}
          <div>
            <label className={'erp-field-label'} htmlFor={'WITH_PAY'}>
              With Pay?<span className={'text-rose-500 ml-0.5'}>*</span>
            </label>
            {readOnly ? (
              <input
                id={'WITH_PAY'}
                type={'text'}
                readOnly
                disabled
                className={inputClass(false, true)}
                value={String(values.WITH_PAY) === '1' ? 'Yes' : 'No'}
              />
            ) : (
              <SearchableSelect
                hidePlaceholderOption
                id={'WITH_PAY'}
                name={'WITH_PAY'}
                disabled={submitting}
                placeholder={'--Select--'}
                options={LEAVE_ALLOCATION_YES_NO_OPTIONS}
                value={String(values.WITH_PAY ?? '1')}
                error={Boolean(errors.WITH_PAY)}
                onChange={(val) => handleFieldChange('WITH_PAY', val || '1')}
              />
            )}
            <FieldError id={'WITH_PAY-error'} message={errors.WITH_PAY} />
          </div>

          {/* Is Active? */}
          <div>
            <label className={'erp-field-label'}>Is Active?</label>
            {readOnly ? (
              <input
                type={'text'}
                readOnly
                disabled
                className={inputClass(false, true)}
                value={String(values.STATUS) === '1' ? 'Active' : 'Inactive'}
              />
            ) : (
              <div className={'flex items-center h-8'}>
                <label className={'erp-switch-field cursor-pointer !h-8 !w-auto !text-xs gap-2 flex items-center'}>
                  <input
                    className={'erp-switch-control cursor-pointer'}
                    type={'checkbox'}
                    role={'switch'}
                    name={'STATUS'}
                    checked={String(values.STATUS ?? '1') === '1'}
                    onChange={(e) => handleFieldChange('STATUS', e.target.checked ? '1' : '0')}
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

      {/* 2. Actions / Buttons Card */}
      {!readOnly && (
        <div className={'bg-white p-3 rounded border border-gray-200 shadow-xs flex items-center gap-2'}>
          {onReset && (
            <button
              type={'button'}
              disabled={submitting}
              onClick={onReset}
              className={
                'px-4 py-1.5 text-xs font-medium text-gray-700 bg-white hover:bg-gray-50 border border-gray-300 rounded shadow-xs transition-colors'
              }
            >
              Reset
            </button>
          )}
          <button
            type={'button'}
            disabled={submitting}
            onClick={onSubmit}
            className={
              'inline-flex items-center px-4 py-1.5 text-xs font-semibold rounded bg-[#1565c0] hover:bg-[#0e4d9c] text-white shadow-xs focus:outline-none disabled:opacity-50 transition-colors'
            }
          >
            {submitting ? (isEdit ? 'Updating...' : 'Submitting...') : submitLabel || (isEdit ? 'Update' : 'Save')}
          </button>
        </div>
      )}

      {/* 3. Audit Log Block (exact style from UserSetupForm) */}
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

export default LeaveAllocationForm
