/**
 * @file Controlled Purchase Order Form.
 * 2-column layout matching specification:
 * Left: PO Date, PO No, Item Store, Reference Type, Requisition No / L/C No, Supplier, Supplier Address, Subject, Is Active?
 * Right: Delivery Date, Purchase Type, Mode of Payment, Currency, Rate, Total Amount(Before Discount),
 *        Discount(%), Discount Amount, VAT(%), VAT Amount, Delivery Charge, Others Amount(+/-), Net Amount
 * Bottom: Remarks
 */
import { useEffect, useId, useState } from 'react'
import AutoResizeReadOnlyTextarea from '../../../../components/shared/AutoResizeReadOnlyTextarea'
import SearchableMultiSelect from '../../../../components/shared/SearchableMultiSelect'
import SearchableSelect from '../../../../components/shared/SearchableSelect'
import PurchaseOrderItemModal from './PurchaseOrderItemModal'
import {
  buildPurchaseOrderSpecSummary,
  normalizeWarGuarApplicable,
} from '../data/purchaseOrderApiMapper'
import PurchaseOrderTermsModal from './PurchaseOrderTermsModal'
import {
  CURRENCY_OPTIONS,
  MODE_OF_PAYMENT_OPTIONS,
  PURCHASE_TYPE_OPTIONS,
  REFERENCE_TYPE_OPTIONS,
} from '../data/purchaseOrderOptions'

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

