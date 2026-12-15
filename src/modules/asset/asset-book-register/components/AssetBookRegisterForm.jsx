/**
 * @file Controlled Asset Book Register entry form.
 * Form layout:
 * - Persistent Top Block: Asset Basic Information (4-column grid).
 * - Tabbed Block: 9 Tabs (Asset Allocation, Purchase Information, Asset Item Specification,
 *   Warranty Information, Guarantee Information, Asset Accounting, Allocation History,
 *   Remarks History, Audit Log).
 * - Action buttons: Reset and Save / Update.
 */
import { useState, useEffect, useRef } from 'react'
import SearchableSelect from '../../../../components/shared/SearchableSelect'
import SearchableMultiSelect from '../../../../components/shared/SearchableMultiSelect'
import { normalizeWarGuarApplicable } from '../../../procure-to-pay/purchase-order/data/purchaseOrderApiMapper'

function formatDateDdMmYyyy(value) {
  if (!value) return '-'
  if (Array.isArray(value)) {
    const [year, month = 1, day = 1] = value
    return `${String(day).padStart(2, '0')}-${String(month).padStart(2, '0')}-${year}`
  }
  const str = String(value).trim()
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(str)
  if (isoMatch) {
    return `${isoMatch[3]}-${isoMatch[2]}-${isoMatch[1]}`
  }
  const parsed = new Date(str)
  if (Number.isNaN(parsed.getTime())) return str
  const day = String(parsed.getDate()).padStart(2, '0')
  const month = String(parsed.getMonth() + 1).padStart(2, '0')
  const year = parsed.getFullYear()
  return `${day}-${month}-${year}`
}

function calculateEndDate(startDateStr, months) {
  if (!startDateStr || !months || isNaN(months) || Number(months) <= 0) return ''
  const d = new Date(startDateStr)
  if (isNaN(d.getTime())) return ''
  d.setMonth(d.getMonth() + Number(months))
  d.setDate(d.getDate() - 1)
  return d.toISOString().split('T')[0]
}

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
    const normalized = typeof value === 'string' && value.includes(' ') && !value.includes('T')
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

