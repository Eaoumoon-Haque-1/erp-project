/**
 * @file Controlled Asset Movement entry form.
 * Layout: Top selection card (Asset Name, Movement Type, is active ?),
 * side-by-side Current Allocation Info & dynamic New Allocation / Return / Transfer / Assign Info cards,
 * Remarks + action buttons, and Audit Log block (on Edit).
 */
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

function formatAuditDateTime(value) {
  if (!value) return '-'
  let date
  if (Array.isArray(value)) {
    const [year, month = 1, day = 1, hour = 0, minute = 0, second = 0] = value
    date = new Date(year, month - 1, day, hour, minute, second)
  } else {
    const normalized =
      typeof value === 'string' && value.includes(' ') && !value.includes('T')
        ? value.replace(' ', 'T')
        : value
    date = new Date(normalized)
  }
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

function getAllocationRefConfig(allocType, references) {
  const normalized = String(allocType || '').trim().toLowerCase()
  if (normalized.includes('store')) {
    return {
      label: 'Store Name',
      placeholder: '--Select Store--',
      options: references.storeOptions || [],
    }
  }
  if (normalized.includes('location')) {
    return {
      label: 'Location Name',
      placeholder: '--Select Location--',
      options: references.locationOptions || [],
    }
  }
  if (normalized.includes('department')) {
    return {
      label: 'Department Name',
      placeholder: '--Select Department--',
      options: references.departmentOptions || [],
    }
  }
  return {
    label: 'Employee Name',
    placeholder: '--Select Employee--',
    options: references.employeeOptions || [],
  }
}

export function getMovementBlockLabels(movementType) {
  const normalized = String(movementType || '').trim().toLowerCase()
  if (normalized === 'return') {
    return {
      title: 'Asset Return Info.',
      typeLabel: 'Reallocation Type',
      dateLabel: 'Return Date',
    }
  }
  if (normalized === 'transfer') {
    return {
      title: 'Asset Transfer Info.',
      typeLabel: 'Reallocation Type',
      dateLabel: 'Transfer Date',
    }
  }
  if (normalized === 'assign') {
    return {
      title: 'Asset Assign Info.',
      typeLabel: 'Reallocation Type',
      dateLabel: 'Assign Date',
    }
  }
  return {
    title: 'New Allocation Info.',
    typeLabel: 'Reallocation Type',
    dateLabel: 'Allocation Date',
  }
}

function AssetMovementForm({
  values,
  errors = {},
  references = {},
  auditLog = null,
  submitLabel = '',
  submitting = false,
  readOnly = false,
  onApprove = null,
  onChange,
}) {
  const {
    assetOptions = [],
    movementTypeOptions = [],
    allocationTypeOptions = [],
    usageStatusOptions = [],
    conditionOptions = [],
    assetStatusOptions = [],
  } = references

  const isApproved =
    String(values.ASSET_MOVEMENT_APV_STATUS || '').trim().toLowerCase() === 'approved'
  const isReadOnly = Boolean(readOnly || isApproved)

  const currentRefConfig = getAllocationRefConfig(values.P_ALLOCATION_TYPE, references)
  const newRefConfig = getAllocationRefConfig(values.M_ALLOCATION_TYPE, references)
  const newBlockLabels = getMovementBlockLabels(values.MOVEMENT_TYPE)

  return (
    <div className={'space-y-4 text-xs sm:text-sm'}>
      {/* =========================================================================
          TOP BLOCK: ASSET NAME, MOVEMENT TYPE & IS ACTIVE
          ========================================================================= */}
      <div className={'bg-white p-4 rounded border border-gray-200 shadow-xs space-y-3.5'}>
        <div className={'flex items-center gap-2 pb-2 border-b border-gray-100'}>
          <div className={'w-1.5 h-4 bg-[#038b8d] rounded-full'} />
          <h3 className={'text-sm font-semibold text-gray-800 tracking-tight'}>
            Asset Movement
          </h3>
        </div>

        <div className={'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4'}>
          {/* 1. Asset Name (Asset No: Asset Name) */}
          <div>
            <label
              className={'block text-xs font-medium text-gray-700 mb-1'}
              htmlFor={'ASSET_BOOK_ID'}
            >
              Asset Name<span className={'text-rose-500 ml-0.5'}>*</span>
            </label>
            <SearchableSelect hidePlaceholderOption
              id={'ASSET_BOOK_ID'}
              name={'ASSET_BOOK_ID'}
              disabled={isReadOnly}
              readOnly={isReadOnly}
              value={values.ASSET_BOOK_ID || ''}
              placeholder={'--Select Asset (Asset No: Asset Name)--'}
              error={Boolean(errors.ASSET_BOOK_ID)}
              inputClassName={'h-8'}
              options={assetOptions}
              onChange={(nextValue) => {
                if (isReadOnly) return
                onChange({
                  target: { name: 'ASSET_BOOK_ID', type: 'text', value: nextValue || '' },
                })
              }}
            />
            <FieldError id={'ASSET_BOOK_ID-error'} message={errors.ASSET_BOOK_ID} />
          </div>

          {/* 2. Movement Type */}
          <div>
            <label
              className={'block text-xs font-medium text-gray-700 mb-1'}
              htmlFor={'MOVEMENT_TYPE'}
            >
              Movement Type<span className={'text-rose-500 ml-0.5'}>*</span>
            </label>
            <select
              id={'MOVEMENT_TYPE'}
              name={'MOVEMENT_TYPE'}
              disabled={isReadOnly}
              className={inputClass(errors.MOVEMENT_TYPE, isReadOnly)}
              value={values.MOVEMENT_TYPE || ''}
              aria-invalid={Boolean(errors.MOVEMENT_TYPE)}
              aria-describedby={errors.MOVEMENT_TYPE ? 'MOVEMENT_TYPE-error' : undefined}
              onChange={onChange}
            >
              <option value={''} hidden>--Select Movement Type--</option>
              {movementTypeOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <FieldError id={'MOVEMENT_TYPE-error'} message={errors.MOVEMENT_TYPE} />
          </div>

          {/* 3. is active ? */}
          <div>
            <span className={'block text-xs font-medium text-gray-700 mb-1'}>
              is active ?<span className={'text-rose-500 ml-0.5'}>*</span>
            </span>
            <div className={'flex items-center h-8'}>
              <label className={`erp-switch-field !h-8 !w-auto !text-xs gap-2 ${isReadOnly ? 'cursor-not-allowed opacity-70' : 'cursor-pointer'}`}>
                <input
                  id={'MOVEMENT_STATUS'}
                  className={'erp-switch-control'}
                  type={'checkbox'}
                  role={'switch'}
                  name={'STATUS'}
                  disabled={isReadOnly}
                  checked={String(values.STATUS ?? '1') === '1'}
                  onChange={onChange}
                />
                <span className={'text-xs font-medium text-gray-700 select-none'}>
                  {String(values.STATUS ?? '1') === '1' ? 'Active' : 'Inactive'}
                </span>
              </label>
            </div>
          </div>
        </div>
      </div>

      {/* =========================================================================
          SIDE-BY-SIDE BLOCKS: CURRENT ALLOCATION INFO & NEW ALLOCATION INFO
          ========================================================================= */}
      <div className={'grid grid-cols-1 lg:grid-cols-2 gap-4'}>
        {/* LEFT: Current Allocation Info. */}
        <div className={'bg-white p-4 rounded border border-gray-200 shadow-xs space-y-3'}>
          <div className={'flex items-center gap-2 pb-2 border-b border-gray-100'}>
            <div className={'w-1.5 h-4 bg-amber-500 rounded-full'} />
            <h3 className={'text-sm font-semibold text-gray-800 tracking-tight'}>
              Current Allocation Info.
            </h3>
          </div>

          <div className={'grid grid-cols-1 sm:grid-cols-2 gap-3.5'}>
            {/* Allocation Type */}
            <div>
              <label
                className={'block text-xs font-medium text-gray-700 mb-1'}
                htmlFor={'P_ALLOCATION_TYPE'}
              >
                Allocation Type
              </label>
              <select
                id={'P_ALLOCATION_TYPE'}
                name={'P_ALLOCATION_TYPE'}
                disabled
                className={inputClass(false, true)}
                value={values.P_ALLOCATION_TYPE || ''}
                onChange={onChange}
              >
                <option value={''}>--None--</option>
                {allocationTypeOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Dynamic Reference (Employee Name / Location Name / Department Name) */}
            <div>
              <label
                className={'block text-xs font-medium text-gray-700 mb-1'}
                htmlFor={'P_ALLOCATION_REF_ID'}
              >
                {currentRefConfig.label}
              </label>
              <SearchableSelect hidePlaceholderOption
                id={'P_ALLOCATION_REF_ID'}
                name={'P_ALLOCATION_REF_ID'}
                disabled
                readOnly
                value={values.P_ALLOCATION_REF_ID || ''}
                placeholder={'--None--'}
                inputClassName={'h-8'}
                options={currentRefConfig.options}
                onChange={() => {}}
              />
            </div>

            {/* Usages Status */}
            <div>
              <label
                className={'block text-xs font-medium text-gray-700 mb-1'}
                htmlFor={'P_USAGE_STATUS'}
              >
                Usages Status
              </label>
              <select
                id={'P_USAGE_STATUS'}
                name={'P_USAGE_STATUS'}
                disabled
                className={inputClass(false, true)}
                value={values.P_USAGE_STATUS || ''}
                onChange={onChange}
              >
                <option value={''}>--None--</option>
                {usageStatusOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Asset Condition */}
            <div>
              <label
                className={'block text-xs font-medium text-gray-700 mb-1'}
                htmlFor={'P_ASSET_CONDITION'}
              >
                Asset Condition
              </label>
              <select
                id={'P_ASSET_CONDITION'}
                name={'P_ASSET_CONDITION'}
                disabled
                className={inputClass(false, true)}
                value={values.P_ASSET_CONDITION || ''}
                onChange={onChange}
              >
                <option value={''}>--None--</option>
                {conditionOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Asset Status */}
            <div>
              <label
                className={'block text-xs font-medium text-gray-700 mb-1'}
                htmlFor={'P_ASSET_STATUS'}
              >
                Asset Status
              </label>
              <select
                id={'P_ASSET_STATUS'}
                name={'P_ASSET_STATUS'}
                disabled
                className={inputClass(false, true)}
                value={values.P_ASSET_STATUS || ''}
                onChange={onChange}
              >
                <option value={''}>--None--</option>
                {assetStatusOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Allocation Date */}
            <div>
              <label
                className={'block text-xs font-medium text-gray-700 mb-1'}
                htmlFor={'P_ALLOCATION_DATE'}
              >
                Allocation Date
              </label>
              <input
                id={'P_ALLOCATION_DATE'}
                name={'P_ALLOCATION_DATE'}
                type={'date'}
                readOnly
                disabled
                className={inputClass(false, true)}
                value={values.P_ALLOCATION_DATE || ''}
              />
            </div>
          </div>
        </div>

        {/* RIGHT: Dynamic New Allocation / Return / Transfer / Assign Info. */}
        <div className={'bg-white p-4 rounded border border-gray-200 shadow-xs space-y-3'}>
          <div className={'flex items-center gap-2 pb-2 border-b border-gray-100'}>
            <div className={'w-1.5 h-4 bg-[#038b8d] rounded-full'} />
            <h3 className={'text-sm font-semibold text-gray-800 tracking-tight'}>
              {newBlockLabels.title}
            </h3>
          </div>

          <div className={'grid grid-cols-1 sm:grid-cols-2 gap-3.5'}>
            {/* Dynamic Allocation / Return / Transfer / Assign Type */}
            <div>
              <label
                className={'block text-xs font-medium text-gray-700 mb-1'}
                htmlFor={'M_ALLOCATION_TYPE'}
              >
                {newBlockLabels.typeLabel}<span className={'text-rose-500 ml-0.5'}>*</span>
              </label>
              <select
                id={'M_ALLOCATION_TYPE'}
                name={'M_ALLOCATION_TYPE'}
                disabled={isReadOnly}
                className={inputClass(errors.M_ALLOCATION_TYPE, isReadOnly)}
                value={values.M_ALLOCATION_TYPE || 'Employee Based'}
                aria-invalid={Boolean(errors.M_ALLOCATION_TYPE)}
                aria-describedby={errors.M_ALLOCATION_TYPE ? 'M_ALLOCATION_TYPE-error' : undefined}
                onChange={onChange}
              >
                {allocationTypeOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <FieldError id={'M_ALLOCATION_TYPE-error'} message={errors.M_ALLOCATION_TYPE} />
            </div>

            {/* Dynamic Reference (Employee Name / Location Name / Department Name) */}
            <div>
              <label
                className={'block text-xs font-medium text-gray-700 mb-1'}
                htmlFor={'M_ALLOCATION_REF_ID'}
              >
                {newRefConfig.label}
              </label>
              <SearchableSelect hidePlaceholderOption
                id={'M_ALLOCATION_REF_ID'}
                name={'M_ALLOCATION_REF_ID'}
                disabled={isReadOnly}
                readOnly={isReadOnly}
                value={values.M_ALLOCATION_REF_ID || ''}
                placeholder={newRefConfig.placeholder}
                error={Boolean(errors.M_ALLOCATION_REF_ID)}
                inputClassName={'h-8'}
                options={newRefConfig.options}
                onChange={(nextValue) => {
                  if (isReadOnly) return
                  onChange({
                    target: { name: 'M_ALLOCATION_REF_ID', type: 'text', value: nextValue || '' },
                  })
                }}
              />
              <FieldError id={'M_ALLOCATION_REF_ID-error'} message={errors.M_ALLOCATION_REF_ID} />
            </div>

            {/* Usages Status */}
            <div>
              <label
                className={'block text-xs font-medium text-gray-700 mb-1'}
                htmlFor={'M_USAGE_STATUS'}
              >
                Usages Status
              </label>
              <select
                id={'M_USAGE_STATUS'}
                name={'M_USAGE_STATUS'}
                disabled={isReadOnly}
                className={inputClass(errors.M_USAGE_STATUS, isReadOnly)}
                value={values.M_USAGE_STATUS || 'In Use'}
                onChange={onChange}
              >
                {usageStatusOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <FieldError id={'M_USAGE_STATUS-error'} message={errors.M_USAGE_STATUS} />
            </div>

            {/* Asset Condition */}
            <div>
              <label
                className={'block text-xs font-medium text-gray-700 mb-1'}
                htmlFor={'M_ASSET_CONDITION'}
              >
                Asset Condition
              </label>
              <select
                id={'M_ASSET_CONDITION'}
                name={'M_ASSET_CONDITION'}
                disabled={isReadOnly}
                className={inputClass(errors.M_ASSET_CONDITION, isReadOnly)}
                value={values.M_ASSET_CONDITION || 'New'}
                onChange={onChange}
              >
                {conditionOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <FieldError id={'M_ASSET_CONDITION-error'} message={errors.M_ASSET_CONDITION} />
            </div>

            {/* Asset Status */}
            <div>
              <label
                className={'block text-xs font-medium text-gray-700 mb-1'}
                htmlFor={'M_ASSET_STATUS'}
              >
                Asset Status
              </label>
              <select
                id={'M_ASSET_STATUS'}
                name={'M_ASSET_STATUS'}
                disabled={isReadOnly}
                className={inputClass(errors.M_ASSET_STATUS, isReadOnly)}
                value={values.M_ASSET_STATUS || 'In Stock'}
                onChange={onChange}
              >
                {assetStatusOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <FieldError id={'M_ASSET_STATUS-error'} message={errors.M_ASSET_STATUS} />
            </div>

            {/* Dynamic Allocation / Return / Transfer / Assign Date */}
            <div>
              <label
                className={'block text-xs font-medium text-gray-700 mb-1'}
                htmlFor={'M_ALLOCATION_DATE'}
              >
                {newBlockLabels.dateLabel}<span className={'text-rose-500 ml-0.5'}>*</span>
              </label>
              <input
                id={'M_ALLOCATION_DATE'}
                name={'M_ALLOCATION_DATE'}
                type={'date'}
                readOnly={isReadOnly}
                disabled={isReadOnly}
                className={inputClass(errors.M_ALLOCATION_DATE, isReadOnly)}
                value={values.M_ALLOCATION_DATE || ''}
                aria-invalid={Boolean(errors.M_ALLOCATION_DATE)}
                aria-describedby={errors.M_ALLOCATION_DATE ? 'M_ALLOCATION_DATE-error' : undefined}
                onChange={onChange}
              />
              <FieldError id={'M_ALLOCATION_DATE-error'} message={errors.M_ALLOCATION_DATE} />
            </div>
          </div>
        </div>
      </div>

      {/* =========================================================================
          REMARKS & ACTION BUTTONS
          ========================================================================= */}
      <div className={'bg-white p-4 rounded border border-gray-200 shadow-xs space-y-3.5'}>
        <div>
          <label
            className={'block text-xs font-medium text-gray-700 mb-1'}
            htmlFor={'REMARKS'}
          >
            Remarks:
          </label>
          <textarea
            id={'REMARKS'}
            name={'REMARKS'}
            rows={2}
            readOnly={isReadOnly}
            disabled={isReadOnly}
            className={inputClass(errors.REMARKS, isReadOnly, '!h-auto py-1.5')}
            value={values.REMARKS || ''}
            placeholder={'Enter remarks'}
            onChange={onChange}
          />
          <FieldError id={'REMARKS-error'} message={errors.REMARKS} />
        </div>

        {!isReadOnly && (submitLabel || onApprove) && (
          <div className={'flex items-center gap-2 pt-1'}>
            {submitLabel && (
              <>
                <button
                  type={'reset'}
                  className={'secondary-button'}
                  disabled={submitting}
                >
                  Reset
                </button>
                <button
                  type={'submit'}
                  className={'primary-button'}
                  disabled={submitting}
                >
                  {submitting ? 'Saving...' : submitLabel}
                </button>
              </>
            )}
            {onApprove && (
              <button
                type={'button'}
                className={'inline-flex h-8 items-center justify-center rounded px-3 text-xs font-semibold text-white bg-[#038b8d] shadow-sm transition hover:brightness-95 cursor-pointer disabled:opacity-50'}
                disabled={submitting}
                onClick={onApprove}
              >
                Approve
              </button>
            )}
          </div>
        )}
      </div>

      {/* =========================================================================
          AUDIT LOG BLOCK (DISPLAYED ON EDIT)
          ========================================================================= */}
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
                <span className={'block text-[11px] font-medium text-gray-500 mb-0.5'}>
                  Created By (User):
                </span>
                <span className={'font-semibold text-gray-800 break-words'}>
                  {auditLog.CREATED_USER_NAME || auditLog.CREATED_USER_ID || '-'}
                </span>
              </div>
              <div className={'p-2.5 rounded border border-gray-100 bg-gray-50/70'}>
                <span className={'block text-[11px] font-medium text-gray-500 mb-0.5'}>
                  Created By (Employee):
                </span>
                <span className={'font-semibold text-gray-800 break-words'}>
                  {auditLog.CREATED_EMP_NAME || auditLog.CREATED_EMP_ID || '-'}
                </span>
              </div>
              <div className={'p-2.5 rounded border border-gray-100 bg-gray-50/70'}>
                <span className={'block text-[11px] font-medium text-gray-500 mb-0.5'}>
                  Created At:
                </span>
                <span className={'font-semibold text-gray-800'}>
                  {formatAuditDateTime(auditLog.CREATED_DATETIME)}
                </span>
              </div>
              <div className={'p-2.5 rounded border border-gray-100 bg-gray-50/70'}>
                <span className={'block text-[11px] font-medium text-gray-500 mb-0.5'}>
                  Created From:
                </span>
                <span className={'font-semibold text-gray-800 break-words'}>
                  {auditLog.CREATED_APP || '-'}
                </span>
              </div>
            </div>

            <div className={'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3'}>
              <div className={'p-2.5 rounded border border-gray-100 bg-gray-50/70'}>
                <span className={'block text-[11px] font-medium text-gray-500 mb-0.5'}>
                  Updated By (User):
                </span>
                <span className={'font-semibold text-gray-800 break-words'}>
                  {auditLog.UPDATED_USER_NAME || auditLog.UPDATED_USER_ID || '-'}
                </span>
              </div>
              <div className={'p-2.5 rounded border border-gray-100 bg-gray-50/70'}>
                <span className={'block text-[11px] font-medium text-gray-500 mb-0.5'}>
                  Updated By (Employee):
                </span>
                <span className={'font-semibold text-gray-800 break-words'}>
                  {auditLog.UPDATED_EMP_NAME || auditLog.UPDATED_EMP_ID || '-'}
                </span>
              </div>
              <div className={'p-2.5 rounded border border-gray-100 bg-gray-50/70'}>
                <span className={'block text-[11px] font-medium text-gray-500 mb-0.5'}>
                  Updated At:
                </span>
                <span className={'font-semibold text-gray-800'}>
                  {formatAuditDateTime(auditLog.UPDATED_DATETIME)}
                </span>
              </div>
              <div className={'p-2.5 rounded border border-gray-100 bg-gray-50/70'}>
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

export default AssetMovementForm
