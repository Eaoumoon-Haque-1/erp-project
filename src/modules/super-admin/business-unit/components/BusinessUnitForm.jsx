/**
 * @file Controlled Business Unit Form.
 * Matches BusinessGroup / ItemBrand layout styling:
 * - Business Unit Type (Single Business Unit / Multiple Business Unit)
 * - Conditional Group Name text field (shown only when Multiple Business Unit is selected)
 * - Unit Name, Is Active switch, Email, Mobile No, Web Address, Address, Report Header, Report Footer
 * - Right-column Business Unit Logo preview/upload
 * - Inline Save/Update/Reset/Back to List/Edit Business Unit buttons above the Audit Log block
 */
import { useId, useState } from 'react'
import AutoGrowTextarea from '../../../../components/shared/AutoGrowTextarea'
import ImageUploadField from '../../../../components/shared/ImageUploadField'
import { getImageSource } from '../../../../utils/imageDataUrl'
import {
  BUSINESS_UNIT_TYPE_MULTIPLE,
  BUSINESS_UNIT_TYPE_OPTIONS,
  BUSINESS_UNIT_TYPE_SINGLE,
} from '../validation/businessUnitValidation'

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

function ReadOnlyLogoPreview({ value }) {
  const [failed, setFailed] = useState(false)
  const source = getImageSource(value)

  return (
    <div className={'space-y-1.5'}>
      <span className={'block text-xs font-semibold text-gray-700'}>
        Business Unit Logo
      </span>
      <div className={'w-full h-40 border border-gray-200 rounded bg-gray-50 flex items-center justify-center overflow-hidden p-2'}>
        {source && !failed ? (
          <img
            src={source}
            alt={'Business unit logo'}
            className={'max-h-full max-w-full object-contain'}
            onError={() => setFailed(true)}
          />
        ) : (
          <div className={'flex flex-col items-center justify-center text-gray-400 text-[11px] text-center gap-1'}>
            <svg viewBox={'0 0 64 64'} className={'w-10 h-10 stroke-current fill-none'} strokeWidth={'2'} aria-hidden={'true'}>
              <rect x={'9'} y={'9'} width={'46'} height={'46'} rx={'4'} />
              <circle cx={'25'} cy={'25'} r={'6'} />
              <path d={'m14 48 12-12 8 8 6-6 10 10'} />
            </svg>
            <span className={'font-semibold tracking-wide leading-tight'}>
              NO IMAGE
              <br />
              AVAILABLE
            </span>
          </div>
        )}
      </div>
    </div>
  )
}

