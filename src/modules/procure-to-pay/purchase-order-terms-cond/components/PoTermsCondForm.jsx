/**
 * @file Controlled form for Purchase Order Terms & Conditions (purchase_order_terms_cond).
 */
import { useId } from 'react'

function FieldError({ id, message }) {
  if (!message) return null
  return (
    <p id={id} className={'text-xs text-rose-600 mt-1 font-medium'}>
      {message}
    </p>
  )
}

function inputClass(error, readOnly = false) {
  return [
    'w-full h-8 px-2.5 py-1 border rounded text-xs text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-teal-500 focus:border-teal-500 transition-colors',
    readOnly ? 'bg-gray-100 text-gray-700 cursor-not-allowed' : 'bg-white',
    error ? 'border-rose-500 bg-rose-50/20' : 'border-gray-300',
  ].join(' ')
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

function PoTermsCondForm({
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

  return (
    <div className={'space-y-5 max-w-4xl'}>
      <div className={'bg-white rounded-lg border border-gray-200 shadow-sm p-5 space-y-4'}>
        <div className={'grid grid-cols-1 sm:grid-cols-12 gap-4 items-start'}>
          {/* 1. Terms & Condition Code */}
          <div className={'sm:col-span-6'}>
            <label
              htmlFor={`${formId}-code`}
              className={'block text-xs font-semibold text-gray-700 mb-1'}
            >
              Terms &amp; Condition Code<span className={'text-rose-500 ml-0.5'}>*</span>
            </label>
            <input
              id={`${formId}-code`}
              name={'TERM_CONDITION_CODE'}
              type={'text'}
              maxLength={100}
              readOnly={readOnly}
              value={values.TERM_CONDITION_CODE || ''}
              onChange={(e) => onChange('TERM_CONDITION_CODE', e.target.value)}
              placeholder={'e.g. POTC0001'}
              className={inputClass(errors.TERM_CONDITION_CODE, readOnly)}
            />
            <FieldError id={`${formId}-code-err`} message={errors.TERM_CONDITION_CODE} />
          </div>

          {/* 2. Sort Order */}
          <div className={'sm:col-span-3'}>
            <label
              htmlFor={`${formId}-sort-order`}
              className={'block text-xs font-semibold text-gray-700 mb-1'}
            >
              Sort Order
            </label>
            <input
              id={`${formId}-sort-order`}
              name={'SORT_ORDER'}
              type={'number'}
              min={'0'}
              step={'1'}
              readOnly={readOnly}
              value={values.SORT_ORDER ?? ''}
              onChange={(e) => onChange('SORT_ORDER', e.target.value)}
              placeholder={'Auto'}
              className={inputClass(errors.SORT_ORDER, readOnly)}
            />
            <FieldError id={`${formId}-sort-order-err`} message={errors.SORT_ORDER} />
          </div>

          {/* 3. Is Active? */}
          <div className={'sm:col-span-3'}>
            <label className={'block text-xs font-semibold text-gray-700 mb-1'}>
              Is Active?
            </label>
            {readOnly ? (
              <div className={'flex items-center h-8'}>
                <span
                  className={[
                    'inline-flex rounded-[4px] px-2.5 py-1 text-xs font-bold leading-none text-white',
                    String(values.STATUS ?? '1') === '1' ? 'bg-[#32c497]' : 'bg-[#fa5c70]',
                  ].join(' ')}
                >
                  {String(values.STATUS ?? '1') === '1' ? 'Active' : 'Inactive'}
                </span>
              </div>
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

        {/* 4. Terms & Condition */}
        <div>
          <label
            htmlFor={`${formId}-term`}
            className={'block text-xs font-semibold text-gray-700 mb-1'}
          >
            Terms &amp; Condition<span className={'text-rose-500 ml-0.5'}>*</span>
          </label>
          <textarea
            id={`${formId}-term`}
            name={'TERM_CONDITION'}
            rows={4}
            readOnly={readOnly}
            value={values.TERM_CONDITION || ''}
            onChange={(e) => onChange('TERM_CONDITION', e.target.value)}
            placeholder={'Enter terms and condition details...'}
            className={[
              'w-full px-2.5 py-2 border rounded text-xs text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-teal-500 focus:border-teal-500 transition-colors resize-y',
              readOnly ? 'bg-gray-100 text-gray-700 cursor-not-allowed' : 'bg-white',
              errors.TERM_CONDITION ? 'border-rose-500 bg-rose-50/20' : 'border-gray-300',
            ].join(' ')}
          />
          <FieldError id={`${formId}-term-err`} message={errors.TERM_CONDITION} />
        </div>

        {/* Action Buttons */}
        {readOnly ? (
          <div className={'flex items-center gap-2 pt-2 border-t border-gray-100'}>
            {onCancel && (
              <button
                type={'button'}
                onClick={onCancel}
                className={
                  'px-4 py-1.5 text-xs font-medium text-gray-700 bg-white hover:bg-gray-50 border border-gray-300 rounded shadow-xs transition-colors cursor-pointer'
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
                  'inline-flex items-center px-4 py-1.5 text-xs font-semibold rounded bg-[#038b8d] hover:bg-[#027577] text-white shadow-xs transition-colors cursor-pointer'
                }
              >
                Edit Terms &amp; Condition
              </button>
            )}
          </div>
        ) : (
          <div className={'flex items-center justify-center gap-3 pt-3 border-t border-gray-100'}>
            {onReset && (
              <button
                type={'button'}
                onClick={onReset}
                disabled={submitting}
                className={
                  'px-5 py-1.5 text-xs font-medium text-gray-700 bg-white hover:bg-gray-50 border border-gray-300 rounded shadow-xs transition-colors cursor-pointer disabled:opacity-50'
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
                'inline-flex items-center px-6 py-1.5 text-xs font-semibold rounded bg-[#038b8d] hover:bg-[#027577] text-white shadow-xs transition-colors cursor-pointer disabled:opacity-50'
              }
            >
              {submitting ? (isEdit ? 'Updating...' : 'Saving...') : isEdit ? 'Update' : 'Save'}
            </button>
          </div>
        )}
      </div>

      {/* Audit Log Block */}
      {auditLog && (
        <div className={'bg-white p-3.5 rounded border border-gray-200 shadow-xs'}>
          <div className={'flex items-center justify-between pb-2 mb-3 border-b border-gray-100'}>
            <div className={'flex items-center gap-2'}>
              <div className={'w-1.5 h-4 bg-[#038b8d] rounded-full'} />
              <h3 className={'text-sm font-semibold text-gray-800 tracking-tight'}>
                Audit Log :
              </h3>
            </div>
            <span
              className={[
                'inline-flex rounded-[4px] px-2 py-0.5 text-[11px] font-bold leading-none text-white',
                String(values.STATUS ?? auditLog.STATUS ?? '1') === '1'
                  ? 'bg-[#32c497]'
                  : 'bg-[#fa5c70]',
              ].join(' ')}
            >
              {String(values.STATUS ?? auditLog.STATUS ?? '1') === '1' ? 'Active' : 'Inactive'}
            </span>
          </div>

          <div className={'space-y-3 text-xs'}>
            <div className={'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3'}>
              <div className={'p-2.5 rounded border border-gray-100 bg-gray-50/70'}>
                <span className={'block text-[11px] font-medium text-gray-500 mb-0.5'}>Created By (User):</span>
                <span className={'font-semibold text-gray-800 break-words'}>
                  {auditLog.CREATED_USER_NAME || auditLog.CREATED_USER_ID || '-'}
                </span>
              </div>
              <div className={'p-2.5 rounded border border-gray-100 bg-gray-50/70'}>
                <span className={'block text-[11px] font-medium text-gray-500 mb-0.5'}>Created By (Employee):</span>
                <span className={'font-semibold text-gray-800 break-words'}>
                  {auditLog.CREATED_EMP_NAME || auditLog.CREATED_EMP_ID || '-'}
                </span>
              </div>
              <div className={'p-2.5 rounded border border-gray-100 bg-gray-50/70'}>
                <span className={'block text-[11px] font-medium text-gray-500 mb-0.5'}>Created At:</span>
                <span className={'font-semibold text-gray-800'}>
                  {formatAuditDateTime(auditLog.CREATED_DATETIME)}
                </span>
              </div>
              <div className={'p-2.5 rounded border border-gray-100 bg-gray-50/70'}>
                <span className={'block text-[11px] font-medium text-gray-500 mb-0.5'}>Created From:</span>
                <span className={'font-semibold text-gray-800 break-words'}>
                  {auditLog.CREATED_APP || '-'}
                </span>
              </div>
            </div>

            <div className={'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3'}>
              <div className={'p-2.5 rounded border border-gray-100 bg-gray-50/70'}>
                <span className={'block text-[11px] font-medium text-gray-500 mb-0.5'}>Updated By (User):</span>
                <span className={'font-semibold text-gray-800 break-words'}>
                  {auditLog.UPDATED_USER_NAME || auditLog.UPDATED_USER_ID || '-'}
                </span>
              </div>
              <div className={'p-2.5 rounded border border-gray-100 bg-gray-50/70'}>
                <span className={'block text-[11px] font-medium text-gray-500 mb-0.5'}>Updated By (Employee):</span>
                <span className={'font-semibold text-gray-800 break-words'}>
                  {auditLog.UPDATED_EMP_NAME || auditLog.UPDATED_EMP_ID || '-'}
                </span>
              </div>
              <div className={'p-2.5 rounded border border-gray-100 bg-gray-50/70'}>
                <span className={'block text-[11px] font-medium text-gray-500 mb-0.5'}>Updated At:</span>
                <span className={'font-semibold text-gray-800'}>
                  {formatAuditDateTime(auditLog.UPDATED_DATETIME)}
                </span>
              </div>
              <div className={'p-2.5 rounded border border-gray-100 bg-gray-50/70'}>
                <span className={'block text-[11px] font-medium text-gray-500 mb-0.5'}>Updated From:</span>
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

export default PoTermsCondForm
