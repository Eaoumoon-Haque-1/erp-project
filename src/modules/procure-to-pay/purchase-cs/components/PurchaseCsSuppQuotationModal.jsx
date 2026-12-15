/**
 * @file Popup modal for Item-wise Supplier Quotation Information (PurchaseCsItemSuppMap).
 * Displays selected CS Item Details on the left and horizontal Supplier Quotation cards on the right.
 * Data is retrieved from and saved to purchase_cs_item_supp_map per purchase_cs_item_dtls_id.
 */
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import AutoResizeReadOnlyTextarea from '../../../../components/shared/AutoResizeReadOnlyTextarea'
import Modal from '../../../../components/shared/Modal'
import SearchableSelect from '../../../../components/shared/SearchableSelect'
import { getApiErrorMessage } from '../../../../api/errors'
import { showError } from '../../../../components/shared/actionAlerts'
import { purchaseCsApi } from '../api/purchaseCsApi'
import { CURRENCY_OPTIONS, MODE_OF_PAYMENT_OPTIONS } from '../data/purchaseCsOptions'

function toNum(v) {
  const n = Number(v)
  return Number.isFinite(n) ? n : 0
}

function formatCalc(n) {
  if (!Number.isFinite(n)) return ''
  return String(Number(n.toFixed(2)))
}

function formatDisplayDate(val) {
  if (!val) return '-'
  const str = String(val).trim()
  const match = str.match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (!match) return str
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  const mIdx = Number(match[2]) - 1
  return `${match[3]}-${months[mIdx] || match[2]}-${match[1]}`
}

function inputClass(error, readOnly = false) {
  return [
    'w-full h-8 px-2.5 py-1 border rounded text-xs text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-teal-500 focus:border-teal-500 transition-colors',
    readOnly ? 'bg-gray-100 text-gray-700 cursor-not-allowed' : 'bg-white',
    error ? 'border-rose-500 bg-rose-50/20' : 'border-gray-300',
  ].join(' ')
}