function BusinessUnitForm({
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
  const unitType = values.BUSINESS_UNIT_TYPE || BUSINESS_UNIT_TYPE_SINGLE
  const isMultiple = unitType === BUSINESS_UNIT_TYPE_MULTIPLE
  const isActive = String(values.STATUS ?? (values.IS_ACTIVE ? '1' : '0')) === '1'

  const handleLogoChange = (event) => {
    const file = event.target.files?.[0] || ''
    onChange('BU_LOGO', file)
  }

  return (
    <div className={'space-y-5 max-w-6xl'}>
      {/* Business Unit Form Card */}
      <div className={'bg-white rounded-lg border border-gray-200 shadow-sm p-5 space-y-4'}>
        {/* Business Unit Type Radio Group */}
        <div>
          <label className={'block text-xs font-semibold text-gray-700 mb-1'}>
            Business Unit Type{!readOnly && <span className={'text-rose-500 ml-0.5'}>*</span>}
          </label>
          <div
            className={[
              'flex flex-wrap items-center gap-6 px-3 py-1.5 rounded border border-gray-200',
              readOnly ? 'bg-gray-100' : 'bg-gray-50/70',
            ].join(' ')}
            role={'radiogroup'}
            aria-label={'Business Unit Type'}
          >
            {BUSINESS_UNIT_TYPE_OPTIONS.map((option) => (
              <label
                key={option.value}
                className={[
                  'inline-flex items-center gap-2 text-xs font-medium text-gray-800 select-none',
                  readOnly ? 'cursor-not-allowed' : 'cursor-pointer',
                ].join(' ')}
              >
                <input
                  type={'radio'}
                  name={`${formId}-bu-type`}
                  value={option.value}
                  checked={unitType === option.value}
                  disabled={readOnly}
                  onChange={() => onChange('BUSINESS_UNIT_TYPE', option.value)}
                  className={'h-3.5 w-3.5 text-[#1565c0] border-gray-300 focus:ring-[#1565c0]'}
                />
                <span>{option.label}</span>
              </label>
            ))}
          </div>
        </div>

        {/* 2-Column Layout: Fields (3 cols) + Logo (1 col) */}
        <div className={'grid grid-cols-1 lg:grid-cols-4 gap-5 items-start'}>
          <div className={'lg:col-span-3 space-y-4'}>
            {/* Row 1: Group Name (conditional), Unit Name, Is Active? */}
            <div className={'grid grid-cols-1 md:grid-cols-3 gap-4'}>
              {isMultiple && (
                <div>
                  <label className={'block text-xs font-semibold text-gray-700 mb-1'}>
                    Group Name<span className={'text-rose-500 ml-0.5'}>*</span>
                  </label>
                  {readOnly ? (
                    <input
                      type={'text'}
                      value={values.GROUP_NAME || '-'}
                      readOnly
                      className={inputClass(null, true)}
                    />
                  ) : (
                    <input
                      type={'text'}
                      value={values.GROUP_NAME || ''}
                      onChange={(e) => onChange('GROUP_NAME', e.target.value)}
                      placeholder={'Enter group name'}
                      aria-invalid={Boolean(errors.GROUP_NAME)}
                      className={inputClass(errors.GROUP_NAME, false)}
                    />
                  )}
                  <FieldError id={`${formId}-group-err`} message={errors.GROUP_NAME} />
                </div>
              )}

              <div>
                <label className={'block text-xs font-semibold text-gray-700 mb-1'}>
                  Unit Name<span className={'text-rose-500 ml-0.5'}>*</span>
                </label>
                {readOnly ? (
                  <input
                    type={'text'}
                    value={values.BUSINESS_UNIT || '-'}
                    readOnly
                    className={inputClass(null, true)}
                  />
                ) : (
                  <input
                    type={'text'}
                    value={values.BUSINESS_UNIT || ''}
                    onChange={(e) => onChange('BUSINESS_UNIT', e.target.value)}
                    placeholder={'Enter business unit name'}
                    aria-invalid={Boolean(errors.BUSINESS_UNIT)}
                    className={inputClass(errors.BUSINESS_UNIT, false)}
                  />
                )}
                <FieldError id={`${formId}-unit-err`} message={errors.BUSINESS_UNIT} />
              </div>

              <div>
                <label className={'block text-xs font-semibold text-gray-700 mb-1'}>
                  Is Active?
                </label>
                {readOnly ? (
                  <input
                    type={'text'}
                    value={isActive ? 'Active' : 'Inactive'}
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
                        checked={isActive}
                        onChange={(e) => onChange('STATUS', e.target.checked ? '1' : '0')}
                      />
                      <span className={'text-xs font-medium text-gray-700 select-none'}>
                        {isActive ? 'Active' : 'Inactive'}
                      </span>
                    </label>
                  </div>
                )}
              </div>
            </div>

            {/* Row 2: Email, Mobile No, Web Address */}
            <div className={'grid grid-cols-1 md:grid-cols-3 gap-4'}>
              <div>
                <label className={'block text-xs font-semibold text-gray-700 mb-1'}>
                  Email<span className={'text-rose-500 ml-0.5'}>*</span>
                </label>
                {readOnly ? (
                  <input
                    type={'text'}
                    value={values.EMAIL || '-'}
                    readOnly
                    className={inputClass(null, true)}
                  />
                ) : (
                  <input
                    type={'email'}
                    value={values.EMAIL || ''}
                    onChange={(e) => onChange('EMAIL', e.target.value)}
                    placeholder={'Enter business email'}
                    aria-invalid={Boolean(errors.EMAIL)}
                    className={inputClass(errors.EMAIL, false)}
                  />
                )}
                <FieldError id={`${formId}-email-err`} message={errors.EMAIL} />
              </div>

              <div>
                <label className={'block text-xs font-semibold text-gray-700 mb-1'}>
                  Mobile No<span className={'text-rose-500 ml-0.5'}>*</span>
                </label>
                {readOnly ? (
                  <input
                    type={'text'}
                    value={values.MOBILE_NO || '-'}
                    readOnly
                    className={inputClass(null, true)}
                  />
                ) : (
                  <input
                    type={'text'}
                    value={values.MOBILE_NO || ''}
                    onChange={(e) => onChange('MOBILE_NO', e.target.value)}
                    placeholder={'Enter mobile number'}
                    aria-invalid={Boolean(errors.MOBILE_NO)}
                    className={inputClass(errors.MOBILE_NO, false)}
                  />
                )}
                <FieldError id={`${formId}-mobile-err`} message={errors.MOBILE_NO} />
              </div>

              <div>
                <label className={'block text-xs font-semibold text-gray-700 mb-1'}>
                  Web Address
                </label>
                {readOnly ? (
                  <input
                    type={'text'}
                    value={values.WEB_ADDRESS || '-'}
                    readOnly
                    className={inputClass(null, true)}
                  />
                ) : (
                  <input
                    type={'url'}
                    value={values.WEB_ADDRESS || ''}
                    onChange={(e) => onChange('WEB_ADDRESS', e.target.value)}
                    placeholder={'https://example.com'}
                    aria-invalid={Boolean(errors.WEB_ADDRESS)}
                    className={inputClass(errors.WEB_ADDRESS, false)}
                  />
                )}
                <FieldError id={`${formId}-web-err`} message={errors.WEB_ADDRESS} />
              </div>
            </div>

            {/* Row 3: Address, Report Header, Report Footer */}
            <div className={'grid grid-cols-1 md:grid-cols-3 gap-4'}>
              <div>
                <label className={'block text-xs font-semibold text-gray-700 mb-1'}>
                  Address<span className={'text-rose-500 ml-0.5'}>*</span>
                </label>
                {readOnly ? (
                  <AutoGrowTextarea
                    value={values.ADDRESS || '-'}
                    readOnly
                    className={inputClass(null, true, '!h-auto min-h-[45px] py-1.5')}
                  />
                ) : (
                  <AutoGrowTextarea
                    value={values.ADDRESS || ''}
                    onChange={(e) => onChange('ADDRESS', e.target.value)}
                    placeholder={'Enter business unit address'}
                    aria-invalid={Boolean(errors.ADDRESS)}
                    className={inputClass(errors.ADDRESS, false, '!h-auto min-h-[45px] py-1.5')}
                  />
                )}
                <FieldError id={`${formId}-address-err`} message={errors.ADDRESS} />
              </div>

              <div>
                <label className={'block text-xs font-semibold text-gray-700 mb-1'}>
                  Report Header
                </label>
                {readOnly ? (
                  <AutoGrowTextarea
                    value={values.REPORT_HEADER || '-'}
                    readOnly
                    className={inputClass(null, true, '!h-auto min-h-[45px] py-1.5')}
                  />
                ) : (
                  <AutoGrowTextarea
                    value={values.REPORT_HEADER || ''}
                    onChange={(e) => onChange('REPORT_HEADER', e.target.value)}
                    placeholder={'Enter report header'}
                    className={inputClass(null, false, '!h-auto min-h-[45px] py-1.5')}
                  />
                )}
              </div>

              <div>
                <label className={'block text-xs font-semibold text-gray-700 mb-1'}>
                  Report Footer
                </label>
                {readOnly ? (
                  <AutoGrowTextarea
                    value={values.REPORT_FOOTER || '-'}
                    readOnly
                    className={inputClass(null, true, '!h-auto min-h-[45px] py-1.5')}
                  />
                ) : (
                  <AutoGrowTextarea
                    value={values.REPORT_FOOTER || ''}
                    onChange={(e) => onChange('REPORT_FOOTER', e.target.value)}
                    placeholder={'Enter report footer'}
                    className={inputClass(null, false, '!h-auto min-h-[45px] py-1.5')}
                  />
                )}
              </div>
            </div>
          </div>

          {/* Right Column: Business Unit Logo */}
          <div className={'lg:col-span-1'}>
            {readOnly ? (
              <ReadOnlyLogoPreview value={values.BU_LOGO} />
            ) : (
              <ImageUploadField
                name={'BU_LOGO'}
                title={'Business Unit Logo'}
                uploadLabel={'Upload Logo'}
                value={values.BU_LOGO}
                error={errors.BU_LOGO}
                onChange={handleLogoChange}
              />
            )}
          </div>
        </div>

        {/* Action Buttons placed inside card before Audit Log */}
        {readOnly && (
          <div className={'flex items-center gap-2 pt-2 border-t border-gray-100'}>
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
                Edit Business Unit
              </button>
            )}
          </div>
        )}

        {!readOnly && isEdit && (
          <div className={'flex items-center gap-2 pt-2 border-t border-gray-100'}>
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
          <div className={'flex items-center gap-2 pt-2 border-t border-gray-100'}>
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

      {/* Audit Log Block (for View and Edit pages) */}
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
                String(values?.STATUS ?? auditLog?.STATUS ?? '1') === '1'
                  ? 'bg-[#32c497]'
                  : 'bg-[#fa5c70]',
              ].join(' ')}
            >
              {String(values?.STATUS ?? auditLog?.STATUS ?? '1') === '1'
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

export default BusinessUnitForm
