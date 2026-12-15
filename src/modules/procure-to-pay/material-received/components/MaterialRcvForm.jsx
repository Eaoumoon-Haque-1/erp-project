/**
 * @file Controlled Material Received Form.
 * 2-column layout matching specification:
 * Left: Material Received Date, Material Received No, Received By, Reference Type, Reference No,
 *       Item Store, Rack, BIN, Supplier, Supplier Address
 * Right: Challan No, Challan Date, Gate Pass No., Gate Pass Date, Is Active?
 * Bottom: Remarks
 */
import { useId, useState } from 'react'
import AutoResizeReadOnlyTextarea from '../../../../components/shared/AutoResizeReadOnlyTextarea'
import SearchableSelect from '../../../../components/shared/SearchableSelect'
import { MR_REFERENCE_TYPE_OPTIONS } from '../data/materialRcvOptions'
import MaterialRcvItemModal from './MaterialRcvItemModal'
import {
  buildPurchaseOrderSpecSummary,
  normalizeWarGuarApplicable,
} from '../../purchase-order/data/purchaseOrderApiMapper'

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

function MaterialRcvForm({
  values,
  errors = {},
  employeeOptions = [],
  storeOptions = [],
  purchaseOrderOptions = [],
  supplierOptions = [],
  auditLog = null,
  submitting = false,
  readOnly = false,
  isEdit = false,
  onChange = () => {},
  onSubmit = () => {},
  onReset,
  onEdit,
  onCancel,
  onUpdateItemAsync,
  onDeleteItemAsync,
}) {
  const formId = useId()
  const [itemModalOpen, setItemModalOpen] = useState(false)
  const [editingItemIndex, setEditingItemIndex] = useState(null)
  const [draggedItemIndex, setDraggedItemIndex] = useState(null)
  const [dragOverItemIndex, setDragOverItemIndex] = useState(null)

  const mrItems = Array.isArray(values.ITEMS) ? values.ITEMS : []
  const refType = String(values.REFERENCE_TYPE || '').trim()
  const isPoRef = refType === 'Purchase Order'
  const isLcRef = refType === 'L/C'
  const isDirectRef = refType === 'Direct'
  const isPoLinkedReadOnly = readOnly || isPoRef
  const hasSavedPoItems = Boolean(
    isEdit &&
      mrItems.some(
        (it) =>
          Boolean(it?.ID) &&
          (Boolean(it?.PURCHASE_ORDER_DTLS_ID) || Boolean(it?.PO_NO) || Boolean(values.PURCHASE_ORDER_ID)),
      ),
  )
  const isHeaderRefLocked = readOnly || hasSavedPoItems
  const selectedPoId = String(values.PURCHASE_ORDER_ID || '').trim()
  const selectedPoOpt = purchaseOrderOptions.find((o) => String(o.value) === selectedPoId) || null
  const poCurrency = String(selectedPoOpt?.currency || '').trim()
  const filteredPoOptions = purchaseOrderOptions.filter(
    (po) => Boolean(po.hasRemainingItems) || (selectedPoId && String(po.value) === selectedPoId),
  )

  const itemsTotalSum = mrItems.reduce((sum, it) => {
    const tp =
      it.TOTAL_PRICE !== '' && it.TOTAL_PRICE != null
        ? Number(it.TOTAL_PRICE) || 0
        : (Number(it.QTY) || 0) * (Number(it.PRICE) || 0)
    return sum + tp
  }, 0)

  const formatItemSpecDisplay = (item) => {
    const specs = Array.isArray(item.SPEC_DTLS) ? item.SPEC_DTLS : []
    if (specs.length > 0) {
      const built = buildPurchaseOrderSpecSummary(specs)
      if (built) return built
    }
    return item.ITEM_SPECIFICATION && String(item.ITEM_SPECIFICATION).trim()
      ? item.ITEM_SPECIFICATION
      : ''
  }

  const handleSelectPurchaseOrder = (nextPoId) => {
    if (isHeaderRefLocked) return
    const selectedId = String(nextPoId || '').trim()
    onChange('PURCHASE_ORDER_ID', selectedId)
    const poOpt = purchaseOrderOptions.find((o) => String(o.value) === selectedId)
    if (poOpt) {
      onChange('PO_NO', poOpt.poNo || '')
      const storeOpt = poOpt.itemStoreId
        ? storeOptions.find((s) => String(s.value) === String(poOpt.itemStoreId))
        : null
      onChange('ITEM_STORE_ID', poOpt.itemStoreId || '')
      onChange('ITEM_STORE_NAME', storeOpt ? storeOpt.label : poOpt.itemStoreName || '')

      const supOpt = poOpt.supplierId
        ? supplierOptions.find((s) => String(s.value) === String(poOpt.supplierId))
        : null
      onChange('SUPPLIER_ID', poOpt.supplierId || '')
      onChange('SUPPLIER_NAME', supOpt ? supOpt.label : poOpt.supplierName || '')
      onChange('SUPPLIER_ADDRESS', poOpt.supplierAddress || supOpt?.address || '')

      const nextItems = (poOpt.items || [])
        .map((it, idx) => {
          const poQty = Number(it.qty) || 0
          const available =
            it.remainingQty != null
              ? Number(it.remainingQty)
              : Math.max(0, poQty - (Number(it.receivedQty) || 0))
          if (available <= 0) return null
          const price = it.price != null ? Number(it.price) : 0
          const defaultQty = available
          const totalPrice = Number((defaultQty * price).toFixed(2))
          const mappedSpecs = Array.isArray(it.specDtls)
            ? it.specDtls.map((sp, sIdx) => ({
                ID: '',
                SL_NO: sp.slNo ?? sIdx + 1,
                ITEM_ID: sp.itemId != null ? String(sp.itemId) : '',
                ITEM_NAME: sp.itemName || '',
                ITEM_SPEC_ID: sp.itemSpecId != null ? String(sp.itemSpecId) : '',
                ITEM_SPEC_NAME: sp.itemSpecName || '',
                ITEM_SPEC_VALUE: sp.itemSpecValue || '',
                IS_WAR_GUAR_APPLICABLE: normalizeWarGuarApplicable(sp.isWarGuarApplicable),
                WAR_GUAR_DETAILS: sp.warGuarDetails || '',
                WAR_GUAR_NO_OF_DAYS:
                  sp.warGuarNoOfDays != null ? String(sp.warGuarNoOfDays) : '',
                STATUS: '1',
              }))
            : []
          return {
            _key: `mr-item-${it.id || idx}-${Date.now()}`,
            ID: '',
            PURCHASE_ORDER_DTLS_ID: it.id != null ? String(it.id) : '',
            PO_NO: poOpt.poNo || '',
            ITEM_ID: it.itemId != null ? String(it.itemId) : '',
            ITEM_NAME: it.itemName || '',
            IS_ASSET_ITEM: it.isAssetItem != null ? String(it.isAssetItem) : '0',
            ITEM_SPECIFICATION:
              (mappedSpecs.length > 0 ? buildPurchaseOrderSpecSummary(mappedSpecs) : '') ||
              it.itemSpecification ||
              '',
            ITEM_UOM_ID: it.itemUomId != null ? String(it.itemUomId) : '',
            ITEM_UOM_NAME: it.itemUomName || '',
            PO_QTY: String(poQty),
            AVAILABLE_QTY: String(available),
            QTY: String(defaultQty),
            BALANCE_QTY: '0',
            PRICE: String(price),
            TOTAL_PRICE: String(totalPrice),
            STATUS: '1',
            SPEC_DTLS: mappedSpecs,
          }
        })
        .filter(Boolean)
      onChange('ITEMS', nextItems)
      setEditingItemIndex(null)
      setItemModalOpen(false)
    } else {
      onChange('PO_NO', '')
      onChange('ITEM_STORE_ID', '')
      onChange('ITEM_STORE_NAME', '')
      onChange('SUPPLIER_ID', '')
      onChange('SUPPLIER_NAME', '')
      onChange('SUPPLIER_ADDRESS', '')
      onChange('ITEMS', [])
      setEditingItemIndex(null)
      setItemModalOpen(false)
    }
  }

  const handleOpenEditItem = (index) => {
    setEditingItemIndex(index)
    setItemModalOpen(true)
  }

  const handleSaveEditedItem = async (updatedItem) => {
    if (
      editingItemIndex == null ||
      editingItemIndex < 0 ||
      editingItemIndex >= mrItems.length
    ) {
      return true
    }
    if (isEdit && updatedItem?.ID && onUpdateItemAsync) {
      const ok = await onUpdateItemAsync(updatedItem, editingItemIndex)
      if (ok !== false) setEditingItemIndex(null)
      return ok
    }
    const nextItems = mrItems.map((it, idx) => (idx === editingItemIndex ? updatedItem : it))
    onChange('ITEMS', nextItems)
    onChange(`ITEM_QTY_${editingItemIndex}`, undefined)
    onChange(`ITEM_PRICE_${editingItemIndex}`, undefined)
    onChange(`ITEM_TOTAL_${editingItemIndex}`, undefined)
    setEditingItemIndex(null)
    return true
  }

  const handleItemDrop = (targetIndex) => {
    if (draggedItemIndex === null || draggedItemIndex === targetIndex) {
      setDraggedItemIndex(null)
      setDragOverItemIndex(null)
      return
    }
    const reordered = [...mrItems]
    const [moved] = reordered.splice(draggedItemIndex, 1)
    reordered.splice(targetIndex, 0, moved)
    onChange('ITEMS', reordered)
    setDraggedItemIndex(null)
    setDragOverItemIndex(null)
  }

  const handleRemoveItem = async (index) => {
    if (mrItems.length <= 1) return
    const target = mrItems[index]
    if (isEdit && target?.ID && onDeleteItemAsync) {
      await onDeleteItemAsync(target, index)
      return
    }
    const nextItems = mrItems.filter((_, idx) => idx !== index)
    onChange('ITEMS', nextItems)
  }

  return (
    <div className={'space-y-5 max-w-7xl'}>
      {/* Main Form Card */}
      <div className={'bg-white rounded-lg border border-gray-200 shadow-sm p-5 space-y-4'}>
        <div className={'grid grid-cols-1 xl:grid-cols-2 gap-x-6 gap-y-4 items-start'}>
          {/* LEFT HALF */}
          <div className={'space-y-3.5'}>
            {/* Row 1: Material Received Date & Material Received No */}
            <div className={'grid grid-cols-1 sm:grid-cols-2 gap-3 items-start'}>
              <div>
                <label
                  htmlFor={`${formId}-mr-date`}
                  className={'block text-xs font-semibold text-gray-700 mb-1'}
                >
                  Material Received Date<span className={'text-rose-500 ml-0.5'}>*</span>
                </label>
                <input
                  id={`${formId}-mr-date`}
                  name={'MR_DATE'}
                  type={'date'}
                  readOnly={readOnly}
                  disabled={readOnly}
                  value={values.MR_DATE || ''}
                  onChange={(e) => onChange('MR_DATE', e.target.value)}
                  className={inputClass(errors.MR_DATE, readOnly)}
                />
                <FieldError id={`${formId}-mr-date-err`} message={errors.MR_DATE} />
              </div>

              <div>
                <label
                  htmlFor={`${formId}-mr-no`}
                  className={'block text-xs font-semibold text-gray-700 mb-1'}
                >
                  Material Received No<span className={'text-rose-500 ml-0.5'}>*</span>
                </label>
                <input
                  id={`${formId}-mr-no`}
                  name={'MR_NO'}
                  type={'text'}
                  maxLength={50}
                  readOnly={readOnly}
                  value={values.MR_NO || ''}
                  onChange={(e) => onChange('MR_NO', e.target.value)}
                  placeholder={'Enter Material Received No'}
                  className={inputClass(errors.MR_NO, readOnly)}
                />
                <FieldError id={`${formId}-mr-no-err`} message={errors.MR_NO} />
              </div>
            </div>

            {/* Row 2: Received By & Reference Type */}
            <div className={'grid grid-cols-1 sm:grid-cols-2 gap-3 items-start'}>
              <div>
                <label
                  htmlFor={`${formId}-mr-by`}
                  className={'block text-xs font-semibold text-gray-700 mb-1'}
                >
                  Received By<span className={'text-rose-500 ml-0.5'}>*</span>
                </label>
                {readOnly ? (
                  <div className={'h-8 px-2.5 py-1 bg-gray-100 text-gray-700 rounded text-xs flex items-center border border-gray-200 font-medium'}>
                    {values.MR_BY_NAME ||
                      employeeOptions.find((o) => String(o.value) === String(values.MR_BY))?.label ||
                      '-'}
                  </div>
                ) : (
                  <SearchableSelect
                    hidePlaceholderOption
                    id={`${formId}-mr-by`}
                    name={'MR_BY'}
                    value={String(values.MR_BY || '')}
                    placeholder={'--Select Received By--'}
                    error={Boolean(errors.MR_BY)}
                    inputClassName={'h-8'}
                    options={employeeOptions}
                    fallbackDisplay={values.MR_BY_NAME || ''}
                    onChange={(nextValue) => {
                      const opt = employeeOptions.find((o) => String(o.value) === String(nextValue))
                      onChange('MR_BY', nextValue || '')
                      onChange('MR_BY_NAME', opt ? opt.label : '')
                    }}
                  />
                )}
                <FieldError id={`${formId}-mr-by-err`} message={errors.MR_BY} />
              </div>

              <div>
                <label
                  htmlFor={`${formId}-ref-type`}
                  className={'block text-xs font-semibold text-gray-700 mb-1'}
                >
                  Reference Type<span className={'text-rose-500 ml-0.5'}>*</span>
                </label>
                {isHeaderRefLocked ? (
                  <div
                    title={
                      hasSavedPoItems
                        ? 'Reference Type cannot be changed while Purchase Order items exist in Material Received Details'
                        : undefined
                    }
                    className={'h-8 px-2.5 py-1 bg-gray-100 text-gray-700 rounded text-xs flex items-center border border-gray-200 font-medium cursor-not-allowed'}
                  >
                    {values.REFERENCE_TYPE || '-'}
                  </div>
                ) : (
                  <select
                    id={`${formId}-ref-type`}
                    name={'REFERENCE_TYPE'}
                    value={values.REFERENCE_TYPE || ''}
                    onChange={(e) => {
                      if (isHeaderRefLocked) return
                      const nextRef = e.target.value
                      onChange('REFERENCE_TYPE', nextRef)
                      if (nextRef !== 'Purchase Order') {
                        onChange('PURCHASE_ORDER_ID', '')
                        onChange('ITEMS', [])
                      }
                      if (nextRef === 'Direct') {
                        onChange('PO_NO', '')
                      }
                    }}
                    className={inputClass(errors.REFERENCE_TYPE, false)}
                  >
                    <option value={''}>--Select Reference Type--</option>
                    {MR_REFERENCE_TYPE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                )}
                <FieldError id={`${formId}-ref-type-err`} message={errors.REFERENCE_TYPE} />
              </div>
            </div>

            {/* Row 3: Reference No & Item Store */}
            <div className={'grid grid-cols-1 sm:grid-cols-2 gap-3 items-start'}>
              {!isDirectRef && (
                <div>
                  <label
                    htmlFor={`${formId}-ref-no`}
                    className={'block text-xs font-semibold text-gray-700 mb-1'}
                  >
                    {isLcRef ? 'L/C No' : 'Purchase Order No'}
                    {isPoRef && <span className={'text-rose-500 ml-0.5'}>*</span>}
                  </label>
                  {isHeaderRefLocked ? (
                    <div
                      title={
                        hasSavedPoItems
                          ? 'Purchase Order No cannot be changed or removed while Purchase Order items exist in Material Received Details'
                          : undefined
                      }
                      className={'h-8 px-2.5 py-1 bg-gray-100 text-gray-700 rounded text-xs flex items-center border border-gray-200 font-medium cursor-not-allowed'}
                    >
                      {values.PO_NO ||
                        purchaseOrderOptions.find((o) => String(o.value) === String(values.PURCHASE_ORDER_ID))?.label ||
                        '-'}
                    </div>
                  ) : isPoRef ? (
                    <SearchableSelect
                      hidePlaceholderOption
                      id={`${formId}-ref-no`}
                      name={'PURCHASE_ORDER_ID'}
                      value={String(values.PURCHASE_ORDER_ID || '')}
                      placeholder={'--Select Purchase Order No--'}
                      disabled={isHeaderRefLocked}
                      allowClear={!isHeaderRefLocked}
                      error={Boolean(errors.PURCHASE_ORDER_ID)}
                      inputClassName={'h-8'}
                      options={filteredPoOptions}
                      fallbackDisplay={values.PO_NO || ''}
                      onChange={handleSelectPurchaseOrder}
                    />
                  ) : (
                    <input
                      id={`${formId}-ref-no`}
                      name={'PO_NO'}
                      type={'text'}
                      maxLength={100}
                      value={values.PO_NO || ''}
                      onChange={(e) => onChange('PO_NO', e.target.value)}
                      placeholder={'Enter L/C No'}
                      className={inputClass(errors.PO_NO, false)}
                    />
                  )}
                  <FieldError
                    id={`${formId}-ref-no-err`}
                    message={errors.PURCHASE_ORDER_ID || errors.PO_NO}
                  />
                  {!readOnly && isPoRef && !errors.PURCHASE_ORDER_ID && filteredPoOptions.length === 0 && (
                    <p className={'text-[11px] text-amber-600 mt-1 font-medium'}>
                      No approved Purchase Orders with remaining items found.
                    </p>
                  )}
                </div>
              )}

              <div className={isDirectRef ? 'sm:col-span-2' : ''}>
                <label
                  htmlFor={`${formId}-item-store`}
                  className={'block text-xs font-semibold text-gray-700 mb-1'}
                >
                  Item Store<span className={'text-rose-500 ml-0.5'}>*</span>
                </label>
                {isPoLinkedReadOnly ? (
                  <div className={'h-8 px-2.5 py-1 bg-gray-100 text-gray-700 rounded text-xs flex items-center border border-gray-200 font-medium cursor-not-allowed'}>
                    {values.ITEM_STORE_NAME ||
                      storeOptions.find((o) => String(o.value) === String(values.ITEM_STORE_ID))?.label ||
                      '-'}
                  </div>
                ) : (
                  <SearchableSelect
                    hidePlaceholderOption
                    id={`${formId}-item-store`}
                    name={'ITEM_STORE_ID'}
                    value={String(values.ITEM_STORE_ID || '')}
                    placeholder={'--Select Item Store--'}
                    error={Boolean(errors.ITEM_STORE_ID)}
                    inputClassName={'h-8'}
                    options={storeOptions}
                    fallbackDisplay={values.ITEM_STORE_NAME || ''}
                    onChange={(nextValue) => {
                      const opt = storeOptions.find((o) => String(o.value) === String(nextValue))
                      onChange('ITEM_STORE_ID', nextValue || '')
                      onChange('ITEM_STORE_NAME', opt ? opt.label : '')
                    }}
                  />
                )}
                <FieldError id={`${formId}-item-store-err`} message={errors.ITEM_STORE_ID} />
              </div>
            </div>

            {/* Row 4: Rack & BIN */}
            <div className={'grid grid-cols-1 sm:grid-cols-2 gap-3 items-start'}>
              <div>
                <label
                  htmlFor={`${formId}-rack`}
                  className={'block text-xs font-semibold text-gray-700 mb-1'}
                >
                  Rack
                </label>
                <input
                  id={`${formId}-rack`}
                  name={'RACK'}
                  type={'text'}
                  maxLength={100}
                  readOnly={readOnly}
                  value={values.RACK || ''}
                  onChange={(e) => onChange('RACK', e.target.value)}
                  placeholder={'Enter Rack'}
                  className={inputClass(errors.RACK, readOnly)}
                />
                <FieldError id={`${formId}-rack-err`} message={errors.RACK} />
              </div>

              <div>
                <label
                  htmlFor={`${formId}-bin`}
                  className={'block text-xs font-semibold text-gray-700 mb-1'}
                >
                  BIN
                </label>
                <input
                  id={`${formId}-bin`}
                  name={'BIN'}
                  type={'text'}
                  maxLength={100}
                  readOnly={readOnly}
                  value={values.BIN || ''}
                  onChange={(e) => onChange('BIN', e.target.value)}
                  placeholder={'Enter BIN'}
                  className={inputClass(errors.BIN, readOnly)}
                />
                <FieldError id={`${formId}-bin-err`} message={errors.BIN} />
              </div>
            </div>

            {/* Row 5: Supplier */}
            <div>
              <label
                htmlFor={`${formId}-supplier`}
                className={'block text-xs font-semibold text-gray-700 mb-1'}
              >
                Supplier
              </label>
              {isPoLinkedReadOnly ? (
                <div className={'h-8 px-2.5 py-1 bg-gray-100 text-gray-700 rounded text-xs flex items-center border border-gray-200 font-medium cursor-not-allowed'}>
                  {values.SUPPLIER_NAME ||
                    supplierOptions.find((o) => String(o.value) === String(values.SUPPLIER_ID))?.label ||
                    '-'}
                </div>
              ) : (
                <SearchableSelect
                  hidePlaceholderOption
                  id={`${formId}-supplier`}
                  name={'SUPPLIER_ID'}
                  value={String(values.SUPPLIER_ID || '')}
                  placeholder={'--Select Supplier--'}
                  error={Boolean(errors.SUPPLIER_ID)}
                  inputClassName={'h-8'}
                  options={supplierOptions}
                  fallbackDisplay={values.SUPPLIER_NAME || ''}
                  onChange={(nextValue) => {
                    const opt = supplierOptions.find((o) => String(o.value) === String(nextValue))
                    onChange('SUPPLIER_ID', nextValue || '')
                    onChange('SUPPLIER_NAME', opt ? opt.supplierName || opt.label : '')
                    if (opt?.address) {
                      onChange('SUPPLIER_ADDRESS', opt.address)
                    } else if (!nextValue) {
                      onChange('SUPPLIER_ADDRESS', '')
                    }
                  }}
                />
              )}
              <FieldError id={`${formId}-supplier-err`} message={errors.SUPPLIER_ID} />
            </div>

            {/* Row 6: Supplier Address */}
            <div>
              <label
                htmlFor={`${formId}-supplier-address`}
                className={'block text-xs font-semibold text-gray-700 mb-1'}
              >
                Supplier Address
              </label>
              <textarea
                id={`${formId}-supplier-address`}
                name={'SUPPLIER_ADDRESS'}
                rows={2}
                maxLength={500}
                readOnly={isPoLinkedReadOnly}
                value={values.SUPPLIER_ADDRESS || ''}
                onChange={(e) => onChange('SUPPLIER_ADDRESS', e.target.value)}
                placeholder={isPoRef ? '' : 'Enter supplier address...'}
                className={[
                  'w-full px-2.5 py-1.5 border rounded text-xs text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-teal-500 focus:border-teal-500 transition-colors resize-y',
                  isPoLinkedReadOnly ? 'bg-gray-100 text-gray-700 cursor-not-allowed' : 'bg-white',
                  errors.SUPPLIER_ADDRESS ? 'border-rose-500 bg-rose-50/20' : 'border-gray-300',
                ].join(' ')}
              />
              <FieldError id={`${formId}-supplier-address-err`} message={errors.SUPPLIER_ADDRESS} />
            </div>
          </div>

          {/* RIGHT HALF */}
          <div className={'space-y-3.5'}>
            {/* Row 1: Challan No & Challan Date */}
            <div className={'grid grid-cols-1 sm:grid-cols-2 gap-3 items-start'}>
              <div>
                <label
                  htmlFor={`${formId}-challan-no`}
                  className={'block text-xs font-semibold text-gray-700 mb-1'}
                >
                  Challan No
                </label>
                <input
                  id={`${formId}-challan-no`}
                  name={'CHALLAN_NO'}
                  type={'text'}
                  maxLength={100}
                  readOnly={readOnly}
                  value={values.CHALLAN_NO || ''}
                  onChange={(e) => onChange('CHALLAN_NO', e.target.value)}
                  placeholder={'Enter Challan No'}
                  className={inputClass(errors.CHALLAN_NO, readOnly)}
                />
                <FieldError id={`${formId}-challan-no-err`} message={errors.CHALLAN_NO} />
              </div>

              <div>
                <label
                  htmlFor={`${formId}-challan-date`}
                  className={'block text-xs font-semibold text-gray-700 mb-1'}
                >
                  Challan Date
                </label>
                <input
                  id={`${formId}-challan-date`}
                  name={'CHALLAN_DATE'}
                  type={'date'}
                  readOnly={readOnly}
                  disabled={readOnly}
                  value={values.CHALLAN_DATE || ''}
                  onChange={(e) => onChange('CHALLAN_DATE', e.target.value)}
                  className={inputClass(errors.CHALLAN_DATE, readOnly)}
                />
                <FieldError id={`${formId}-challan-date-err`} message={errors.CHALLAN_DATE} />
              </div>
            </div>

            {/* Row 2: Gate Pass No. & Gate Pass Date */}
            <div className={'grid grid-cols-1 sm:grid-cols-2 gap-3 items-start'}>
              <div>
                <label
                  htmlFor={`${formId}-gate-pass-no`}
                  className={'block text-xs font-semibold text-gray-700 mb-1'}
                >
                  Gate Pass No.
                </label>
                <input
                  id={`${formId}-gate-pass-no`}
                  name={'GATE_PASS_NO'}
                  type={'text'}
                  maxLength={100}
                  readOnly={readOnly}
                  value={values.GATE_PASS_NO || ''}
                  onChange={(e) => onChange('GATE_PASS_NO', e.target.value)}
                  placeholder={'Enter Gate Pass No.'}
                  className={inputClass(errors.GATE_PASS_NO, readOnly)}
                />
                <FieldError id={`${formId}-gate-pass-no-err`} message={errors.GATE_PASS_NO} />
              </div>

              <div>
                <label
                  htmlFor={`${formId}-gate-pass-date`}
                  className={'block text-xs font-semibold text-gray-700 mb-1'}
                >
                  Gate Pass Date
                </label>
                <input
                  id={`${formId}-gate-pass-date`}
                  name={'GATE_PASS_DATE'}
                  type={'date'}
                  readOnly={readOnly}
                  disabled={readOnly}
                  value={values.GATE_PASS_DATE || ''}
                  onChange={(e) => onChange('GATE_PASS_DATE', e.target.value)}
                  className={inputClass(errors.GATE_PASS_DATE, readOnly)}
                />
                <FieldError id={`${formId}-gate-pass-date-err`} message={errors.GATE_PASS_DATE} />
              </div>
            </div>

            {/* Row 3: Is Active? */}
            <div>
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
        </div>

        {/* Full-width Remarks */}
        <div>
          <label
            htmlFor={`${formId}-remarks`}
            className={'block text-xs font-semibold text-gray-700 mb-1'}
          >
            Remarks
          </label>
          <textarea
            id={`${formId}-remarks`}
            name={'REMARKS'}
            rows={3}
            maxLength={1000}
            readOnly={readOnly}
            value={values.REMARKS || ''}
            onChange={(e) => onChange('REMARKS', e.target.value)}
            placeholder={'Enter remarks...'}
            className={[
              'w-full px-2.5 py-2 border rounded text-xs text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-teal-500 focus:border-teal-500 transition-colors resize-y',
              readOnly ? 'bg-gray-100 text-gray-700 cursor-not-allowed' : 'bg-white',
              errors.REMARKS ? 'border-rose-500 bg-rose-50/20' : 'border-gray-300',
            ].join(' ')}
          />
          <FieldError id={`${formId}-remarks-err`} message={errors.REMARKS} />
        </div>
      </div>

      {/* Section 2: Material Received Details Block */}
      {(isPoRef || mrItems.length > 0) && (
        <div className={'bg-white rounded-lg border border-gray-200 shadow-sm p-5 space-y-4'}>
          <div className={'flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-gray-100'}>
            <div className={'flex items-center gap-2'}>
              <div className={'w-1.5 h-4 bg-[#038b8d] rounded-full'} />
              <h3 className={'text-sm font-semibold text-gray-800 tracking-tight'}>
                Material Received Details
                {mrItems.length > 0 ? ` (${mrItems.length})` : ''}
              </h3>
              {!readOnly && mrItems.length > 1 && (
                <span className={'text-[11px] text-gray-400'}>
                  Drag rows using ≡ to reorder
                </span>
              )}
            </div>
            <FieldError id={`${formId}-items-err`} message={errors.ITEMS} />
          </div>

          <div className={'overflow-x-auto border border-gray-200 rounded'}>
            <table className={'w-full text-left border-collapse text-xs'}>
              <thead>
                <tr className={'bg-[#3f4b5b] text-white font-semibold select-none'}>
                  {!readOnly && (
                    <th className={'py-2.5 px-2 w-9 text-center'} title={'Drag to reorder'}>
                      ≡
                    </th>
                  )}
                  <th className={'py-2.5 px-2.5 w-10 text-center'}>#</th>
                  <th className={'py-2.5 px-3 min-w-[160px]'}>Item Name</th>
                  <th className={'py-2.5 px-3 min-w-[320px]'}>Item Specifications</th>
                  <th className={'py-2.5 px-3 w-24'}>Unit</th>
                  <th className={'py-2.5 px-3 w-28 text-center'}>Qty</th>
                  <th className={'py-2.5 px-3 w-28 text-center'}>Balance Qty</th>
                  <th className={'py-2.5 px-3 w-24 text-right'}>Price</th>
                  <th className={'py-2.5 px-3 w-28 text-right'}>Total Price</th>
                  {!readOnly && <th className={'py-2.5 px-3 w-32 text-center'}>Action</th>}
                </tr>
              </thead>
              <tbody className={'divide-y divide-gray-200 bg-white'}>
                {mrItems.length === 0 ? (
                  <tr>
                    <td
                      colSpan={readOnly ? 8 : 10}
                      className={'py-6 text-center text-gray-400 italic'}
                    >
                      {readOnly
                        ? 'No material received items.'
                        : 'Select a Purchase Order No to load items.'}
                    </td>
                  </tr>
                ) : (
                  mrItems.map((it, idx) => {
                    const isDragging = draggedItemIndex === idx
                    const isDragTarget = dragOverItemIndex === idx && draggedItemIndex !== idx
                    const qtyErr = errors[`ITEM_QTY_${idx}`]
                    const priceErr = errors[`ITEM_PRICE_${idx}`]
                    const totalErr = errors[`ITEM_TOTAL_${idx}`]
                    const baseItemName = it.ITEM_NAME || '-'
                    const resolvedPoNo = String(it.PO_NO || values.PO_NO || selectedPoOpt?.poNo || '').trim()
                    const displayItemName =
                      baseItemName !== '-' && resolvedPoNo
                        ? `${baseItemName} (${resolvedPoNo})`
                        : baseItemName
                    const displaySpecs = formatItemSpecDisplay(it) || '-'
                    const displayUnit = it.ITEM_UOM_NAME || '-'

                    return (
                      <tr
                        key={it._key || it.ID || idx}
                        draggable={!readOnly && !submitting}
                        onDragStart={(e) => {
                          if (readOnly) return
                          setDraggedItemIndex(idx)
                          e.dataTransfer.effectAllowed = 'move'
                        }}
                        onDragOver={(e) => {
                          if (readOnly) return
                          e.preventDefault()
                          e.dataTransfer.dropEffect = 'move'
                          if (dragOverItemIndex !== idx) setDragOverItemIndex(idx)
                        }}
                        onDragLeave={() => {
                          if (dragOverItemIndex === idx) setDragOverItemIndex(null)
                        }}
                        onDrop={(e) => {
                          if (readOnly) return
                          e.preventDefault()
                          handleItemDrop(idx)
                        }}
                        onDragEnd={() => {
                          setDraggedItemIndex(null)
                          setDragOverItemIndex(null)
                        }}
                        className={[
                          'transition-colors align-top',
                          isDragging ? 'opacity-45 bg-gray-50' : 'hover:bg-gray-50/70',
                          isDragTarget ? 'bg-teal-50/70 border-t-2 border-teal-500' : '',
                        ].join(' ')}
                      >
                        {!readOnly && (
                          <td
                            className={'py-2.5 px-2 text-center text-gray-400 hover:text-teal-700 cursor-grab active:cursor-grabbing select-none text-base'}
                            title={'Drag to reorder'}
                          >
                            ≡
                          </td>
                        )}
                        <td className={'py-2.5 px-2.5 text-center font-mono font-semibold text-gray-600'}>
                          {idx + 1}
                        </td>
                        <td className={'py-2.5 px-3'}>
                          <div className={'px-2.5 py-1.5 rounded border border-gray-200 bg-gray-100 text-gray-800 font-semibold'}>
                            {displayItemName}
                          </div>
                        </td>
                        <td className={'py-2.5 px-3'}>
                          <AutoResizeReadOnlyTextarea
                            value={displaySpecs}
                            ariaLabel={'Item Specifications'}
                            className={
                              'w-full px-2.5 py-1.5 rounded border border-gray-200 bg-gray-100 text-xs text-gray-700 leading-relaxed resize-none overflow-hidden cursor-default focus:outline-none block'
                            }
                          />
                        </td>
                        <td className={'py-2.5 px-3'}>
                          <div className={'px-2.5 py-1.5 rounded border border-gray-200 bg-gray-100 text-gray-700 font-medium'}>
                            {displayUnit}
                          </div>
                        </td>
                        <td className={'py-2.5 px-3'}>
                          <div
                            className={[
                              'px-2.5 py-1.5 rounded border text-gray-800 font-mono font-bold text-center',
                              qtyErr ? 'border-rose-500 bg-rose-50/20' : 'border-gray-200 bg-gray-100',
                            ].join(' ')}
                          >
                            {it.QTY !== '' && it.QTY != null ? it.QTY : '-'}
                          </div>
                          {qtyErr && (
                            <p className={'text-[11px] text-rose-600 mt-1 font-medium text-center'}>
                              {qtyErr}
                            </p>
                          )}
                        </td>
                        <td className={'py-2.5 px-3'}>
                          <div className={'px-2.5 py-1.5 rounded border border-gray-200 bg-gray-100 text-gray-800 font-mono font-bold text-center'}>
                            {it.BALANCE_QTY !== '' && it.BALANCE_QTY != null ? it.BALANCE_QTY : '0'}
                          </div>
                        </td>
                        <td className={'py-2.5 px-3'}>
                          <div
                            className={[
                              'px-2.5 py-1.5 rounded border text-gray-800 font-mono font-medium text-right',
                              priceErr ? 'border-rose-500 bg-rose-50/20' : 'border-gray-200 bg-gray-100',
                            ].join(' ')}
                          >
                            {it.PRICE !== '' && it.PRICE != null ? it.PRICE : '-'}
                          </div>
                          {priceErr && (
                            <p className={'text-[11px] text-rose-600 mt-1 font-medium text-right'}>
                              {priceErr}
                            </p>
                          )}
                        </td>
                        <td className={'py-2.5 px-3'}>
                          <div
                            className={[
                              'px-2.5 py-1.5 rounded border text-gray-900 font-mono font-bold text-right',
                              totalErr ? 'border-rose-500 bg-rose-50/20' : 'border-gray-200 bg-gray-100',
                            ].join(' ')}
                          >
                            {it.TOTAL_PRICE !== '' && it.TOTAL_PRICE != null ? it.TOTAL_PRICE : '-'}
                          </div>
                          {totalErr && (
                            <p className={'text-[11px] text-rose-600 mt-1 font-medium text-right'}>
                              {totalErr}
                            </p>
                          )}
                        </td>
                        {!readOnly && (
                          <td className={'py-2.5 px-3 text-center'}>
                            <div className={'inline-flex items-center gap-1.5'}>
                              <button
                                type={'button'}
                                onClick={() => handleOpenEditItem(idx)}
                                disabled={submitting}
                                className={
                                  'px-2.5 py-1 text-[11px] font-semibold rounded bg-[#038b8d] hover:bg-[#027577] text-white shadow-xs transition-colors cursor-pointer disabled:opacity-50'
                                }
                              >
                                Edit
                              </button>
                              <button
                                type={'button'}
                                onClick={() => handleRemoveItem(idx)}
                                disabled={submitting || mrItems.length <= 1}
                                title={
                                  mrItems.length <= 1
                                    ? 'Minimum one item is required in Material Received Details'
                                    : 'Remove item'
                                }
                                className={
                                  'px-2.5 py-1 text-[11px] font-semibold rounded border border-red-700 bg-red-600 hover:bg-red-700 text-white shadow-xs transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed'
                                }
                              >
                                Remove
                              </button>
                            </div>
                          </td>
                        )}
                      </tr>
                    )
                  })
                )}
              </tbody>
              {mrItems.length > 0 && (
                <tfoot>
                  <tr className={'bg-gray-50 border-t-2 border-gray-200 font-semibold text-gray-800'}>
                    <td colSpan={readOnly ? 7 : 8} className={'py-2.5 px-3 text-right text-xs'}>
                      All Item Total Price
                    </td>
                    <td className={'py-2.5 px-3'}>
                      <div className={'px-2.5 py-1.5 rounded border border-teal-200 bg-teal-50 text-teal-900 font-mono font-bold text-right whitespace-nowrap'}>
                        {poCurrency
                          ? `${poCurrency} ${itemsTotalSum.toLocaleString(undefined, {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })}`
                          : itemsTotalSum.toLocaleString(undefined, {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })}
                      </div>
                    </td>
                    {!readOnly && <td className={'py-2.5 px-3'} />}
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </div>
      )}

      {/* Action Buttons Card */}
      <div className={'bg-white rounded-lg border border-gray-200 shadow-sm px-5 py-3.5'}>
        {readOnly ? (
          <div className={'flex items-center gap-2'}>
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
                Edit Material Received
              </button>
            )}
          </div>
        ) : (
          <div className={'flex items-center justify-center gap-3'}>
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

      {/* Edit Material Received Item Popup Modal */}
      <MaterialRcvItemModal
        open={itemModalOpen}
        onClose={() => {
          setItemModalOpen(false)
          setEditingItemIndex(null)
        }}
        mrNo={values.MR_NO || ''}
        poNo={values.PO_NO || selectedPoOpt?.poNo || ''}
        initialItem={editingItemIndex != null ? mrItems[editingItemIndex] : null}
        fallbackSpecs={
          editingItemIndex != null && mrItems[editingItemIndex]?.PURCHASE_ORDER_DTLS_ID
            ? (selectedPoOpt?.items || []).find(
                (poIt) =>
                  String(poIt.id) === String(mrItems[editingItemIndex].PURCHASE_ORDER_DTLS_ID),
              )?.specDtls || []
            : []
        }
        onSave={handleSaveEditedItem}
      />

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

export default MaterialRcvForm