function AssetBookRegisterForm({
  values,
  errors = {},
  references = {},
  auditLog = null,
  submitLabel = '',
  submitting = false,
  assetNoRef,
  onChange,
  onSpecChange,
}) {
  const {
    itemOptions = [],
    allocationTypeOptions = [],
    employeeOptions = [],
    locationOptions = [],
    storeOptions = [],
    departmentOptions = [],
    usageStatusOptions = [],
    conditionOptions = [],
    assetStatusOptions = [],
    supplierOptions = [],
    mrrOptions = [],
    warrantyProviderTypeOptions = [],
    guaranteeProviderTypeOptions = [],
    warrantyStatusOptions = [],
    warrantyTermsOptions = [],
    depreciationFrequencyOptions = [],
  } = references

  const resolvedGuaranteeProviderOptions =
    guaranteeProviderTypeOptions.length > 0
      ? guaranteeProviderTypeOptions
      : warrantyProviderTypeOptions

  const [activeTab, setActiveTab] = useState('specification')

  const isSetItem = Number(values.IS_SET_ITEM) === 1
  const itemSpecifications = Array.isArray(values.ITEM_SPECIFICATIONS)
    ? values.ITEM_SPECIFICATIONS
    : []
  const allocationHistory = Array.isArray(values.ALLOCATION_HISTORY)
    ? values.ALLOCATION_HISTORY
    : []
  const remarksHistory = Array.isArray(values.REMARKS_HISTORY)
    ? values.REMARKS_HISTORY
    : []

  const isWarrantyEnabled =
    String(values.WAR_COVERAGE ?? 'No').trim().toLowerCase() === 'yes' ||
    String(values.WAR_COVERAGE).trim() === '1'

  const isAllocationReadOnly =
    String(values.ASSET_APPROVAL_STATUS || '').trim().toLowerCase() === 'approved'
  const hasSavedPurchaseMrr = Boolean(String(values.SAVED_PURCHASE_MRR_ID || '').trim())
  const hasPurchaseMrr = Boolean(String(values.PURCHASE_MRR_ID || '').trim())

  const allocType = String(values.ALLOCATION_TYPE || '').trim().toLowerCase()
  const hasAllocType = Boolean(allocType)
  const isStoreAlloc = allocType.includes('store')
  const isLocationAlloc = allocType.includes('location')
  const isDepartmentAlloc = allocType.includes('department')

  const allocRefLabel = isStoreAlloc
    ? 'Store Name'
    : isLocationAlloc
      ? 'Location Name'
      : isDepartmentAlloc
        ? 'Department Name'
        : 'Employee Name'

  const allocRefPlaceholder = !hasAllocType
    ? '--Select Allocation Type First--'
    : isStoreAlloc
      ? '--Select Store--'
      : isLocationAlloc
        ? '--Select Location--'
        : isDepartmentAlloc
          ? '--Select Department--'
          : '--Select Employee--'

  const allocRefOptions = !hasAllocType
    ? []
    : isStoreAlloc
      ? storeOptions
      : isLocationAlloc
        ? locationOptions
        : isDepartmentAlloc
          ? departmentOptions
          : employeeOptions

  const isGuaranteeEnabled =
    String(values.GUAR_COVERAGE ?? 'No').trim().toLowerCase() === 'yes' ||
    String(values.GUAR_COVERAGE).trim() === '1'

  // Tab error detection (only count truthy error messages, not cleared undefined keys)
  const hasAllocationError = Boolean(
    errors.ALLOCATION_TYPE ||
      errors.ALLOCATION_REF_ID ||
      errors.USAGE_STATUS ||
      errors.ASSET_CONDITION ||
      errors.ASSET_STATUS ||
      errors.ALLOCATION_DATE,
  )
  const hasPurchaseError = Boolean(
    errors.MR_NO ||
      errors.PURCHASE_ORDER_NO ||
      errors.SUPPLIER_ID ||
      errors.RECEIVED_DATE,
  )
  const hasSpecError = Object.keys(errors).some((k) => k.startsWith('ITEM_SPEC_') && Boolean(errors[k]))
  const hasWarrantyError = Object.keys(errors).some((k) => k.startsWith('WAR_') && Boolean(errors[k]))
  const hasGuaranteeError = Object.keys(errors).some((k) => k.startsWith('GUAR_') && Boolean(errors[k]))
  const hasAccountingError = Boolean(
    errors.ASSET_VALUE ||
      errors.SALVAGE_VALUE ||
      errors.DEPRICIATION_VALUE ||
      errors.DEPRICIATION_FREQUENCY ||
      errors.USEFUL_LIFE ||
      errors.DEPRICIATION_START_DATE ||
      errors.DEPRICIATION_END_DATE,
  )

  // Auto-switch to first error tab ONLY when new validation errors are introduced (e.g. on submit)
  const prevActiveErrorCountRef = useRef(0)
  useEffect(() => {
    const activeErrorCount = Object.values(errors).filter(Boolean).length
    const prevCount = prevActiveErrorCountRef.current
    prevActiveErrorCountRef.current = activeErrorCount

    if (activeErrorCount === 0 || activeErrorCount <= prevCount) return

    if (
      (activeTab === 'allocation' && hasAllocationError) ||
      (activeTab === 'purchase' && hasPurchaseError) ||
      (activeTab === 'specification' && hasSpecError) ||
      (activeTab === 'warranty' && hasWarrantyError) ||
      (activeTab === 'guarantee' && hasGuaranteeError) ||
      (activeTab === 'accounting' && hasAccountingError)
    ) {
      return
    }

    if (hasSpecError) setActiveTab('specification')
    else if (hasPurchaseError) setActiveTab('purchase')
    else if (hasAllocationError) setActiveTab('allocation')
    else if (hasWarrantyError) setActiveTab('warranty')
    else if (hasGuaranteeError) setActiveTab('guarantee')
    else if (hasAccountingError) setActiveTab('accounting')
  }, [errors])

  // 9 Tabs definition
  const tabs = [
    {
      id: 'specification',
      label: 'Asset Item Specification',
      count: itemSpecifications.length,
      hasError: hasSpecError,
    },
    { id: 'purchase', label: 'Purchase Information', hasError: hasPurchaseError },
    { id: 'allocation', label: 'Asset Allocation', hasError: hasAllocationError },
    { id: 'warranty', label: 'Warranty Information', hasError: hasWarrantyError },
    { id: 'guarantee', label: 'Guarantee Information', hasError: hasGuaranteeError },
    { id: 'accounting', label: 'Asset Accounting', hasError: hasAccountingError },
    {
      id: 'allocation_history',
      label: 'Allocation History',
      count: allocationHistory.length,
    },
    {
      id: 'remarks_history',
      label: 'Remarks History',
      count: remarksHistory.length,
    },
    { id: 'audit_log', label: 'Audit Log' },
  ]

  const handleAssetValueChange = (e) => {
    const assetVal = e.target.value
    onChange(e)
    const numAsset = parseFloat(assetVal) || 0
    const numSalvage = parseFloat(values.SALVAGE_VALUE) || 0
    const numAccum = parseFloat(values.ACCUMULATED_DEPRICIATION) || 0
    const depVal = Math.max(0, numAsset - numSalvage).toFixed(2)
    const bookVal = Math.max(0, numAsset - numAccum).toFixed(2)
    onChange({ target: { name: 'DEPRICIATION_VALUE', type: 'text', value: depVal } })
    onChange({ target: { name: 'ASSET_BOOK_VALUE', type: 'text', value: bookVal } })
  }

  const handleSalvageValueChange = (e) => {
    const salvageVal = e.target.value
    onChange(e)
    const numAsset = parseFloat(values.ASSET_VALUE) || 0
    const numSalvage = parseFloat(salvageVal) || 0
    const depVal = Math.max(0, numAsset - numSalvage).toFixed(2)
    onChange({ target: { name: 'DEPRICIATION_VALUE', type: 'text', value: depVal } })
  }

  const handleDepriLifeChange = (e) => {
    const lifeMonths = e.target.value
    onChange(e)
    if (values.DEPRICIATION_START_DATE && lifeMonths) {
      const calc = calculateEndDate(values.DEPRICIATION_START_DATE, lifeMonths)
      if (calc) {
        onChange({ target: { name: 'DEPRICIATION_END_DATE', type: 'text', value: calc } })
      }
    }
  }

  const handleDepriStartDateChange = (e) => {
    const startDate = e.target.value
    onChange(e)
    if (startDate && values.USEFUL_LIFE) {
      const calc = calculateEndDate(startDate, values.USEFUL_LIFE)
      if (calc) {
        onChange({ target: { name: 'DEPRICIATION_END_DATE', type: 'text', value: calc } })
      }
    }
  }

  return (
    <div className={'space-y-4 text-xs sm:text-sm'}>
      {/* =========================================================================
          PERSISTENT TOP BLOCK: ASSET BASIC INFORMATION (4 COLUMN LAYOUT)
          ========================================================================= */}
      <div className={'bg-white p-4 rounded border border-gray-200 shadow-xs space-y-3.5'}>
        <div className={'flex items-center gap-2 pb-2 border-b border-gray-100'}>
          <div className={'w-1.5 h-4 bg-[#038b8d] rounded-full'} />
          <h3 className={'text-sm font-semibold text-gray-800 tracking-tight'}>
            Asset Basic Information
          </h3>
        </div>

        <div className={'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4'}>
          {/* 1. Asset No */}
          <div>
            <label
              className={'block text-xs font-medium text-gray-700 mb-1'}
              htmlFor={'ASSET_NO'}
            >
              Asset No<span className={'text-rose-500 ml-0.5'}>*</span>
            </label>
            <input
              ref={assetNoRef}
              id={'ASSET_NO'}
              name={'ASSET_NO'}
              type={'text'}
              className={inputClass(errors.ASSET_NO)}
              value={values.ASSET_NO || ''}
              placeholder={'Enter Asset No'}
              maxLength={50}
              aria-invalid={Boolean(errors.ASSET_NO)}
              aria-describedby={errors.ASSET_NO ? 'ASSET_NO-error' : undefined}
              onChange={onChange}
            />
            <FieldError id={'ASSET_NO-error'} message={errors.ASSET_NO} />
          </div>

          {/* 2. Asset Item (Drop Down) */}
          <div>
            <label
              className={'block text-xs font-medium text-gray-700 mb-1'}
              htmlFor={'ASSET_ITEM_ID'}
            >
              Asset Item<span className={'text-rose-500 ml-0.5'}>*</span>
            </label>
            <SearchableSelect hidePlaceholderOption
              id={'ASSET_ITEM_ID'}
              name={'ASSET_ITEM_ID'}
              value={values.ASSET_ITEM_ID || ''}
              placeholder={'--Select Asset Item--'}
              error={Boolean(errors.ASSET_ITEM_ID)}
              inputClassName={'h-8'}
              options={itemOptions}
              onChange={(nextValue) =>
                onChange({
                  target: { name: 'ASSET_ITEM_ID', type: 'text', value: nextValue || '' },
                })
              }
            />
            <FieldError id={'ASSET_ITEM_ID-error'} message={errors.ASSET_ITEM_ID} />
          </div>

          {/* 3. Asset Owner (Read-only, derived from selected Asset Item) */}
          <div>
            <label
              className={'block text-xs font-medium text-gray-700 mb-1'}
              htmlFor={'ASSET_OWNER_ID'}
            >
              Asset Owner
            </label>
            <input
              id={'ASSET_OWNER_ID'}
              name={'ASSET_OWNER_NAME'}
              type={'text'}
              readOnly
              tabIndex={-1}
              className={inputClass(errors.ASSET_OWNER_ID, true)}
              value={values.ASSET_OWNER_NAME || ''}
              placeholder={'Auto-filled from Asset Item'}
              aria-invalid={Boolean(errors.ASSET_OWNER_ID)}
              aria-describedby={errors.ASSET_OWNER_ID ? 'ASSET_OWNER_ID-error' : undefined}
            />
            <FieldError id={'ASSET_OWNER_ID-error'} message={errors.ASSET_OWNER_ID} />
          </div>

          {/* 4. Is Set Item ? (Always read-only, derived only from selected Asset Item) */}
          <div>
            <span className={'block text-xs font-medium text-gray-700 mb-1'}>
              Is Set Item ?
            </span>
            <div className={'flex items-center h-8'}>
              <label
                className={
                  'erp-switch-field !h-8 !w-auto !text-xs gap-2 flex items-center cursor-not-allowed opacity-80 select-none'
                }
                title={'Read-only: determined automatically by selected Asset Item'}
              >
                <input
                  id={'IS_SET_ITEM'}
                  className={'erp-switch-control cursor-not-allowed pointer-events-none'}
                  type={'checkbox'}
                  role={'switch'}
                  name={'IS_SET_ITEM'}
                  checked={Number(values.IS_SET_ITEM) === 1}
                  disabled
                  readOnly
                  tabIndex={-1}
                  aria-readonly={'true'}
                />
                <span className={'text-xs font-medium text-gray-700 select-none'}>
                  {Number(values.IS_SET_ITEM) === 1 ? 'Yes' : 'No'}
                </span>
              </label>
            </div>
          </div>

          {/* 5. is active ? */}
          <div>
            <span className={'block text-xs font-medium text-gray-700 mb-1'}>
              is active ?<span className={'text-rose-500 ml-0.5'}>*</span>
            </span>
            <div className={'flex items-center h-8'}>
              <label className={'erp-switch-field cursor-pointer !h-8 !w-auto !text-xs gap-2'}>
                <input
                  id={'BOOK_STATUS'}
                  className={'erp-switch-control'}
                  type={'checkbox'}
                  role={'switch'}
                  name={'STATUS'}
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
          TABBED BLOCK: 9 TABS UNDER ASSET BASIC INFORMATION
          ========================================================================= */}
      <div className={'bg-white rounded border border-gray-200 shadow-xs overflow-hidden'}>
        {/* Tab Headers */}
        <div className={'border-b border-gray-200 bg-gray-50/80 px-4 pt-2.5 flex flex-wrap gap-1'}>
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id
            return (
              <button
                key={tab.id}
                type={'button'}
                onClick={() => setActiveTab(tab.id)}
                className={[
                  'inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-t border-b-2 -mb-[1px] transition-colors cursor-pointer select-none',
                  isActive
                    ? 'bg-[var(--color-brand-primary)] text-white border-[var(--color-brand-primary)] shadow-xs'
                    : 'text-gray-600 hover:text-gray-900 border-transparent hover:bg-gray-100/70',
                ].join(' ')}
              >
                {tab.label}
                {tab.count !== undefined && tab.count > 0 && (
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : 'bg-gray-200 text-gray-600'
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
                {tab.hasError && (
                  <span
                    className={'w-1.5 h-1.5 rounded-full bg-rose-500'}
                    title={'This tab contains validation errors'}
                  />
                )}
              </button>
            )
          })}
        </div>

        {/* Tab Body */}
        <div className={'p-4'}>
          {/* =====================================================================
              TAB 1: ASSET ALLOCATION
              ===================================================================== */}
          {activeTab === 'allocation' && (
            <div className={'space-y-3.5'}>
              <div className={'flex items-center gap-2 pb-2 border-b border-gray-100'}>
                <div className={'w-1.5 h-4 bg-[#038b8d] rounded-full'} />
                <h3 className={'text-sm font-semibold text-gray-800 tracking-tight'}>
                  Asset Allocation
                </h3>
              </div>

              <div className={'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4'}>
                {/* 1. Allocation Type (Dropdown Hard Coded) */}
                <div>
                  <label
                    className={'block text-xs font-medium text-gray-700 mb-1'}
                    htmlFor={'ALLOCATION_TYPE'}
                  >
                    Allocation Type
                  </label>
                  <select
                    id={'ALLOCATION_TYPE'}
                    name={'ALLOCATION_TYPE'}
                    disabled={isAllocationReadOnly}
                    className={inputClass(errors.ALLOCATION_TYPE, isAllocationReadOnly)}
                    value={values.ALLOCATION_TYPE || ''}
                    onChange={onChange}
                  >
                    <option value={''} hidden>--Select Allocation Type--</option>
                    {allocationTypeOptions.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                  <FieldError id={'ALLOCATION_TYPE-error'} message={errors.ALLOCATION_TYPE} />
                </div>

                {/* 2. Allocation Reference (Employee Name / Location Name / Department Name / Store Name) */}
                <div>
                  <label
                    className={'block text-xs font-medium text-gray-700 mb-1'}
                    htmlFor={'ALLOCATION_REF_ID'}
                  >
                    {allocRefLabel}
                  </label>
                  <SearchableSelect hidePlaceholderOption
                    id={'ALLOCATION_REF_ID'}
                    name={'ALLOCATION_REF_ID'}
                    disabled={isAllocationReadOnly || !hasAllocType}
                    readOnly={isAllocationReadOnly}
                    value={values.ALLOCATION_REF_ID || ''}
                    placeholder={allocRefPlaceholder}
                    error={Boolean(errors.ALLOCATION_REF_ID)}
                    inputClassName={'h-8'}
                    options={allocRefOptions}
                    onChange={(nextValue) =>
                      onChange({
                        target: { name: 'ALLOCATION_REF_ID', type: 'text', value: nextValue || '' },
                      })
                    }
                  />
                  <FieldError id={'ALLOCATION_REF_ID-error'} message={errors.ALLOCATION_REF_ID} />
                </div>

                {/* 3. Usages Status (Dropdown Hard Coded) */}
                <div>
                  <label
                    className={'block text-xs font-medium text-gray-700 mb-1'}
                    htmlFor={'USAGE_STATUS'}
                  >
                    Usages Status
                  </label>
                  <select
                    id={'USAGE_STATUS'}
                    name={'USAGE_STATUS'}
                    disabled={isAllocationReadOnly}
                    className={inputClass(errors.USAGE_STATUS, isAllocationReadOnly)}
                    value={values.USAGE_STATUS || ''}
                    onChange={onChange}
                  >
                    <option value={''} hidden>--Select Usages Status--</option>
                    {usageStatusOptions.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                  <FieldError id={'USAGE_STATUS-error'} message={errors.USAGE_STATUS} />
                </div>

                {/* 4. Asset Condition (Dropdown Hard Coded) */}
                <div>
                  <label
                    className={'block text-xs font-medium text-gray-700 mb-1'}
                    htmlFor={'ASSET_CONDITION'}
                  >
                    Asset Condition
                  </label>
                  <select
                    id={'ASSET_CONDITION'}
                    name={'ASSET_CONDITION'}
                    disabled={isAllocationReadOnly}
                    className={inputClass(errors.ASSET_CONDITION, isAllocationReadOnly)}
                    value={values.ASSET_CONDITION || ''}
                    onChange={onChange}
                  >
                    <option value={''} hidden>--Select Asset Condition--</option>
                    {conditionOptions.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                  <FieldError id={'ASSET_CONDITION-error'} message={errors.ASSET_CONDITION} />
                </div>

                {/* 5. Asset Status (Dropdown Hard Coded) */}
                <div>
                  <label
                    className={'block text-xs font-medium text-gray-700 mb-1'}
                    htmlFor={'ASSET_STATUS'}
                  >
                    Asset Status
                  </label>
                  <select
                    id={'ASSET_STATUS'}
                    name={'ASSET_STATUS'}
                    disabled={isAllocationReadOnly}
                    className={inputClass(errors.ASSET_STATUS, isAllocationReadOnly)}
                    value={values.ASSET_STATUS || ''}
                    onChange={onChange}
                  >
                    <option value={''} hidden>--Select Asset Status--</option>
                    {assetStatusOptions.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                  <FieldError id={'ASSET_STATUS-error'} message={errors.ASSET_STATUS} />
                </div>

                {/* 6. Allocation Date */}
                <div>
                  <label
                    className={'block text-xs font-medium text-gray-700 mb-1'}
                    htmlFor={'ALLOCATION_DATE'}
                  >
                    Allocation Date
                  </label>
                  <input
                    id={'ALLOCATION_DATE'}
                    name={'ALLOCATION_DATE'}
                    type={'date'}
                    readOnly={isAllocationReadOnly}
                    disabled={isAllocationReadOnly}
                    className={inputClass(errors.ALLOCATION_DATE, isAllocationReadOnly)}
                    value={values.ALLOCATION_DATE || ''}
                    onChange={onChange}
                  />
                  <FieldError id={'ALLOCATION_DATE-error'} message={errors.ALLOCATION_DATE} />
                </div>
              </div>
            </div>
          )}

          {/* =====================================================================
              TAB 2: PURCHASE INFORMATION
              ===================================================================== */}
          {activeTab === 'purchase' && (
            <div className={'space-y-3.5'}>
              <div className={'flex items-center gap-2 pb-2 border-b border-gray-100'}>
                <div className={'w-1.5 h-4 bg-[#038b8d] rounded-full'} />
                <h3 className={'text-sm font-semibold text-gray-800 tracking-tight'}>
                  Purchase Information
                </h3>
              </div>

              <div className={'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4'}>
                {/* 1. MRR No (Always visible; readonly when purchase_mrr_id exists on record) */}
                <div data-column={'PURCHASE_MRR_ID'}>
                  <label
                    className={'block text-xs font-medium text-gray-700 mb-1'}
                    htmlFor={'MR_NO'}
                  >
                    MRR No
                  </label>
                  {hasSavedPurchaseMrr ? (
                    <input
                      id={'MR_NO'}
                      name={'MR_NO'}
                      type={'text'}
                      readOnly
                      tabIndex={-1}
                      className={inputClass(errors.MR_NO, true)}
                      value={
                        values.MR_NO ||
                        mrrOptions.find((o) => String(o.value) === String(values.PURCHASE_MRR_ID))?.label ||
                        `MRR #${values.PURCHASE_MRR_ID}`
                      }
                    />
                  ) : (
                    <SearchableSelect
                      id={'MR_NO'}
                      name={'PURCHASE_MRR_ID'}
                      value={values.PURCHASE_MRR_ID || ''}
                      options={mrrOptions}
                      placeholder={'--Select MRR No--'}
                      error={Boolean(errors.PURCHASE_MRR_ID || errors.MR_NO)}
                      fallbackDisplay={values.MR_NO || ''}
                      onChange={(val) =>
                        onChange({
                          target: {
                            name: 'PURCHASE_MRR_ID',
                            type: 'select-one',
                            value: val || '',
                          },
                        })
                      }
                      inputClassName={'h-8'}
                    />
                  )}
                  <FieldError id={'MR_NO-error'} message={errors.PURCHASE_MRR_ID || errors.MR_NO} />
                </div>

                {/* 2. Purchase Order No */}
                <div data-column={'PURCHASE_ORDER_NO'}>
                  <label
                    className={'block text-xs font-medium text-gray-700 mb-1'}
                    htmlFor={'PURCHASE_ORDER_NO'}
                  >
                    Purchase Order No
                  </label>
                  <input
                    id={'PURCHASE_ORDER_NO'}
                    name={'PURCHASE_ORDER_NO'}
                    type={'text'}
                    readOnly={hasPurchaseMrr}
                    tabIndex={hasPurchaseMrr ? -1 : undefined}
                    className={inputClass(errors.PURCHASE_ORDER_NO, hasPurchaseMrr)}
                    value={values.PURCHASE_ORDER_NO || ''}
                    placeholder={hasPurchaseMrr ? '-' : 'Enter Purchase Order No'}
                    maxLength={50}
                    aria-invalid={Boolean(errors.PURCHASE_ORDER_NO)}
                    aria-describedby={errors.PURCHASE_ORDER_NO ? 'PURCHASE_ORDER_NO-error' : undefined}
                    onChange={hasPurchaseMrr ? undefined : onChange}
                  />
                  <FieldError id={'PURCHASE_ORDER_NO-error'} message={errors.PURCHASE_ORDER_NO} />
                </div>

                {/* 3. Supplier */}
                <div data-column={'SUPPLIER_ID'}>
                  <label
                    className={'block text-xs font-medium text-gray-700 mb-1'}
                    htmlFor={'SUPPLIER_ID'}
                  >
                    Supplier
                  </label>
                  {hasPurchaseMrr ? (
                    <input
                      id={'SUPPLIER_ID'}
                      type={'text'}
                      readOnly
                      tabIndex={-1}
                      className={inputClass(errors.SUPPLIER_ID, true)}
                      value={
                        values.SUPPLIER_NAME ||
                        supplierOptions.find((o) => String(o.value) === String(values.SUPPLIER_ID))?.label ||
                        ''
                      }
                      placeholder={'-'}
                    />
                  ) : (
                    <select
                      id={'SUPPLIER_ID'}
                      name={'SUPPLIER_ID'}
                      className={inputClass(errors.SUPPLIER_ID)}
                      value={values.SUPPLIER_ID || ''}
                      aria-invalid={Boolean(errors.SUPPLIER_ID)}
                      aria-describedby={errors.SUPPLIER_ID ? 'SUPPLIER_ID-error' : undefined}
                      onChange={onChange}
                    >
                      <option value={''} hidden>--Select Supplier--</option>
                      {supplierOptions.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  )}
                  <FieldError id={'SUPPLIER_ID-error'} message={errors.SUPPLIER_ID} />
                </div>

                {/* 4. Asset Received Date */}
                <div data-column={'RECEIVED_DATE'}>
                  <label
                    className={'block text-xs font-medium text-gray-700 mb-1'}
                    htmlFor={'RECEIVED_DATE'}
                  >
                    Asset Received Date
                  </label>
                  <input
                    id={'RECEIVED_DATE'}
                    name={'RECEIVED_DATE'}
                    type={'date'}
                    readOnly={hasPurchaseMrr}
                    tabIndex={hasPurchaseMrr ? -1 : undefined}
                    className={`${inputClass(errors.RECEIVED_DATE, hasPurchaseMrr)}${hasPurchaseMrr ? ' pointer-events-none' : ''}`}
                    value={values.RECEIVED_DATE || ''}
                    aria-invalid={Boolean(errors.RECEIVED_DATE)}
                    aria-describedby={errors.RECEIVED_DATE ? 'RECEIVED_DATE-error' : undefined}
                    onChange={hasPurchaseMrr ? undefined : onChange}
                  />
                  <FieldError id={'RECEIVED_DATE-error'} message={errors.RECEIVED_DATE} />
                </div>
              </div>
            </div>
          )}

          {/* =====================================================================
              TAB 3: ASSET ITEM SPECIFICATION
              ===================================================================== */}
          {activeTab === 'specification' && (
            <div className={'space-y-3.5'}>
              <div className={'flex items-center gap-2 pb-2 border-b border-gray-100'}>
                <div className={'w-1.5 h-4 bg-[#038b8d] rounded-full'} />
                <h3 className={'text-sm font-semibold text-gray-800 tracking-tight'}>
                  Asset Item Specification
                </h3>
              </div>

              {!values.ASSET_ITEM_ID ? (
                <div className={'p-6 text-center text-gray-500 bg-gray-50/60 rounded border border-gray-100'}>
                  <p className={'text-xs font-medium'}>
                    Please select an Asset Item under Asset Basic Information to view specifications.
                  </p>
                </div>
              ) : (
                <div className={'overflow-x-auto rounded border border-gray-200'}>
                  <table className={'w-full border-collapse text-xs'}>
                    <thead>
                      <tr className={'bg-gray-600 text-white'}>
                        <th className={'w-12 px-2.5 py-2 text-center font-semibold border-r border-gray-500'}>
                          #
                        </th>
                        <th className={'px-3 py-2 text-left font-semibold border-r border-gray-500'}>
                          Item Name
                        </th>
                        <th className={'px-3 py-2 text-left font-semibold border-r border-gray-500'}>
                          Item Specifications
                        </th>
                        <th className={'px-3 py-2 text-left font-semibold border-r border-gray-500 min-w-[140px]'}>
                          Specifications Value
                        </th>
                        <th className={'w-36 px-3 py-2 text-center font-semibold border-r border-gray-500'}>
                          Facility Applicable
                        </th>
                        <th className={'min-w-[200px] px-3 py-2 text-left font-semibold border-r border-gray-500'}>
                          {(() => {
                            const hasW = itemSpecifications.some(
                              (r) =>
                                normalizeWarGuarApplicable(r?.IS_WAR_GUAR_APPLICABLE) === 'Warranty',
                            )
                            const hasG = itemSpecifications.some(
                              (r) =>
                                normalizeWarGuarApplicable(r?.IS_WAR_GUAR_APPLICABLE) === 'Guarantee',
                            )
                            if (hasW && !hasG) return 'Warranty Details'
                            if (hasG && !hasW) return 'Guarantee Details'
                            return 'Warranty / Guarantee Details'
                          })()}
                        </th>
                        <th className={'w-28 px-3 py-2 text-center font-semibold border-r border-gray-500'}>
                          No. of Days
                        </th>
                        <th className={'w-28 px-3 py-2 text-left font-semibold'}>
                          Required
                        </th>
                      </tr>
                    </thead>
                    <tbody className={'divide-y divide-gray-200'}>
                      {itemSpecifications.length === 0 ? (
                        <tr>
                          <td
                            colSpan={8}
                            className={'px-3 py-4 text-center text-gray-500 bg-gray-50/60'}
                          >
                            No specifications mapped for the selected Asset Item.
                          </td>
                        </tr>
                      ) : (
                        itemSpecifications.map((row, index) => {
                          const isRequired = String(row.IS_REQUIRED ?? '1') === '1'
                          const errorKey = `ITEM_SPEC_${index}`
                          const rowError = errors[errorKey]
                          const daysErrorKey = `ITEM_SPEC_DAYS_${index}`
                          const daysError = errors[daysErrorKey]
                          const warGuarType = normalizeWarGuarApplicable(row.IS_WAR_GUAR_APPLICABLE)
                          const isWarGuarApplicable =
                            warGuarType === 'Warranty' || warGuarType === 'Guarantee'
                          const warGuarDetailsLabel =
                            warGuarType === 'Warranty'
                              ? 'Warranty Details'
                              : warGuarType === 'Guarantee'
                                ? 'Guarantee Details'
                                : 'Warranty / Guarantee Details'
                          return (
                            <tr
                              key={row.key || `${row.ITEM_NAME}-${row.SPEC_NAME}-${index}`}
                              className={'bg-white hover:bg-gray-50/70'}
                            >
                              <td className={'px-2.5 py-2 text-center font-medium text-gray-700 border-r border-gray-200 align-top pt-3'}>
                                {index + 1}
                              </td>
                              <td className={'px-2.5 py-1.5 border-r border-gray-200 align-top'}>
                                <input
                                  type={'text'}
                                  readOnly
                                  tabIndex={-1}
                                  className={inputClass(false, true)}
                                  value={row.ITEM_NAME || ''}
                                />
                              </td>
                              <td className={'px-2.5 py-1.5 border-r border-gray-200 align-top'}>
                                <input
                                  type={'text'}
                                  readOnly
                                  tabIndex={-1}
                                  className={inputClass(false, true)}
                                  value={row.SPEC_NAME || ''}
                                />
                              </td>
                              <td className={'px-2.5 py-1.5 border-r border-gray-200 align-top'}>
                                <input
                                  id={errorKey}
                                  type={'text'}
                                  className={inputClass(rowError)}
                                  value={row.SPEC_VALUE || ''}
                                  placeholder={isRequired ? 'Enter value *' : 'Optional'}
                                  maxLength={150}
                                  aria-invalid={Boolean(rowError)}
                                  aria-describedby={rowError ? `${errorKey}-error` : undefined}
                                  onChange={(e) => onSpecChange?.(index, 'SPEC_VALUE', e.target.value)}
                                />
                                <FieldError id={`${errorKey}-error`} message={rowError} />
                              </td>
                              <td className={'px-2.5 py-1.5 border-r border-gray-200 align-top'}>
                                <select
                                  id={`ITEM_SPEC_WAR_GUAR_APPLICABLE_${index}`}
                                  name={`SPEC_WAR_GUAR_APPLICABLE_${index}`}
                                  value={warGuarType}
                                  onChange={(e) =>
                                    onSpecChange?.(index, 'IS_WAR_GUAR_APPLICABLE', e.target.value)
                                  }
                                  className={inputClass(false)}
                                >
                                  <option value={'None'}>None</option>
                                  <option value={'Warranty'}>Warranty</option>
                                  <option value={'Guarantee'}>Guarantee</option>
                                </select>
                              </td>
                              <td className={'px-2.5 py-1.5 border-r border-gray-200 align-top'}>
                                <textarea
                                  id={`ITEM_SPEC_WAR_GUAR_DETAILS_${index}`}
                                  name={`SPEC_WAR_GUAR_DETAILS_${index}`}
                                  aria-label={warGuarDetailsLabel}
                                  rows={2}
                                  readOnly={!isWarGuarApplicable}
                                  value={row.WAR_GUAR_DETAILS ?? ''}
                                  onChange={(e) =>
                                    onSpecChange?.(index, 'WAR_GUAR_DETAILS', e.target.value)
                                  }
                                  placeholder={
                                    isWarGuarApplicable ? `Enter ${warGuarDetailsLabel}` : '-'
                                  }
                                  className={[
                                    'w-full px-2 py-1 border rounded text-xs text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-teal-500 focus:border-teal-500 transition-colors resize-y',
                                    !isWarGuarApplicable
                                      ? 'bg-gray-100 text-gray-700 cursor-not-allowed border-gray-300'
                                      : 'bg-white border-gray-300',
                                  ].join(' ')}
                                />
                              </td>
                              <td className={'px-2.5 py-1.5 border-r border-gray-200 align-top'}>
                                <input
                                  id={daysErrorKey}
                                  name={`SPEC_WAR_GUAR_NO_OF_DAYS_${index}`}
                                  type={'number'}
                                  min={0}
                                  step={1}
                                  readOnly={!isWarGuarApplicable}
                                  value={row.WAR_GUAR_NO_OF_DAYS ?? ''}
                                  onChange={(e) =>
                                    onSpecChange?.(index, 'WAR_GUAR_NO_OF_DAYS', e.target.value)
                                  }
                                  placeholder={isWarGuarApplicable ? 'Days' : '-'}
                                  aria-invalid={Boolean(daysError)}
                                  aria-describedby={daysError ? `${daysErrorKey}-error` : undefined}
                                  className={`${inputClass(daysError, !isWarGuarApplicable)} text-center`}
                                />
                                <FieldError id={`${daysErrorKey}-error`} message={daysError} />
                              </td>
                              <td className={'px-3 py-1.5 align-top'}>
                                <div className={'flex items-center h-8'}>
                                  <label className={'erp-switch-field cursor-pointer !h-8 !w-auto !text-xs gap-2'}>
                                    <input
                                      id={`ITEM_SPEC_REQUIRED_${index}`}
                                      className={'erp-switch-control'}
                                      type={'checkbox'}
                                      role={'switch'}
                                      checked={isRequired}
                                      onChange={(e) =>
                                        onSpecChange?.(index, 'IS_REQUIRED', e.target.checked ? '1' : '0')
                                      }
                                    />
                                    <span className={'text-xs font-medium text-gray-700 select-none'}>
                                      {isRequired ? 'Yes' : 'No'}
                                    </span>
                                  </label>
                                </div>
                              </td>
                            </tr>
                          )
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* =====================================================================
              TAB 4: WARRANTY INFORMATION
              ===================================================================== */}
          {activeTab === 'warranty' && (
            <div className={'space-y-3.5'}>
              <div className={'flex items-center gap-2 pb-2 border-b border-gray-100'}>
                <div className={'w-1.5 h-4 bg-[#038b8d] rounded-full'} />
                <h3 className={'text-sm font-semibold text-gray-800 tracking-tight'}>
                  Warranty Information
                </h3>
              </div>

              {/* 5-Column Grid Layout */}
              <div className={'grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4'}>
                {/* 1. Warranty Coverage */}
                <div>
                  <span className={'block text-xs font-medium text-gray-700 mb-1'}>
                    Warranty Coverage
                  </span>
                  <div className={'flex items-center h-8'}>
                    <label className={'erp-switch-field cursor-pointer !h-8 !w-auto !text-xs gap-2'}>
                      <input
                        id={'WAR_COVERAGE'}
                        className={'erp-switch-control'}
                        type={'checkbox'}
                        role={'switch'}
                        name={'WAR_COVERAGE'}
                        checked={isWarrantyEnabled}
                        onChange={(e) =>
                          onChange({
                            target: {
                              name: 'WAR_COVERAGE',
                              type: 'text',
                              value: e.target.checked ? 'Yes' : 'No',
                            },
                          })
                        }
                      />
                      <span className={'text-xs font-medium text-gray-700 select-none'}>
                        {isWarrantyEnabled ? 'Yes' : 'No'}
                      </span>
                    </label>
                  </div>
                  <FieldError id={'WAR_COVERAGE-error'} message={errors.WAR_COVERAGE} />
                </div>

                {/* 2. Warranty Provider Type */}
                <div>
                  <label
                    className={'block text-xs font-medium text-gray-700 mb-1'}
                    htmlFor={'WAR_PROVIDER_TYPE'}
                  >
                    Warranty Provider Type
                  </label>
                  <select
                    id={'WAR_PROVIDER_TYPE'}
                    name={'WAR_PROVIDER_TYPE'}
                    disabled={!isWarrantyEnabled}
                    className={inputClass(errors.WAR_PROVIDER_TYPE, !isWarrantyEnabled)}
                    value={values.WAR_PROVIDER_TYPE || ''}
                    onChange={onChange}
                  >
                    <option value={''} hidden>--Select Provider Type--</option>
                    {warrantyProviderTypeOptions.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                  <FieldError id={'WAR_PROVIDER_TYPE-error'} message={errors.WAR_PROVIDER_TYPE} />
                </div>

                {/* 3. Warranty Provider Name (Supplier Dropdown) */}
                <div>
                  <label
                    className={'block text-xs font-medium text-gray-700 mb-1'}
                    htmlFor={'WAR_PROVIDER_SUPPLIER_ID'}
                  >
                    Warranty Provider Name
                  </label>
                  <SearchableSelect hidePlaceholderOption
                    id={'WAR_PROVIDER_SUPPLIER_ID'}
                    name={'WAR_PROVIDER_SUPPLIER_ID'}
                    disabled={!isWarrantyEnabled}
                    readOnly={!isWarrantyEnabled}
                    value={values.WAR_PROVIDER_SUPPLIER_ID || ''}
                    placeholder={'--Select Provider / Supplier--'}
                    error={Boolean(errors.WAR_PROVIDER_SUPPLIER_ID)}
                    inputClassName={'h-8'}
                    options={supplierOptions}
                    onChange={(nextValue) =>
                      onChange({
                        target: {
                          name: 'WAR_PROVIDER_SUPPLIER_ID',
                          type: 'text',
                          value: nextValue || '',
                        },
                      })
                    }
                  />
                  <FieldError
                    id={'WAR_PROVIDER_SUPPLIER_ID-error'}
                    message={errors.WAR_PROVIDER_SUPPLIER_ID}
                  />
                </div>

                {/* 4. Warranty Reference No. */}
                <div>
                  <label
                    className={'block text-xs font-medium text-gray-700 mb-1'}
                    htmlFor={'WAR_REF_NO'}
                  >
                    Warranty Reference No.
                  </label>
                  <input
                    id={'WAR_REF_NO'}
                    name={'WAR_REF_NO'}
                    type={'text'}
                    disabled={!isWarrantyEnabled}
                    readOnly={!isWarrantyEnabled}
                    className={inputClass(errors.WAR_REF_NO, !isWarrantyEnabled)}
                    value={values.WAR_REF_NO || ''}
                    placeholder={'Enter Reference No'}
                    maxLength={50}
                    onChange={onChange}
                  />
                  <FieldError id={'WAR_REF_NO-error'} message={errors.WAR_REF_NO} />
                </div>

                {/* 5. Warranty Terms (Multiselect) */}
                <div>
                  <label
                    className={'block text-xs font-medium text-gray-700 mb-1'}
                    htmlFor={'WAR_TERMS'}
                  >
                    Warranty Terms
                  </label>
                  <SearchableMultiSelect
                    id={'WAR_TERMS'}
                    name={'WAR_TERMS'}
                    disabled={!isWarrantyEnabled}
                    readOnly={!isWarrantyEnabled}
                    value={values.WAR_TERMS || ''}
                    placeholder={'--Select Terms--'}
                    options={warrantyTermsOptions}
                    inputClassName={'h-8'}
                    onChange={(commaSeparated) =>
                      onChange({
                        target: { name: 'WAR_TERMS', type: 'text', value: commaSeparated || '' },
                      })
                    }
                  />
                  <FieldError id={'WAR_TERMS-error'} message={errors.WAR_TERMS} />
                </div>

                {/* 6. Warranty Status */}
                <div>
                  <label
                    className={'block text-xs font-medium text-gray-700 mb-1'}
                    htmlFor={'WAR_STATUS'}
                  >
                    Warranty Status
                  </label>
                  <select
                    id={'WAR_STATUS'}
                    name={'WAR_STATUS'}
                    disabled={!isWarrantyEnabled}
                    className={inputClass(errors.WAR_STATUS, !isWarrantyEnabled)}
                    value={values.WAR_STATUS || 'Active'}
                    onChange={onChange}
                  >
                    {warrantyStatusOptions.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                  <FieldError id={'WAR_STATUS-error'} message={errors.WAR_STATUS} />
                </div>
              </div>
            </div>
          )}

          {/* =====================================================================
              TAB 5: GUARANTEE INFORMATION
              ===================================================================== */}
          {activeTab === 'guarantee' && (
            <div className={'space-y-3.5'}>
              <div className={'flex items-center gap-2 pb-2 border-b border-gray-100'}>
                <div className={'w-1.5 h-4 bg-[#038b8d] rounded-full'} />
                <h3 className={'text-sm font-semibold text-gray-800 tracking-tight'}>
                  Guarantee Information
                </h3>
              </div>

              {/* 5-Column Grid Layout */}
              <div className={'grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4'}>
                {/* 1. Guarantee Coverage */}
                <div>
                  <span className={'block text-xs font-medium text-gray-700 mb-1'}>
                    Guarantee Coverage
                  </span>
                  <div className={'flex items-center h-8'}>
                    <label className={'erp-switch-field cursor-pointer !h-8 !w-auto !text-xs gap-2'}>
                      <input
                        id={'GUAR_COVERAGE'}
                        className={'erp-switch-control'}
                        type={'checkbox'}
                        role={'switch'}
                        name={'GUAR_COVERAGE'}
                        checked={isGuaranteeEnabled}
                        onChange={(e) =>
                          onChange({
                            target: {
                              name: 'GUAR_COVERAGE',
                              type: 'text',
                              value: e.target.checked ? 'Yes' : 'No',
                            },
                          })
                        }
                      />
                      <span className={'text-xs font-medium text-gray-700 select-none'}>
                        {isGuaranteeEnabled ? 'Yes' : 'No'}
                      </span>
                    </label>
                  </div>
                  <FieldError id={'GUAR_COVERAGE-error'} message={errors.GUAR_COVERAGE} />
                </div>

                {/* 2. Guarantee Provider Type */}
                <div>
                  <label
                    className={'block text-xs font-medium text-gray-700 mb-1'}
                    htmlFor={'GUAR_PROVIDER_TYPE'}
                  >
                    Guarantee Provider Type
                  </label>
                  <select
                    id={'GUAR_PROVIDER_TYPE'}
                    name={'GUAR_PROVIDER_TYPE'}
                    disabled={!isGuaranteeEnabled}
                    className={inputClass(errors.GUAR_PROVIDER_TYPE, !isGuaranteeEnabled)}
                    value={values.GUAR_PROVIDER_TYPE || ''}
                    onChange={onChange}
                  >
                    <option value={''} hidden>--Select Provider Type--</option>
                    {resolvedGuaranteeProviderOptions.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                  <FieldError id={'GUAR_PROVIDER_TYPE-error'} message={errors.GUAR_PROVIDER_TYPE} />
                </div>

                {/* 3. Guarantee Provider Name (Supplier Dropdown) */}
                <div>
                  <label
                    className={'block text-xs font-medium text-gray-700 mb-1'}
                    htmlFor={'GUAR_PROVIDER_SUPPLIER_ID'}
                  >
                    Guarantee Provider Name
                  </label>
                  <SearchableSelect hidePlaceholderOption
                    id={'GUAR_PROVIDER_SUPPLIER_ID'}
                    name={'GUAR_PROVIDER_SUPPLIER_ID'}
                    disabled={!isGuaranteeEnabled}
                    readOnly={!isGuaranteeEnabled}
                    value={values.GUAR_PROVIDER_SUPPLIER_ID || ''}
                    placeholder={'--Select Provider / Supplier--'}
                    error={Boolean(errors.GUAR_PROVIDER_SUPPLIER_ID)}
                    inputClassName={'h-8'}
                    options={supplierOptions}
                    onChange={(nextValue) =>
                      onChange({
                        target: {
                          name: 'GUAR_PROVIDER_SUPPLIER_ID',
                          type: 'text',
                          value: nextValue || '',
                        },
                      })
                    }
                  />
                  <FieldError
                    id={'GUAR_PROVIDER_SUPPLIER_ID-error'}
                    message={errors.GUAR_PROVIDER_SUPPLIER_ID}
                  />
                </div>

                {/* 4. Guarantee Reference No. */}
                <div>
                  <label
                    className={'block text-xs font-medium text-gray-700 mb-1'}
                    htmlFor={'GUAR_REF_NO'}
                  >
                    Guarantee Reference No.
                  </label>
                  <input
                    id={'GUAR_REF_NO'}
                    name={'GUAR_REF_NO'}
                    type={'text'}
                    disabled={!isGuaranteeEnabled}
                    readOnly={!isGuaranteeEnabled}
                    className={inputClass(errors.GUAR_REF_NO, !isGuaranteeEnabled)}
                    value={values.GUAR_REF_NO || ''}
                    placeholder={'Enter Reference No'}
                    maxLength={50}
                    onChange={onChange}
                  />
                  <FieldError id={'GUAR_REF_NO-error'} message={errors.GUAR_REF_NO} />
                </div>

                {/* 5. Guarantee Terms (Multiselect) */}
                <div>
                  <label
                    className={'block text-xs font-medium text-gray-700 mb-1'}
                    htmlFor={'GUAR_TERMS'}
                  >
                    Guarantee Terms
                  </label>
                  <SearchableMultiSelect
                    id={'GUAR_TERMS'}
                    name={'GUAR_TERMS'}
                    disabled={!isGuaranteeEnabled}
                    readOnly={!isGuaranteeEnabled}
                    value={values.GUAR_TERMS || ''}
                    placeholder={'--Select Terms--'}
                    options={warrantyTermsOptions}
                    inputClassName={'h-8'}
                    onChange={(commaSeparated) =>
                      onChange({
                        target: { name: 'GUAR_TERMS', type: 'text', value: commaSeparated || '' },
                      })
                    }
                  />
                  <FieldError id={'GUAR_TERMS-error'} message={errors.GUAR_TERMS} />
                </div>

                {/* 6. Guarantee Status */}
                <div>
                  <label
                    className={'block text-xs font-medium text-gray-700 mb-1'}
                    htmlFor={'GUAR_STATUS'}
                  >
                    Guarantee Status
                  </label>
                  <select
                    id={'GUAR_STATUS'}
                    name={'GUAR_STATUS'}
                    disabled={!isGuaranteeEnabled}
                    className={inputClass(errors.GUAR_STATUS, !isGuaranteeEnabled)}
                    value={values.GUAR_STATUS || 'Active'}
                    onChange={onChange}
                  >
                    {warrantyStatusOptions.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                  <FieldError id={'GUAR_STATUS-error'} message={errors.GUAR_STATUS} />
                </div>
              </div>
            </div>
          )}

          {/* =====================================================================
              TAB 6: ASSET ACCOUNTING
              ===================================================================== */}
          {activeTab === 'accounting' && (
            <div className={'space-y-3.5'}>
              <div className={'flex items-center gap-2 pb-2 border-b border-gray-100'}>
                <div className={'w-1.5 h-4 bg-[#038b8d] rounded-full'} />
                <h3 className={'text-sm font-semibold text-gray-800 tracking-tight'}>
                  Asset Accounting
                </h3>
              </div>

              {/* 5-Column Grid Layout matching reference layout */}
              <div className={'grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4'}>
                {/* Row 1: 1. Asset Value */}
                <div>
                  <label
                    className={'block text-xs font-medium text-gray-700 mb-1'}
                    htmlFor={'ASSET_VALUE'}
                  >
                    Asset Value
                  </label>
                  <input
                    id={'ASSET_VALUE'}
                    name={'ASSET_VALUE'}
                    type={'number'}
                    step={'0.01'}
                    min={'0'}
                    className={inputClass(errors.ASSET_VALUE)}
                    value={values.ASSET_VALUE ?? ''}
                    placeholder={'0.00'}
                    onChange={handleAssetValueChange}
                  />
                  <FieldError id={'ASSET_VALUE-error'} message={errors.ASSET_VALUE} />
                </div>

                {/* Row 1: 2. Salvage Value */}
                <div>
                  <label
                    className={'block text-xs font-medium text-gray-700 mb-1'}
                    htmlFor={'SALVAGE_VALUE'}
                  >
                    Salvage Value
                  </label>
                  <input
                    id={'SALVAGE_VALUE'}
                    name={'SALVAGE_VALUE'}
                    type={'number'}
                    step={'0.01'}
                    min={'0'}
                    className={inputClass(errors.SALVAGE_VALUE)}
                    value={values.SALVAGE_VALUE ?? ''}
                    placeholder={'0.00'}
                    onChange={handleSalvageValueChange}
                  />
                  <FieldError id={'SALVAGE_VALUE-error'} message={errors.SALVAGE_VALUE} />
                </div>

                {/* Row 1: 3. Depriciable Value (Read only) */}
                <div>
                  <label
                    className={'block text-xs font-medium text-gray-700 mb-1'}
                    htmlFor={'DEPRICIATION_VALUE'}
                  >
                    Depriciable Value
                  </label>
                  <input
                    id={'DEPRICIATION_VALUE'}
                    name={'DEPRICIATION_VALUE'}
                    type={'text'}
                    readOnly
                    tabIndex={-1}
                    className={inputClass(errors.DEPRICIATION_VALUE, true)}
                    value={values.DEPRICIATION_VALUE || '0.00'}
                    placeholder={'Auto-calculated'}
                  />
                  <FieldError id={'DEPRICIATION_VALUE-error'} message={errors.DEPRICIATION_VALUE} />
                </div>

                {/* Row 1: 4. Depriciation Method (Read only) */}
                <div>
                  <label
                    className={'block text-xs font-medium text-gray-700 mb-1'}
                    htmlFor={'DEPRICIATION_METHOD_NAME'}
                  >
                    Depriciation Method
                  </label>
                  <input
                    id={'DEPRICIATION_METHOD_NAME'}
                    name={'DEPRICIATION_METHOD_NAME'}
                    type={'text'}
                    readOnly
                    tabIndex={-1}
                    className={inputClass(false, true)}
                    value={values.DEPRICIATION_METHOD_NAME || 'Straight Line Method'}
                    placeholder={'Auto-filled from Category'}
                  />
                </div>

                {/* Row 1: 5. Depriciation Rate (Read only) */}
                <div>
                  <label
                    className={'block text-xs font-medium text-gray-700 mb-1'}
                    htmlFor={'DEPRICIATION_RATE'}
                  >
                    Depriciation Rate
                  </label>
                  <input
                    id={'DEPRICIATION_RATE'}
                    name={'DEPRICIATION_RATE'}
                    type={'text'}
                    readOnly
                    tabIndex={-1}
                    className={inputClass(false, true)}
                    value={values.DEPRICIATION_RATE || '-'}
                    placeholder={'Auto-filled from Category'}
                  />
                </div>

                {/* Row 2: 1. Depriciation Frequency (Dropdown) */}
                <div>
                  <label
                    className={'block text-xs font-medium text-gray-700 mb-1'}
                    htmlFor={'DEPRICIATION_FREQUENCY'}
                  >
                    Depriciation Frequency
                  </label>
                  <select
                    id={'DEPRICIATION_FREQUENCY'}
                    name={'DEPRICIATION_FREQUENCY'}
                    className={inputClass(errors.DEPRICIATION_FREQUENCY)}
                    value={values.DEPRICIATION_FREQUENCY || 'Monthly'}
                    onChange={onChange}
                  >
                    {depreciationFrequencyOptions.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                  <FieldError
                    id={'DEPRICIATION_FREQUENCY-error'}
                    message={errors.DEPRICIATION_FREQUENCY}
                  />
                </div>

                {/* Row 2: 2. Useful Life (with Months addon) */}
                <div>
                  <label
                    className={'block text-xs font-medium text-gray-700 mb-1'}
                    htmlFor={'USEFUL_LIFE'}
                  >
                    Useful Life
                  </label>
                  <div className={'flex rounded overflow-hidden'}>
                    <input
                      id={'USEFUL_LIFE'}
                      name={'USEFUL_LIFE'}
                      type={'number'}
                      min={'0'}
                      max={'1200'}
                      className={inputClass(errors.USEFUL_LIFE, false, '!rounded-r-none')}
                      value={values.USEFUL_LIFE ?? ''}
                      placeholder={'e.g. 60'}
                      onChange={handleDepriLifeChange}
                    />
                    <span
                      className={
                        'inline-flex items-center px-2.5 bg-gray-100 border border-l-0 border-gray-300 text-xs text-gray-600 font-medium select-none'
                      }
                    >
                      Months
                    </span>
                  </div>
                  <FieldError id={'USEFUL_LIFE-error'} message={errors.USEFUL_LIFE} />
                </div>

                {/* Row 2: 3. Depriciation Start Date */}
                <div>
                  <label
                    className={'block text-xs font-medium text-gray-700 mb-1'}
                    htmlFor={'DEPRICIATION_START_DATE'}
                  >
                    Depriciation Start Date
                  </label>
                  <input
                    id={'DEPRICIATION_START_DATE'}
                    name={'DEPRICIATION_START_DATE'}
                    type={'date'}
                    className={inputClass(errors.DEPRICIATION_START_DATE)}
                    value={values.DEPRICIATION_START_DATE || ''}
                    onChange={handleDepriStartDateChange}
                  />
                  <FieldError
                    id={'DEPRICIATION_START_DATE-error'}
                    message={errors.DEPRICIATION_START_DATE}
                  />
                </div>

                {/* Row 2: 4. Depriciation End Date */}
                <div>
                  <label
                    className={'block text-xs font-medium text-gray-700 mb-1'}
                    htmlFor={'DEPRICIATION_END_DATE'}
                  >
                    Depriciation End Date
                  </label>
                  <input
                    id={'DEPRICIATION_END_DATE'}
                    name={'DEPRICIATION_END_DATE'}
                    type={'date'}
                    className={inputClass(errors.DEPRICIATION_END_DATE)}
                    value={values.DEPRICIATION_END_DATE || ''}
                    onChange={onChange}
                  />
                  <FieldError
                    id={'DEPRICIATION_END_DATE-error'}
                    message={errors.DEPRICIATION_END_DATE}
                  />
                </div>

                {/* Row 2: 5. Depriciation Status (Read only) */}
                <div>
                  <label
                    className={'block text-xs font-medium text-gray-700 mb-1'}
                    htmlFor={'DEPRICIATION_STATUS'}
                  >
                    Depriciation Status
                  </label>
                  <input
                    id={'DEPRICIATION_STATUS'}
                    name={'DEPRICIATION_STATUS'}
                    type={'text'}
                    readOnly
                    tabIndex={-1}
                    className={inputClass(false, true)}
                    value={values.DEPRICIATION_STATUS || 'Not Started'}
                  />
                </div>

                {/* Row 3: 1. Accumulated Depriciation (Read only) */}
                <div>
                  <label
                    className={'block text-xs font-medium text-gray-700 mb-1'}
                    htmlFor={'ACCUMULATED_DEPRICIATION'}
                  >
                    Accumulated Depriciation
                  </label>
                  <input
                    id={'ACCUMULATED_DEPRICIATION'}
                    name={'ACCUMULATED_DEPRICIATION'}
                    type={'text'}
                    readOnly
                    tabIndex={-1}
                    className={inputClass(false, true)}
                    value={values.ACCUMULATED_DEPRICIATION || '0.00'}
                  />
                </div>

                {/* Row 3: 2. Asset Book Value (Read only) */}
                <div>
                  <label
                    className={'block text-xs font-medium text-gray-700 mb-1'}
                    htmlFor={'ASSET_BOOK_VALUE'}
                  >
                    Asset Book Value
                  </label>
                  <input
                    id={'ASSET_BOOK_VALUE'}
                    name={'ASSET_BOOK_VALUE'}
                    type={'text'}
                    readOnly
                    tabIndex={-1}
                    className={inputClass(false, true)}
                    value={values.ASSET_BOOK_VALUE || '0.00'}
                  />
                </div>

                {/* Row 3: 3. Asset Approval Status (Read only) */}
                <div>
                  <label
                    className={'block text-xs font-medium text-gray-700 mb-1'}
                    htmlFor={'ASSET_APPROVAL_STATUS'}
                  >
                    Asset Approval Status
                  </label>
                  <input
                    id={'ASSET_APPROVAL_STATUS'}
                    name={'ASSET_APPROVAL_STATUS'}
                    type={'text'}
                    readOnly
                    tabIndex={-1}
                    className={inputClass(false, true)}
                    value={values.ASSET_APPROVAL_STATUS || 'Draft'}
                  />
                </div>

                {/* Row 3: 4. Empty slot */}
                <div className={'hidden lg:block'} />

                {/* Row 3: 5. Empty slot */}
                <div className={'hidden lg:block'} />
              </div>
            </div>
          )}

          {/* =====================================================================
              TAB 7: ALLOCATION HISTORY
              ===================================================================== */}
          {activeTab === 'allocation_history' && (
            <div className={'space-y-3.5'}>
              <div className={'flex items-center gap-2 pb-2 border-b border-gray-100'}>
                <div className={'w-1.5 h-4 bg-[#038b8d] rounded-full'} />
                <h3 className={'text-sm font-semibold text-gray-800 tracking-tight'}>
                  Allocation History
                </h3>
              </div>

              <div className={'overflow-x-auto rounded border border-gray-200'}>
                <table className={'w-full border-collapse text-xs'}>
                  <thead>
                    <tr className={'bg-gray-600 text-white'}>
                      <th className={'px-3 py-2 text-left font-semibold border-r border-gray-500'}>
                        Allocation Type
                      </th>
                      <th className={'px-3 py-2 text-left font-semibold border-r border-gray-500'}>
                        References Name
                      </th>
                      <th className={'px-3 py-2 text-left font-semibold border-r border-gray-500'}>
                        Usages Status
                      </th>
                      <th className={'px-3 py-2 text-left font-semibold border-r border-gray-500'}>
                        Asset Condition
                      </th>
                      <th className={'px-3 py-2 text-left font-semibold border-r border-gray-500'}>
                        From Date
                      </th>
                      <th className={'px-3 py-2 text-left font-semibold border-r border-gray-500'}>
                        To Date
                      </th>
                      <th className={'px-3 py-2 text-left font-semibold border-r border-gray-500'}>
                        Duration
                      </th>
                      <th className={'px-3 py-2 text-left font-semibold border-r border-gray-500'}>
                        Asset Status
                      </th>
                      <th className={'px-3 py-2 text-left font-semibold'}>
                        Active Status
                      </th>
                    </tr>
                  </thead>
                  <tbody className={'divide-y divide-gray-200'}>
                    {allocationHistory.length === 0 ? (
                      <tr>
                        <td
                          colSpan={9}
                          className={'px-3 py-4 text-center text-gray-500 bg-gray-50/60'}
                        >
                          No allocation history found.
                        </td>
                      </tr>
                    ) : (
                      allocationHistory.map((row, index) => {
                        const isActiveRow = String(row.STATUS ?? row.status ?? '1') === '1'
                        return (
                          <tr
                            key={row.key || row.id || index}
                            className={'bg-white hover:bg-gray-50/70'}
                          >
                            <td className={'px-3 py-2 border-r border-gray-200'}>
                              {row.allocationType || row.ALLOCATION_TYPE || '-'}
                            </td>
                            <td className={'px-3 py-2 border-r border-gray-200'}>
                              {row.REFERENCE_NAME || row.referenceName || row.ALLOCATION_REF_ID || row.allocationRefId || '-'}
                            </td>
                            <td className={'px-3 py-2 border-r border-gray-200'}>
                              {row.usagesStatus || row.USAGES_STATUS || '-'}
                            </td>
                            <td className={'px-3 py-2 border-r border-gray-200'}>
                              {row.assetCondition || row.ASSET_CONDITION || '-'}
                            </td>
                            <td className={'px-3 py-2 border-r border-gray-200'}>
                              {formatDateDdMmYyyy(row.fromDate || row.FROM_DATE)}
                            </td>
                            <td className={'px-3 py-2 border-r border-gray-200'}>
                              {formatDateDdMmYyyy(row.toDate || row.TO_DATE)}
                            </td>
                            <td className={'px-3 py-2 border-r border-gray-200'}>
                              {row.duration || row.DURATION || '-'}
                            </td>
                            <td className={'px-3 py-2 border-r border-gray-200'}>
                              {row.assetStatus || row.ASSET_STATUS || '-'}
                            </td>
                            <td className={'px-3 py-2'}>
                              <span
                                className={`inline-flex rounded-[4px] px-2 py-0.5 text-[11px] font-bold leading-none text-white ${
                                  isActiveRow ? 'bg-[#32c497]' : 'bg-[#fa5c70]'
                                }`}
                              >
                                {isActiveRow ? 'Active' : 'Inactive'}
                              </span>
                            </td>
                          </tr>
                        )
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* =====================================================================
              TAB 8: REMARKS HISTORY
              ===================================================================== */}
          {activeTab === 'remarks_history' && (
            <div className={'space-y-3.5'}>
              <div className={'flex items-center gap-2 pb-2 border-b border-gray-100'}>
                <div className={'w-1.5 h-4 bg-[#038b8d] rounded-full'} />
                <h3 className={'text-sm font-semibold text-gray-800 tracking-tight'}>
                  Remarks History
                </h3>
              </div>

              <div className={'overflow-x-auto rounded border border-gray-200'}>
                <table className={'w-full border-collapse text-xs'}>
                  <thead>
                    <tr className={'bg-gray-600 text-white'}>
                      <th className={'px-3 py-2 text-left font-semibold border-r border-gray-500'}>
                        Remarks Date
                      </th>
                      <th className={'px-3 py-2 text-left font-semibold border-r border-gray-500'}>
                        Remarks
                      </th>
                      <th className={'px-3 py-2 text-left font-semibold'}>
                        Remarks Sources
                      </th>
                    </tr>
                  </thead>
                  <tbody className={'divide-y divide-gray-200'}>
                    {remarksHistory.length === 0 ? (
                      <tr>
                        <td
                          colSpan={3}
                          className={'px-3 py-4 text-center text-gray-500 bg-gray-50/60'}
                        >
                          No remarks history found.
                        </td>
                      </tr>
                    ) : (
                      remarksHistory.map((row, index) => (
                        <tr
                          key={row.id || index}
                          className={'bg-white hover:bg-gray-50/70'}
                        >
                          <td className={'px-3 py-2 border-r border-gray-200'}>
                            {row.remarksDate || row.REMARKS_DATE || '-'}
                          </td>
                          <td className={'px-3 py-2 border-r border-gray-200'}>
                            {row.remarksInDetails || row.REMARKS_IN_DETAILS || row.remarks || '-'}
                          </td>
                          <td className={'px-3 py-2'}>
                            {row.remarksSources || row.REMARKS_SOURCES || '-'}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* =====================================================================
              TAB 9: AUDIT LOG
              ===================================================================== */}
          {activeTab === 'audit_log' && (
            <div className={'space-y-3.5'}>
              <div className={'flex items-center justify-between pb-2 border-b border-gray-100'}>
                <div className={'flex items-center gap-2'}>
                  <div className={'w-1.5 h-4 bg-[#038b8d] rounded-full'} />
                  <h3 className={'text-sm font-semibold text-gray-800 tracking-tight'}>
                    Audit Log
                  </h3>
                </div>
                {auditLog && (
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
                )}
              </div>

              {auditLog ? (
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
              ) : (
                <div className={'p-6 text-center text-gray-500 bg-gray-50/60 rounded border border-gray-100'}>
                  <p className={'text-xs font-medium'}>
                    No audit log available for this new record.
                  </p>
                  <p className={'text-[11px] text-gray-400 mt-1'}>
                    Creation user, timestamp, and application details will be automatically recorded upon saving.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* =========================================================================
          ACTION BUTTONS (RESET / SUBMIT)
          ========================================================================= */}
      {submitLabel && (
        <div className={'flex items-center gap-2 pt-2'}>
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
        </div>
      )}
    </div>
  )
}

export default AssetBookRegisterForm
