/**
 * @file Controlled Comparative Statement (CS) Form.
 * Top block: CS Date, CS No, Item Store, Reference Type, Requisition No, Is Active?, Remarks, Approval Status.
 * Details block: CS Item Details table with drag-to-reorder, + Add New Item for CS modal, and All Item Total Price.
 */
import { useEffect, useId, useState } from 'react'
import AutoResizeReadOnlyTextarea from '../../../../components/shared/AutoResizeReadOnlyTextarea'
import SearchableMultiSelect from '../../../../components/shared/SearchableMultiSelect'
import SearchableSelect from '../../../../components/shared/SearchableSelect'
import PurchaseOrderItemModal from '../../purchase-order/components/PurchaseOrderItemModal'
import {
  buildPurchaseOrderSpecSummary,
  normalizeWarGuarApplicable,
} from '../../purchase-order/data/purchaseOrderApiMapper'
import { REFERENCE_TYPE_OPTIONS } from '../data/purchaseCsOptions'
import PurchaseCsSuppQuotationModal from './PurchaseCsSuppQuotationModal'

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

function approvalStatusBadgeClass(status) {
  const s = String(status || 'Draft').trim().toLowerCase()
  if (s === 'approved') return 'bg-emerald-100 text-emerald-800 border-emerald-200'
  if (s === 'rejected') return 'bg-rose-100 text-rose-800 border-rose-200'
  if (s === 'pending' || s === 'submitted') return 'bg-amber-100 text-amber-800 border-amber-200'
  return 'bg-slate-100 text-slate-700 border-slate-200'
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

function toNum(v) {
  const n = Number(v)
  return Number.isFinite(n) ? n : 0
}

function formatCalc(n) {
  if (!Number.isFinite(n)) return ''
  return String(Number(n.toFixed(2)))
}

function PurchaseCsForm({
  values,
  errors = {},
  storeOptions = [],
  purchaseReqOptions = [],
  supplierOptions = [],
  itemOptions = [],
  uomOptions = [],
  auditLog = null,
  submitting = false,
  readOnly = false,
  isEdit = false,
  onChange = () => {},
  onSubmit = () => {},
  onReset,
  onEdit,
  onCancel,
  onAddItemAsync,
  onUpdateItemAsync,
  onDeleteItemAsync,
  onSaveItemQuotationsAsync,
  onDeleteQuotationAsync,
}) {
  const formId = useId()
  const [itemModalOpen, setItemModalOpen] = useState(false)
  const [editingItemIndex, setEditingItemIndex] = useState(null)
  const [draggedItemIndex, setDraggedItemIndex] = useState(null)
  const [dragOverItemIndex, setDragOverItemIndex] = useState(null)

  const [quotationModalOpen, setQuotationModalOpen] = useState(false)
  const [quotationTargetItem, setQuotationTargetItem] = useState(null)

  const csItems = Array.isArray(values.ITEMS) ? values.ITEMS : []
  const supplierQuotations = Array.isArray(values.SUPPLIER_QUOTATIONS)
    ? values.SUPPLIER_QUOTATIONS
    : []
  const itemsTotalSum = csItems.reduce((sum, it) => {
    const tp =
      it.TOTAL_PRICE !== '' && it.TOTAL_PRICE != null
        ? toNum(it.TOTAL_PRICE)
        : toNum(it.QTY) * toNum(it.PRICE)
    return sum + tp
  }, 0)

  useEffect(() => {
    if (readOnly) return
    const nextTotalStr = csItems.length > 0 ? formatCalc(itemsTotalSum) : ''
    if (String(values.TTL_AMOUNT_BEFORE_DISCOUNT ?? '') !== nextTotalStr) {
      onChange('TTL_AMOUNT_BEFORE_DISCOUNT', nextTotalStr)
    }
    if (String(values.NET_AMOUNT ?? '') !== nextTotalStr) {
      onChange('NET_AMOUNT', nextTotalStr)
    }
  }, [csItems.length, itemsTotalSum, readOnly])

  const selectedStoreId = String(values.ITEM_STORE_ID || '').trim()
  const refType = String(values.REFERENCE_TYPE || '').trim()
  const isPurchaseReqRef = refType === 'Purchase Requisition'
  const isLcRef = refType === 'L/C'
  const isDirectRef = refType === 'Direct'

  const selectedPrIds = String(values.PURCHASE_REQ_ID || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)

  const hasCsItems = csItems.length > 0

  const lockedPrIds = (() => {
    const locked = new Set()
    const prDtlsToPrId = new Map()
    const prNoToPrId = new Map()
    purchaseReqOptions.forEach((pr) => {
      const prId = String(pr.value || '').trim()
      if (!prId) return
      if (pr.prNo) prNoToPrId.set(String(pr.prNo).trim().toLowerCase(), prId)
      if (Array.isArray(pr.items)) {
        pr.items.forEach((it) => {
          if (it?.id != null) prDtlsToPrId.set(String(it.id), prId)
        })
      }
    })
    csItems.forEach((row) => {
      if (!row) return
      const directPrId = row.PURCHASE_REQ_ID ? String(row.PURCHASE_REQ_ID).trim() : ''
      if (directPrId) {
        locked.add(directPrId)
        return
      }
      const dtlsId = row.PURCHASE_REQ_DTLS_ID ? String(row.PURCHASE_REQ_DTLS_ID).trim() : ''
      if (dtlsId && prDtlsToPrId.has(dtlsId)) {
        locked.add(prDtlsToPrId.get(dtlsId))
        return
      }
      const prNoKey = row.PURCHASE_REQ_NO ? String(row.PURCHASE_REQ_NO).trim().toLowerCase() : ''
      if (prNoKey && prNoToPrId.has(prNoKey)) {
        locked.add(prNoToPrId.get(prNoKey))
      }
    })
    return Array.from(locked)
  })()

  const modalItemOptions = (() => {
    if (isPurchaseReqRef) {
      if (selectedPrIds.length === 0) return []
      const itemMasterMap = new Map(itemOptions.map((o) => [String(o.value), o]))
      const prDtlsOptions = []

      const editingItem =
        editingItemIndex != null && editingItemIndex >= 0 && editingItemIndex < csItems.length
          ? csItems[editingItemIndex]
          : null

      selectedPrIds.forEach((prId) => {
        const prObj = purchaseReqOptions.find((p) => String(p.value) === prId)
        const prNoLabel = String(prObj?.prNo || prObj?.label || '').trim()
        const prItems = Array.isArray(prObj?.items) ? prObj.items : []
        prItems.forEach((it) => {
          const prDtlsIdStr = it?.id != null ? String(it.id) : ''
          const itemIdStr = it?.itemId != null ? String(it.itemId) : ''
          if (!prDtlsIdStr || !itemIdStr) return

          const reqQty = Number(it.qty) || 0
          const backendRemaining =
            it.remainingQty != null
              ? Number(it.remainingQty)
              : Math.max(0, reqQty - (Number(it.orderedQty) || 0))

          const unsavedLocalQty = csItems.reduce((sum, row, idx) => {
            if (idx === editingItemIndex) return sum
            if (!row.ID && String(row.PURCHASE_REQ_DTLS_ID || '') === prDtlsIdStr) {
              return sum + (Number(row.QTY) || 0)
            }
            return sum
          }, 0)
          const editingOwnSavedQty =
            editingItem &&
            editingItem.ID &&
            String(editingItem.PURCHASE_REQ_DTLS_ID || '') === prDtlsIdStr
              ? Number(editingItem.QTY) || 0
              : 0

          const effectiveRemaining = Number(
            Math.max(0, backendRemaining - unsavedLocalQty + editingOwnSavedQty).toFixed(4),
          )

          if (effectiveRemaining <= 0) return

          const masterOpt = itemMasterMap.get(itemIdStr)

          const prSpecTemplates =
            Array.isArray(it.specDtls) && it.specDtls.length > 0
              ? it.specDtls.map((sp, idx) => {
                  const spItemId = sp.itemId != null ? String(sp.itemId) : itemIdStr
                  const spSpecId = sp.itemSpecId != null ? String(sp.itemSpecId) : ''
                  const matchingMasterSpec = (masterOpt?.specificationTemplates || []).find(
                    (t) =>
                      String(t.ITEM_ID || '') === spItemId &&
                      String(t.ITEM_SPEC_ID || '') === spSpecId,
                  )
                  const warGuarType = normalizeWarGuarApplicable(
                    sp.isWarGuarApplicable ?? matchingMasterSpec?.IS_WAR_GUAR_APPLICABLE,
                  )
                  const isApplicable = warGuarType === 'Warranty' || warGuarType === 'Guarantee'
                  return {
                    SL_NO: sp.slNo ?? idx + 1,
                    ITEM_ID: spItemId,
                    ITEM_NAME: sp.itemName || masterOpt?.itemName || it.itemName || '',
                    ITEM_SPEC_ID: spSpecId,
                    ITEM_SPEC_NAME: sp.itemSpecName || '',
                    ITEM_SPEC_VALUE: sp.itemSpecValue || '',
                    IS_WAR_GUAR_APPLICABLE: warGuarType,
                    WAR_GUAR_DETAILS: isApplicable
                      ? String(sp.warGuarDetails ?? matchingMasterSpec?.WAR_GUAR_DETAILS ?? '')
                      : '',
                    WAR_GUAR_NO_OF_DAYS:
                      isApplicable &&
                      (sp.warGuarNoOfDays ?? matchingMasterSpec?.WAR_GUAR_NO_OF_DAYS) != null &&
                      String(sp.warGuarNoOfDays ?? matchingMasterSpec?.WAR_GUAR_NO_OF_DAYS) !== ''
                        ? String(sp.warGuarNoOfDays ?? matchingMasterSpec?.WAR_GUAR_NO_OF_DAYS)
                        : '',
                    IS_REQUIRED: String(sp.itemSpecValue || '').trim() ? '1' : '0',
                    STATUS: '1',
                  }
                })
              : masterOpt?.specificationTemplates || []

          const baseLabel = masterOpt?.label || it.itemName || `Item #${itemIdStr}`
          const displayLabel = prNoLabel ? `${baseLabel} (${prNoLabel})` : baseLabel

          prDtlsOptions.push({
            value: prDtlsIdStr,
            purchaseReqDtlsId: prDtlsIdStr,
            purchaseReqNo: prNoLabel,
            itemId: itemIdStr,
            baseLabel,
            label: displayLabel,
            itemName: masterOpt?.itemName || it.itemName || `Item #${itemIdStr}`,
            uomId: it.itemUomId != null ? String(it.itemUomId) : masterOpt?.uomId || '',
            uomName: it.itemUomName || masterOpt?.uomName || '',
            isAssetItem: Boolean(masterOpt?.isAssetItem),
            defaultQty: String(effectiveRemaining),
            maxQty: effectiveRemaining,
            specificationTemplates: prSpecTemplates,
          })
        })
      })

      return prDtlsOptions.sort((a, b) => a.label.localeCompare(b.label))
    }

    return selectedStoreId
      ? itemOptions
          .filter(
            (opt) => Array.isArray(opt.itemStoreIds) && opt.itemStoreIds.includes(selectedStoreId),
          )
          .map((opt) => ({
            ...opt,
            itemId: String(opt.value),
            purchaseReqDtlsId: '',
          }))
      : []
  })()

  const filteredPrOptions = selectedStoreId
    ? purchaseReqOptions.filter((p) => {
        if (String(p.itemStoreId || '').trim() !== selectedStoreId) return false
        if (selectedPrIds.includes(String(p.value))) return true
        return Boolean(p.hasRemainingItems)
      })
    : []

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

  const hasMandatoryHeaderData = Boolean(
    String(values.CS_DATE || '').trim() &&
      String(values.CS_NO || '').trim() &&
      selectedStoreId &&
      refType &&
      (!isPurchaseReqRef || selectedPrIds.length > 0),
  )
  const isAddItemDisabled = submitting || !hasMandatoryHeaderData

  const handleOpenAddItem = () => {
    if (!hasMandatoryHeaderData) return
    setEditingItemIndex(null)
    setItemModalOpen(true)
  }

  const handleOpenEditItem = (index) => {
    setEditingItemIndex(index)
    setItemModalOpen(true)
  }

  const handleSaveItem = async (savedItem) => {
    const isUpdating =
      editingItemIndex != null && editingItemIndex >= 0 && editingItemIndex < csItems.length

    if (isUpdating && onUpdateItemAsync) {
      const ok = await onUpdateItemAsync(savedItem, editingItemIndex)
      if (ok !== false) setEditingItemIndex(null)
      return ok
    }
    if (!isUpdating && onAddItemAsync) {
      const ok = await onAddItemAsync(savedItem)
      if (ok !== false) setEditingItemIndex(null)
      return ok
    }

    const nextItems = [...csItems]
    if (isUpdating) {
      nextItems[editingItemIndex] = savedItem
    } else {
      nextItems.push(savedItem)
    }
    onChange('ITEMS', nextItems)
    setEditingItemIndex(null)
    return true
  }

  const handleRemoveItem = async (index) => {
    const target = csItems[index]
    if (onDeleteItemAsync && target) {
      await onDeleteItemAsync(target, index)
      return
    }
    const nextItems = csItems.filter((_, idx) => idx !== index)
    onChange('ITEMS', nextItems)
  }

  const handleItemDrop = (targetIndex) => {
    if (draggedItemIndex === null || draggedItemIndex === targetIndex) {
      setDraggedItemIndex(null)
      setDragOverItemIndex(null)
      return
    }
    const reordered = [...csItems]
    const [moved] = reordered.splice(draggedItemIndex, 1)
    reordered.splice(targetIndex, 0, moved)
    onChange('ITEMS', reordered)
    setDraggedItemIndex(null)
    setDragOverItemIndex(null)
  }

  const handleOpenAddQuotation = (item) => {
    setQuotationTargetItem(item)
    setQuotationModalOpen(true)
  }

  const getQuotationsForItem = (item) => {
    if (!item) return []
    const itemDtlsId = item.ID ? String(item.ID).trim() : ''
    return supplierQuotations.filter((q) => {
      if (!q) return false
      if (itemDtlsId && q.PURCHASE_CS_ITEM_DTLS_ID) {
        return String(q.PURCHASE_CS_ITEM_DTLS_ID) === itemDtlsId
      }
      if (item._key && q._itemKey) {
        return q._itemKey === item._key
      }
      return item.ITEM_ID && !q.PURCHASE_CS_ITEM_DTLS_ID && String(q.ITEM_ID) === String(item.ITEM_ID)
    })
  }

  const handleSaveItemQuotations = async (quotationsList, targetItem) => {
    const resolvedTarget = targetItem || quotationTargetItem
    if (onSaveItemQuotationsAsync && resolvedTarget?.ID) {
      const ok = await onSaveItemQuotationsAsync(quotationsList, resolvedTarget)
      if (ok !== false) {
        setQuotationTargetItem(null)
      }
      return ok
    }

    const dtlsId = resolvedTarget?.ID ? String(resolvedTarget.ID).trim() : ''
    const remaining = supplierQuotations.filter((q) => {
      if (!q) return false
      if (dtlsId && q.PURCHASE_CS_ITEM_DTLS_ID) {
        return String(q.PURCHASE_CS_ITEM_DTLS_ID) !== dtlsId
      }
      if (resolvedTarget?._key && q._itemKey) {
        return q._itemKey !== resolvedTarget._key
      }
      return !(
        resolvedTarget?.ITEM_ID &&
        !q.PURCHASE_CS_ITEM_DTLS_ID &&
        String(q.ITEM_ID) === String(resolvedTarget.ITEM_ID)
      )
    })
    onChange('SUPPLIER_QUOTATIONS', [...remaining, ...quotationsList])
    setQuotationTargetItem(null)
    return true
  }

  const handleRemoveQuotation = async (target) => {
    if (!target) return
    if (onDeleteQuotationAsync && target.ID) {
      await onDeleteQuotationAsync(target)
      return
    }
    const nextList = supplierQuotations.filter(
      (q) => q !== target && !(q._key && target._key && q._key === target._key),
    )
    onChange('SUPPLIER_QUOTATIONS', nextList)
  }

  const currencyLabel = String(values.CURRENCY || 'BDT').trim() || 'BDT'

  return (
    <div className={'space-y-5 max-w-full'}>
      {/* Section 1: CS Master Header Card */}
      <div className={'bg-white rounded-lg border border-gray-200 shadow-sm p-5'}>
        <div className={'grid grid-cols-1 xl:grid-cols-2 gap-x-6 gap-y-4 items-start'}>
          <div className={'space-y-3.5'}>
            {/* Row 1: CS Date, CS No, Item Store */}
            <div className={'grid grid-cols-1 sm:grid-cols-12 gap-3 items-start'}>
              <div className={'sm:col-span-4'}>
                <label
                  htmlFor={`${formId}-cs-date`}
                  className={'block text-xs font-semibold text-gray-700 mb-1'}
                >
                  CS Date<span className={'text-rose-500 ml-0.5'}>*</span>
                </label>
                <input
                  id={`${formId}-cs-date`}
                  name={'CS_DATE'}
                  type={'date'}
                  readOnly={readOnly}
                  disabled={readOnly}
                  value={values.CS_DATE || ''}
                  onChange={(e) => onChange('CS_DATE', e.target.value)}
                  className={inputClass(errors.CS_DATE, readOnly)}
                />
                <FieldError id={`${formId}-cs-date-err`} message={errors.CS_DATE} />
              </div>

              <div className={'sm:col-span-3'}>
                <label
                  htmlFor={`${formId}-cs-no`}
                  className={'block text-xs font-semibold text-gray-700 mb-1'}
                >
                  CS No<span className={'text-rose-500 ml-0.5'}>*</span>
                </label>
                <input
                  id={`${formId}-cs-no`}
                  name={'CS_NO'}
                  type={'text'}
                  maxLength={50}
                  readOnly={readOnly}
                  value={values.CS_NO || ''}
                  onChange={(e) => onChange('CS_NO', e.target.value)}
                  placeholder={'Enter CS No'}
                  className={inputClass(errors.CS_NO, readOnly)}
                />
                <FieldError id={`${formId}-cs-no-err`} message={errors.CS_NO} />
              </div>

              <div className={'sm:col-span-5'}>
                <label
                  htmlFor={`${formId}-item-store`}
                  className={'block text-xs font-semibold text-gray-700 mb-1'}
                >
                  Item Store<span className={'text-rose-500 ml-0.5'}>*</span>
                </label>
                {readOnly ? (
                  <div className={'h-8 px-2.5 py-1 bg-gray-100 text-gray-700 rounded text-xs flex items-center border border-gray-200 font-medium'}>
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
                    disabled={hasCsItems}
                    allowClear={!hasCsItems}
                    error={Boolean(errors.ITEM_STORE_ID)}
                    inputClassName={'h-8'}
                    options={storeOptions}
                    fallbackDisplay={values.ITEM_STORE_NAME || ''}
                    onChange={(nextValue) => {
                      if (hasCsItems) return
                      const opt = storeOptions.find((o) => String(o.value) === String(nextValue))
                      const nextStoreId = String(nextValue || '').trim()
                      onChange('ITEM_STORE_ID', nextStoreId)
                      onChange('ITEM_STORE_NAME', opt ? opt.label : '')
                      if (values.PURCHASE_REQ_ID) {
                        const validPrIds = new Set(
                          purchaseReqOptions
                            .filter((p) => String(p.itemStoreId || '').trim() === nextStoreId)
                            .map((p) => String(p.value)),
                        )
                        const keptIds = nextStoreId
                          ? String(values.PURCHASE_REQ_ID)
                              .split(',')
                              .map((x) => x.trim())
                              .filter((pid) => pid && validPrIds.has(pid))
                          : []
                        onChange('PURCHASE_REQ_ID', keptIds.join(','))
                        const keptLabels = keptIds
                          .map((pid) => purchaseReqOptions.find((p) => String(p.value) === pid)?.prNo)
                          .filter(Boolean)
                        onChange('PURCHASE_REQ_NO', keptLabels.join(', '))
                      }
                    }}
                  />
                )}
                <FieldError id={`${formId}-item-store-err`} message={errors.ITEM_STORE_ID} />
              </div>
            </div>

            {/* Row 2: Reference Type, Requisition No / L/C No, Is Active? */}
            <div className={'grid grid-cols-1 sm:grid-cols-12 gap-3 items-start'}>
              <div className={'sm:col-span-4'}>
                <label
                  htmlFor={`${formId}-ref-type`}
                  className={'block text-xs font-semibold text-gray-700 mb-1'}
                >
                  Reference Type<span className={'text-rose-500 ml-0.5'}>*</span>
                </label>
                {readOnly ? (
                  <div className={'h-8 px-2.5 py-1 bg-gray-100 text-gray-700 rounded text-xs flex items-center border border-gray-200 font-medium'}>
                    {values.REFERENCE_TYPE || '-'}
                  </div>
                ) : (
                  <select
                    id={`${formId}-ref-type`}
                    name={'REFERENCE_TYPE'}
                    disabled={hasCsItems}
                    value={values.REFERENCE_TYPE || ''}
                    onChange={(e) => {
                      if (hasCsItems) return
                      const nextRef = e.target.value
                      onChange('REFERENCE_TYPE', nextRef)
                      if (nextRef !== 'Purchase Requisition') {
                        onChange('PURCHASE_REQ_ID', '')
                        onChange('PURCHASE_REQ_NO', '')
                      }
                    }}
                    className={inputClass(errors.REFERENCE_TYPE, hasCsItems)}
                  >
                    <option value={''}>--Select Reference Type--</option>
                    {REFERENCE_TYPE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                )}
                <FieldError id={`${formId}-ref-type-err`} message={errors.REFERENCE_TYPE} />
              </div>

              {!isDirectRef && (
                <div className={'sm:col-span-5'}>
                  <label
                    htmlFor={`${formId}-pr-id`}
                    className={'block text-xs font-semibold text-gray-700 mb-1'}
                  >
                    {isLcRef ? 'L/C No' : 'Requisition No'}
                    {isPurchaseReqRef && <span className={'text-rose-500 ml-0.5'}>*</span>}
                  </label>
                  {readOnly ? (
                    <div className={'h-8 px-2.5 py-1 bg-gray-100 text-gray-700 rounded text-xs flex items-center border border-gray-200 font-medium'}>
                      {isLcRef
                        ? '-'
                        : values.PURCHASE_REQ_NO ||
                          purchaseReqOptions.find((o) => String(o.value) === String(values.PURCHASE_REQ_ID))?.label ||
                          '-'}
                    </div>
                  ) : (
                    <SearchableMultiSelect
                      id={`${formId}-pr-id`}
                      name={'PURCHASE_REQ_ID'}
                      value={isLcRef ? '' : String(values.PURCHASE_REQ_ID || '')}
                      placeholder={
                        isLcRef ? '--Select/Write L/C No--' : '--Select/Write Requisition No--'
                      }
                      readOnly={readOnly}
                      error={Boolean(errors.PURCHASE_REQ_ID)}
                      options={isPurchaseReqRef ? filteredPrOptions : []}
                      lockedValues={isPurchaseReqRef ? lockedPrIds : []}
                      fallbackDisplay={isLcRef ? '' : values.PURCHASE_REQ_NO || ''}
                      onChange={(_commaSeparated, nextPrIds) => {
                        if (!isPurchaseReqRef) return
                        const requiredLocked = lockedPrIds.filter((lid) =>
                          selectedPrIds.includes(String(lid)),
                        )
                        const mergedPrIds = Array.from(
                          new Set([
                            ...requiredLocked.map((v) => String(v)),
                            ...(nextPrIds || []).map((v) => String(v)),
                          ]),
                        )
                        onChange('PURCHASE_REQ_ID', mergedPrIds.join(','))
                        const selectedLabels = mergedPrIds
                          .map(
                            (pid) =>
                              purchaseReqOptions.find((o) => String(o.value) === String(pid))?.prNo ||
                              purchaseReqOptions.find((o) => String(o.value) === String(pid))?.label,
                          )
                          .filter(Boolean)
                        onChange('PURCHASE_REQ_NO', selectedLabels.join(', '))
                      }}
                    />
                  )}
                  <FieldError id={`${formId}-pr-id-err`} message={errors.PURCHASE_REQ_ID} />
                  {!readOnly && isPurchaseReqRef && !errors.PURCHASE_REQ_ID && !selectedStoreId && (
                    <p className={'text-[11px] text-amber-600 mt-1 font-medium'}>
                      Please select an Item Store first to load Requisitions.
                    </p>
                  )}
                  {!readOnly && isPurchaseReqRef && !errors.PURCHASE_REQ_ID && selectedStoreId && filteredPrOptions.length === 0 && (
                    <p className={'text-[11px] text-amber-600 mt-1 font-medium'}>
                      No active Requisitions found for the selected Item Store.
                    </p>
                  )}
                </div>
              )}

              <div className={isDirectRef ? 'sm:col-span-8' : 'sm:col-span-3'}>
                <span className={'block text-xs font-semibold text-gray-700 mb-1'}>
                  Is Active?
                </span>
                {readOnly ? (
                  <span
                    className={`inline-flex items-center px-2.5 py-0.5 rounded text-xs font-semibold ${
                      String(values.STATUS ?? '1') === '1'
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

            {/* Row 3: Remarks & Approval Status */}
            <div>
              <div className={'flex flex-wrap items-center justify-between gap-2 mb-1'}>
                <label
                  htmlFor={`${formId}-remarks`}
                  className={'text-xs font-semibold text-gray-700'}
                >
                  Remarks
                </label>
                <div className={'flex items-center gap-1.5'}>
                  <span className={'text-xs font-semibold text-gray-700'}>Approval Status:</span>
                  <span
                    className={[
                      'inline-flex items-center rounded px-2 py-0.5 text-[11px] font-semibold border',
                      approvalStatusBadgeClass(values.CS_APPROVAL_STATUS),
                    ].join(' ')}
                  >
                    {values.CS_APPROVAL_STATUS || 'Draft'}
                  </span>
                </div>
              </div>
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
        </div>
      </div>

      {/* Section 2: CS Item Details Block */}
      <div className={'bg-white rounded-lg border border-gray-200 shadow-sm p-5 space-y-4'}>
        <div className={'flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-gray-100'}>
          <div className={'flex items-center gap-2'}>
            <div className={'w-1.5 h-4 bg-[#038b8d] rounded-full'} />
            <h3 className={'text-sm font-semibold text-gray-800 tracking-tight'}>
              CS Item Details
              {csItems.length > 0 ? ` (${csItems.length})` : ''}
            </h3>
            {!readOnly && csItems.length > 1 && (
              <span className={'text-[11px] text-gray-400'}>
                Drag rows using ≡ to reorder
              </span>
            )}
          </div>

          {!readOnly && (
            <button
              type={'button'}
              onClick={handleOpenAddItem}
              disabled={isAddItemDisabled}
              title={
                !hasMandatoryHeaderData
                  ? isPurchaseReqRef
                    ? 'Please fill CS Date, CS No, Item Store, Reference Type, and Requisition No first'
                    : 'Please fill CS Date, CS No, Item Store, and Reference Type first'
                  : undefined
              }
              className={
                'inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded bg-[#038b8d] hover:bg-[#027577] text-white shadow-xs transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-[#038b8d]'
              }
            >
              + Add New Item for CS
            </button>
          )}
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
                <th className={'py-2.5 px-3 min-w-[150px]'}>Item Name</th>
                <th className={'py-2.5 px-3 min-w-[320px]'}>Item Specifications</th>
                <th className={'py-2.5 px-3 w-24'}>Unit</th>
                <th className={'py-2.5 px-3 w-20 text-center'}>Qty</th>
                <th className={'py-2.5 px-3 w-48 text-center'}>Action</th>
              </tr>
            </thead>
            <tbody className={'divide-y divide-gray-200 bg-white'}>
              {csItems.length === 0 ? (
                <tr>
                  <td
                    colSpan={readOnly ? 6 : 7}
                    className={'py-6 text-center text-gray-400 italic'}
                  >
                    {readOnly
                      ? 'No CS items added.'
                      : 'No items added yet. Click "+ Add New Item for CS" to add items.'}
                  </td>
                </tr>
              ) : (
                csItems.map((it, idx) => {
                  const isDragging = draggedItemIndex === idx
                  const isDragTarget = dragOverItemIndex === idx && draggedItemIndex !== idx
                  const baseItemName =
                    it.ITEM_NAME ||
                    itemOptions.find((o) => String(o.value) === String(it.ITEM_ID))?.label ||
                    '-'
                  const resolvedPrNo =
                    String(it.PURCHASE_REQ_NO || '').trim() ||
                    (it.PURCHASE_REQ_DTLS_ID
                      ? purchaseReqOptions.find(
                          (p) =>
                            Array.isArray(p.items) &&
                            p.items.some((pi) => String(pi.id) === String(it.PURCHASE_REQ_DTLS_ID)),
                        )?.prNo || ''
                      : '')
                  const displayItemName =
                    isPurchaseReqRef && resolvedPrNo && baseItemName !== '-'
                      ? `${baseItemName} (${resolvedPrNo})`
                      : baseItemName
                  const displaySpecs = formatItemSpecDisplay(it) || '-'
                  const displayUnit =
                    it.ITEM_UOM_NAME ||
                    uomOptions.find((u) => String(u.value) === String(it.ITEM_UOM_ID))?.label ||
                    '-'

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
                        <div className={'px-2.5 py-1.5 rounded border border-gray-200 bg-gray-100 text-gray-800 font-mono font-bold text-center'}>
                          {it.QTY || '-'}
                        </div>
                      </td>
                      {(() => {
                        const itemQuoteCount = getQuotationsForItem(it).length
                        return (
                          <td className={'py-2.5 px-3 text-center'}>
                            <div className={'inline-flex items-center gap-1.5'}>
                              {(!readOnly || itemQuoteCount > 0) && (
                                <button
                                  type={'button'}
                                  onClick={() =>
                                    handleOpenAddQuotation({
                                      ...it,
                                      ITEM_NAME: displayItemName,
                                      ITEM_UOM_NAME: displayUnit,
                                      DISPLAY_SPEC: displaySpecs,
                                    })
                                  }
                                  disabled={submitting}
                                  title={
                                    readOnly
                                      ? 'View Supplier Quotations for this item'
                                      : 'Manage Supplier Quotations for this item'
                                  }
                                  className={
                                    'px-2.5 py-1 text-[11px] font-semibold rounded bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50'
                                  }
                                >
                                  {itemQuoteCount > 0 ? `Quotation (${itemQuoteCount})` : 'Quotation'}
                                </button>
                              )}
                              {!readOnly && (
                                <>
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
                                    disabled={submitting}
                                    className={
                                      'px-2.5 py-1 text-[11px] font-semibold rounded border border-red-700 bg-red-600 hover:bg-red-700 text-white shadow-xs transition-colors cursor-pointer disabled:opacity-50'
                                    }
                                  >
                                    Delete
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        )
                      })()}
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Section 3: Supplier Quotation Information Block (grouped per purchase_cs_item_dtls_id) */}
      <div className={'bg-white rounded-lg border border-gray-200 shadow-sm p-5 space-y-4'}>
        <div className={'flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-gray-100'}>
          <div className={'flex items-center gap-2'}>
            <div className={'w-1.5 h-4 bg-[#038b8d] rounded-full'} />
            <h3 className={'text-sm font-semibold text-gray-800 tracking-tight'}>
              Supplier Quotation Information
              {supplierQuotations.length > 0 ? ` (${supplierQuotations.length})` : ''}
            </h3>
          </div>
        </div>

        {supplierQuotations.length === 0 ? (
          <div className={'border border-gray-200 rounded py-6 text-center text-xs text-gray-400 italic bg-white'}>
            {readOnly
              ? 'No supplier quotations mapped.'
              : 'No supplier quotations added yet. Click "Quotation" on an item row above to add supplier quotations.'}
          </div>
        ) : (
          <div className={'space-y-4'}>
            {(() => {
              const matchedKeys = new Set()
              const itemGroups = csItems
                .map((it, itemIdx) => {
                  const baseName =
                    it.ITEM_NAME ||
                    itemOptions.find((o) => String(o.value) === String(it.ITEM_ID))?.label ||
                    '-'
                  const resolvedPrNo =
                    String(it.PURCHASE_REQ_NO || '').trim() ||
                    (it.PURCHASE_REQ_DTLS_ID
                      ? purchaseReqOptions.find(
                          (p) =>
                            Array.isArray(p.items) &&
                            p.items.some((pi) => String(pi.id) === String(it.PURCHASE_REQ_DTLS_ID)),
                        )?.prNo || ''
                      : '')
                  const displayItemName =
                    isPurchaseReqRef && resolvedPrNo && baseName !== '-'
                      ? `${baseName} (${resolvedPrNo})`
                      : baseName
                  const displayUnit =
                    it.ITEM_UOM_NAME ||
                    uomOptions.find((u) => String(u.value) === String(it.ITEM_UOM_ID))?.label ||
                    '-'
                  const displaySpecs = formatItemSpecDisplay(it) || '-'

                  const quotes = getQuotationsForItem(it)
                  quotes.forEach((q) => matchedKeys.add(q))
                  if (quotes.length === 0) return null

                  return {
                    key: it.ID || it._key || `item-${itemIdx}`,
                    itemIndex: itemIdx,
                    item: {
                      ...it,
                      ITEM_NAME: displayItemName,
                      ITEM_UOM_NAME: displayUnit,
                      DISPLAY_SPEC: displaySpecs,
                    },
                    displayItemName,
                    displayUnit,
                    qty: it.QTY,
                    quotes,
                  }
                })
                .filter(Boolean)

              const unmatchedQuotes = supplierQuotations.filter((q) => !matchedKeys.has(q))
              if (unmatchedQuotes.length > 0) {
                itemGroups.push({
                  key: 'unmatched',
                  itemIndex: csItems.length,
                  item: null,
                  displayItemName: 'Other Quotations',
                  displayUnit: '-',
                  qty: '-',
                  quotes: unmatchedQuotes,
                })
              }

              const formatMoney = (v) =>
                v !== '' && v != null
                  ? Number(v).toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })
                  : '-'

              return itemGroups.map((group) => (
                <div key={group.key} className={'border border-gray-200 rounded overflow-hidden'}>
                  {/* Item Sub-Header showing purchase_cs_item_dtls context */}
                  <div className={'flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 bg-slate-50 border-b border-gray-200'}>
                    <div className={'flex flex-wrap items-center gap-2 text-xs'}>
                      <span className={'px-2 py-0.5 rounded bg-[#3f4b5b] text-white font-mono font-semibold text-[11px]'}>
                        Item #{group.itemIndex + 1}
                      </span>
                      <span className={'font-semibold text-gray-800'}>
                        {group.displayItemName}
                      </span>
                      <span className={'text-gray-500'}>
                        (Qty: <span className={'font-mono font-semibold text-gray-700'}>{group.qty || '-'}</span> {group.displayUnit !== '-' ? group.displayUnit : ''})
                      </span>
                      <span className={'px-2 py-0.5 rounded-full bg-teal-50 border border-teal-200 text-teal-800 text-[11px] font-semibold'}>
                        {group.quotes.length} {group.quotes.length === 1 ? 'Supplier' : 'Suppliers'}
                      </span>
                    </div>

                    {group.item && (
                      <button
                        type={'button'}
                        onClick={() => handleOpenAddQuotation(group.item)}
                        disabled={submitting}
                        className={
                          'px-2.5 py-1 text-[11px] font-semibold rounded bg-[#038b8d] hover:bg-[#027577] text-white shadow-xs transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50'
                        }
                      >
                        {readOnly ? 'View Quotations' : 'Edit Quotations'}
                      </button>
                    )}
                  </div>

                  <div className={'overflow-x-auto'}>
                    <table className={'w-full text-left border-collapse text-xs'}>
                      <thead>
                        <tr className={'bg-[#3f4b5b] text-white font-semibold select-none'}>
                          <th className={'py-2 px-2.5 w-10 text-center'}>#</th>
                          <th className={'py-2 px-3 min-w-[160px]'}>Supplier</th>
                          <th className={'py-2 px-3 w-32'}>Mode of Payment</th>
                          <th className={'py-2 px-3 w-20 text-center'}>Currency</th>
                          <th className={'py-2 px-3 w-16 text-right'}>Rate</th>
                          <th className={'py-2 px-3 w-24 text-right'}>Unit Price</th>
                          <th className={'py-2 px-3 w-28 text-right'}>Before Disc.</th>
                          <th className={'py-2 px-3 w-24 text-right'}>Discount</th>
                          <th className={'py-2 px-3 w-24 text-right'}>VAT</th>
                          <th className={'py-2 px-3 w-24 text-right'}>Delivery</th>
                          <th className={'py-2 px-3 w-24 text-right'}>Others (+/-)</th>
                          <th className={'py-2 px-3 w-28 text-right'}>Net Amount</th>
                          {!readOnly && <th className={'py-2 px-3 w-24 text-center'}>Action</th>}
                        </tr>
                      </thead>
                      <tbody className={'divide-y divide-gray-200 bg-white'}>
                        {group.quotes.map((sq, idx) => {
                          const sqSupplierName =
                            sq.SUPPLIER_NAME ||
                            supplierOptions.find(
                              (o) => String(o.value) === String(sq.SUPPLIER_ID),
                            )?.label ||
                            '-'
                          const sqCurr = String(sq.CURRENCY || 'BDT').trim() || 'BDT'
                          return (
                            <tr
                              key={sq._key || sq.ID || idx}
                              className={'hover:bg-gray-50/70 transition-colors'}
                            >
                              <td className={'py-2 px-2.5 text-center font-mono font-semibold text-gray-600'}>
                                {idx + 1}
                              </td>
                              <td className={'py-2 px-3 font-medium text-gray-800'}>
                                {sqSupplierName}
                              </td>
                              <td className={'py-2 px-3 text-gray-700'}>
                                {sq.MODE_OF_PAYMENT || '-'}
                              </td>
                              <td className={'py-2 px-3 text-center font-mono text-gray-700'}>
                                {sqCurr}
                              </td>
                              <td className={'py-2 px-3 text-right font-mono text-gray-700'}>
                                {sq.RATE !== '' && sq.RATE != null ? sq.RATE : '-'}
                              </td>
                              <td className={'py-2 px-3 text-right font-mono text-gray-800'}>
                                {sq.UNIT_PRICE !== '' && sq.UNIT_PRICE != null
                                  ? formatMoney(sq.UNIT_PRICE)
                                  : group.qty && Number(group.qty) > 0 && sq.TTL_AMOUNT_BEFORE_DISCOUNT !== '' && sq.TTL_AMOUNT_BEFORE_DISCOUNT != null
                                    ? formatMoney(Number(sq.TTL_AMOUNT_BEFORE_DISCOUNT) / Number(group.qty))
                                    : '-'}
                              </td>
                              <td className={'py-2 px-3 text-right font-mono text-gray-800'}>
                                {formatMoney(sq.TTL_AMOUNT_BEFORE_DISCOUNT)}
                              </td>
                              <td className={'py-2 px-3 text-right font-mono text-gray-700'}>
                                {formatMoney(sq.DISCOUNT_AMOUNT)}
                              </td>
                              <td className={'py-2 px-3 text-right font-mono text-gray-700'}>
                                {formatMoney(sq.VAT_AMOUNT)}
                              </td>
                              <td className={'py-2 px-3 text-right font-mono text-gray-700'}>
                                {formatMoney(sq.DELIVERY_CHARGE)}
                              </td>
                              <td className={'py-2 px-3 text-right font-mono text-gray-700'}>
                                {formatMoney(sq.OTHERS_AMOUNT)}
                              </td>
                              <td className={'py-2 px-3 text-right font-mono font-bold text-teal-900'}>
                                {sq.NET_AMOUNT !== '' && sq.NET_AMOUNT != null
                                  ? `${sqCurr} ${formatMoney(sq.NET_AMOUNT)}`
                                  : '-'}
                              </td>
                              {!readOnly && (
                                <td className={'py-2 px-3 text-center'}>
                                  <button
                                    type={'button'}
                                    onClick={() => handleRemoveQuotation(sq)}
                                    disabled={submitting}
                                    className={
                                      'px-2.5 py-1 text-[11px] font-semibold rounded border border-red-700 bg-red-600 hover:bg-red-700 text-white shadow-xs transition-colors cursor-pointer disabled:opacity-50'
                                    }
                                  >
                                    Delete
                                  </button>
                                </td>
                              )}
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              ))
            })()}
          </div>
        )}
      </div>

      {/* Form Footer Buttons */}
      <div className={'bg-white rounded-lg border border-gray-200 shadow-sm px-5 py-3.5'}>
        {readOnly ? (
          <div className={'flex items-center justify-end gap-3'}>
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
                Edit CS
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

      {/* Add/Edit Item Popup Modal */}
      <PurchaseOrderItemModal
        open={itemModalOpen}
        onClose={() => {
          setItemModalOpen(false)
          setEditingItemIndex(null)
        }}
        poNo={values.CS_NO || ''}
        docLabel={'CS'}
        hidePriceFields={true}
        itemOptions={modalItemOptions}
        allItemOptions={itemOptions}
        selectedStoreId={selectedStoreId}
        isPurchaseReqRef={isPurchaseReqRef}
        hasSelectedPr={selectedPrIds.length > 0}
        uomOptions={uomOptions}
        initialItem={editingItemIndex != null ? csItems[editingItemIndex] : null}
        onSave={handleSaveItem}
      />

      {/* Supplier Quotation Mapping Popup Modal */}
      <PurchaseCsSuppQuotationModal
        open={quotationModalOpen}
        onClose={() => {
          setQuotationModalOpen(false)
          setQuotationTargetItem(null)
        }}
        csId={values.ID || ''}
        csNo={values.CS_NO || ''}
        csDate={values.CS_DATE || ''}
        itemStoreName={
          values.ITEM_STORE_NAME ||
          storeOptions.find((o) => String(o.value) === String(values.ITEM_STORE_ID))?.label ||
          ''
        }
        referenceType={values.REFERENCE_TYPE || ''}
        purchaseReqId={values.PURCHASE_REQ_ID || ''}
        purchaseReqNo={
          values.PURCHASE_REQ_NO ||
          selectedPrIds
            .map((pid) => purchaseReqOptions.find((p) => String(p.value) === pid)?.prNo || pid)
            .join(', ')
        }
        status={values.STATUS ?? '1'}
        remarks={values.REMARKS || ''}
        targetItem={quotationTargetItem}
        supplierOptions={supplierOptions}
        existingQuotations={supplierQuotations}
        readOnly={readOnly}
        onSaveQuotations={handleSaveItemQuotations}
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

export default PurchaseCsForm
