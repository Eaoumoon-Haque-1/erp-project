/**
 * @file Controlled Item Master Form.
 * Layout:
 * Section 1: Item Information (Item Name only mandatory field, all other fields optional)
 * Section 2: Tab Navigation with 5 tabs:
 *   1. Item Specification
 *   2. Item Set
 *   3. Asset Management
 *   4. Import Management
 *   5. Inventory Management
 * Section 3: Action Buttons (Save/Update/Reset or View/Edit)
 * Section 4: Audit Log Block (when viewing or editing)
 */
import { useId, useState } from 'react'
import SearchableMultiSelect from '../../../../components/shared/SearchableMultiSelect'
import SearchableSelect from '../../../../components/shared/SearchableSelect'
import {
  createDefaultAttributeRateRow,
  createDefaultSalesRateRow,
  createDefaultSpecificationRow,
} from '../validation/itemMasterValidation'
import ItemSpecificationQuickModal from './ItemSpecificationQuickModal'
import {
  assetNatureOptions,
  depreciationFrequencyOptions,
} from '../data/itemMasterOptions'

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

function ItemMasterForm({
  values,
  errors = {},
  uomOptions = [],
  specOptions = [],
  itemOptions = [],
  deprMethodOptions = [],
  assetOwnerOptions = [],
  categoryOptions = [],
  brandOptions = [],
  storeOptions = [],
  warehouseOptions = [],
  attributeOptions = [],
  auditLog = null,
  submitting = false,
  readOnly = false,
  isEdit = false,
  onChange = () => { },
  onSpecChange = () => { },
  onAddSpecification = () => { },
  onRemoveSpecification = () => { },
  onReorderSpecification = () => { },
  onSpecificationCreated = () => { },
  onSetRowChange = () => { },
  onAddSetRow = () => { },
  onRemoveSetRow = () => { },
  onReorderSetRows = () => { },
  onAttributeRateChange = () => { },
  onAddAttributeRate = () => { },
  onRemoveAttributeRate = () => { },
  onReorderAttributeRates = () => { },
  onSalesRateChange = () => { },
  onAddSalesRate = () => { },
  onRemoveSalesRate = () => { },
  onReorderSalesRates = () => { },
  onSubmit = () => { },
  onReset,
  onEdit,
  onCancel,
}) {
  const formId = useId()
  const [activeTab, setActiveTab] = useState('specification')
  const [isNewSpecModalOpen, setIsNewSpecModalOpen] = useState(false)
  const [draggedIndex, setDraggedIndex] = useState(null)
  const [dragOverIndex, setDragOverIndex] = useState(null)
  const [draggedSetIndex, setDraggedSetIndex] = useState(null)
  const [dragOverSetIndex, setDragOverSetIndex] = useState(null)
  const [draggedAttrIndex, setDraggedAttrIndex] = useState(null)
  const [dragOverAttrIndex, setDragOverAttrIndex] = useState(null)
  const [draggedSalesRateIndex, setDraggedSalesRateIndex] = useState(null)
  const [dragOverSalesRateIndex, setDragOverSalesRateIndex] = useState(null)

  const isCheckedFlag = (val) => String(val) === '1' || String(val).toLowerCase() === 'yes'

  const itemSpecifications =
    Array.isArray(values.ITEM_SPECIFICATIONS) && values.ITEM_SPECIFICATIONS.length > 0
      ? values.ITEM_SPECIFICATIONS
      : !readOnly
        ? [createDefaultSpecificationRow(0)]
        : []

  const itemSets = Array.isArray(values.ITEM_SETS) ? values.ITEM_SETS : []
  const itemAttributeRates =
    Array.isArray(values.ITEM_ATTRIBUTE_RATES) && values.ITEM_ATTRIBUTE_RATES.length > 0
      ? values.ITEM_ATTRIBUTE_RATES
      : !readOnly
        ? [createDefaultAttributeRateRow(0)]
        : []

  const itemSalesRates =
    Array.isArray(values.ITEM_SALES_RATES) && values.ITEM_SALES_RATES.length > 0
      ? values.ITEM_SALES_RATES
      : !readOnly
        ? [createDefaultSalesRateRow(0)]
        : []

  const handleDrop = (targetIndex) => {
    if (draggedIndex === null || draggedIndex === targetIndex) {
      setDraggedIndex(null)
      setDragOverIndex(null)
      return
    }
    onReorderSpecification(draggedIndex, targetIndex)
    setDraggedIndex(null)
    setDragOverIndex(null)
  }

  const handleSetDrop = (targetIndex) => {
    if (draggedSetIndex === null || draggedSetIndex === targetIndex) {
      setDraggedSetIndex(null)
      setDragOverSetIndex(null)
      return
    }
    onReorderSetRows(draggedSetIndex, targetIndex)
    setDraggedSetIndex(null)
    setDragOverSetIndex(null)
  }

  const handleAttrDrop = (targetIndex) => {
    if (draggedAttrIndex === null || draggedAttrIndex === targetIndex) {
      setDraggedAttrIndex(null)
      setDragOverAttrIndex(null)
      return
    }
    onReorderAttributeRates(draggedAttrIndex, targetIndex)
    setDraggedAttrIndex(null)
    setDragOverAttrIndex(null)
  }

  const handleSalesRateDrop = (targetIndex) => {
    if (draggedSalesRateIndex === null || draggedSalesRateIndex === targetIndex) {
      setDraggedSalesRateIndex(null)
      setDragOverSalesRateIndex(null)
      return
    }
    onReorderSalesRates(draggedSalesRateIndex, targetIndex)
    setDraggedSalesRateIndex(null)
    setDragOverSalesRateIndex(null)
  }

  const getAvailableSpecOptions = (rowIndex) => {
    const usedInOtherRows = new Set(
      itemSpecifications
        .filter((r, i) => i !== rowIndex && r.ITEM_SPEC_ID)
        .map((r) => String(r.ITEM_SPEC_ID)),
    )
    return specOptions.filter((opt) => !usedInOtherRows.has(String(opt.value)))
  }

  const getAvailableItemOptions = (rowIndex) => {
    const usedInOtherRows = new Set(
      itemSets
        .filter((r, i) => i !== rowIndex && r.ITEM_ID)
        .map((r) => String(r.ITEM_ID)),
    )
    return itemOptions.filter(
      (opt) =>
        String(opt.value) !== String(values.ID) &&
        !usedInOtherRows.has(String(opt.value)),
    )
  }

  const isSetItem = isCheckedFlag(values.IS_SET_ITEM)
  const isAssetItem = isCheckedFlag(values.IS_ASSET_ITEM)
  const isSalesItem = isCheckedFlag(values.IS_SALES_ITEM)
  const isSalesWarranty = isSalesItem && isCheckedFlag(values.SALES_WARRANTY)
  const isSalesGuarantee = isSalesItem && isCheckedFlag(values.SALES_GUARANTEE)
  const isImportItem = isCheckedFlag(values.IS_IMPORT_ITEM)

  const countWords = (text) => {
    const trimmed = String(text || '').trim()
    return trimmed ? trimmed.split(/\s+/).length : 0
  }
  const warrantyCriteriaWordCount = countWords(values.WARRANTY_CRITERIA)
  const guaranteeCriteriaWordCount = countWords(values.GUARANTEE_CRITERIA)

  const salesRateType =
    String(values.SALES_RATE_TYPE || 'Item wise').trim().toLowerCase() === 'attribute wise'
      ? 'Attribute wise'
      : 'Item wise'
  const isAttributeWiseSalesRate = salesRateType === 'Attribute wise'
  const showItemRateTab = isSalesItem && !isAttributeWiseSalesRate
  const showItemAttributeTab = isSalesItem && isAttributeWiseSalesRate

  const selectedStoreIds = String(values.ITEM_STORE_ID || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)

  const filteredWarehouseOptions =
    selectedStoreIds.length === 0
      ? []
      : warehouseOptions.filter((w) => {
        const wStoreIds = Array.isArray(w.storeIds) ? w.storeIds : []
        return wStoreIds.some((sid) => selectedStoreIds.includes(String(sid)))
      })

  const effectiveActiveTab =
    (isSetItem && activeTab === 'specification') ||
      (!isSetItem && activeTab === 'set') ||
      (!isAssetItem && activeTab === 'asset') ||
      (!isImportItem && activeTab === 'import') ||
      (!showItemRateTab && activeTab === 'item_rate') ||
      (!showItemAttributeTab && activeTab === 'item_attribute') ||
      (!isSalesWarranty && activeTab === 'sales_warranty') ||
      (!isSalesGuarantee && activeTab === 'sales_guarantee')
      ? (isSetItem ? 'set' : 'specification')
      : activeTab

  const tabs = [
    ...(!isSetItem ? [{ id: 'specification', label: 'Item Specification', count: itemSpecifications.length }] : []),
    ...(isSetItem ? [{ id: 'set', label: 'Item Set', count: itemSets.length }] : []),
    ...(isAssetItem ? [{ id: 'asset', label: 'Asset Management' }] : []),
    ...(showItemRateTab
      ? [{ id: 'item_rate', label: 'Item Rate', count: itemSalesRates.length }]
      : []),
    ...(showItemAttributeTab
      ? [{ id: 'item_attribute', label: 'Item Attributes', count: itemAttributeRates.length }]
      : []),
    ...(isSalesWarranty ? [{ id: 'sales_warranty', label: 'Sales Warranty' }] : []),
    ...(isSalesGuarantee ? [{ id: 'sales_guarantee', label: 'Sales Guarantee' }] : []),
    ...(isImportItem ? [{ id: 'import', label: 'Import Management' }] : []),
    { id: 'inventory', label: 'Inventory Management' },
    { id: 'audit_log', label: 'Audit Log' },
  ]

  return (
    <div className={'space-y-5 max-w-5xl'}>
      {/* Section 1: Item Information Card */}
      <div className={'bg-white rounded-lg border border-gray-200 shadow-sm p-5 space-y-5'}>
        <div className={'flex items-center gap-2 pb-2 border-b border-gray-100'}>
          <div className={'w-1.5 h-4 bg-[#038b8d] rounded-full'} />
          <h3 className={'text-sm font-semibold text-gray-800 tracking-tight'}>
            Item Information
          </h3>
        </div>

        {/* Row 1: Item Name, Item Unit, Item Store & Asset Owner (Asset Owner shown only when Is Asset ? == Yes) */}
        <div className={`grid grid-cols-1 ${isAssetItem ? 'md:grid-cols-4' : 'md:grid-cols-3'} gap-4 items-start`}>
          {/* 1. Item Name */}
          <div>
            <label className={'block text-xs font-semibold text-gray-700 mb-1'}>
              Item Name <span className={'text-rose-500 font-bold ml-0.5'}>*</span>
            </label>
            {readOnly ? (
              <input
                type={'text'}
                value={values.ITEM_NAME || '-'}
                readOnly
                className={inputClass(null, true)}
              />
            ) : (
              <input
                type={'text'}
                value={values.ITEM_NAME || ''}
                onChange={(e) => onChange('ITEM_NAME', e.target.value)}
                placeholder={'Enter Item Name'}
                className={inputClass(errors.ITEM_NAME, false)}
              />
            )}
            <FieldError id={`${formId}-item-name-error`} message={errors.ITEM_NAME} />
          </div>

          {/* 2. Item Unit (Mandatory Dropdown from item_uom table) */}
          <div>
            <label className={'block text-xs font-semibold text-gray-700 mb-1'}>
              Item Unit <span className={'text-rose-500 font-bold ml-0.5'}>*</span>
            </label>
            {readOnly ? (
              <div className={'h-8 px-2.5 py-1 bg-gray-100 text-gray-700 rounded text-xs flex items-center border border-gray-200'}>
                {values.UOM_NAME ||
                  uomOptions.find((o) => String(o.value) === String(values.UOM_ID))?.label ||
                  '-'}
              </div>
            ) : (
              <SearchableSelect hidePlaceholderOption
                id={`${formId}-uom-id`}
                name={'UOM_ID'}
                value={String(values.UOM_ID || '')}
                placeholder={'--Select Unit--'}
                error={Boolean(errors.UOM_ID)}
                inputClassName={'h-8'}
                options={uomOptions}
                fallbackDisplay={values.UOM_NAME || ''}
                onChange={(nextValue) => {
                  const opt = uomOptions.find((o) => String(o.value) === String(nextValue))
                  onChange('UOM_ID', nextValue || '')
                  if (opt) {
                    onChange('UOM_NAME', opt.label)
                  } else if (!nextValue) {
                    onChange('UOM_NAME', '')
                  }
                }}
              />
            )}
            <FieldError id={`${formId}-uom-id-error`} message={errors.UOM_ID} />
          </div>

          {/* 3. Item Store (Mandatory Multiselect) */}
          <div>
            <label
              htmlFor={`${formId}-item-store`}
              className={'block text-xs font-semibold text-gray-700 mb-1'}
            >
              Item Store <span className={'text-rose-500 font-bold ml-0.5'}>*</span>
            </label>
            <SearchableMultiSelect
              id={`${formId}-item-store`}
              name={'ITEM_STORE_ID'}
              value={String(values.ITEM_STORE_ID || '')}
              placeholder={'--Select Item Store--'}
              error={Boolean(errors.ITEM_STORE_ID)}
              readOnly={readOnly}
              options={storeOptions}
              fallbackDisplay={values.ITEM_STORE_NAME || ''}
              onChange={(commaSeparated, nextStoreIds) => {
                onChange('ITEM_STORE_ID', commaSeparated || '')
                const selectedLabels = (nextStoreIds || [])
                  .map((sid) => storeOptions.find((o) => String(o.value) === String(sid))?.label)
                  .filter(Boolean)
                onChange('ITEM_STORE_NAME', selectedLabels.join(', '))

                // Filter existing selected warehouses to keep only those belonging to selected stores
                if (!nextStoreIds || nextStoreIds.length === 0) {
                  onChange('ITEM_WAREHOUSE_ID', '')
                  onChange('ITEM_WAREHOUSE_NAME', '')
                } else {
                  const validWarehouseIds = new Set(
                    warehouseOptions
                      .filter((w) =>
                        (w.storeIds || []).some((sid) => nextStoreIds.includes(String(sid))),
                      )
                      .map((w) => String(w.value)),
                  )
                  const keptWarehouses = String(values.ITEM_WAREHOUSE_ID || '')
                    .split(',')
                    .map((x) => x.trim())
                    .filter((wid) => wid && validWarehouseIds.has(wid))
                  onChange('ITEM_WAREHOUSE_ID', keptWarehouses.join(','))
                  const keptLabels = keptWarehouses
                    .map((wid) => warehouseOptions.find((o) => String(o.value) === wid)?.label)
                    .filter(Boolean)
                  onChange('ITEM_WAREHOUSE_NAME', keptLabels.join(', '))
                }
              }}
            />
            <FieldError id={`${formId}-item-store-error`} message={errors.ITEM_STORE_ID} />
          </div>

          {/* 4. Asset Owner (Shown & Mandatory only when Is Asset ? == Yes) */}
          {isAssetItem && (
            <div>
              <label
                htmlFor={`${formId}-asset-owner`}
                className={'block text-xs font-semibold text-gray-700 mb-1'}
              >
                Asset Owner <span className={'text-rose-500 font-bold ml-0.5'}>*</span>
              </label>
              {readOnly ? (
                <div className={'h-8 px-2.5 py-1 bg-gray-100 text-gray-700 rounded text-xs flex items-center border border-gray-200 font-medium'}>
                  {values.ASSET_OWNER_NAME ||
                    assetOwnerOptions.find((o) => String(o.value) === String(values.ASSET_OWNER_ID))?.label ||
                    '-'}
                </div>
              ) : (
                <SearchableSelect hidePlaceholderOption
                  id={`${formId}-asset-owner`}
                  name={'ASSET_OWNER_ID'}
                  value={String(values.ASSET_OWNER_ID || '')}
                  placeholder={'--Select Asset Owner--'}
                  error={Boolean(errors.ASSET_OWNER_ID)}
                  inputClassName={'h-8'}
                  options={assetOwnerOptions}
                  fallbackDisplay={values.ASSET_OWNER_NAME || ''}
                  onChange={(val) => {
                    onChange('ASSET_OWNER_ID', val || '')
                    const opt = assetOwnerOptions.find((o) => String(o.value) === String(val))
                    if (opt) {
                      onChange('ASSET_OWNER_NAME', opt.label)
                    } else if (!val) {
                      onChange('ASSET_OWNER_NAME', '')
                    }
                  }}
                />
              )}
              <FieldError id={`${formId}-asset-owner-error`} message={errors.ASSET_OWNER_ID} />
            </div>
          )}
        </div>

        {/* Row 2: Controls Grid: Switches (All Optional) */}
        <div className={'flex flex-wrap gap-x-6 gap-y-4 pt-1 items-start'}>
          {/* 3. Is Asset ? (Default No) */}
          <div>
            <span className={'block text-xs font-semibold text-gray-700 mb-1'}>
              Is Asset ?
            </span>
            {readOnly ? (
              <span
                className={`inline-flex items-center px-2.5 py-0.5 rounded text-xs font-semibold ${isCheckedFlag(values.IS_ASSET_ITEM)
                  ? 'bg-teal-50 text-teal-700 border border-teal-200'
                  : 'bg-gray-100 text-gray-600 border border-gray-200'
                  }`}
              >
                {isCheckedFlag(values.IS_ASSET_ITEM) ? 'Yes' : 'No'}
              </span>
            ) : (
              <div className={'flex items-center h-8'}>
                <label className={'erp-switch-field cursor-pointer !h-8 !w-auto !text-xs gap-2 flex items-center'}>
                  <input
                    id={`${formId}-asset`}
                    className={'erp-switch-control'}
                    type={'checkbox'}
                    role={'switch'}
                    name={'IS_ASSET_ITEM'}
                    checked={isCheckedFlag(values.IS_ASSET_ITEM)}
                    onChange={(e) => onChange('IS_ASSET_ITEM', e.target.checked ? '1' : '0')}
                  />
                  <span className={'text-xs font-medium text-gray-700 select-none'}>
                    {isCheckedFlag(values.IS_ASSET_ITEM) ? 'Yes' : 'No'}
                  </span>
                </label>
              </div>
            )}
          </div>

          {/* 4. Is Sales Item ? (Default No) */}
          <div>
            <span className={'block text-xs font-semibold text-gray-700 mb-1'}>
              Is Sales Item ?
            </span>
            {readOnly ? (
              <span
                className={`inline-flex items-center px-2.5 py-0.5 rounded text-xs font-semibold ${isCheckedFlag(values.IS_SALES_ITEM)
                  ? 'bg-teal-50 text-teal-700 border border-teal-200'
                  : 'bg-gray-100 text-gray-600 border border-gray-200'
                  }`}
              >
                {isCheckedFlag(values.IS_SALES_ITEM) ? 'Yes' : 'No'}
              </span>
            ) : (
              <div className={'flex items-center h-8'}>
                <label className={'erp-switch-field cursor-pointer !h-8 !w-auto !text-xs gap-2 flex items-center'}>
                  <input
                    id={`${formId}-sales`}
                    className={'erp-switch-control'}
                    type={'checkbox'}
                    role={'switch'}
                    name={'IS_SALES_ITEM'}
                    checked={isCheckedFlag(values.IS_SALES_ITEM)}
                    onChange={(e) => onChange('IS_SALES_ITEM', e.target.checked ? '1' : '0')}
                  />
                  <span className={'text-xs font-medium text-gray-700 select-none'}>
                    {isCheckedFlag(values.IS_SALES_ITEM) ? 'Yes' : 'No'}
                  </span>
                </label>
              </div>
            )}
          </div>

          {/* 4b. Sales Warranty (Visible only when Is Sales Item ? == Yes; Default No) */}
          {isSalesItem && (
            <div>
              <span className={'block text-xs font-semibold text-gray-700 mb-1'}>
                Sales Warranty
              </span>
              {readOnly ? (
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded text-xs font-semibold ${isCheckedFlag(values.SALES_WARRANTY)
                    ? 'bg-teal-50 text-teal-700 border border-teal-200'
                    : 'bg-gray-100 text-gray-600 border border-gray-200'
                    }`}
                >
                  {isCheckedFlag(values.SALES_WARRANTY) ? 'Yes' : 'No'}
                </span>
              ) : (
                <div className={'flex items-center h-8'}>
                  <label className={'erp-switch-field cursor-pointer !h-8 !w-auto !text-xs gap-2 flex items-center'}>
                    <input
                      id={`${formId}-sales-warranty`}
                      className={'erp-switch-control'}
                      type={'checkbox'}
                      role={'switch'}
                      name={'SALES_WARRANTY'}
                      checked={isCheckedFlag(values.SALES_WARRANTY)}
                      onChange={(e) => {
                        const checked = e.target.checked
                        onChange('SALES_WARRANTY', checked ? '1' : '0')
                        if (checked) {
                          setActiveTab('sales_warranty')
                        }
                      }}
                    />
                    <span className={'text-xs font-medium text-gray-700 select-none'}>
                      {isCheckedFlag(values.SALES_WARRANTY) ? 'Yes' : 'No'}
                    </span>
                  </label>
                </div>
              )}
            </div>
          )}

          {/* 4c. Sales Guarantee (Visible only when Is Sales Item ? == Yes; Default No) */}
          {isSalesItem && (
            <div>
              <span className={'block text-xs font-semibold text-gray-700 mb-1'}>
                Sales Guarantee
              </span>
              {readOnly ? (
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded text-xs font-semibold ${isCheckedFlag(values.SALES_GUARANTEE)
                    ? 'bg-teal-50 text-teal-700 border border-teal-200'
                    : 'bg-gray-100 text-gray-600 border border-gray-200'
                    }`}
                >
                  {isCheckedFlag(values.SALES_GUARANTEE) ? 'Yes' : 'No'}
                </span>
              ) : (
                <div className={'flex items-center h-8'}>
                  <label className={'erp-switch-field cursor-pointer !h-8 !w-auto !text-xs gap-2 flex items-center'}>
                    <input
                      id={`${formId}-sales-guarantee`}
                      className={'erp-switch-control'}
                      type={'checkbox'}
                      role={'switch'}
                      name={'SALES_GUARANTEE'}
                      checked={isCheckedFlag(values.SALES_GUARANTEE)}
                      onChange={(e) => {
                        const checked = e.target.checked
                        onChange('SALES_GUARANTEE', checked ? '1' : '0')
                        if (checked) {
                          setActiveTab('sales_guarantee')
                        }
                      }}
                    />
                    <span className={'text-xs font-medium text-gray-700 select-none'}>
                      {isCheckedFlag(values.SALES_GUARANTEE) ? 'Yes' : 'No'}
                    </span>
                  </label>
                </div>
              )}
            </div>
          )}

          {/* 4d. Sales Rate (Visible only when Is Sales Item ? == Yes; Item wise / Attribute wise) */}
          {isSalesItem && (
            <div>
              <span className={'block text-xs font-semibold text-gray-700 mb-1'}>
                Sales Rate
              </span>
              {readOnly ? (
                <span
                  className={
                    'inline-flex items-center px-2.5 py-0.5 rounded text-xs font-semibold bg-teal-50 text-teal-700 border border-teal-200'
                  }
                >
                  {salesRateType}
                </span>
              ) : (
                <div className={'flex items-center h-8'}>
                  <label className={'erp-switch-field cursor-pointer !h-8 !w-auto !text-xs gap-2 flex items-center'}>
                    <input
                      id={`${formId}-sales-rate`}
                      className={'erp-switch-control'}
                      type={'checkbox'}
                      role={'switch'}
                      name={'SALES_RATE_TYPE'}
                      checked={isAttributeWiseSalesRate}
                      onChange={(e) => {
                        const isAttrWise = e.target.checked
                        onChange('SALES_RATE_TYPE', isAttrWise ? 'Attribute wise' : 'Item wise')
                        setActiveTab(isAttrWise ? 'item_attribute' : 'item_rate')
                      }}
                    />
                    <span className={'text-xs font-medium text-gray-700 select-none'}>
                      {salesRateType}
                    </span>
                  </label>
                </div>
              )}
            </div>
          )}

          {/* 5. is Import Item ? (Default No) */}
          <div>
            <span className={'block text-xs font-semibold text-gray-700 mb-1'}>
              is Import Item ?
            </span>
            {readOnly ? (
              <span
                className={`inline-flex items-center px-2.5 py-0.5 rounded text-xs font-semibold ${isCheckedFlag(values.IS_IMPORT_ITEM)
                  ? 'bg-teal-50 text-teal-700 border border-teal-200'
                  : 'bg-gray-100 text-gray-600 border border-gray-200'
                  }`}
              >
                {isCheckedFlag(values.IS_IMPORT_ITEM) ? 'Yes' : 'No'}
              </span>
            ) : (
              <div className={'flex items-center h-8'}>
                <label className={'erp-switch-field cursor-pointer !h-8 !w-auto !text-xs gap-2 flex items-center'}>
                  <input
                    id={`${formId}-import`}
                    className={'erp-switch-control'}
                    type={'checkbox'}
                    role={'switch'}
                    name={'IS_IMPORT_ITEM'}
                    checked={isCheckedFlag(values.IS_IMPORT_ITEM)}
                    onChange={(e) => onChange('IS_IMPORT_ITEM', e.target.checked ? '1' : '0')}
                  />
                  <span className={'text-xs font-medium text-gray-700 select-none'}>
                    {isCheckedFlag(values.IS_IMPORT_ITEM) ? 'Yes' : 'No'}
                  </span>
                </label>
              </div>
            )}
          </div>

          {/* 6. Is Set Item ? (Default No) */}
          <div>
            <span className={'block text-xs font-semibold text-gray-700 mb-1'}>
              Is Set Item ?
            </span>
            {readOnly ? (
              <span
                className={`inline-flex items-center px-2.5 py-0.5 rounded text-xs font-semibold ${isCheckedFlag(values.IS_SET_ITEM)
                  ? 'bg-teal-50 text-teal-700 border border-teal-200'
                  : 'bg-gray-100 text-gray-600 border border-gray-200'
                  }`}
              >
                {isCheckedFlag(values.IS_SET_ITEM) ? 'Yes' : 'No'}
              </span>
            ) : (
              <div className={'flex items-center h-8'}>
                <label className={'erp-switch-field cursor-pointer !h-8 !w-auto !text-xs gap-2 flex items-center'}>
                  <input
                    id={`${formId}-set`}
                    className={'erp-switch-control'}
                    type={'checkbox'}
                    role={'switch'}
                    name={'IS_SET_ITEM'}
                    checked={isCheckedFlag(values.IS_SET_ITEM)}
                    onChange={(e) => {
                      const nextVal = e.target.checked ? '1' : '0'
                      onChange('IS_SET_ITEM', nextVal)
                      if (!e.target.checked && activeTab === 'set') {
                        setActiveTab('specification')
                      }
                    }}
                  />
                  <span className={'text-xs font-medium text-gray-700 select-none'}>
                    {isCheckedFlag(values.IS_SET_ITEM) ? 'Yes' : 'No'}
                  </span>
                </label>
              </div>
            )}
          </div>

          {/* 7. Is Active? (Default Active) */}
          <div>
            <span className={'block text-xs font-semibold text-gray-700 mb-1'}>
              Is Active?
            </span>
            {readOnly ? (
              <span
                className={`inline-flex items-center px-2.5 py-0.5 rounded text-xs font-semibold ${String(values.STATUS ?? '1') === '1'
                  ? 'bg-[#32c497] text-white'
                  : 'bg-[#fa5c70] text-white'
                  }`}
              >
                {String(values.STATUS ?? '1') === '1' ? 'Active' : 'Inactive'}
              </span>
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

      {/* Section 2: Tab Navigation & Content */}
      <div className={'bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden'}>
        {/* Tab Headers */}
        <div className={'border-b border-gray-200 bg-gray-50/80 px-4 pt-2.5 flex flex-wrap gap-1'}>
          {tabs.map((tab) => {
            const isActive = effectiveActiveTab === tab.id
            return (
              <button
                key={tab.id}
                type={'button'}
                onClick={() => setActiveTab(tab.id)}
                className={[
                  'inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-t border-b-2 -mb-[1px] transition-colors cursor-pointer select-none',
                  isActive
                    ? 'bg-[#038b8d] text-white border-[#038b8d] shadow-xs'
                    : 'text-gray-600 hover:text-gray-900 border-transparent hover:bg-gray-100/70',
                ].join(' ')}
              >
                {tab.label}
                {tab.count !== undefined && tab.count > 0 && (
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${isActive
                      ? 'bg-white/20 text-white'
                      : 'bg-gray-200 text-gray-600'
                      }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            )
          })}
        </div>

        {/* Tab Body */}
        <div className={'p-5'}>
          {/* Tab 1: Item Specification */}
          {!isSetItem && effectiveActiveTab === 'specification' && (
            <div className={'space-y-4'}>
              <div className={'flex items-center justify-between pb-2 border-b border-gray-100'}>
                <div className={'flex items-center gap-2'}>
                  <div className={'w-1.5 h-4 bg-[#038b8d] rounded-full'} />
                  <h3 className={'text-sm font-semibold text-gray-800 tracking-tight'}>
                    Item Specification
                  </h3>
                  {!readOnly && (
                    <span className={'text-xs text-gray-500 italic hidden sm:inline ml-2'}>
                      Drag <span className={'font-bold text-teal-700 select-none'}>≡</span> to reorder rows
                    </span>
                  )}
                </div>
                {!readOnly && (
                  <div className={'flex items-center gap-2'}>
                    <button
                      type={'button'}
                      onClick={() => setIsNewSpecModalOpen(true)}
                      className={
                        'inline-flex items-center gap-1 h-7 px-3 bg-[#026b6d] hover:bg-[#025557] text-white rounded text-xs font-semibold cursor-pointer transition-colors shadow-xs'
                      }
                      title={'Add new specification into item_specification table'}
                    >
                      <span className={'text-sm font-bold leading-none'}>+</span> New Specification
                    </button>
                  </div>
                )}
              </div>

              <div className={'overflow-x-auto'}>
                <table className={'w-full text-left border-collapse text-xs'}>
                  <thead>
                    <tr className={'bg-gray-100/75 border-b border-gray-200 text-gray-700 font-semibold select-none'}>
                      {!readOnly && (
                        <th className={'py-2.5 px-2 w-10 text-center'} title={'Drag to reorder'}>
                          ≡
                        </th>
                      )}
                      <th className={'py-2.5 px-3 w-16 text-center'}>SL No</th>
                      <th className={'py-2.5 px-3 min-w-[240px]'}>Item Specification</th>
                      <th className={'py-2.5 px-3 w-36 text-center'}>Is Active?</th>
                      {!readOnly && (
                        <th className={'py-2.5 px-3 w-28 text-center'}>Action</th>
                      )}
                    </tr>
                  </thead>
                  <tbody className={'divide-y divide-gray-100'}>
                    {itemSpecifications.length === 0 ? (
                      <tr>
                        <td
                          colSpan={readOnly ? 3 : 5}
                          className={'py-6 text-center text-gray-400 italic'}
                        >
                          {readOnly
                            ? 'No item specifications mapped.'
                            : 'No specifications added yet. Click "+ Add More" to add specifications.'}
                        </td>
                      </tr>
                    ) : (
                      itemSpecifications.map((row, index) => {
                        const specIdStr = String(row.ITEM_SPEC_ID || '')
                        const selectedOpt = specOptions.find((o) => String(o.value) === specIdStr)
                        const rowError = errors[`ITEM_SPEC_${index}`]
                        const isDragTarget = dragOverIndex === index
                        const isDragging = draggedIndex === index

                        return (
                          <tr
                            key={row._key || row.ID || index}
                            onDragOver={(e) => {
                              if (readOnly) return
                              e.preventDefault()
                              e.dataTransfer.dropEffect = 'move'
                              if (dragOverIndex !== index) setDragOverIndex(index)
                            }}
                            onDragLeave={() => {
                              if (readOnly) return
                              if (dragOverIndex === index) setDragOverIndex(null)
                            }}
                            onDrop={(e) => {
                              if (readOnly) return
                              e.preventDefault()
                              handleDrop(index)
                            }}
                            className={[
                              'transition-colors',
                              isDragTarget ? 'bg-teal-50 border-t-2 border-teal-500' : 'hover:bg-gray-50/70',
                              isDragging ? 'opacity-40' : '',
                            ].join(' ')}
                          >
                            {/* Drag Handle (≡) */}
                            {!readOnly && (
                              <td className={'py-2 px-2 text-center align-middle'}>
                                <button
                                  type={'button'}
                                  draggable
                                  onDragStart={(e) => {
                                    e.dataTransfer.effectAllowed = 'move'
                                    setDraggedIndex(index)
                                  }}
                                  onDragEnd={() => {
                                    setDraggedIndex(null)
                                    setDragOverIndex(null)
                                  }}
                                  className={
                                    'cursor-grab active:cursor-grabbing p-1 text-gray-400 hover:text-teal-700 hover:bg-gray-100 rounded text-base font-bold leading-none select-none transition-colors'
                                  }
                                  title={'Drag to reorder row'}
                                  aria-label={`Drag row ${index + 1}`}
                                >
                                  ≡
                                </button>
                              </td>
                            )}

                            {/* 1. SL No */}
                            <td className={'py-2 px-3 text-center align-middle font-medium text-gray-700'}>
                              {index + 1}
                            </td>

                            {/* 2. Item Specification */}
                            <td className={'py-2 px-3 align-middle'}>
                              {readOnly ? (
                                <span className={'font-medium text-gray-800'}>
                                  {row.ITEM_SPEC_NAME || selectedOpt?.label || '-'}
                                </span>
                              ) : (
                                <div>
                                  <SearchableSelect hidePlaceholderOption
                                    id={`item-spec-${index}`}
                                    name={`SPECIFICATION_${index}`}
                                    value={specIdStr}
                                    placeholder={'--Select Item Specification--'}
                                    error={Boolean(rowError)}
                                    inputClassName={'h-8'}
                                    options={getAvailableSpecOptions(index)}
                                    fallbackDisplay={row.ITEM_SPEC_NAME || selectedOpt?.label || ''}
                                    onChange={(nextValue) => {
                                      const opt = specOptions.find(
                                        (o) => String(o.value) === String(nextValue),
                                      )
                                      onSpecChange(index, 'ITEM_SPEC_ID', nextValue || '')
                                      if (opt) {
                                        onSpecChange(index, 'ITEM_SPEC_NAME', opt.label)
                                      }
                                    }}
                                  />
                                  <FieldError id={`item-spec-err-${index}`} message={rowError} />
                                </div>
                              )}
                            </td>

                            {/* 3. Is Active? */}
                            <td className={'py-2 px-3 text-center align-middle'}>
                              {readOnly ? (
                                <span
                                  className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold ${String(row.STATUS ?? '1') === '1'
                                    ? 'bg-[#32c497] text-white'
                                    : 'bg-[#fa5c70] text-white'
                                    }`}
                                >
                                  {String(row.STATUS ?? '1') === '1' ? 'Active' : 'Inactive'}
                                </span>
                              ) : (
                                <div className={'flex items-center justify-center'}>
                                  <label className={'erp-switch-field cursor-pointer !h-auto !w-auto !text-xs gap-2 flex items-center'}>
                                    <input
                                      id={`item-spec-status-${index}`}
                                      className={'erp-switch-control'}
                                      type={'checkbox'}
                                      role={'switch'}
                                      name={`SPEC_STATUS_${index}`}
                                      checked={String(row.STATUS ?? '1') === '1'}
                                      onChange={(e) =>
                                        onSpecChange(index, 'STATUS', e.target.checked ? '1' : '0')
                                      }
                                    />
                                    <span className={'text-xs font-medium text-gray-700 select-none'}>
                                      {String(row.STATUS ?? '1') === '1' ? 'Active' : 'Inactive'}
                                    </span>
                                  </label>
                                </div>
                              )}
                            </td>

                            {/* 4. Action: Remove */}
                            {!readOnly && (
                              <td className={'py-2 px-3 text-center align-middle'}>
                                <button
                                  type={'button'}
                                  onClick={() => onRemoveSpecification(index)}
                                  className={
                                    'inline-flex items-center px-2.5 py-1 text-xs font-medium text-rose-600 hover:text-rose-800 hover:bg-rose-50 rounded transition-colors'
                                  }
                                >
                                  Remove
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
                <div className={'flex items-center justify-between pt-2 border-t border-gray-100'}>
                  <div className={'flex items-center gap-2'}>
                    <button
                      type={'button'}
                      onClick={onAddSpecification}
                      className={
                        'inline-flex items-center gap-1.5 h-7 px-3 bg-[#038b8d] hover:bg-[#027577] text-white rounded text-xs font-semibold cursor-pointer transition-colors shadow-xs'
                      }
                    >
                      <span className={'text-sm font-bold leading-none'}>+</span> Add More
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Tab 2: Item Set */}
          {isSetItem && effectiveActiveTab === 'set' && (
            <div className={'space-y-4'}>
              <div className={'flex items-center justify-between pb-2 border-b border-gray-100'}>
                <div className={'flex items-center gap-2'}>
                  <div className={'w-1.5 h-4 bg-[#038b8d] rounded-full'} />
                  <h3 className={'text-sm font-semibold text-gray-800 tracking-tight'}>
                    Item Set
                  </h3>
                  {!readOnly && (
                    <span className={'text-xs text-gray-500 italic hidden sm:inline ml-2'}>
                      Drag <span className={'font-bold text-teal-700 select-none'}>≡</span> to reorder rows
                    </span>
                  )}
                </div>
                {!readOnly && (
                  <button
                    type={'button'}
                    onClick={onAddSetRow}
                    className={
                      'inline-flex items-center gap-1 h-7 px-3 bg-[#038b8d] hover:bg-[#027577] text-white rounded text-xs font-semibold cursor-pointer transition-colors shadow-xs'
                    }
                  >
                    <span className={'text-sm font-bold leading-none'}>+</span> Add More
                  </button>
                )}
              </div>

              {!isCheckedFlag(values.IS_SET_ITEM) && (
                <div className={'p-2.5 bg-amber-50 border border-amber-200 rounded text-xs text-amber-800 flex items-center justify-between'}>
                  <span>
                    Note: <strong>Is Set Item ?</strong> is currently set to <strong>No</strong> in Item Information.
                  </span>
                  {!readOnly && (
                    <button
                      type={'button'}
                      onClick={() => onChange('IS_SET_ITEM', '1')}
                      className={'text-xs font-semibold text-[#038b8d] hover:underline ml-2'}
                    >
                      Set to Yes
                    </button>
                  )}
                </div>
              )}

              <div className={'overflow-x-auto'}>
                <table className={'w-full text-left border-collapse text-xs'}>
                  <thead>
                    <tr className={'bg-gray-100/75 border-b border-gray-200 text-gray-700 font-semibold select-none'}>
                      {!readOnly && (
                        <th className={'py-2.5 px-2 w-10 text-center'} title={'Drag to reorder'}>
                          ≡
                        </th>
                      )}
                      <th className={'py-2.5 px-3 w-16 text-center'}>SL No</th>
                      <th className={'py-2.5 px-3 min-w-[240px]'}>Item</th>
                      <th className={'py-2.5 px-3 w-36 text-center'}>Is Active?</th>
                      {!readOnly && (
                        <th className={'py-2.5 px-3 w-28 text-center'}>Action</th>
                      )}
                    </tr>
                  </thead>
                  <tbody className={'divide-y divide-gray-100'}>
                    {itemSets.length === 0 ? (
                      <tr>
                        <td
                          colSpan={readOnly ? 3 : 5}
                          className={'py-6 text-center text-gray-400 italic'}
                        >
                          {readOnly
                            ? 'No items mapped in set.'
                            : 'No items added yet. Click "+ Add More" to add items.'}
                        </td>
                      </tr>
                    ) : (
                      itemSets.map((row, index) => {
                        const itemIdStr = String(row.ITEM_ID || '')
                        const selectedOpt = itemOptions.find((o) => String(o.value) === itemIdStr)
                        const rowError = errors[`SET_ITEM_${index}`]
                        const isDragTarget = dragOverSetIndex === index
                        const isDragging = draggedSetIndex === index

                        return (
                          <tr
                            key={row._key || row.ID || index}
                            onDragOver={(e) => {
                              if (readOnly) return
                              e.preventDefault()
                              e.dataTransfer.dropEffect = 'move'
                              if (dragOverSetIndex !== index) setDragOverSetIndex(index)
                            }}
                            onDragLeave={() => {
                              if (readOnly) return
                              if (dragOverSetIndex === index) setDragOverSetIndex(null)
                            }}
                            onDrop={(e) => {
                              if (readOnly) return
                              e.preventDefault()
                              handleSetDrop(index)
                            }}
                            className={[
                              'transition-colors',
                              isDragTarget ? 'bg-teal-50 border-t-2 border-teal-500' : 'hover:bg-gray-50/70',
                              isDragging ? 'opacity-40' : '',
                            ].join(' ')}
                          >
                            {/* Drag Handle (≡) */}
                            {!readOnly && (
                              <td className={'py-2 px-2 text-center align-middle'}>
                                <button
                                  type={'button'}
                                  draggable
                                  onDragStart={(e) => {
                                    e.dataTransfer.effectAllowed = 'move'
                                    setDraggedSetIndex(index)
                                  }}
                                  onDragEnd={() => {
                                    setDraggedSetIndex(null)
                                    setDragOverSetIndex(null)
                                  }}
                                  className={
                                    'cursor-grab active:cursor-grabbing p-1 text-gray-400 hover:text-teal-700 hover:bg-gray-100 rounded text-base font-bold leading-none select-none transition-colors'
                                  }
                                  title={'Drag to reorder row'}
                                  aria-label={`Drag set item row ${index + 1}`}
                                >
                                  ≡
                                </button>
                              </td>
                            )}

                            {/* 1. SL No */}
                            <td className={'py-2 px-3 text-center align-middle font-medium text-gray-700'}>
                              {index + 1}
                            </td>

                            {/* 2. Item */}
                            <td className={'py-2 px-3 align-middle'}>
                              {readOnly ? (
                                <span className={'font-medium text-gray-800'}>
                                  {row.ITEM_NAME || selectedOpt?.label || '-'}
                                </span>
                              ) : (
                                <div>
                                  <SearchableSelect hidePlaceholderOption
                                    id={`item-set-${index}`}
                                    name={`SET_ITEM_${index}`}
                                    value={itemIdStr}
                                    placeholder={'--Select Item--'}
                                    error={Boolean(rowError)}
                                    inputClassName={'h-8'}
                                    options={getAvailableItemOptions(index)}
                                    fallbackDisplay={row.ITEM_NAME || selectedOpt?.label || ''}
                                    onChange={(nextValue) => {
                                      const opt = itemOptions.find(
                                        (o) => String(o.value) === String(nextValue),
                                      )
                                      onSetRowChange(index, 'ITEM_ID', nextValue || '')
                                      if (opt) {
                                        onSetRowChange(index, 'ITEM_NAME', opt.label)
                                      }
                                    }}
                                  />
                                  <FieldError id={`item-set-err-${index}`} message={rowError} />
                                </div>
                              )}
                            </td>

                            {/* 3. Is Active? */}
                            <td className={'py-2 px-3 text-center align-middle'}>
                              {readOnly ? (
                                <span
                                  className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold ${String(row.STATUS ?? '1') === '1'
                                    ? 'bg-[#32c497] text-white'
                                    : 'bg-[#fa5c70] text-white'
                                    }`}
                                >
                                  {String(row.STATUS ?? '1') === '1' ? 'Active' : 'Inactive'}
                                </span>
                              ) : (
                                <div className={'flex items-center justify-center'}>
                                  <label className={'erp-switch-field cursor-pointer !h-auto !w-auto !text-xs gap-2 flex items-center'}>
                                    <input
                                      id={`item-set-status-${index}`}
                                      className={'erp-switch-control'}
                                      type={'checkbox'}
                                      role={'switch'}
                                      name={`SET_STATUS_${index}`}
                                      checked={String(row.STATUS ?? '1') === '1'}
                                      onChange={(e) =>
                                        onSetRowChange(index, 'STATUS', e.target.checked ? '1' : '0')
                                      }
                                    />
                                    <span className={'text-xs font-medium text-gray-700 select-none'}>
                                      {String(row.STATUS ?? '1') === '1' ? 'Active' : 'Inactive'}
                                    </span>
                                  </label>
                                </div>
                              )}
                            </td>

                            {/* 4. Action: Remove */}
                            {!readOnly && (
                              <td className={'py-2 px-3 text-center align-middle'}>
                                <button
                                  type={'button'}
                                  onClick={() => onRemoveSetRow(index)}
                                  className={
                                    'inline-flex items-center px-2.5 py-1 text-xs font-medium text-rose-600 hover:text-rose-800 hover:bg-rose-50 rounded transition-colors'
                                  }
                                >
                                  Remove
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
                <div className={'flex items-center justify-between pt-2 border-t border-gray-100'}>
                  <button
                    type={'button'}
                    onClick={onAddSetRow}
                    className={
                      'inline-flex items-center gap-1.5 h-7 px-3 bg-[#038b8d] hover:bg-[#027577] text-white rounded text-xs font-semibold cursor-pointer transition-colors shadow-xs'
                    }
                  >
                    <span className={'text-sm font-bold leading-none'}>+</span> Add More
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Tab 3: Asset Management */}
          {isAssetItem && effectiveActiveTab === 'asset' && (
            <div className={'space-y-4'}>
              <div className={'flex items-center gap-2 pb-2 border-b border-gray-100'}>
                <div className={'w-1.5 h-4 bg-[#038b8d] rounded-full'} />
                <h3 className={'text-sm font-semibold text-gray-800 tracking-tight'}>
                  Asset Management
                </h3>
              </div>

              {/* Row 1: Depreciation Method, Useful Life (Months), Depreciation Rate (%), Depreciation Frequency */}
              <div className={'grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4'}>
                {/* Depreciation Method */}
                <div>
                  <label
                    htmlFor={`${formId}-depr-method`}
                    className={'block text-xs font-semibold text-gray-700 mb-1'}
                  >
                    Depreciation Method
                  </label>
                  {readOnly ? (
                    <div className={'h-8 px-2.5 py-1 bg-gray-100 text-gray-700 rounded text-xs flex items-center border border-gray-200'}>
                      {values.DEPRICIATION_METHOD_NAME ||
                        deprMethodOptions.find((o) => String(o.value) === String(values.DEPRICIATION_METHOD_ID))?.label ||
                        '-'}
                    </div>
                  ) : (
                    <SearchableSelect hidePlaceholderOption
                      id={`${formId}-depr-method`}
                      name={'DEPRICIATION_METHOD_ID'}
                      value={String(values.DEPRICIATION_METHOD_ID || '')}
                      placeholder={'--Select Depreciation Method--'}
                      inputClassName={'h-8'}
                      options={deprMethodOptions}
                      fallbackDisplay={values.DEPRICIATION_METHOD_NAME || ''}
                      onChange={(val) => {
                        onChange('DEPRICIATION_METHOD_ID', val || '')
                        const opt = deprMethodOptions.find((o) => String(o.value) === String(val))
                        if (opt) {
                          onChange('DEPRICIATION_METHOD_NAME', opt.label)
                        } else if (!val) {
                          onChange('DEPRICIATION_METHOD_NAME', '')
                        }
                      }}
                    />
                  )}
                </div>

                {/* Useful Life (Months) */}
                <div>
                  <label
                    htmlFor={`${formId}-useful-life`}
                    className={'block text-xs font-semibold text-gray-700 mb-1'}
                  >
                    Useful Life (Months)
                  </label>
                  <input
                    id={`${formId}-useful-life`}
                    name={'USEFUL_LIFE'}
                    type={'number'}
                    min={'0'}
                    step={'1'}
                    readOnly={readOnly}
                    value={values.USEFUL_LIFE ?? ''}
                    onChange={(e) => onChange('USEFUL_LIFE', e.target.value)}
                    placeholder={'e.g. 60'}
                    className={inputClass(errors.USEFUL_LIFE, readOnly)}
                  />
                </div>

                {/* Depreciation Rate (%) */}
                <div>
                  <label
                    htmlFor={`${formId}-depr-rate`}
                    className={'block text-xs font-semibold text-gray-700 mb-1'}
                  >
                    Depreciation Rate (%)
                  </label>
                  <input
                    id={`${formId}-depr-rate`}
                    name={'DEPRECIATION_RATE'}
                    type={'number'}
                    min={'0'}
                    max={'100'}
                    step={'0.01'}
                    readOnly={readOnly}
                    value={values.DEPRECIATION_RATE ?? ''}
                    onChange={(e) => onChange('DEPRECIATION_RATE', e.target.value)}
                    placeholder={'e.g. 10.00'}
                    className={inputClass(errors.DEPRECIATION_RATE, readOnly)}
                  />
                </div>

                {/* Depreciation Frequency */}
                <div>
                  <label
                    htmlFor={`${formId}-depr-freq`}
                    className={'block text-xs font-semibold text-gray-700 mb-1'}
                  >
                    Depreciation Frequency
                  </label>
                  {readOnly ? (
                    <div className={'h-8 px-2.5 py-1 bg-gray-100 text-gray-700 rounded text-xs flex items-center border border-gray-200'}>
                      {values.DEPRECIATION_FREQUENCY || '-'}
                    </div>
                  ) : (
                    <SearchableSelect hidePlaceholderOption
                      id={`${formId}-depr-freq`}
                      name={'DEPRECIATION_FREQUENCY'}
                      value={values.DEPRECIATION_FREQUENCY || ''}
                      placeholder={'--Select Depreciation Frequency--'}
                      inputClassName={'h-8'}
                      options={depreciationFrequencyOptions}
                      fallbackDisplay={values.DEPRECIATION_FREQUENCY || ''}
                      onChange={(val) => onChange('DEPRECIATION_FREQUENCY', val || '')}
                    />
                  )}
                </div>
              </div>

              {/* Row 2: Asset Nature */}
              <div className={'grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4'}>
                <div>
                  <label
                    htmlFor={`${formId}-asset-nature`}
                    className={'block text-xs font-semibold text-gray-700 mb-1'}
                  >
                    Asset Nature
                  </label>
                  {readOnly ? (
                    <div className={'h-8 px-2.5 py-1 bg-gray-100 text-gray-700 rounded text-xs flex items-center border border-gray-200 font-medium'}>
                      {values.ASSET_NATURE || '-'}
                    </div>
                  ) : (
                    <SearchableSelect hidePlaceholderOption
                      id={`${formId}-asset-nature`}
                      name={'ASSET_NATURE'}
                      value={values.ASSET_NATURE || ''}
                      placeholder={'--Select Asset Nature--'}
                      inputClassName={'h-8'}
                      options={assetNatureOptions}
                      fallbackDisplay={values.ASSET_NATURE || ''}
                      onChange={(val) => onChange('ASSET_NATURE', val || '')}
                    />
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Tab 3b: Item Rate (Visible when Is Sales Item = Yes & Sales Rate = Item wise) */}
          {showItemRateTab && effectiveActiveTab === 'item_rate' && (
            <div className={'space-y-4'}>
              <div className={'flex items-center justify-between pb-2 border-b border-gray-100'}>
                <div className={'flex items-center gap-2'}>
                  <div className={'w-1.5 h-4 bg-[#038b8d] rounded-full'} />
                  <h3 className={'text-sm font-semibold text-gray-800 tracking-tight'}>
                    Item Rate
                  </h3>
                  {!readOnly && (
                    <span className={'text-xs text-gray-500 italic hidden sm:inline ml-2'}>
                      Drag <span className={'font-bold text-teal-700 select-none'}>≡</span> to reorder rows
                    </span>
                  )}
                </div>
                {!readOnly && (
                  <button
                    type={'button'}
                    onClick={onAddSalesRate}
                    className={
                      'inline-flex items-center px-2.5 py-1 text-xs font-semibold rounded bg-[#038b8d] hover:bg-[#027577] text-white shadow-xs focus:outline-none transition-colors cursor-pointer'
                    }
                  >
                    + Add More
                  </button>
                )}
              </div>

              <div className={'overflow-x-auto border border-gray-200 rounded-md'}>
                <table className={'min-w-full text-xs divide-y divide-gray-200'}>
                  <thead className={'bg-[#038b8d] text-white font-semibold text-xs'}>
                    <tr>
                      {!readOnly && (
                        <th className={'w-10 px-2 py-2 text-center select-none'} title={'Drag to reorder'}>
                          ≡
                        </th>
                      )}
                      <th className={'w-10 px-2 py-2 text-center'}>#</th>
                      <th className={'min-w-[160px] px-2.5 py-2 text-center'}>From Date</th>
                      <th className={'min-w-[160px] px-2.5 py-2 text-center'}>To Date</th>
                      <th className={'min-w-[140px] px-2.5 py-2 text-center'}>Rate</th>
                      <th className={'min-w-[110px] px-2.5 py-2 text-center'}>Is Active?</th>
                      {!readOnly && <th className={'w-20 px-2 py-2 text-center'}>Action</th>}
                    </tr>
                  </thead>
                  <tbody className={'divide-y divide-gray-100 bg-white'}>
                    {itemSalesRates.length === 0 ? (
                      <tr>
                        <td
                          colSpan={readOnly ? 5 : 7}
                          className={'px-3 py-6 text-center text-gray-400 bg-gray-50/50'}
                        >
                          No item rates added yet.
                          {!readOnly && ' Click "+ Add More" to add rates.'}
                        </td>
                      </tr>
                    ) : (
                      itemSalesRates.map((row, index) => {
                        const isDragTarget = dragOverSalesRateIndex === index
                        const isDragging = draggedSalesRateIndex === index
                        const rowDateError = errors[`SALES_RATE_DATE_${index}`]

                        return (
                          <tr
                            key={row._key || row.ID || index}
                            onDragOver={(e) => {
                              if (readOnly) return
                              e.preventDefault()
                              e.dataTransfer.dropEffect = 'move'
                              if (dragOverSalesRateIndex !== index) setDragOverSalesRateIndex(index)
                            }}
                            onDragLeave={() => {
                              if (readOnly) return
                              if (dragOverSalesRateIndex === index) setDragOverSalesRateIndex(null)
                            }}
                            onDrop={(e) => {
                              if (readOnly) return
                              e.preventDefault()
                              handleSalesRateDrop(index)
                            }}
                            className={[
                              'transition-colors',
                              isDragTarget
                                ? 'bg-teal-50 border-t-2 border-teal-500'
                                : index % 2 === 1
                                  ? 'bg-gray-50/40'
                                  : 'bg-white',
                              isDragging ? 'opacity-40' : '',
                            ].join(' ')}
                          >
                            {/* Drag Handle (≡) */}
                            {!readOnly && (
                              <td className={'px-2 py-1.5 text-center align-middle'}>
                                <button
                                  type={'button'}
                                  draggable
                                  onDragStart={(e) => {
                                    e.dataTransfer.effectAllowed = 'move'
                                    setDraggedSalesRateIndex(index)
                                  }}
                                  onDragEnd={() => {
                                    setDraggedSalesRateIndex(null)
                                    setDragOverSalesRateIndex(null)
                                  }}
                                  className={
                                    'cursor-grab active:cursor-grabbing p-1 text-gray-400 hover:text-teal-700 hover:bg-gray-100 rounded text-base font-bold leading-none select-none transition-colors'
                                  }
                                  title={'Drag to reorder row'}
                                  aria-label={`Drag rate row ${index + 1}`}
                                >
                                  ≡
                                </button>
                              </td>
                            )}

                            {/* # */}
                            <td className={'px-2 py-1.5 text-center text-gray-500 font-mono text-[11px]'}>
                              {index + 1}
                            </td>

                            {/* From Date (center aligned) */}
                            <td className={'px-2.5 py-1.5 text-center align-top'}>
                              {readOnly ? (
                                <span className={'block text-center font-mono text-gray-800'}>
                                  {row.FROM_DATE || '-'}
                                </span>
                              ) : (
                                <div>
                                  <input
                                    type={'date'}
                                    max={row.TO_DATE || undefined}
                                    value={row.FROM_DATE || ''}
                                    onChange={(e) =>
                                      onSalesRateChange(index, 'FROM_DATE', e.target.value)
                                    }
                                    className={inputClass(rowDateError, false, 'text-center')}
                                  />
                                  <FieldError id={`sales-rate-date-err-${index}`} message={rowDateError} />
                                </div>
                              )}
                            </td>

                            {/* To Date (center aligned) */}
                            <td className={'px-2.5 py-1.5 text-center align-top'}>
                              {readOnly ? (
                                <span className={'block text-center font-mono text-gray-800'}>
                                  {row.TO_DATE || '-'}
                                </span>
                              ) : (
                                <input
                                  type={'date'}
                                  min={row.FROM_DATE || undefined}
                                  value={row.TO_DATE || ''}
                                  onChange={(e) =>
                                    onSalesRateChange(index, 'TO_DATE', e.target.value)
                                  }
                                  className={inputClass(rowDateError, false, 'text-center')}
                                />
                              )}
                            </td>

                            {/* Rate (right aligned) */}
                            <td className={'px-2.5 py-1.5 text-right'}>
                              {readOnly ? (
                                <span className={'block text-right font-mono text-gray-800'}>
                                  {row.RATE !== '' && row.RATE != null
                                    ? Number(row.RATE).toFixed(2)
                                    : '-'}
                                </span>
                              ) : (
                                <input
                                  type={'number'}
                                  step={'0.01'}
                                  min={'0'}
                                  value={row.RATE ?? ''}
                                  onChange={(e) =>
                                    onSalesRateChange(index, 'RATE', e.target.value)
                                  }
                                  placeholder={'0.00'}
                                  className={inputClass(false, false, 'text-right')}
                                />
                              )}
                            </td>

                            {/* Is Active? */}
                            <td className={'px-2.5 py-1.5'}>
                              <div className={'flex items-center justify-center'}>
                                <label
                                  className={`erp-switch-field justify-center !h-auto !w-auto !text-xs gap-2 ${readOnly ? 'cursor-not-allowed opacity-90' : 'cursor-pointer'
                                    }`}
                                >
                                  <input
                                    id={`sales-rate-status-${index}`}
                                    name={`SALES_RATE_STATUS_${index}`}
                                    className={'erp-switch-control'}
                                    type={'checkbox'}
                                    role={'switch'}
                                    checked={String(row.STATUS ?? '1') === '1'}
                                    disabled={readOnly}
                                    aria-label={`Rate row ${index + 1} status`}
                                    onChange={(e) => {
                                      if (readOnly) return
                                      onSalesRateChange(
                                        index,
                                        'STATUS',
                                        e.target.checked ? '1' : '0',
                                      )
                                    }}
                                  />
                                  <span className={'text-xs font-medium text-gray-700 select-none'}>
                                    {String(row.STATUS ?? '1') === '1' ? 'Active' : 'Inactive'}
                                  </span>
                                </label>
                              </div>
                            </td>

                            {/* Action */}
                            {!readOnly && (
                              <td className={'px-2 py-1.5 text-center'}>
                                <button
                                  type={'button'}
                                  onClick={() => onRemoveSalesRate(index)}
                                  className={
                                    'px-2 py-0.5 text-[11px] font-medium text-rose-700 hover:text-rose-900 bg-rose-50 hover:bg-rose-100 rounded border border-rose-200 transition-colors cursor-pointer'
                                  }
                                >
                                  Remove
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
            </div>
          )}

          {/* Tab 3c: Item Attributes (Visible when Is Sales Item = Yes & Sales Rate = Attribute wise) */}
          {showItemAttributeTab && effectiveActiveTab === 'item_attribute' && (
            <div className={'space-y-4'}>
              <div className={'flex items-center justify-between pb-2 border-b border-gray-100'}>
                <div className={'flex items-center gap-2'}>
                  <div className={'w-1.5 h-4 bg-[#038b8d] rounded-full'} />
                  <h3 className={'text-sm font-semibold text-gray-800 tracking-tight'}>
                    Item Attributes
                  </h3>
                  {!readOnly && (
                    <span className={'text-xs text-gray-500 italic hidden sm:inline ml-2'}>
                      Drag <span className={'font-bold text-teal-700 select-none'}>≡</span> to reorder rows
                    </span>
                  )}
                </div>
                {!readOnly && (
                  <button
                    type={'button'}
                    onClick={onAddAttributeRate}
                    className={
                      'inline-flex items-center px-2.5 py-1 text-xs font-semibold rounded bg-[#038b8d] hover:bg-[#027577] text-white shadow-xs focus:outline-none transition-colors cursor-pointer'
                    }
                  >
                    + Add More
                  </button>
                )}
              </div>

              <div className={'overflow-x-auto border border-gray-200 rounded-md'}>
                <table className={'min-w-full text-xs divide-y divide-gray-200'}>
                  <thead className={'bg-[#038b8d] text-white font-semibold text-xs'}>
                    <tr>
                      {!readOnly && (
                        <th className={'w-10 px-2 py-2 text-center select-none'} title={'Drag to reorder'}>
                          ≡
                        </th>
                      )}
                      <th className={'w-10 px-2 py-2 text-center'}>#</th>
                      <th className={'min-w-[200px] px-2.5 py-2 text-center'}>
                        Attribute Name
                      </th>
                      <th className={'min-w-[110px] px-2.5 py-2 text-center'}>Price</th>
                      <th className={'min-w-[120px] px-2.5 py-2 text-center'}>Opening Stock</th>
                      <th className={'min-w-[140px] px-2.5 py-2 text-center'}>Opening Date</th>
                      <th className={'min-w-[110px] px-2.5 py-2 text-center'}>Is Active?</th>
                      {!readOnly && <th className={'w-20 px-2 py-2 text-center'}>Action</th>}
                    </tr>
                  </thead>
                  <tbody className={'divide-y divide-gray-100 bg-white'}>
                    {itemAttributeRates.length === 0 ? (
                      <tr>
                        <td
                          colSpan={readOnly ? 6 : 8}
                          className={'px-3 py-6 text-center text-gray-400 bg-gray-50/50'}
                        >
                          No item attributes added yet.
                          {!readOnly && ' Click "+ Add More" to add attributes.'}
                        </td>
                      </tr>
                    ) : (
                      itemAttributeRates.map((row, index) => {
                        const rowError = errors[`ATTR_RATE_${index}`]
                        const attrIdStr = row.ATTRIBUTE_ID ? String(row.ATTRIBUTE_ID) : ''
                        const selectedAttrOpt = attributeOptions.find(
                          (opt) => String(opt.value) === attrIdStr,
                        )
                        const selectedAttrLabel =
                          selectedAttrOpt?.label ||
                          row.ATTRIBUTE_NAME ||
                          '-'
                        const isDragTarget = dragOverAttrIndex === index
                        const isDragging = draggedAttrIndex === index

                        return (
                          <tr
                            key={row._key || row.ID || index}
                            onDragOver={(e) => {
                              if (readOnly) return
                              e.preventDefault()
                              e.dataTransfer.dropEffect = 'move'
                              if (dragOverAttrIndex !== index) setDragOverAttrIndex(index)
                            }}
                            onDragLeave={() => {
                              if (readOnly) return
                              if (dragOverAttrIndex === index) setDragOverAttrIndex(null)
                            }}
                            onDrop={(e) => {
                              if (readOnly) return
                              e.preventDefault()
                              handleAttrDrop(index)
                            }}
                            className={[
                              'transition-colors',
                              isDragTarget
                                ? 'bg-teal-50 border-t-2 border-teal-500'
                                : index % 2 === 1
                                  ? 'bg-gray-50/40'
                                  : 'bg-white',
                              isDragging ? 'opacity-40' : '',
                            ].join(' ')}
                          >
                            {/* Drag Handle (≡) */}
                            {!readOnly && (
                              <td className={'px-2 py-1.5 text-center align-middle'}>
                                <button
                                  type={'button'}
                                  draggable
                                  onDragStart={(e) => {
                                    e.dataTransfer.effectAllowed = 'move'
                                    setDraggedAttrIndex(index)
                                  }}
                                  onDragEnd={() => {
                                    setDraggedAttrIndex(null)
                                    setDragOverAttrIndex(null)
                                  }}
                                  className={
                                    'cursor-grab active:cursor-grabbing p-1 text-gray-400 hover:text-teal-700 hover:bg-gray-100 rounded text-base font-bold leading-none select-none transition-colors'
                                  }
                                  title={'Drag to reorder row'}
                                  aria-label={`Drag attribute row ${index + 1}`}
                                >
                                  ≡
                                </button>
                              </td>
                            )}

                            {/* # */}
                            <td className={'px-2 py-1.5 text-center text-gray-500 font-mono text-[11px]'}>
                              {index + 1}
                            </td>

                            {/* Attribute Name (write-enabled searchable dropdown) */}
                            <td className={'px-2.5 py-1.5'}>
                              {readOnly ? (
                                <span className={'font-semibold text-gray-800'}>
                                  {selectedAttrLabel}
                                </span>
                              ) : (
                                <div>
                                  <SearchableSelect hidePlaceholderOption
                                    id={`attr-rate-select-${index}`}
                                    name={`ATTRIBUTE_ID_${index}`}
                                    value={attrIdStr}
                                    placeholder={'--Select/Write Attribute--'}
                                    error={Boolean(rowError)}
                                    inputClassName={'h-8'}
                                    options={attributeOptions}
                                    fallbackDisplay={row.ATTRIBUTE_NAME || selectedAttrOpt?.label || ''}
                                    onChange={(nextVal) => {
                                      const opt = attributeOptions.find(
                                        (o) => String(o.value) === String(nextVal),
                                      )
                                      onAttributeRateChange(index, 'ATTRIBUTE_ID', nextVal || '')
                                      onAttributeRateChange(index, 'ATTRIBUTE_NAME', opt ? opt.label : '')
                                    }}
                                  />
                                  <FieldError id={`attr-rate-err-${index}`} message={rowError} />
                                </div>
                              )}
                            </td>

                            {/* Price (right aligned) */}
                            <td className={'px-2.5 py-1.5 text-right'}>
                              {readOnly ? (
                                <span className={'block text-right font-mono text-gray-800'}>
                                  {row.PRICE !== '' && row.PRICE != null
                                    ? Number(row.PRICE).toFixed(2)
                                    : '-'}
                                </span>
                              ) : (
                                <input
                                  type={'number'}
                                  step={'0.01'}
                                  min={'0'}
                                  value={row.PRICE ?? ''}
                                  onChange={(e) =>
                                    onAttributeRateChange(index, 'PRICE', e.target.value)
                                  }
                                  placeholder={'0.00'}
                                  className={inputClass(false, false, 'text-right')}
                                />
                              )}
                            </td>

                            {/* Opening Stock (right aligned) */}
                            <td className={'px-2.5 py-1.5 text-right'}>
                              {readOnly ? (
                                <span className={'block text-right font-mono text-gray-800'}>
                                  {row.OPENING_STOCK !== '' && row.OPENING_STOCK != null
                                    ? Number(row.OPENING_STOCK).toFixed(2)
                                    : '-'}
                                </span>
                              ) : (
                                <input
                                  type={'number'}
                                  step={'0.01'}
                                  min={'0'}
                                  value={row.OPENING_STOCK ?? ''}
                                  onChange={(e) =>
                                    onAttributeRateChange(index, 'OPENING_STOCK', e.target.value)
                                  }
                                  placeholder={'0.00'}
                                  className={inputClass(false, false, 'text-right')}
                                />
                              )}
                            </td>

                            {/* Opening Date (center aligned) */}
                            <td className={'px-2.5 py-1.5 text-center'}>
                              {readOnly ? (
                                <span className={'block text-center font-mono text-gray-800'}>
                                  {row.OPENING_DATE || '-'}
                                </span>
                              ) : (
                                <input
                                  type={'date'}
                                  value={row.OPENING_DATE || ''}
                                  onChange={(e) =>
                                    onAttributeRateChange(index, 'OPENING_DATE', e.target.value)
                                  }
                                  className={inputClass(false, false, 'text-center')}
                                />
                              )}
                            </td>

                            {/* Is Active? */}
                            <td className={'px-2.5 py-1.5'}>
                              <div className={'flex items-center'}>
                                <label
                                  className={`erp-switch-field justify-center !h-auto !w-auto !text-xs gap-2 ${readOnly ? 'cursor-not-allowed opacity-90' : 'cursor-pointer'
                                    }`}
                                >
                                  <input
                                    id={`attr-rate-status-${index}`}
                                    name={`ATTR_RATE_STATUS_${index}`}
                                    className={'erp-switch-control'}
                                    type={'checkbox'}
                                    role={'switch'}
                                    checked={String(row.STATUS ?? '1') === '1'}
                                    disabled={readOnly}
                                    aria-label={`Attribute row ${index + 1} status`}
                                    onChange={(e) => {
                                      if (readOnly) return
                                      onAttributeRateChange(
                                        index,
                                        'STATUS',
                                        e.target.checked ? '1' : '0',
                                      )
                                    }}
                                  />
                                  <span className={'text-xs font-medium text-gray-700 select-none'}>
                                    {String(row.STATUS ?? '1') === '1' ? 'Active' : 'Inactive'}
                                  </span>
                                </label>
                              </div>
                            </td>

                            {/* Action */}
                            {!readOnly && (
                              <td className={'px-2 py-1.5 text-center'}>
                                <button
                                  type={'button'}
                                  onClick={() => onRemoveAttributeRate(index)}
                                  className={
                                    'px-2 py-0.5 text-[11px] font-medium text-rose-700 hover:text-rose-900 bg-rose-50 hover:bg-rose-100 rounded border border-rose-200 transition-colors cursor-pointer'
                                  }
                                >
                                  Remove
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
            </div>
          )}

          {/* Tab 4: Import Management */}
          {isImportItem && effectiveActiveTab === 'import' && (
            <div className={'space-y-4'}>
              <div className={'flex items-center gap-2 pb-2 border-b border-gray-100'}>
                <div className={'w-1.5 h-4 bg-[#038b8d] rounded-full'} />
                <h3 className={'text-sm font-semibold text-gray-800 tracking-tight'}>
                  Import Management
                </h3>
              </div>

              {/* Row 1: HS Code, VAT Rate (%), Customs Duty Rate (%) */}
              <div className={'grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4'}>
                {/* HS Code */}
                <div>
                  <label
                    htmlFor={`${formId}-hs-code`}
                    className={'block text-xs font-semibold text-gray-700 mb-1'}
                  >
                    HS Code
                  </label>
                  <input
                    id={`${formId}-hs-code`}
                    name={'HS_CODE'}
                    type={'text'}
                    readOnly={readOnly}
                    value={values.HS_CODE ?? ''}
                    onChange={(e) => onChange('HS_CODE', e.target.value)}
                    placeholder={'e.g. 8471.30.00'}
                    className={inputClass(errors.HS_CODE, readOnly)}
                  />
                </div>

                {/* VAT Rate (%) */}
                <div>
                  <label
                    htmlFor={`${formId}-vat-rate`}
                    className={'block text-xs font-semibold text-gray-700 mb-1'}
                  >
                    VAT Rate (%)
                  </label>
                  <input
                    id={`${formId}-vat-rate`}
                    name={'VAT_RATE_PER'}
                    type={'number'}
                    min={'0'}
                    max={'100'}
                    step={'0.01'}
                    readOnly={readOnly}
                    value={values.VAT_RATE_PER ?? ''}
                    onChange={(e) => onChange('VAT_RATE_PER', e.target.value)}
                    placeholder={'e.g. 15.00'}
                    className={inputClass(errors.VAT_RATE_PER, readOnly)}
                  />
                </div>

                {/* Customs Duty Rate (%) */}
                <div>
                  <label
                    htmlFor={`${formId}-custom-duty`}
                    className={'block text-xs font-semibold text-gray-700 mb-1'}
                  >
                    Customs Duty Rate (%)
                  </label>
                  <input
                    id={`${formId}-custom-duty`}
                    name={'CUSTOM_DUTY_RATE_PER'}
                    type={'number'}
                    min={'0'}
                    max={'100'}
                    step={'0.01'}
                    readOnly={readOnly}
                    value={values.CUSTOM_DUTY_RATE_PER ?? ''}
                    onChange={(e) => onChange('CUSTOM_DUTY_RATE_PER', e.target.value)}
                    placeholder={'e.g. 5.00'}
                    className={inputClass(errors.CUSTOM_DUTY_RATE_PER, readOnly)}
                  />
                </div>
              </div>

              {/* Row 2: Supplementary Duty (%), Regulatory Duty (%), Advance Tax (%), Advance Income Tax (%) */}
              <div className={'grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4'}>
                {/* Supplementary Duty (%) */}
                <div>
                  <label
                    htmlFor={`${formId}-supp-duty`}
                    className={'block text-xs font-semibold text-gray-700 mb-1'}
                  >
                    Supplementary Duty (%)
                  </label>
                  <input
                    id={`${formId}-supp-duty`}
                    name={'SUPPLEMENTARY_DUTY_PER'}
                    type={'number'}
                    min={'0'}
                    max={'100'}
                    step={'0.01'}
                    readOnly={readOnly}
                    value={values.SUPPLEMENTARY_DUTY_PER ?? ''}
                    onChange={(e) => onChange('SUPPLEMENTARY_DUTY_PER', e.target.value)}
                    placeholder={'e.g. 0.00'}
                    className={inputClass(errors.SUPPLEMENTARY_DUTY_PER, readOnly)}
                  />
                </div>

                {/* Regulatory Duty (%) */}
                <div>
                  <label
                    htmlFor={`${formId}-reg-duty`}
                    className={'block text-xs font-semibold text-gray-700 mb-1'}
                  >
                    Regulatory Duty (%)
                  </label>
                  <input
                    id={`${formId}-reg-duty`}
                    name={'REGULATORY_DUTY_PER'}
                    type={'number'}
                    min={'0'}
                    max={'100'}
                    step={'0.01'}
                    readOnly={readOnly}
                    value={values.REGULATORY_DUTY_PER ?? ''}
                    onChange={(e) => onChange('REGULATORY_DUTY_PER', e.target.value)}
                    placeholder={'e.g. 0.00'}
                    className={inputClass(errors.REGULATORY_DUTY_PER, readOnly)}
                  />
                </div>

                {/* Advance Tax (%) */}
                <div>
                  <label
                    htmlFor={`${formId}-adv-tax`}
                    className={'block text-xs font-semibold text-gray-700 mb-1'}
                  >
                    Advance Tax (%)
                  </label>
                  <input
                    id={`${formId}-adv-tax`}
                    name={'ADVANCE_TAX_PER'}
                    type={'number'}
                    min={'0'}
                    max={'100'}
                    step={'0.01'}
                    readOnly={readOnly}
                    value={values.ADVANCE_TAX_PER ?? ''}
                    onChange={(e) => onChange('ADVANCE_TAX_PER', e.target.value)}
                    placeholder={'e.g. 5.00'}
                    className={inputClass(errors.ADVANCE_TAX_PER, readOnly)}
                  />
                </div>

                {/* Advance Income Tax (%) */}
                <div>
                  <label
                    htmlFor={`${formId}-adv-inc-tax`}
                    className={'block text-xs font-semibold text-gray-700 mb-1'}
                  >
                    Advance Income Tax (%)
                  </label>
                  <input
                    id={`${formId}-adv-inc-tax`}
                    name={'ADVANCE_INCOME_TAX_PER'}
                    type={'number'}
                    min={'0'}
                    max={'100'}
                    step={'0.01'}
                    readOnly={readOnly}
                    value={values.ADVANCE_INCOME_TAX_PER ?? ''}
                    onChange={(e) => onChange('ADVANCE_INCOME_TAX_PER', e.target.value)}
                    placeholder={'e.g. 5.00'}
                    className={inputClass(errors.ADVANCE_INCOME_TAX_PER, readOnly)}
                  />
                </div>
              </div>
            </div>
          )}

          {/* Sales Warranty Tab */}
          {effectiveActiveTab === 'sales_warranty' && isSalesWarranty && (
            <div className={'space-y-4'}>
              <div className={'flex items-center gap-2 pb-2 border-b border-gray-100'}>
                <div className={'w-1.5 h-4 bg-[#038b8d] rounded-full'} />
                <h3 className={'text-sm font-semibold text-gray-800 tracking-tight'}>
                  Sales Warranty
                </h3>
              </div>

              <div className={'grid grid-cols-1 md:grid-cols-3 gap-4'}>
                <div>
                  <label
                    htmlFor={`${formId}-warranty-days`}
                    className={'block text-xs font-semibold text-gray-700 mb-1'}
                  >
                    Warranty Days
                  </label>
                  <input
                    id={`${formId}-warranty-days`}
                    name={'WARRANTY_DAYS'}
                    type={'text'}
                    maxLength={100}
                    readOnly={readOnly}
                    value={values.WARRANTY_DAYS ?? ''}
                    onChange={(e) => onChange('WARRANTY_DAYS', e.target.value)}
                    placeholder={'Enter Warranty Days (e.g. 365)'}
                    className={inputClass(errors.WARRANTY_DAYS, readOnly)}
                  />
                  <FieldError id={`${formId}-warranty-days-error`} message={errors.WARRANTY_DAYS} />
                </div>
              </div>

              <div>
                <div className={'flex items-center justify-between mb-1'}>
                  <label
                    htmlFor={`${formId}-warranty-criteria`}
                    className={'block text-xs font-semibold text-gray-700'}
                  >
                    Warranty Criteria
                  </label>
                  <span
                    className={`text-[11px] font-medium ${
                      warrantyCriteriaWordCount > 1000 ? 'text-rose-600' : 'text-gray-400'
                    }`}
                  >
                    {warrantyCriteriaWordCount} / 1000 words
                  </span>
                </div>
                <textarea
                  id={`${formId}-warranty-criteria`}
                  name={'WARRANTY_CRITERIA'}
                  rows={6}
                  readOnly={readOnly}
                  value={values.WARRANTY_CRITERIA ?? ''}
                  onChange={(e) => {
                    const nextVal = e.target.value
                    const words = nextVal.trim() ? nextVal.trim().split(/\s+/) : []
                    if (words.length <= 1000 || nextVal.length < String(values.WARRANTY_CRITERIA || '').length) {
                      onChange('WARRANTY_CRITERIA', nextVal)
                    }
                  }}
                  placeholder={'Enter Warranty Criteria (up to 1000 words)'}
                  className={[
                    'w-full px-2.5 py-2 border rounded text-xs text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-teal-500 focus:border-teal-500 transition-colors resize-y',
                    readOnly ? 'bg-gray-100 text-gray-700 cursor-not-allowed' : 'bg-white',
                    errors.WARRANTY_CRITERIA ? 'border-rose-500 bg-rose-50/20' : 'border-gray-300',
                  ].join(' ')}
                />
                <FieldError
                  id={`${formId}-warranty-criteria-error`}
                  message={errors.WARRANTY_CRITERIA}
                />
              </div>
            </div>
          )}

          {/* Sales Guarantee Tab */}
          {effectiveActiveTab === 'sales_guarantee' && isSalesGuarantee && (
            <div className={'space-y-4'}>
              <div className={'flex items-center gap-2 pb-2 border-b border-gray-100'}>
                <div className={'w-1.5 h-4 bg-[#038b8d] rounded-full'} />
                <h3 className={'text-sm font-semibold text-gray-800 tracking-tight'}>
                  Sales Guarantee
                </h3>
              </div>

              <div className={'grid grid-cols-1 md:grid-cols-3 gap-4'}>
                <div>
                  <label
                    htmlFor={`${formId}-guarantee-days`}
                    className={'block text-xs font-semibold text-gray-700 mb-1'}
                  >
                    Guarantee Days
                  </label>
                  <input
                    id={`${formId}-guarantee-days`}
                    name={'GUARANTEE_DAYS'}
                    type={'text'}
                    maxLength={100}
                    readOnly={readOnly}
                    value={values.GUARANTEE_DAYS ?? ''}
                    onChange={(e) => onChange('GUARANTEE_DAYS', e.target.value)}
                    placeholder={'Enter Guarantee Days (e.g. 365)'}
                    className={inputClass(errors.GUARANTEE_DAYS, readOnly)}
                  />
                  <FieldError id={`${formId}-guarantee-days-error`} message={errors.GUARANTEE_DAYS} />
                </div>
              </div>

              <div>
                <div className={'flex items-center justify-between mb-1'}>
                  <label
                    htmlFor={`${formId}-guarantee-criteria`}
                    className={'block text-xs font-semibold text-gray-700'}
                  >
                    Guarantee Criteria
                  </label>
                  <span
                    className={`text-[11px] font-medium ${
                      guaranteeCriteriaWordCount > 1000 ? 'text-rose-600' : 'text-gray-400'
                    }`}
                  >
                    {guaranteeCriteriaWordCount} / 1000 words
                  </span>
                </div>
                <textarea
                  id={`${formId}-guarantee-criteria`}
                  name={'GUARANTEE_CRITERIA'}
                  rows={6}
                  readOnly={readOnly}
                  value={values.GUARANTEE_CRITERIA ?? ''}
                  onChange={(e) => {
                    const nextVal = e.target.value
                    const words = nextVal.trim() ? nextVal.trim().split(/\s+/) : []
                    if (words.length <= 1000 || nextVal.length < String(values.GUARANTEE_CRITERIA || '').length) {
                      onChange('GUARANTEE_CRITERIA', nextVal)
                    }
                  }}
                  placeholder={'Enter Guarantee Criteria (up to 1000 words)'}
                  className={[
                    'w-full px-2.5 py-2 border rounded text-xs text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-teal-500 focus:border-teal-500 transition-colors resize-y',
                    readOnly ? 'bg-gray-100 text-gray-700 cursor-not-allowed' : 'bg-white',
                    errors.GUARANTEE_CRITERIA ? 'border-rose-500 bg-rose-50/20' : 'border-gray-300',
                  ].join(' ')}
                />
                <FieldError
                  id={`${formId}-guarantee-criteria-error`}
                  message={errors.GUARANTEE_CRITERIA}
                />
              </div>
            </div>
          )}

          {/* Tab 5: Inventory Management */}
          {effectiveActiveTab === 'inventory' && (
            <div className={'space-y-4'}>
              <div className={'flex items-center gap-2 pb-2 border-b border-gray-100'}>
                <div className={'w-1.5 h-4 bg-[#038b8d] rounded-full'} />
                <h3 className={'text-sm font-semibold text-gray-800 tracking-tight'}>
                  Inventory Management
                </h3>
              </div>

              {/* Inventory Management Fields: Item Code, Item Category, Item Brand, then remaining fields */}
              <div className={'grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4'}>
                {/* 1. Item Code */}
                <div>
                  <label
                    htmlFor={`${formId}-item-code`}
                    className={'block text-xs font-semibold text-gray-700 mb-1'}
                  >
                    Item Code
                  </label>
                  <input
                    id={`${formId}-item-code`}
                    name={'ITEM_CODE'}
                    type={'text'}
                    maxLength={50}
                    readOnly={readOnly}
                    value={values.ITEM_CODE ?? ''}
                    onChange={(e) => onChange('ITEM_CODE', e.target.value)}
                    placeholder={'e.g. ITM-001'}
                    className={inputClass(errors.ITEM_CODE, readOnly)}
                  />
                  {errors.ITEM_CODE && (
                    <p className={'text-xs text-rose-500 mt-1 font-medium'}>
                      {errors.ITEM_CODE}
                    </p>
                  )}
                </div>

                {/* 2. Item Category */}
                <div>
                  <label
                    htmlFor={`${formId}-item-category`}
                    className={'block text-xs font-semibold text-gray-700 mb-1'}
                  >
                    Item Category
                  </label>
                  {readOnly ? (
                    <div className={'h-8 px-2.5 py-1 bg-gray-100 text-gray-700 rounded text-xs flex items-center border border-gray-200 font-medium'}>
                      {values.ITEM_CATEGORY_NAME ||
                        categoryOptions.find((o) => String(o.value) === String(values.ITEM_CATEGORY_ID))?.label ||
                        '-'}
                    </div>
                  ) : (
                    <SearchableSelect hidePlaceholderOption
                      id={`${formId}-item-category`}
                      name={'ITEM_CATEGORY_ID'}
                      value={String(values.ITEM_CATEGORY_ID || '')}
                      placeholder={'--Select Item Category--'}
                      inputClassName={'h-8'}
                      options={categoryOptions}
                      fallbackDisplay={values.ITEM_CATEGORY_NAME || ''}
                      onChange={(val) => {
                        onChange('ITEM_CATEGORY_ID', val || '')
                        const opt = categoryOptions.find((o) => String(o.value) === String(val))
                        if (opt) {
                          onChange('ITEM_CATEGORY_NAME', opt.label)
                        } else if (!val) {
                          onChange('ITEM_CATEGORY_NAME', '')
                        }
                      }}
                    />
                  )}
                </div>

                {/* 3. Item Brand (Write-enabled Dropdown from item_brand: Active, bg_id & bu_id wise, alphabetically sorted) */}
                <div>
                  <label
                    htmlFor={`${formId}-item-brand`}
                    className={'block text-xs font-semibold text-gray-700 mb-1'}
                  >
                    Item Brand
                  </label>
                  {readOnly ? (
                    <div className={'h-8 px-2.5 py-1 bg-gray-100 text-gray-700 rounded text-xs flex items-center border border-gray-200 font-medium'}>
                      {values.ITEM_BRAND_NAME ||
                        brandOptions.find((o) => String(o.value) === String(values.ITEM_BRAND_ID))?.label ||
                        '-'}
                    </div>
                  ) : (
                    <SearchableSelect hidePlaceholderOption
                      id={`${formId}-item-brand`}
                      name={'ITEM_BRAND_ID'}
                      value={String(values.ITEM_BRAND_ID || '')}
                      placeholder={'--Select Item Brand--'}
                      inputClassName={'h-8'}
                      options={brandOptions}
                      fallbackDisplay={values.ITEM_BRAND_NAME || ''}
                      onChange={(val) => {
                        onChange('ITEM_BRAND_ID', val || '')
                        const opt = brandOptions.find((o) => String(o.value) === String(val))
                        if (opt) {
                          onChange('ITEM_BRAND_NAME', opt.label)
                        } else if (!val) {
                          onChange('ITEM_BRAND_NAME', '')
                        }
                      }}
                    />
                  )}
                </div>

                {/* 4. Opening Date */}
                <div>
                  <label
                    htmlFor={`${formId}-opening-date`}
                    className={'block text-xs font-semibold text-gray-700 mb-1'}
                  >
                    Opening Date
                  </label>
                  <input
                    id={`${formId}-opening-date`}
                    name={'OPENING_DATE'}
                    type={'date'}
                    readOnly={readOnly}
                    value={values.OPENING_DATE ?? ''}
                    onChange={(e) => onChange('OPENING_DATE', e.target.value)}
                    className={inputClass(errors.OPENING_DATE, readOnly)}
                  />
                </div>

                {/* 5. Opening Qty */}
                <div>
                  <label
                    htmlFor={`${formId}-opening-qty`}
                    className={'block text-xs font-semibold text-gray-700 mb-1'}
                  >
                    Opening Qty
                  </label>
                  <input
                    id={`${formId}-opening-qty`}
                    name={'OPENING_QTY'}
                    type={'number'}
                    min={'0'}
                    step={'any'}
                    readOnly={readOnly}
                    value={values.OPENING_QTY ?? ''}
                    onChange={(e) => onChange('OPENING_QTY', e.target.value)}
                    placeholder={'e.g. 100'}
                    className={inputClass(errors.OPENING_QTY, readOnly)}
                  />
                </div>

                {/* 6. Opening Stock Value */}
                <div>
                  <label
                    htmlFor={`${formId}-opening-stock-val`}
                    className={'block text-xs font-semibold text-gray-700 mb-1'}
                  >
                    Opening Stock Value
                  </label>
                  <input
                    id={`${formId}-opening-stock-val`}
                    name={'OPENING_STOCK_VALUE'}
                    type={'number'}
                    min={'0'}
                    step={'any'}
                    readOnly={readOnly}
                    value={values.OPENING_STOCK_VALUE ?? ''}
                    onChange={(e) => onChange('OPENING_STOCK_VALUE', e.target.value)}
                    placeholder={'e.g. 50000.00'}
                    className={inputClass(errors.OPENING_STOCK_VALUE, readOnly)}
                  />
                </div>

                {/* 7. Minimum Stock Level */}
                <div>
                  <label
                    htmlFor={`${formId}-min-stock`}
                    className={'block text-xs font-semibold text-gray-700 mb-1'}
                  >
                    Minimum Stock Level
                  </label>
                  <input
                    id={`${formId}-min-stock`}
                    name={'MIN_STOCK_LEVEL'}
                    type={'number'}
                    min={'0'}
                    step={'any'}
                    readOnly={readOnly}
                    value={values.MIN_STOCK_LEVEL ?? ''}
                    onChange={(e) => onChange('MIN_STOCK_LEVEL', e.target.value)}
                    placeholder={'e.g. 10'}
                    className={inputClass(errors.MIN_STOCK_LEVEL, readOnly)}
                  />
                </div>

                {/* 8. Maximum Stock Level */}
                <div>
                  <label
                    htmlFor={`${formId}-max-stock`}
                    className={'block text-xs font-semibold text-gray-700 mb-1'}
                  >
                    Maximum Stock Level
                  </label>
                  <input
                    id={`${formId}-max-stock`}
                    name={'MAX_STOCK_LEVEL'}
                    type={'number'}
                    min={'0'}
                    step={'any'}
                    readOnly={readOnly}
                    value={values.MAX_STOCK_LEVEL ?? ''}
                    onChange={(e) => onChange('MAX_STOCK_LEVEL', e.target.value)}
                    placeholder={'e.g. 1000'}
                    className={inputClass(errors.MAX_STOCK_LEVEL, readOnly)}
                  />
                </div>

                {/* 9. Reorder Level */}
                <div>
                  <label
                    htmlFor={`${formId}-reorder-level`}
                    className={'block text-xs font-semibold text-gray-700 mb-1'}
                  >
                    Reorder Level
                  </label>
                  <input
                    id={`${formId}-reorder-level`}
                    name={'REORDER_LEVEL'}
                    type={'number'}
                    min={'0'}
                    step={'any'}
                    readOnly={readOnly}
                    value={values.REORDER_LEVEL ?? ''}
                    onChange={(e) => onChange('REORDER_LEVEL', e.target.value)}
                    placeholder={'e.g. 50'}
                    className={inputClass(errors.REORDER_LEVEL, readOnly)}
                  />
                </div>

                {/* 10. Batch Tracking */}
                <div>
                  <span className={'block text-xs font-semibold text-gray-700 mb-1'}>
                    Batch Tracking
                  </span>
                  {readOnly ? (
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded text-xs font-semibold ${isCheckedFlag(values.IS_BARCH_TRACKING)
                        ? 'bg-teal-50 text-teal-700 border border-teal-200'
                        : 'bg-gray-100 text-gray-600 border border-gray-200'
                        }`}
                    >
                      {isCheckedFlag(values.IS_BARCH_TRACKING) ? 'Yes' : 'No'}
                    </span>
                  ) : (
                    <div className={'flex items-center h-8'}>
                      <label className={'erp-switch-field cursor-pointer !h-8 !w-auto !text-xs gap-2 flex items-center'}>
                        <input
                          id={`${formId}-batch-tracking`}
                          className={'erp-switch-control'}
                          type={'checkbox'}
                          role={'switch'}
                          name={'IS_BARCH_TRACKING'}
                          checked={isCheckedFlag(values.IS_BARCH_TRACKING)}
                          onChange={(e) => onChange('IS_BARCH_TRACKING', e.target.checked ? '1' : '0')}
                        />
                        <span className={'text-xs font-medium text-gray-700 select-none'}>
                          {isCheckedFlag(values.IS_BARCH_TRACKING) ? 'Yes' : 'No'}
                        </span>
                      </label>
                    </div>
                  )}
                </div>

                {/* 11. Item Warehouse (Multiselect, filtered by selected Item Store) */}
                <div>
                  <label
                    htmlFor={`${formId}-item-warehouse`}
                    className={'block text-xs font-semibold text-gray-700 mb-1'}
                  >
                    Item Warehouse
                  </label>
                  <SearchableMultiSelect
                    id={`${formId}-item-warehouse`}
                    name={'ITEM_WAREHOUSE_ID'}
                    value={String(values.ITEM_WAREHOUSE_ID || '')}
                    placeholder={
                      selectedStoreIds.length === 0
                        ? '--Select Item Store first--'
                        : '--Select Item Warehouse--'
                    }
                    readOnly={readOnly}
                    disabled={!readOnly && selectedStoreIds.length === 0}
                    options={readOnly ? warehouseOptions : filteredWarehouseOptions}
                    fallbackDisplay={values.ITEM_WAREHOUSE_NAME || ''}
                    onChange={(commaSeparated, nextWarehouseIds) => {
                      onChange('ITEM_WAREHOUSE_ID', commaSeparated || '')
                      const selectedLabels = (nextWarehouseIds || [])
                        .map((wid) => warehouseOptions.find((o) => String(o.value) === String(wid))?.label)
                        .filter(Boolean)
                      onChange('ITEM_WAREHOUSE_NAME', selectedLabels.join(', '))
                    }}
                  />
                </div>
              </div>
            </div>
          )}

          {/* Tab 6: Audit Log */}
          {effectiveActiveTab === 'audit_log' && (
            <div className={'space-y-4'}>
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
                      <span className={'font-semibold text-gray-800'}>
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
                      <span className={'font-semibold text-gray-800'}>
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

      {/* Section 3: Buttons / Actions */}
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
                'inline-flex items-center px-4 py-1.5 text-xs font-semibold rounded bg-[#038b8d] hover:bg-[#027577] text-white shadow-xs focus:outline-none transition-colors'
              }
            >
              Edit Item Master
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
              'inline-flex items-center px-4 py-1.5 text-xs font-semibold rounded bg-[#038b8d] hover:bg-[#027577] text-white shadow-xs focus:outline-none disabled:opacity-50 transition-colors'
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
              'inline-flex items-center px-4 py-1.5 text-xs font-semibold rounded bg-[#038b8d] hover:bg-[#027577] text-white shadow-xs focus:outline-none disabled:opacity-50 transition-colors'
            }
          >
            {submitting ? 'Saving...' : 'Save'}
          </button>
        </div>
      )}

      {/* Quick modal to add new specification into item_specification table */}
      {!readOnly && (
        <ItemSpecificationQuickModal
          open={isNewSpecModalOpen}
          onClose={() => setIsNewSpecModalOpen(false)}
          bgId={values.BG_ID}
          buId={values.BU_ID}
          onSuccess={(newRecord) => {
            onSpecificationCreated?.(newRecord)
          }}
        />
      )}
    </div>
  )
}

export default ItemMasterForm