function PurchaseOrderForm({
  values,
  errors = {},
  storeOptions = [],
  purchaseReqOptions = [],
  supplierOptions = [],
  itemOptions = [],
  uomOptions = [],
  termsCondOptions = [],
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
  onAddTermsAsync,
  onUpdateTermAsync,
  onDeleteTermAsync,
  onReorderTermsAsync,
}) {
  const formId = useId()
  const [itemModalOpen, setItemModalOpen] = useState(false)
  const [editingItemIndex, setEditingItemIndex] = useState(null)
  const [draggedItemIndex, setDraggedItemIndex] = useState(null)
  const [dragOverItemIndex, setDragOverItemIndex] = useState(null)

  const [termsModalOpen, setTermsModalOpen] = useState(false)
  const [editingTermIndex, setEditingTermIndex] = useState(null)
  const [draggedTermIndex, setDraggedTermIndex] = useState(null)
  const [dragOverTermIndex, setDragOverTermIndex] = useState(null)

  const orderItems = Array.isArray(values.ITEMS) ? values.ITEMS : []
  const orderTerms = Array.isArray(values.TERMS_CONDITIONS) ? values.TERMS_CONDITIONS : []
  const itemsTotalSum = orderItems.reduce((sum, it) => {
    const tp =
      it.TOTAL_PRICE !== '' && it.TOTAL_PRICE != null
        ? toNum(it.TOTAL_PRICE)
        : toNum(it.QTY) * toNum(it.PRICE)
    return sum + tp
  }, 0)

  useEffect(() => {
    if (readOnly) return
    const nextTotalStr = orderItems.length > 0 ? formatCalc(itemsTotalSum) : ''
    const currTotalStr = String(values.TTL_AMOUNT_BEFORE_DISCOUNT ?? '')
    const total = orderItems.length > 0 ? itemsTotalSum : 0

    let discAmtVal = toNum(values.DISCOUNT_AMOUNT)
    let nextDiscAmtStr = String(values.DISCOUNT_AMOUNT ?? '')
    if (String(values.DISCOUNT_PER ?? '') !== '') {
      discAmtVal = (total * toNum(values.DISCOUNT_PER)) / 100
      nextDiscAmtStr = orderItems.length > 0 ? formatCalc(discAmtVal) : ''
    }

    const afterDisc = total - (orderItems.length > 0 ? discAmtVal : 0)
    let vatAmtVal = toNum(values.VAT_AMOUNT)
    let nextVatAmtStr = String(values.VAT_AMOUNT ?? '')
    if (String(values.VAT_PER ?? '') !== '') {
      vatAmtVal = (afterDisc * toNum(values.VAT_PER)) / 100
      nextVatAmtStr = orderItems.length > 0 ? formatCalc(vatAmtVal) : ''
    }

    const delivery = toNum(values.DELIVERY_CHARGE)
    const others = toNum(values.OTHERS_AMOUNT)
    const nextNetStr =
      orderItems.length > 0
        ? formatCalc(afterDisc + vatAmtVal + delivery + others)
        : ''

    if (currTotalStr !== nextTotalStr) {
      onChange('TTL_AMOUNT_BEFORE_DISCOUNT', nextTotalStr)
    }
    if (String(values.DISCOUNT_PER ?? '') !== '' && String(values.DISCOUNT_AMOUNT ?? '') !== nextDiscAmtStr) {
      onChange('DISCOUNT_AMOUNT', nextDiscAmtStr)
    }
    if (String(values.VAT_PER ?? '') !== '' && String(values.VAT_AMOUNT ?? '') !== nextVatAmtStr) {
      onChange('VAT_AMOUNT', nextVatAmtStr)
    }
    if (String(values.NET_AMOUNT ?? '') !== nextNetStr) {
      onChange('NET_AMOUNT', nextNetStr)
    }
  }, [orderItems.length, itemsTotalSum, readOnly])

  const selectedStoreId = String(values.ITEM_STORE_ID || '').trim()
  const refType = String(values.REFERENCE_TYPE || '').trim()
  const isPurchaseReqRef = refType === 'Purchase Requisition'
  const isLcRef = refType === 'L/C'
  const isDirectRef = refType === 'Direct'
  const isBdtCurrency = String(values.CURRENCY || '').trim().toUpperCase() === 'BDT'
  const todayStr = new Date().toISOString().split('T')[0]
  const minDeliveryDate =
    values.PO_DATE && String(values.PO_DATE).trim() > todayStr
      ? String(values.PO_DATE).trim()
      : todayStr

  const selectedPrIds = String(values.PURCHASE_REQ_ID || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)

  const hasOrderItems = orderItems.length > 0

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
    orderItems.forEach((row) => {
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
        editingItemIndex != null && editingItemIndex >= 0 && editingItemIndex < orderItems.length
          ? orderItems[editingItemIndex]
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

          // Account for any unsaved local items (without DB ID yet) and add back the currently edited item's qty
          const unsavedLocalQty = orderItems.reduce((sum, row, idx) => {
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

          // Hide PR line items with no remaining qty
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
    String(values.PO_DATE || '').trim() &&
      String(values.PO_NO || '').trim() &&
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
      editingItemIndex != null && editingItemIndex >= 0 && editingItemIndex < orderItems.length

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

    const nextItems = [...orderItems]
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
    const target = orderItems[index]
    if (onDeleteItemAsync && target) {
      await onDeleteItemAsync(target, index)
      return
    }
    const nextItems = orderItems.filter((_, idx) => idx !== index)
    onChange('ITEMS', nextItems)
  }

  const handleItemDrop = (targetIndex) => {
    if (draggedItemIndex === null || draggedItemIndex === targetIndex) {
      setDraggedItemIndex(null)
      setDragOverItemIndex(null)
      return
    }
    const reordered = [...orderItems]
    const [moved] = reordered.splice(draggedItemIndex, 1)
    reordered.splice(targetIndex, 0, moved)
    onChange('ITEMS', reordered)
    setDraggedItemIndex(null)
    setDragOverItemIndex(null)
  }

  const handleOpenAddTerms = () => {
    if (!hasMandatoryHeaderData) return
    setEditingTermIndex(null)
    setTermsModalOpen(true)
  }

  const handleOpenEditTerm = (index) => {
    setEditingTermIndex(index)
    setTermsModalOpen(true)
  }

  const handleSaveTermsBulk = async (newTerms) => {
    if (onAddTermsAsync) {
      const ok = await onAddTermsAsync(newTerms)
      if (ok !== false) setEditingTermIndex(null)
      return ok
    }
    const nextTerms = [...orderTerms, ...newTerms].map((t, idx) => ({
      ...t,
      SORT_ORDER: String(idx + 1),
    }))
    onChange('TERMS_CONDITIONS', nextTerms)
    setEditingTermIndex(null)
    return true
  }

  const handleSaveSingleTerm = async (updatedTerm) => {
    if (editingTermIndex != null && onUpdateTermAsync) {
      const ok = await onUpdateTermAsync(updatedTerm, editingTermIndex)
      if (ok !== false) setEditingTermIndex(null)
      return ok
    }
    const nextTerms = orderTerms.map((t, idx) =>
      idx === editingTermIndex ? updatedTerm : t,
    )
    onChange('TERMS_CONDITIONS', nextTerms)
    setEditingTermIndex(null)
    return true
  }

  const handleRemoveTerm = async (index) => {
    const target = orderTerms[index]
    if (onDeleteTermAsync && target) {
      await onDeleteTermAsync(target, index)
      return
    }
    const nextTerms = orderTerms
      .filter((_, idx) => idx !== index)
      .map((t, idx) => ({ ...t, SORT_ORDER: String(idx + 1) }))
    onChange('TERMS_CONDITIONS', nextTerms)
  }

  const handleTermDrop = async (targetIndex) => {
    if (draggedTermIndex === null || draggedTermIndex === targetIndex) {
      setDraggedTermIndex(null)
      setDragOverTermIndex(null)
      return
    }
    const reordered = [...orderTerms]
    const [moved] = reordered.splice(draggedTermIndex, 1)
    reordered.splice(targetIndex, 0, moved)
    const renumbered = reordered.map((t, idx) => ({
      ...t,
      SORT_ORDER: String(idx + 1),
    }))
    onChange('TERMS_CONDITIONS', renumbered)
    setDraggedTermIndex(null)
    setDragOverTermIndex(null)
    if (onReorderTermsAsync) {
      await onReorderTermsAsync(renumbered)
    }
  }

  const recalcAmounts = (overrides) => {
    const next = { ...values, ...overrides }
    const total = toNum(next.TTL_AMOUNT_BEFORE_DISCOUNT)
    let discPer = next.DISCOUNT_PER
    let discAmt = next.DISCOUNT_AMOUNT
    let vatPer = next.VAT_PER
    let vatAmt = next.VAT_AMOUNT

    if ('TTL_AMOUNT_BEFORE_DISCOUNT' in overrides) {
      if (discPer !== '' && discPer != null) {
        discAmt = formatCalc((total * toNum(discPer)) / 100)
      }
      const afterDisc = total - toNum(discAmt)
      if (vatPer !== '' && vatPer != null) {
        vatAmt = formatCalc((afterDisc * toNum(vatPer)) / 100)
      }
    } else if ('DISCOUNT_PER' in overrides) {
      discAmt = discPer === '' ? '' : formatCalc((total * toNum(discPer)) / 100)
      const afterDisc = total - toNum(discAmt)
      if (vatPer !== '' && vatPer != null) {
        vatAmt = formatCalc((afterDisc * toNum(vatPer)) / 100)
      }
    } else if ('DISCOUNT_AMOUNT' in overrides) {
      discPer =
        discAmt === '' || total === 0 ? '' : formatCalc((toNum(discAmt) / total) * 100)
      const afterDisc = total - toNum(discAmt)
      if (vatPer !== '' && vatPer != null) {
        vatAmt = formatCalc((afterDisc * toNum(vatPer)) / 100)
      }
    } else if ('VAT_PER' in overrides) {
      const afterDisc = total - toNum(discAmt)
      vatAmt = vatPer === '' ? '' : formatCalc((afterDisc * toNum(vatPer)) / 100)
    } else if ('VAT_AMOUNT' in overrides) {
      const afterDisc = total - toNum(discAmt)
      vatPer =
        vatAmt === '' || afterDisc === 0 ? '' : formatCalc((toNum(vatAmt) / afterDisc) * 100)
    }

    const delivery = toNum(next.DELIVERY_CHARGE)
    const others = toNum(next.OTHERS_AMOUNT)
    const hasAnyAmount =
      String(next.TTL_AMOUNT_BEFORE_DISCOUNT || '') !== '' ||
      String(discAmt || '') !== '' ||
      String(vatAmt || '') !== '' ||
      String(next.DELIVERY_CHARGE || '') !== '' ||
      String(next.OTHERS_AMOUNT || '') !== ''

    const net = hasAnyAmount
      ? formatCalc(total - toNum(discAmt) + toNum(vatAmt) + delivery + others)
      : ''

    Object.entries(overrides).forEach(([k, v]) => onChange(k, v))
    if (!('DISCOUNT_PER' in overrides)) onChange('DISCOUNT_PER', discPer)
    if (!('DISCOUNT_AMOUNT' in overrides)) onChange('DISCOUNT_AMOUNT', discAmt)
    if (!('VAT_PER' in overrides)) onChange('VAT_PER', vatPer)
    if (!('VAT_AMOUNT' in overrides)) onChange('VAT_AMOUNT', vatAmt)
    onChange('NET_AMOUNT', net)
  }

  return (
    <div className={'space-y-5 max-w-full'}>
      {/* Purchase Order Form Card */}
      <div className={'bg-white rounded-lg border border-gray-200 shadow-sm p-5 space-y-4'}>
        <div className={'grid grid-cols-1 xl:grid-cols-2 gap-x-6 gap-y-4 items-start'}>
          {/* LEFT HALF */}
          <div className={'space-y-3.5'}>
            {/* Row 1: PO Date, PO No, Item Store */}
            <div className={'grid grid-cols-1 sm:grid-cols-12 gap-3 items-start'}>
              <div className={'sm:col-span-4'}>
                <label
                  htmlFor={`${formId}-po-date`}
                  className={'block text-xs font-semibold text-gray-700 mb-1'}
                >
                  PO Date<span className={'text-rose-500 ml-0.5'}>*</span>
                </label>
                <input
                  id={`${formId}-po-date`}
                  name={'PO_DATE'}
                  type={'date'}
                  readOnly={readOnly}
                  disabled={readOnly}
                  value={values.PO_DATE || ''}
                  onChange={(e) => onChange('PO_DATE', e.target.value)}
                  className={inputClass(errors.PO_DATE, readOnly)}
                />
                <FieldError id={`${formId}-po-date-err`} message={errors.PO_DATE} />
              </div>

              <div className={'sm:col-span-3'}>
                <label
                  htmlFor={`${formId}-po-no`}
                  className={'block text-xs font-semibold text-gray-700 mb-1'}
                >
                  PO No<span className={'text-rose-500 ml-0.5'}>*</span>
                </label>
                <input
                  id={`${formId}-po-no`}
                  name={'PO_NO'}
                  type={'text'}
                  maxLength={50}
                  readOnly={readOnly}
                  value={values.PO_NO || ''}
                  onChange={(e) => onChange('PO_NO', e.target.value)}
                  placeholder={'Enter PO No'}
                  className={inputClass(errors.PO_NO, readOnly)}
                />
                <FieldError id={`${formId}-po-no-err`} message={errors.PO_NO} />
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
                    disabled={hasOrderItems}
                    allowClear={!hasOrderItems}
                    error={Boolean(errors.ITEM_STORE_ID)}
                    inputClassName={'h-8'}
                    options={storeOptions}
                    fallbackDisplay={values.ITEM_STORE_NAME || ''}
                    onChange={(nextValue) => {
                      if (hasOrderItems) return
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

            {/* Row 2: Reference Type & Requisition No / L/C No */}
            <div className={'grid grid-cols-1 sm:grid-cols-2 gap-3 items-start'}>
              <div>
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
                    disabled={hasOrderItems}
                    value={values.REFERENCE_TYPE || ''}
                    onChange={(e) => {
                      if (hasOrderItems) return
                      const nextRef = e.target.value
                      onChange('REFERENCE_TYPE', nextRef)
                      if (nextRef !== 'Purchase Requisition') {
                        onChange('PURCHASE_REQ_ID', '')
                        onChange('PURCHASE_REQ_NO', '')
                      }
                    }}
                    className={inputClass(errors.REFERENCE_TYPE, hasOrderItems)}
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
                <div>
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
                        isLcRef
                          ? '--Select/Write L/C No--'
                          : '--Select/Write Requisition No--'
                      }
                      readOnly={readOnly}
                      error={Boolean(errors.PURCHASE_REQ_ID)}
                      options={isPurchaseReqRef ? filteredPrOptions : []}
                      lockedValues={isPurchaseReqRef ? lockedPrIds : []}
                      fallbackDisplay={isLcRef ? '' : values.PURCHASE_REQ_NO || ''}
                      onChange={(commaSeparated, nextPrIds) => {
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
                              purchaseReqOptions.find((o) => String(o.value) === String(pid))
                                ?.prNo ||
                              purchaseReqOptions.find((o) => String(o.value) === String(pid))
                                ?.label,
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
            </div>

            {/* Row 3: Supplier & Subject */}
            <div className={'grid grid-cols-1 sm:grid-cols-2 gap-3 items-start'}>
              <div>
                <label
                  htmlFor={`${formId}-supplier`}
                  className={'block text-xs font-semibold text-gray-700 mb-1'}
                >
                  Supplier
                </label>
                {readOnly ? (
                  <div className={'h-8 px-2.5 py-1 bg-gray-100 text-gray-700 rounded text-xs flex items-center border border-gray-200 font-medium'}>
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

              <div>
                <label
                  htmlFor={`${formId}-subject`}
                  className={'block text-xs font-semibold text-gray-700 mb-1'}
                >
                  Subject
                </label>
                <input
                  id={`${formId}-subject`}
                  name={'SUBJECT'}
                  type={'text'}
                  maxLength={500}
                  readOnly={readOnly}
                  value={values.SUBJECT || ''}
                  onChange={(e) => onChange('SUBJECT', e.target.value)}
                  placeholder={'Enter subject'}
                  className={inputClass(errors.SUBJECT, readOnly)}
                />
                <FieldError id={`${formId}-subject-err`} message={errors.SUBJECT} />
              </div>
            </div>

            {/* Row 4: Supplier Address */}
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
                readOnly={readOnly}
                value={values.SUPPLIER_ADDRESS || ''}
                onChange={(e) => onChange('SUPPLIER_ADDRESS', e.target.value)}
                placeholder={'Enter supplier address...'}
                className={[
                  'w-full px-2.5 py-1.5 border rounded text-xs text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-teal-500 focus:border-teal-500 transition-colors resize-y',
                  readOnly ? 'bg-gray-100 text-gray-700 cursor-not-allowed' : 'bg-white',
                  errors.SUPPLIER_ADDRESS ? 'border-rose-500 bg-rose-50/20' : 'border-gray-300',
                ].join(' ')}
              />
              <FieldError id={`${formId}-supplier-address-err`} message={errors.SUPPLIER_ADDRESS} />
            </div>
          </div>

          {/* RIGHT HALF */}
          <div className={'space-y-3.5'}>
            {/* Row 1: Delivery Date, Purchase Type, Mode of Payment */}
            <div className={'grid grid-cols-1 sm:grid-cols-12 gap-3 items-start'}>
              <div className={'sm:col-span-4'}>
                <label
                  htmlFor={`${formId}-delivery-date`}
                  className={'block text-xs font-semibold text-gray-700 mb-1'}
                >
                  Delivery Date
                </label>
                <input
                  id={`${formId}-delivery-date`}
                  name={'DELIVERY_DATE'}
                  type={'date'}
                  min={minDeliveryDate}
                  readOnly={readOnly}
                  disabled={readOnly}
                  value={values.DELIVERY_DATE || ''}
                  onChange={(e) => onChange('DELIVERY_DATE', e.target.value)}
                  className={inputClass(errors.DELIVERY_DATE, readOnly)}
                />
                <FieldError id={`${formId}-delivery-date-err`} message={errors.DELIVERY_DATE} />
              </div>

              <div className={'sm:col-span-3'}>
                <label
                  htmlFor={`${formId}-purchase-type`}
                  className={'block text-xs font-semibold text-gray-700 mb-1'}
                >
                  Purchase Type
                </label>
                {readOnly ? (
                  <div className={'h-8 px-2.5 py-1 bg-gray-100 text-gray-700 rounded text-xs flex items-center border border-gray-200 font-medium'}>
                    {values.PURCHASE_TYPE || '-'}
                  </div>
                ) : (
                  <select
                    id={`${formId}-purchase-type`}
                    name={'PURCHASE_TYPE'}
                    value={values.PURCHASE_TYPE || ''}
                    onChange={(e) => onChange('PURCHASE_TYPE', e.target.value)}
                    className={inputClass(errors.PURCHASE_TYPE, false)}
                  >
                    <option value={''}>--Select--</option>
                    {PURCHASE_TYPE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div className={'sm:col-span-5'}>
                <label
                  htmlFor={`${formId}-mode-of-payment`}
                  className={'block text-xs font-semibold text-gray-700 mb-1'}
                >
                  Mode of Payment
                </label>
                {readOnly ? (
                  <div className={'h-8 px-2.5 py-1 bg-gray-100 text-gray-700 rounded text-xs flex items-center border border-gray-200 font-medium'}>
                    {values.MODE_OF_PAYMENT || '-'}
                  </div>
                ) : (
                  <select
                    id={`${formId}-mode-of-payment`}
                    name={'MODE_OF_PAYMENT'}
                    value={values.MODE_OF_PAYMENT || ''}
                    onChange={(e) => onChange('MODE_OF_PAYMENT', e.target.value)}
                    className={inputClass(errors.MODE_OF_PAYMENT, false)}
                  >
                    <option value={''}>--Select Mode of Payment--</option>
                    {MODE_OF_PAYMENT_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </div>

            {/* Row 2: Currency, Rate, Total Amount(Before Discount) */}
            <div className={'grid grid-cols-1 sm:grid-cols-12 gap-3 items-start'}>
              <div className={'sm:col-span-3'}>
                <label
                  htmlFor={`${formId}-currency`}
                  className={'block text-xs font-semibold text-gray-700 mb-1'}
                >
                  Currency
                </label>
                {readOnly ? (
                  <div className={'h-8 px-2.5 py-1 bg-gray-100 text-gray-700 rounded text-xs flex items-center border border-gray-200 font-medium'}>
                    {values.CURRENCY || '-'}
                  </div>
                ) : (
                  <select
                    id={`${formId}-currency`}
                    name={'CURRENCY'}
                    value={values.CURRENCY || ''}
                    onChange={(e) => {
                      const curr = e.target.value
                      onChange('CURRENCY', curr)
                      if (curr === 'BDT') {
                        onChange('RATE', '1')
                      }
                    }}
                    className={inputClass(errors.CURRENCY, false)}
                  >
                    <option value={''}>--Select--</option>
                    {CURRENCY_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div className={'sm:col-span-3'}>
                <label
                  htmlFor={`${formId}-rate`}
                  className={'block text-xs font-semibold text-gray-700 mb-1'}
                >
                  Rate
                </label>
                <input
                  id={`${formId}-rate`}
                  name={'RATE'}
                  type={'number'}
                  step={'any'}
                  min={'0'}
                  readOnly={readOnly || isBdtCurrency}
                  tabIndex={readOnly || isBdtCurrency ? -1 : undefined}
                  value={values.RATE ?? ''}
                  onChange={(e) => onChange('RATE', e.target.value)}
                  placeholder={'1'}
                  className={inputClass(errors.RATE, readOnly || isBdtCurrency)}
                />
              </div>

              <div className={'sm:col-span-6'}>
                <label
                  htmlFor={`${formId}-ttl-before-disc`}
                  className={'block text-xs font-semibold text-gray-700 mb-1'}
                >
                  Total Amount(Before Discount)<span className={'text-rose-500 ml-0.5'}>*</span>
                </label>
                <input
                  id={`${formId}-ttl-before-disc`}
                  name={'TTL_AMOUNT_BEFORE_DISCOUNT'}
                  type={'number'}
                  step={'any'}
                  min={'0'}
                  readOnly
                  tabIndex={-1}
                  value={values.TTL_AMOUNT_BEFORE_DISCOUNT ?? ''}
                  placeholder={'Auto-calculated from Details'}
                  className={inputClass(errors.TTL_AMOUNT_BEFORE_DISCOUNT, true)}
                />
                <FieldError id={`${formId}-ttl-before-disc-err`} message={errors.TTL_AMOUNT_BEFORE_DISCOUNT} />
              </div>
            </div>

            {/* Row 3: Discount(%), Discount Amount, VAT(%), VAT Amount */}
            <div className={'grid grid-cols-2 sm:grid-cols-4 gap-3 items-start'}>
              <div>
                <label
                  htmlFor={`${formId}-discount-per`}
                  className={'block text-xs font-semibold text-gray-700 mb-1'}
                >
                  Discount(%)
                </label>
                <input
                  id={`${formId}-discount-per`}
                  name={'DISCOUNT_PER'}
                  type={'number'}
                  step={'any'}
                  min={'0'}
                  readOnly={readOnly}
                  value={values.DISCOUNT_PER ?? ''}
                  onChange={(e) => recalcAmounts({ DISCOUNT_PER: e.target.value })}
                  placeholder={'0.00'}
                  className={inputClass(errors.DISCOUNT_PER, readOnly)}
                />
              </div>

              <div>
                <label
                  htmlFor={`${formId}-discount-amount`}
                  className={'block text-xs font-semibold text-gray-700 mb-1'}
                >
                  Discount Amount
                </label>
                <input
                  id={`${formId}-discount-amount`}
                  name={'DISCOUNT_AMOUNT'}
                  type={'number'}
                  step={'any'}
                  min={'0'}
                  readOnly={readOnly}
                  value={values.DISCOUNT_AMOUNT ?? ''}
                  onChange={(e) => recalcAmounts({ DISCOUNT_AMOUNT: e.target.value })}
                  placeholder={'0.00'}
                  className={inputClass(errors.DISCOUNT_AMOUNT, readOnly)}
                />
              </div>

              <div>
                <label
                  htmlFor={`${formId}-vat-per`}
                  className={'block text-xs font-semibold text-gray-700 mb-1'}
                >
                  VAT(%)
                </label>
                <input
                  id={`${formId}-vat-per`}
                  name={'VAT_PER'}
                  type={'number'}
                  step={'any'}
                  min={'0'}
                  readOnly={readOnly}
                  value={values.VAT_PER ?? ''}
                  onChange={(e) => recalcAmounts({ VAT_PER: e.target.value })}
                  placeholder={'0.00'}
                  className={inputClass(errors.VAT_PER, readOnly)}
                />
              </div>

              <div>
                <label
                  htmlFor={`${formId}-vat-amount`}
                  className={'block text-xs font-semibold text-gray-700 mb-1'}
                >
                  VAT Amount
                </label>
                <input
                  id={`${formId}-vat-amount`}
                  name={'VAT_AMOUNT'}
                  type={'number'}
                  step={'any'}
                  min={'0'}
                  readOnly={readOnly}
                  value={values.VAT_AMOUNT ?? ''}
                  onChange={(e) => recalcAmounts({ VAT_AMOUNT: e.target.value })}
                  placeholder={'0.00'}
                  className={inputClass(errors.VAT_AMOUNT, readOnly)}
                />
              </div>
            </div>

            {/* Row 4: Delivery Charge, Others Amount(+/-), Net Amount, Is Active? */}
            <div className={'grid grid-cols-2 sm:grid-cols-4 gap-3 items-start'}>
              <div>
                <label
                  htmlFor={`${formId}-delivery-charge`}
                  className={'block text-xs font-semibold text-gray-700 mb-1'}
                >
                  Delivery Charge
                </label>
                <input
                  id={`${formId}-delivery-charge`}
                  name={'DELIVERY_CHARGE'}
                  type={'number'}
                  step={'any'}
                  min={'0'}
                  readOnly={readOnly}
                  value={values.DELIVERY_CHARGE ?? ''}
                  onChange={(e) => recalcAmounts({ DELIVERY_CHARGE: e.target.value })}
                  placeholder={'0.00'}
                  className={inputClass(errors.DELIVERY_CHARGE, readOnly)}
                />
              </div>

              <div>
                <label
                  htmlFor={`${formId}-others-amount`}
                  className={'block text-xs font-semibold text-gray-700 mb-1'}
                >
                  Others Amount(+/-)
                </label>
                <input
                  id={`${formId}-others-amount`}
                  name={'OTHERS_AMOUNT'}
                  type={'number'}
                  step={'any'}
                  readOnly={readOnly}
                  value={values.OTHERS_AMOUNT ?? ''}
                  onChange={(e) => recalcAmounts({ OTHERS_AMOUNT: e.target.value })}
                  placeholder={'0.00'}
                  className={inputClass(errors.OTHERS_AMOUNT, readOnly)}
                />
              </div>

              <div>
                <label
                  htmlFor={`${formId}-net-amount`}
                  className={'block text-xs font-semibold text-gray-700 mb-1'}
                >
                  Net Amount<span className={'text-rose-500 ml-0.5'}>*</span>
                </label>
                <input
                  id={`${formId}-net-amount`}
                  name={'NET_AMOUNT'}
                  type={'number'}
                  step={'any'}
                  readOnly
                  tabIndex={-1}
                  value={values.NET_AMOUNT ?? ''}
                  placeholder={'Auto-calculated'}
                  className={`${inputClass(errors.NET_AMOUNT, true)} font-bold`}
                />
                <FieldError id={`${formId}-net-amount-err`} message={errors.NET_AMOUNT} />
              </div>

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
        </div>

        {/* Full-width Remarks & Approval Status */}
        <div>
          <div className={'flex items-center justify-between gap-2 mb-1'}>
            <label
              htmlFor={`${formId}-remarks`}
              className={'block text-xs font-semibold text-gray-700'}
            >
              Remarks
            </label>
            <div className={'flex items-center gap-1.5'}>
              <span className={'text-xs font-semibold text-gray-600'}>Approval Status:</span>
              <span
                className={[
                  'inline-flex items-center rounded px-2 py-0.5 text-[11px] font-semibold border',
                  approvalStatusBadgeClass(values.PO_APPROVAL_STATUS),
                ].join(' ')}
              >
                {values.PO_APPROVAL_STATUS || 'Draft'}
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

      {/* Section 2: Purchase Order Details Block */}
      <div className={'bg-white rounded-lg border border-gray-200 shadow-sm p-5 space-y-4'}>
        <div className={'flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-gray-100'}>
          <div className={'flex items-center gap-2'}>
            <div className={'w-1.5 h-4 bg-[#038b8d] rounded-full'} />
            <h3 className={'text-sm font-semibold text-gray-800 tracking-tight'}>
              Purchase Order Details
              {orderItems.length > 0 ? ` (${orderItems.length})` : ''}
            </h3>
            {!readOnly && orderItems.length > 1 && (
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
                    ? 'Please fill PO Date, PO No, Item Store, Reference Type, and Requisition No first'
                    : 'Please fill PO Date, PO No, Item Store, and Reference Type first'
                  : undefined
              }
              className={
                'inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded bg-[#038b8d] hover:bg-[#027577] text-white shadow-xs transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-[#038b8d]'
              }
            >
              + Add New Item for Order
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
                <th className={'py-2.5 px-3 w-24 text-right'}>Price</th>
                <th className={'py-2.5 px-3 w-28 text-right'}>Total Price</th>
                {!readOnly && <th className={'py-2.5 px-3 w-28 text-center'}>Action</th>}
              </tr>
            </thead>
            <tbody className={'divide-y divide-gray-200 bg-white'}>
              {orderItems.length === 0 ? (
                <tr>
                  <td
                    colSpan={readOnly ? 7 : 9}
                    className={'py-6 text-center text-gray-400 italic'}
                  >
                    {readOnly
                      ? 'No order items added.'
                      : 'No items added yet. Click "+ Add New Item for Order" to add items.'}
                  </td>
                </tr>
              ) : (
                orderItems.map((it, idx) => {
                  const isDragging = draggedItemIndex === idx
                  const isDragTarget = dragOverItemIndex === idx && draggedItemIndex !== idx
                  const baseItemName =
                    it.ITEM_NAME ||
                    itemOptions.find((o) => String(o.value) === String(it.ITEM_ID))?.label ||
                    '-'
                  const resolvedPrNo =
                    String(it.PURCHASE_REQ_NO || '').trim() ||
                    (it.PURCHASE_REQ_DTLS_ID
                      ? purchaseReqOptions.find((p) =>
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
                      <td className={'py-2.5 px-3'}>
                        <div className={'px-2.5 py-1.5 rounded border border-gray-200 bg-gray-100 text-gray-800 font-mono font-medium text-right'}>
                          {it.PRICE !== '' && it.PRICE != null ? it.PRICE : '-'}
                        </div>
                      </td>
                      <td className={'py-2.5 px-3'}>
                        <div className={'px-2.5 py-1.5 rounded border border-gray-200 bg-gray-100 text-gray-900 font-mono font-bold text-right'}>
                          {it.TOTAL_PRICE !== '' && it.TOTAL_PRICE != null ? it.TOTAL_PRICE : '-'}
                        </div>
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
                              disabled={submitting}
                              className={
                                'px-2.5 py-1 text-[11px] font-semibold rounded border border-red-700 bg-red-600 hover:bg-red-700 text-white shadow-xs transition-colors cursor-pointer disabled:opacity-50'
                              }
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  )
                })
              )}
            </tbody>
            {orderItems.length > 0 && (
              <tfoot>
                <tr className={'bg-gray-50 border-t-2 border-gray-200 font-semibold text-gray-800'}>
                  <td colSpan={readOnly ? 6 : 7} className={'py-2.5 px-3 text-right text-xs'}>
                    All Item Total Price
                  </td>
                  <td className={'py-2.5 px-3'}>
                    <div className={'px-2.5 py-1.5 rounded border border-teal-200 bg-teal-50 text-teal-900 font-mono font-bold text-right whitespace-nowrap'}>
                      {String(values.CURRENCY || '').trim()
                        ? `${String(values.CURRENCY).trim()} ${itemsTotalSum.toLocaleString(undefined, {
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

      {/* Section 3: Purchase Order Terms & Condition Block */}
      <div className={'bg-white rounded-lg border border-gray-200 shadow-sm p-5 space-y-4'}>
        <div className={'flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-gray-100'}>
          <div className={'flex items-center gap-2'}>
            <div className={'w-1.5 h-4 bg-[#038b8d] rounded-full'} />
            <h3 className={'text-sm font-semibold text-gray-800 tracking-tight'}>
              Purchase Order Terms &amp; Condition
              {orderTerms.length > 0 ? ` (${orderTerms.length})` : ''}
            </h3>
            {!readOnly && orderTerms.length > 1 && (
              <span className={'text-[11px] text-gray-400'}>
                Drag rows using ≡ to reorder
              </span>
            )}
          </div>

          {!readOnly && (
            <button
              type={'button'}
              onClick={handleOpenAddTerms}
              disabled={isAddItemDisabled}
              title={
                !hasMandatoryHeaderData
                  ? isPurchaseReqRef
                    ? 'Please fill PO Date, PO No, Item Store, Reference Type, and Requisition No first'
                    : 'Please fill PO Date, PO No, Item Store, and Reference Type first'
                  : undefined
              }
              className={
                'inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded bg-[#038b8d] hover:bg-[#027577] text-white shadow-xs transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-[#038b8d]'
              }
            >
              + Add New Terms &amp; Condition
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
                <th className={'py-2.5 px-3 w-24 text-center'}>Sort Order</th>
                <th className={'py-2.5 px-3 w-52'}>Terms &amp; Condition Code</th>
                <th className={'py-2.5 px-3 min-w-[300px]'}>Terms &amp; Condition</th>
                {!readOnly && <th className={'py-2.5 px-3 w-28 text-center'}>Action</th>}
              </tr>
            </thead>
            <tbody className={'divide-y divide-gray-200 bg-white'}>
              {orderTerms.length === 0 ? (
                <tr>
                  <td
                    colSpan={readOnly ? 3 : 5}
                    className={'py-6 text-center text-gray-400 italic'}
                  >
                    {readOnly
                      ? 'No terms & conditions added.'
                      : 'No terms & conditions added yet. Click "+ Add New Terms & Condition" to add.'}
                  </td>
                </tr>
              ) : (
                orderTerms.map((tc, idx) => {
                  const isDragging = draggedTermIndex === idx
                  const isDragTarget = dragOverTermIndex === idx && draggedTermIndex !== idx
                  return (
                    <tr
                      key={tc._key || tc.ID || idx}
                      draggable={!readOnly && !submitting}
                      onDragStart={(e) => {
                        if (readOnly) return
                        setDraggedTermIndex(idx)
                        e.dataTransfer.effectAllowed = 'move'
                      }}
                      onDragOver={(e) => {
                        if (readOnly) return
                        e.preventDefault()
                        e.dataTransfer.dropEffect = 'move'
                        if (dragOverTermIndex !== idx) setDragOverTermIndex(idx)
                      }}
                      onDragLeave={() => {
                        if (dragOverTermIndex === idx) setDragOverTermIndex(null)
                      }}
                      onDrop={(e) => {
                        if (readOnly) return
                        e.preventDefault()
                        handleTermDrop(idx)
                      }}
                      onDragEnd={() => {
                        setDraggedTermIndex(null)
                        setDragOverTermIndex(null)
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
                      <td className={'py-2.5 px-3 text-center font-mono font-semibold text-gray-700'}>
                        {tc.SORT_ORDER || idx + 1}
                      </td>
                      <td className={'py-2.5 px-3'}>
                        <div className={'px-2.5 py-1.5 rounded border border-gray-200 bg-gray-100 text-teal-800 font-mono font-semibold'}>
                          {tc.TERM_CONDITION_CODE || '-'}
                        </div>
                      </td>
                      <td className={'py-2.5 px-3'}>
                        <div className={'px-2.5 py-1.5 rounded border border-gray-200 bg-gray-100 text-gray-700 whitespace-pre-line leading-relaxed'}>
                          {tc.TERM_CONDITION || '-'}
                        </div>
                      </td>
                      {!readOnly && (
                        <td className={'py-2.5 px-3 text-center'}>
                          <div className={'inline-flex items-center gap-1.5'}>
                            <button
                              type={'button'}
                              onClick={() => handleOpenEditTerm(idx)}
                              disabled={submitting}
                              className={
                                'px-2.5 py-1 text-[11px] font-semibold rounded bg-[#038b8d] hover:bg-[#027577] text-white shadow-xs transition-colors cursor-pointer disabled:opacity-50'
                              }
                            >
                              Edit
                            </button>
                            <button
                              type={'button'}
                              onClick={() => handleRemoveTerm(idx)}
                              disabled={submitting}
                              className={
                                'px-2.5 py-1 text-[11px] font-semibold rounded border border-red-700 bg-red-600 hover:bg-red-700 text-white shadow-xs transition-colors cursor-pointer disabled:opacity-50'
                              }
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Action Buttons */}
        {readOnly ? (
          <div className={'flex items-center gap-2 pt-2'}>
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
                Edit Purchase Order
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

      {/* Add/Edit Item Popup Modal */}
      <PurchaseOrderItemModal
        open={itemModalOpen}
        onClose={() => {
          setItemModalOpen(false)
          setEditingItemIndex(null)
        }}
        poNo={values.PO_NO || ''}
        itemOptions={modalItemOptions}
        allItemOptions={itemOptions}
        selectedStoreId={selectedStoreId}
        isPurchaseReqRef={isPurchaseReqRef}
        hasSelectedPr={selectedPrIds.length > 0}
        uomOptions={uomOptions}
        initialItem={editingItemIndex != null ? orderItems[editingItemIndex] : null}
        onSave={handleSaveItem}
      />

      {/* Add/Edit Terms & Conditions Popup Modal */}
      <PurchaseOrderTermsModal
        open={termsModalOpen}
        onClose={() => {
          setTermsModalOpen(false)
          setEditingTermIndex(null)
        }}
        poNo={values.PO_NO || ''}
        termsCondOptions={termsCondOptions}
        existingCodes={orderTerms
          .filter((_, idx) => idx !== editingTermIndex)
          .map((t) => t.TERM_CONDITION_CODE)
          .filter(Boolean)}
        existingCount={orderTerms.length}
        initialTerm={editingTermIndex != null ? orderTerms[editingTermIndex] : null}
        onSaveBulk={handleSaveTermsBulk}
        onSaveSingle={handleSaveSingleTerm}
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

export default PurchaseOrderForm