function buildBlankSupplierCard(targetItem, existingKey = null) {
  return {
    _key: existingKey || `cs-sq-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    ID: '',
    PURCHASE_CS_ITEM_DTLS_ID: targetItem?.ID ? String(targetItem.ID) : '',
    _itemKey: targetItem?._key || '',
    ITEM_ID: targetItem?.ITEM_ID ? String(targetItem.ITEM_ID) : '',
    ITEM_NAME: targetItem?.ITEM_NAME || '',
    SUPPLIER_ID: '',
    SUPPLIER_NAME: '',
    SUPPLIER_ADDRESS: '',
    PURCHASE_TYPE: 'Local',
    MODE_OF_PAYMENT: 'Cash',
    CURRENCY: 'BDT',
    RATE: '1',
    UNIT_PRICE: '',
    TTL_AMOUNT_BEFORE_DISCOUNT: '',
    DISCOUNT_PER: '',
    DISCOUNT_AMOUNT: '',
    VAT_PER: '',
    VAT_AMOUNT: '',
    DELIVERY_CHARGE: '',
    OTHERS_AMOUNT: '',
    NET_AMOUNT: '',
    REMARKS: '',
    STATUS: '1',
  }
}

function formatCleanNumber(val) {
  if (val === '' || val === null || val === undefined) return ''
  const num = Number(val)
  if (!Number.isFinite(num)) return String(val)
  return String(num)
}

function mapQuotationRecordToCard(sq, targetItem, supplierOptions = [], idx = 0) {
  const supOpt = supplierOptions.find(
    (s) => String(s.value) === String(sq.supplierId ?? sq.SUPPLIER_ID ?? ''),
  )
  const supplierId = sq.supplierId != null ? String(sq.supplierId) : String(sq.SUPPLIER_ID || '')
  const curr = sq.currency ?? sq.CURRENCY ?? 'BDT'
  const rawTotal =
    sq.ttlAmountBeforeDiscount != null
      ? String(sq.ttlAmountBeforeDiscount)
      : String(sq.TTL_AMOUNT_BEFORE_DISCOUNT ?? '')
  const rawUnitPrice =
    sq.unitPrice != null && sq.unitPrice !== ''
      ? formatCleanNumber(sq.unitPrice)
      : sq.UNIT_PRICE !== '' && sq.UNIT_PRICE != null
        ? formatCleanNumber(sq.UNIT_PRICE)
        : rawTotal !== '' && toNum(targetItem?.QTY) > 0
          ? formatCalc(toNum(rawTotal) / toNum(targetItem?.QTY))
          : ''
  const itemQty = toNum(targetItem?.QTY)
  const resolvedTotal =
    rawUnitPrice !== '' && itemQty > 0
      ? formatCalc(toNum(rawUnitPrice) * itemQty)
      : rawTotal
  return {
    _key:
      sq._key ||
      (sq.id != null ? `cs-sq-${sq.id}` : `cs-sq-${idx}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`),
    ID: sq.id != null ? String(sq.id) : String(sq.ID || ''),
    PURCHASE_CS_ITEM_DTLS_ID:
      sq.purchaseCsItemDtlsId != null
        ? String(sq.purchaseCsItemDtlsId)
        : String(sq.PURCHASE_CS_ITEM_DTLS_ID || targetItem?.ID || ''),
    _itemKey: sq._itemKey || targetItem?._key || '',
    ITEM_ID:
      sq.itemId != null
        ? String(sq.itemId)
        : String(sq.ITEM_ID || targetItem?.ITEM_ID || ''),
    ITEM_NAME: sq.itemName || sq.ITEM_NAME || targetItem?.ITEM_NAME || '',
    SUPPLIER_ID: supplierId,
    SUPPLIER_NAME:
      sq.supplierName || sq.SUPPLIER_NAME || supOpt?.supplierName || supOpt?.label || '',
    SUPPLIER_ADDRESS: sq.supplierAddress || sq.SUPPLIER_ADDRESS || supOpt?.address || '',
    PURCHASE_TYPE: sq.purchaseType || sq.PURCHASE_TYPE || 'Local',
    MODE_OF_PAYMENT: sq.modeOfPayment || sq.MODE_OF_PAYMENT || '',
    CURRENCY: curr || 'BDT',
    RATE:
      sq.rate != null
        ? String(sq.rate)
        : sq.RATE !== '' && sq.RATE != null
          ? String(sq.RATE)
          : String(curr).toUpperCase() === 'BDT'
            ? '1'
            : '',
    UNIT_PRICE: rawUnitPrice,
    TTL_AMOUNT_BEFORE_DISCOUNT: resolvedTotal,
    DISCOUNT_PER:
      sq.discountPer != null ? String(sq.discountPer) : String(sq.DISCOUNT_PER ?? ''),
    DISCOUNT_AMOUNT:
      sq.discountAmount != null
        ? String(sq.discountAmount)
        : String(sq.DISCOUNT_AMOUNT ?? ''),
    VAT_PER: sq.vatPer != null ? String(sq.vatPer) : String(sq.VAT_PER ?? ''),
    VAT_AMOUNT:
      sq.vatAmount != null ? String(sq.vatAmount) : String(sq.VAT_AMOUNT ?? ''),
    DELIVERY_CHARGE:
      sq.deliveryCharge != null
        ? String(sq.deliveryCharge)
        : String(sq.DELIVERY_CHARGE ?? ''),
    OTHERS_AMOUNT:
      sq.othersAmount != null ? String(sq.othersAmount) : String(sq.OTHERS_AMOUNT ?? ''),
    NET_AMOUNT:
      sq.netAmount != null ? String(sq.netAmount) : String(sq.NET_AMOUNT ?? ''),
    REMARKS: sq.remarks || sq.REMARKS || '',
    STATUS: sq.status != null ? String(sq.status) : String(sq.STATUS ?? '1'),
  }
}

function recalcCard(prev, overrides = {}, itemQty = 0) {
  const next = { ...prev, ...overrides }
  const qty = toNum(itemQty)

  if ('UNIT_PRICE' in overrides) {
    if (String(overrides.UNIT_PRICE ?? '') === '') {
      next.TTL_AMOUNT_BEFORE_DISCOUNT = ''
    } else {
      next.TTL_AMOUNT_BEFORE_DISCOUNT = formatCalc(toNum(overrides.UNIT_PRICE) * qty)
    }
  }

  const total = toNum(next.TTL_AMOUNT_BEFORE_DISCOUNT)
  let discPer = next.DISCOUNT_PER ?? ''
  let discAmt = next.DISCOUNT_AMOUNT ?? ''

  if ('DISCOUNT_PER' in overrides) {
    if (String(overrides.DISCOUNT_PER ?? '') === '') {
      discAmt = ''
    } else {
      discAmt = formatCalc((total * toNum(overrides.DISCOUNT_PER)) / 100)
    }
  } else if ('DISCOUNT_AMOUNT' in overrides) {
    if (String(overrides.DISCOUNT_AMOUNT ?? '') === '') {
      discPer = ''
    } else if (total > 0) {
      discPer = formatCalc((toNum(overrides.DISCOUNT_AMOUNT) / total) * 100)
    }
  } else if (
    ('UNIT_PRICE' in overrides || 'TTL_AMOUNT_BEFORE_DISCOUNT' in overrides) &&
    String(discPer) !== ''
  ) {
    discAmt = formatCalc((total * toNum(discPer)) / 100)
  }

  const afterDisc = total - toNum(discAmt)
  let vatPer = next.VAT_PER ?? ''
  let vatAmt = next.VAT_AMOUNT ?? ''

  if ('VAT_PER' in overrides) {
    if (String(overrides.VAT_PER ?? '') === '') {
      vatAmt = ''
    } else {
      vatAmt = formatCalc((afterDisc * toNum(overrides.VAT_PER)) / 100)
    }
  } else if ('VAT_AMOUNT' in overrides) {
    if (String(overrides.VAT_AMOUNT ?? '') === '') {
      vatPer = ''
    } else if (afterDisc > 0) {
      vatPer = formatCalc((toNum(overrides.VAT_AMOUNT) / afterDisc) * 100)
    }
  } else if (
    ('UNIT_PRICE' in overrides ||
      'TTL_AMOUNT_BEFORE_DISCOUNT' in overrides ||
      'DISCOUNT_PER' in overrides ||
      'DISCOUNT_AMOUNT' in overrides) &&
    String(vatPer) !== ''
  ) {
    vatAmt = formatCalc((afterDisc * toNum(vatPer)) / 100)
  }

  const delivery = toNum(next.DELIVERY_CHARGE)
  const others = toNum(next.OTHERS_AMOUNT)
  const hasTotal = String(next.TTL_AMOUNT_BEFORE_DISCOUNT ?? '') !== ''
  const net = hasTotal
    ? formatCalc(afterDisc + toNum(vatAmt) + delivery + others)
    : ''

  return {
    ...next,
    DISCOUNT_PER: discPer,
    DISCOUNT_AMOUNT: discAmt,
    VAT_PER: vatPer,
    VAT_AMOUNT: vatAmt,
    NET_AMOUNT: net,
  }
}

function PurchaseCsSuppQuotationModal({
  open,
  onClose,
  csId = '',
  csNo = '',
  csDate = '',
  itemStoreName = '',
  referenceType = '',
  purchaseReqId = '',
  purchaseReqNo = '',
  status = '1',
  remarks = '',
  targetItem = null,
  supplierOptions = [],
  existingQuotations = [],
  readOnly = false,
  onSaveQuotations = async () => true,
}) {
  const [cards, setCards] = useState([])
  const [cardErrors, setCardErrors] = useState({})
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!open) return undefined
    let active = true
    setCardErrors({})
    setSaving(false)

    const dtlsId = targetItem?.ID ? String(targetItem.ID).trim() : ''

    const loadFallbackFromState = () => {
      const matched = (Array.isArray(existingQuotations) ? existingQuotations : []).filter((q) => {
        if (!q) return false
        if (dtlsId && q.PURCHASE_CS_ITEM_DTLS_ID) {
          return String(q.PURCHASE_CS_ITEM_DTLS_ID) === dtlsId
        }
        if (targetItem?._key && q._itemKey) {
          return q._itemKey === targetItem._key
        }
        return (
          targetItem?.ITEM_ID &&
          !q.PURCHASE_CS_ITEM_DTLS_ID &&
          String(q.ITEM_ID) === String(targetItem.ITEM_ID)
        )
      })

      if (matched.length > 0) {
        return matched.map((q, i) => mapQuotationRecordToCard(q, targetItem, supplierOptions, i))
      }
      return readOnly ? [] : [buildBlankSupplierCard(targetItem)]
    }

    if (csId && dtlsId) {
      setLoading(true)
      purchaseCsApi
        .getItemSupplierQuotations(csId, dtlsId)
        .then((rows) => {
          if (!active) return
          const list = Array.isArray(rows) ? rows : []
          if (list.length > 0) {
            setCards(list.map((sq, i) => mapQuotationRecordToCard(sq, targetItem, supplierOptions, i)))
          } else {
            setCards(readOnly ? [] : [buildBlankSupplierCard(targetItem)])
          }
        })
        .catch(() => {
          if (!active) return
          setCards(loadFallbackFromState())
        })
        .finally(() => {
          if (active) setLoading(false)
        })
    } else {
      setLoading(false)
      setCards(loadFallbackFromState())
    }

    return () => {
      active = false
    }
  }, [open, csId, targetItem?.ID, targetItem?._key, targetItem?.ITEM_ID, readOnly])

  const updateCard = (index, updater) => {
    setCards((prev) =>
      prev.map((card, idx) => {
        if (idx !== index) return card
        return typeof updater === 'function' ? updater(card) : { ...card, ...updater }
      }),
    )
  }

  const clearCardError = (index, field) => {
    setCardErrors((prev) => {
      if (!prev[index] || !prev[index][field]) return prev
      const nextCardErr = { ...prev[index] }
      delete nextCardErr[field]
      const next = { ...prev }
      if (Object.keys(nextCardErr).length === 0) {
        delete next[index]
      } else {
        next[index] = nextCardErr
      }
      return next
    })
  }

  const handleAddSupplierBlock = () => {
    if (readOnly || saving) return
    if (supplierOptions.length > 0 && cards.length >= supplierOptions.length) {
      showError('All available suppliers have already been added.')
      return
    }
    setCards((prev) => [...prev, buildBlankSupplierCard(targetItem)])
  }

  const handleRemoveSupplierBlock = (index) => {
    if (readOnly || saving) return
    setCards((prev) => prev.filter((_, idx) => idx !== index))
    setCardErrors({})
  }

  const handleSave = async (e) => {
    e?.preventDefault?.()
    e?.stopPropagation?.()
    if (readOnly || saving) return

    const nextErrors = {}
    const seenSuppliers = new Map()

    cards.forEach((card, idx) => {
      const errs = {}
      const supId = String(card.SUPPLIER_ID || '').trim()
      if (!supId) {
        errs.SUPPLIER_ID = 'Supplier is required'
      } else if (seenSuppliers.has(supId)) {
        errs.SUPPLIER_ID = 'Duplicate supplier selected'
      } else {
        seenSuppliers.set(supId, idx)
      }

      const unitPriceNum = Number(card.UNIT_PRICE)
      if (card.UNIT_PRICE === '' || Number.isNaN(unitPriceNum) || unitPriceNum <= 0) {
        errs.UNIT_PRICE = 'Required (> 0)'
      }

      const totalNum = Number(card.TTL_AMOUNT_BEFORE_DISCOUNT)
      if (
        card.TTL_AMOUNT_BEFORE_DISCOUNT === '' ||
        Number.isNaN(totalNum) ||
        totalNum <= 0
      ) {
        errs.TTL_AMOUNT_BEFORE_DISCOUNT = 'Required (> 0)'
      }

      if (Object.keys(errs).length > 0) {
        nextErrors[idx] = errs
      }
    })

    if (Object.keys(nextErrors).length > 0) {
      setCardErrors(nextErrors)
      showError('Please fix the highlighted errors in Supplier Quotation Information.')
      return
    }

    const payloadList = cards.map((card) => ({
      ...card,
      PURCHASE_CS_ITEM_DTLS_ID: targetItem?.ID ? String(targetItem.ID) : card.PURCHASE_CS_ITEM_DTLS_ID || '',
      _itemKey: targetItem?._key || card._itemKey || '',
      ITEM_ID: targetItem?.ITEM_ID ? String(targetItem.ITEM_ID) : card.ITEM_ID || '',
      ITEM_NAME: targetItem?.ITEM_NAME || card.ITEM_NAME || '',
      CS_DATE: csDate,
      CS_NO: csNo,
      REFERENCE_TYPE: referenceType,
      PURCHASE_REQ_ID: purchaseReqId,
      PURCHASE_REQ_NO: purchaseReqNo,
    }))

    setSaving(true)
    try {
      const ok = await onSaveQuotations(payloadList, targetItem)
      if (ok !== false) {
        onClose?.()
      }
    } catch (err) {
      showError(getApiErrorMessage(err, 'Unable to save supplier quotations.'))
    } finally {
      setSaving(false)
    }
  }

  if (!open) return null

  const cleanCsNo = String(csNo || '').trim()
  const modalTitle = `${readOnly ? 'View' : 'Supplier'} Quotation Information${cleanCsNo ? ` — ${cleanCsNo}` : ''}`
  const isActive = String(status ?? '1') === '1'
  const prTokens = String(purchaseReqNo || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)

  const modalContent = (
    <Modal
      title={modalTitle}
      open={open}
      onClose={onClose}
      panelClassName={'!w-[min(96vw,1460px)] !max-w-none'}
    >
      <div className={'space-y-4 pt-1'}>
        {/* Top CS Summary Header Row (matches CS Master header block in reference UI) */}
        <div className={'rounded-lg border border-gray-200 bg-white p-3.5 shadow-xs'}>
          <div className={'grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 items-start text-xs'}>
            <div>
              <label className={'block text-[11px] font-semibold text-gray-600 mb-1'}>
                CS Date<span className={'text-rose-500 ml-0.5'}>*</span>
              </label>
              <div className={'h-8 px-2.5 py-1 bg-gray-100 text-gray-800 rounded border border-gray-200 flex items-center font-medium'}>
                {formatDisplayDate(csDate)}
              </div>
            </div>

            <div>
              <label className={'block text-[11px] font-semibold text-gray-600 mb-1'}>
                CS No<span className={'text-rose-500 ml-0.5'}>*</span>
              </label>
              <div className={'h-8 px-2.5 py-1 bg-gray-100 text-gray-800 rounded border border-gray-200 flex items-center font-mono font-semibold'}>
                {csNo || '-'}
              </div>
            </div>

            <div>
              <label className={'block text-[11px] font-semibold text-gray-600 mb-1'}>
                Item Store<span className={'text-rose-500 ml-0.5'}>*</span>
              </label>
              <div className={'h-8 px-2.5 py-1 bg-gray-100 text-gray-800 rounded border border-gray-200 flex items-center truncate'}>
                {itemStoreName || '-'}
              </div>
            </div>

            <div>
              <label className={'block text-[11px] font-semibold text-gray-600 mb-1'}>
                Reference Type<span className={'text-rose-500 ml-0.5'}>*</span>
              </label>
              <div className={'h-8 px-2.5 py-1 bg-gray-100 text-gray-800 rounded border border-gray-200 flex items-center'}>
                {referenceType || '-'}
              </div>
            </div>

            {String(referenceType || '').trim() === 'Purchase Requisition' && (
              <div>
                <label className={'block text-[11px] font-semibold text-gray-600 mb-1'}>
                  Requisition No<span className={'text-rose-500 ml-0.5'}>*</span>
                </label>
                <div className={'min-h-8 px-2 py-1 bg-gray-100 rounded border border-gray-200 flex flex-wrap gap-1 items-center'}>
                  {prTokens.length > 0 ? (
                    prTokens.map((pr, i) => (
                      <span
                        key={`${pr}-${i}`}
                        className={'inline-flex items-center px-1.5 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-[11px] font-medium text-emerald-700'}
                      >
                        {pr}
                      </span>
                    ))
                  ) : (
                    <span className={'text-gray-500'}>-</span>
                  )}
                </div>
              </div>
            )}

            <div>
              <span className={'block text-[11px] font-semibold text-gray-600 mb-1'}>
                Is Active?
              </span>
              <div className={'h-8 flex items-center gap-2'}>
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded text-[11px] font-semibold text-white ${
                    isActive ? 'bg-[#32c497]' : 'bg-[#fa5c70]'
                  }`}
                >
                  {isActive ? 'Active' : 'Inactive'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Main 2-Panel Side-by-Side Layout matching provided image */}
        <div className={'grid grid-cols-1 xl:grid-cols-12 gap-4 items-start'}>
          {/* Left Panel: CS Item Details (1) + Remarks */}
          <div className={'xl:col-span-5 space-y-4'}>
            <div className={'bg-white rounded-lg border border-gray-200 shadow-xs p-3.5 space-y-3'}>
              <div className={'flex items-center gap-2 pb-2 border-b border-gray-100'}>
                <div className={'w-1.5 h-4 bg-[#038b8d] rounded-full'} />
                <h4 className={'text-xs font-semibold text-gray-800 tracking-tight'}>
                  CS Item Details (1)
                </h4>
              </div>

              <div className={'overflow-x-auto border border-gray-200 rounded'}>
                <table className={'w-full text-left border-collapse text-xs'}>
                  <thead>
                    <tr className={'bg-[#3f4b5b] text-white font-semibold select-none'}>
                      <th className={'py-2 px-2 w-8 text-center'}>#</th>
                      <th className={'py-2 px-2.5 min-w-[130px]'}>Item Name</th>
                      <th className={'py-2 px-2.5 min-w-[190px]'}>Item Specifications</th>
                      <th className={'py-2 px-2 w-16'}>Unit</th>
                      <th className={'py-2 px-2 w-14 text-center'}>Qty</th>
                    </tr>
                  </thead>
                  <tbody className={'bg-white divide-y divide-gray-200'}>
                    <tr>
                      <td className={'py-2 px-2 text-center font-mono font-semibold text-gray-600 align-top'}>
                        1
                      </td>
                      <td className={'py-2 px-2.5 align-top'}>
                        <div className={'px-2 py-1.5 rounded border border-gray-200 bg-gray-100 text-gray-800 font-semibold'}>
                          {targetItem?.ITEM_NAME || '-'}
                        </div>
                      </td>
                      <td className={'py-2 px-2.5 align-top'}>
                        <AutoResizeReadOnlyTextarea
                          value={targetItem?.DISPLAY_SPEC || targetItem?.ITEM_SPECIFICATION || '-'}
                          ariaLabel={'Item Specifications'}
                          className={
                            'w-full px-2 py-1.5 rounded border border-gray-200 bg-gray-100 text-[11px] text-gray-700 leading-relaxed resize-none overflow-hidden cursor-default focus:outline-none block'
                          }
                        />
                      </td>
                      <td className={'py-2 px-2 align-top'}>
                        <div className={'px-2 py-1.5 rounded border border-gray-200 bg-gray-100 text-gray-700 font-medium text-center'}>
                          {targetItem?.ITEM_UOM_NAME || '-'}
                        </div>
                      </td>
                      <td className={'py-2 px-2 align-top'}>
                        <div className={'px-2 py-1.5 rounded border border-gray-200 bg-gray-100 text-gray-800 font-mono font-bold text-center'}>
                          {targetItem?.QTY || '-'}
                        </div>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Right Panel: Supplier Quotation Information + Horizontal Supplier Cards */}
          <div className={'xl:col-span-7 bg-white rounded-lg border border-gray-200 shadow-xs p-3.5 space-y-3'}>
            <div className={'flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-gray-100'}>
              <div className={'flex items-center gap-2'}>
                <div className={'w-1.5 h-4 bg-[#038b8d] rounded-full'} />
                <h4 className={'text-xs font-semibold text-gray-800 tracking-tight'}>
                  Supplier Quotation Information ({cards.length})
                </h4>
              </div>

              {!readOnly && (
                <button
                  type={'button'}
                  onClick={handleAddSupplierBlock}
                  disabled={loading || saving}
                  className={
                    'inline-flex items-center gap-1 px-3.5 py-1.5 text-xs font-semibold rounded bg-[#038b8d] hover:bg-[#027577] text-white shadow-xs transition-colors cursor-pointer disabled:opacity-50'
                  }
                >
                  + Add New Supplier Quotation
                </button>
              )}
            </div>

            {loading ? (
              <div className={'py-10 text-center text-xs text-gray-500'}>
                Loading supplier quotations...
              </div>
            ) : cards.length === 0 ? (
              <div className={'py-10 text-center text-xs text-gray-400 italic border border-dashed border-gray-200 rounded'}>
                {readOnly
                  ? 'No supplier quotations mapped for this item.'
                  : 'No supplier quotation added yet. Click "+ Add New Supplier Quotation" to add a supplier.'}
              </div>
            ) : (
              <div className={'flex flex-row gap-3 overflow-x-auto pb-2 items-start'}>
                {cards.map((card, index) => {
                  const err = cardErrors[index] || {}
                  const isBdt = String(card.CURRENCY || '').trim().toUpperCase() === 'BDT'
                  const selectedOtherSupplierIds = new Set(
                    cards
                      .filter((_, otherIdx) => otherIdx !== index)
                      .map((c) => String(c.SUPPLIER_ID || '').trim())
                      .filter(Boolean),
                  )
                  const availableSupplierOptions = supplierOptions.filter(
                    (opt) => !selectedOtherSupplierIds.has(String(opt.value)),
                  )

                  return (
                    <div
                      key={card._key || card.ID || index}
                      className={'w-[305px] sm:w-[345px] shrink-0 rounded border border-gray-200 bg-white shadow-xs'}
                    >
                      {/* Dark Slate Card Header */}
                      <div className={'bg-[#3f4b5b] text-white px-3 py-2 rounded-t flex items-center justify-between'}>
                        <span className={'text-xs font-semibold'}>
                          Supplier{cards.length > 1 ? ` #${index + 1}` : ''}
                        </span>
                        {!readOnly && (
                          <button
                            type={'button'}
                            onClick={() => handleRemoveSupplierBlock(index)}
                            disabled={saving}
                            title={'Remove this supplier quotation'}
                            className={
                              'w-5 h-5 inline-flex items-center justify-center rounded text-gray-200 hover:text-white hover:bg-rose-600/80 transition-colors text-xs cursor-pointer disabled:opacity-50'
                            }
                          >
                            ✕
                          </button>
                        )}
                      </div>

                      {/* Card Fields */}
                      <div className={'p-2.5 space-y-2.5 text-xs'}>
                        {/* Supplier Dropdown */}
                        <div>
                          <label className={'block text-[11px] font-semibold text-gray-700 mb-1'}>
                            Supplier<span className={'text-rose-500 ml-0.5'}>*</span>
                          </label>
                          {readOnly ? (
                            <div className={'h-8 px-2.5 py-1 bg-gray-100 text-gray-800 rounded border border-gray-200 flex items-center font-medium truncate'}>
                              {card.SUPPLIER_NAME ||
                                supplierOptions.find((o) => String(o.value) === String(card.SUPPLIER_ID))
                                  ?.label ||
                                '-'}
                            </div>
                          ) : (
                            <SearchableSelect
                              hidePlaceholderOption
                              name={`SQ_SUPPLIER_ID_${index}`}
                              value={String(card.SUPPLIER_ID || '')}
                              placeholder={'--Select Supplier--'}
                              error={Boolean(err.SUPPLIER_ID)}
                              inputClassName={'h-8'}
                              options={availableSupplierOptions}
                              fallbackDisplay={card.SUPPLIER_NAME || ''}
                              onChange={(nextVal) => {
                                const opt = supplierOptions.find(
                                  (o) => String(o.value) === String(nextVal),
                                )
                                updateCard(index, {
                                  SUPPLIER_ID: nextVal || '',
                                  SUPPLIER_NAME: opt ? opt.supplierName || opt.label : '',
                                  SUPPLIER_ADDRESS: opt?.address || '',
                                })
                                clearCardError(index, 'SUPPLIER_ID')
                              }}
                            />
                          )}
                          {err.SUPPLIER_ID && (
                            <p className={'text-[11px] text-rose-600 mt-0.5 font-medium'}>
                              {err.SUPPLIER_ID}
                            </p>
                          )}
                        </div>

                        {/* Mode of Payment */}
                        <div>
                          <label className={'block text-[11px] font-semibold text-gray-700 mb-1'}>
                            Mode of Payment
                          </label>
                          {readOnly ? (
                            <div className={`${inputClass(false, true)} flex items-center`}>
                              {card.MODE_OF_PAYMENT || '-'}
                            </div>
                          ) : (
                            <select
                              value={card.MODE_OF_PAYMENT || ''}
                              onChange={(e) =>
                                updateCard(index, { MODE_OF_PAYMENT: e.target.value })
                              }
                              className={inputClass(false, false)}
                            >
                              <option value={''}>--Select--</option>
                              {MODE_OF_PAYMENT_OPTIONS.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                  {opt.label}
                                </option>
                              ))}
                            </select>
                          )}
                        </div>

                        {/* Currency | Rate */}
                        <div className={'grid grid-cols-2 gap-2'}>
                          <div>
                            <label className={'block text-[11px] font-semibold text-gray-700 mb-1'}>
                              Currency
                            </label>
                            {readOnly ? (
                              <div className={`${inputClass(false, true)} flex items-center`}>
                                {card.CURRENCY || 'BDT'}
                              </div>
                            ) : (
                              <select
                                value={card.CURRENCY || 'BDT'}
                                onChange={(e) => {
                                  const curr = e.target.value
                                  updateCard(index, (prev) => ({
                                    ...prev,
                                    CURRENCY: curr,
                                    RATE: curr === 'BDT' ? '1' : prev.RATE,
                                  }))
                                }}
                                className={inputClass(false, false)}
                              >
                                {CURRENCY_OPTIONS.map((opt) => (
                                  <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                  </option>
                                ))}
                              </select>
                            )}
                          </div>

                          <div>
                            <label className={'block text-[11px] font-semibold text-gray-700 mb-1'}>
                              Rate
                            </label>
                            <input
                              type={'number'}
                              min={'0'}
                              step={'any'}
                              readOnly={readOnly || isBdt}
                              value={card.RATE ?? ''}
                              onChange={(e) => updateCard(index, { RATE: e.target.value })}
                              placeholder={'1'}
                              className={inputClass(false, readOnly || isBdt)}
                            />
                          </div>
                        </div>

                        {/* Unit Price * | Total Amount (Before Disc.) * */}
                        <div className={'grid grid-cols-2 gap-2 items-start'}>
                          <div>
                            <label className={'block text-[11px] font-semibold text-gray-700 mb-1'}>
                              Unit Price<span className={'text-rose-500 ml-0.5'}>*</span>
                            </label>
                            <input
                              type={'number'}
                              min={'0'}
                              step={'any'}
                              readOnly={readOnly}
                              value={card.UNIT_PRICE ?? ''}
                              onChange={(e) => {
                                const val = e.target.value
                                updateCard(index, (prev) =>
                                  recalcCard(prev, { UNIT_PRICE: val }, toNum(targetItem?.QTY)),
                                )
                                clearCardError(index, 'UNIT_PRICE')
                                clearCardError(index, 'TTL_AMOUNT_BEFORE_DISCOUNT')
                              }}
                              placeholder={'Enter unit price'}
                              className={inputClass(err.UNIT_PRICE, readOnly)}
                            />
                            {err.UNIT_PRICE && (
                              <p className={'text-[11px] text-rose-600 mt-0.5 font-medium'}>
                                {err.UNIT_PRICE}
                              </p>
                            )}
                          </div>

                          <div>
                            <label className={'block text-[11px] font-semibold text-gray-700 mb-1 truncate'} title={'Total Amount (Before Disc.)'}>
                              Total Amount (Before Disc.)
                              <span className={'text-rose-500 ml-0.5'}>*</span>
                            </label>
                            <input
                              type={'number'}
                              min={'0'}
                              step={'any'}
                              readOnly
                              tabIndex={-1}
                              value={card.TTL_AMOUNT_BEFORE_DISCOUNT ?? ''}
                              placeholder={'Auto-calculated'}
                              className={`${inputClass(err.TTL_AMOUNT_BEFORE_DISCOUNT, true)} font-semibold text-gray-900`}
                            />
                            {err.TTL_AMOUNT_BEFORE_DISCOUNT && (
                              <p className={'text-[11px] text-rose-600 mt-0.5 font-medium'}>
                                {err.TTL_AMOUNT_BEFORE_DISCOUNT}
                              </p>
                            )}
                          </div>
                        </div>

                        {/* Discount(%) | Discount Amount */}
                        <div className={'grid grid-cols-2 gap-2'}>
                          <div>
                            <label className={'block text-[11px] font-semibold text-gray-700 mb-1'}>
                              Discount(%)
                            </label>
                            <input
                              type={'number'}
                              min={'0'}
                              max={'100'}
                              step={'any'}
                              readOnly={readOnly}
                              value={card.DISCOUNT_PER ?? ''}
                              onChange={(e) => {
                                const val = e.target.value
                                updateCard(index, (prev) => recalcCard(prev, { DISCOUNT_PER: val }))
                              }}
                              placeholder={'0'}
                              className={inputClass(false, readOnly)}
                            />
                          </div>

                          <div>
                            <label className={'block text-[11px] font-semibold text-gray-700 mb-1'}>
                              Discount Amount
                            </label>
                            <input
                              type={'number'}
                              min={'0'}
                              step={'any'}
                              readOnly={readOnly}
                              value={card.DISCOUNT_AMOUNT ?? ''}
                              onChange={(e) => {
                                const val = e.target.value
                                updateCard(index, (prev) =>
                                  recalcCard(prev, { DISCOUNT_AMOUNT: val }),
                                )
                              }}
                              placeholder={'0'}
                              className={inputClass(false, readOnly)}
                            />
                          </div>
                        </div>

                        {/* VAT(%) | VAT Amount */}
                        <div className={'grid grid-cols-2 gap-2'}>
                          <div>
                            <label className={'block text-[11px] font-semibold text-gray-700 mb-1'}>
                              VAT(%)
                            </label>
                            <input
                              type={'number'}
                              min={'0'}
                              max={'100'}
                              step={'any'}
                              readOnly={readOnly}
                              value={card.VAT_PER ?? ''}
                              onChange={(e) => {
                                const val = e.target.value
                                updateCard(index, (prev) => recalcCard(prev, { VAT_PER: val }))
                              }}
                              placeholder={'0'}
                              className={inputClass(false, readOnly)}
                            />
                          </div>

                          <div>
                            <label className={'block text-[11px] font-semibold text-gray-700 mb-1'}>
                              VAT Amount
                            </label>
                            <input
                              type={'number'}
                              min={'0'}
                              step={'any'}
                              readOnly={readOnly}
                              value={card.VAT_AMOUNT ?? ''}
                              onChange={(e) => {
                                const val = e.target.value
                                updateCard(index, (prev) => recalcCard(prev, { VAT_AMOUNT: val }))
                              }}
                              placeholder={'0'}
                              className={inputClass(false, readOnly)}
                            />
                          </div>
                        </div>

                        {/* Delivery Charge | Others Amount(+/-) */}
                        <div className={'grid grid-cols-2 gap-2'}>
                          <div>
                            <label className={'block text-[11px] font-semibold text-gray-700 mb-1'}>
                              Delivery Charge
                            </label>
                            <input
                              type={'number'}
                              min={'0'}
                              step={'any'}
                              readOnly={readOnly}
                              value={card.DELIVERY_CHARGE ?? ''}
                              onChange={(e) => {
                                const val = e.target.value
                                updateCard(index, (prev) =>
                                  recalcCard(prev, { DELIVERY_CHARGE: val }),
                                )
                              }}
                              placeholder={'0'}
                              className={inputClass(false, readOnly)}
                            />
                          </div>

                          <div>
                            <label className={'block text-[11px] font-semibold text-gray-700 mb-1'}>
                              Others Amount(+/-)
                            </label>
                            <input
                              type={'number'}
                              step={'any'}
                              readOnly={readOnly}
                              value={card.OTHERS_AMOUNT ?? ''}
                              onChange={(e) => {
                                const val = e.target.value
                                updateCard(index, (prev) =>
                                  recalcCard(prev, { OTHERS_AMOUNT: val }),
                                )
                              }}
                              placeholder={'0'}
                              className={inputClass(false, readOnly)}
                            />
                          </div>
                        </div>

                        {/* Net Amount */}
                        <div>
                          <label className={'block text-[11px] font-semibold text-gray-700 mb-1'}>
                            Net Amount
                          </label>
                          <input
                            type={'text'}
                            readOnly
                            tabIndex={-1}
                            value={card.NET_AMOUNT ?? ''}
                            placeholder={'Auto-calculated'}
                            className={`${inputClass(false, true)} font-bold text-teal-900`}
                          />
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>

        {/* Footer Buttons */}
        <div className={'flex items-center justify-end gap-2.5 pt-3 border-t border-gray-200'}>
          <button
            type={'button'}
            onClick={onClose}
            disabled={saving}
            className={
              'px-4 py-1.5 text-xs font-medium text-gray-700 bg-white hover:bg-gray-50 border border-gray-300 rounded shadow-xs transition-colors cursor-pointer disabled:opacity-50'
            }
          >
            {readOnly ? 'Close' : 'Cancel'}
          </button>
          {!readOnly && (
            <button
              type={'button'}
              onClick={handleSave}
              disabled={saving || loading}
              className={
                'px-5 py-1.5 text-xs font-semibold rounded bg-[#038b8d] hover:bg-[#027577] text-white shadow-xs transition-colors cursor-pointer disabled:opacity-50'
              }
            >
              {saving ? 'Saving...' : 'Save'}
            </button>
          )}
        </div>
      </div>
    </Modal>
  )

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent
}

export default PurchaseCsSuppQuotationModal
