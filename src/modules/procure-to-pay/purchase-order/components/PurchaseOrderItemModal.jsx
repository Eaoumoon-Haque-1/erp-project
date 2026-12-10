/**
 * @file Popup modal form for adding/editing an Item for Purchase Order.
 * Matches Purchase Requisition Item modal design with Qty, Price, Total Price,
 * and Item Specification table (with Required Yes/No toggle).
 * Data maps to purchase_order_dtls and purchase_order_spec_dtls.
 */
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import Modal from '../../../../components/shared/Modal'
import SearchableSelect from '../../../../components/shared/SearchableSelect'

function buildSpecSummary(specRows = []) {
  const groups = new Map()
  specRows.forEach((s) => {
    const val = String(s.ITEM_SPEC_VALUE || '').trim()
    if (!val) return
    const itemLabel = String(s.ITEM_NAME || '').trim() || 'Item'
    const specLabel = String(s.ITEM_SPEC_NAME || '').trim()
    const pair = specLabel ? `${specLabel} = ${val}` : val
    if (!groups.has(itemLabel)) {
      groups.set(itemLabel, [])
    }
    groups.get(itemLabel).push(pair)
  })

  return Array.from(groups.entries())
    .map(([itemLabel, pairs]) => `Item Name: ${itemLabel} , Item Specifications - ${pairs.join(', ')}.`)
    .join('\n')
}

function calcTotalPrice(qtyVal, priceVal) {
  const q = Number(qtyVal)
  const p = Number(priceVal)
  if (qtyVal === '' || priceVal === '' || Number.isNaN(q) || Number.isNaN(p)) return ''
  return String(Number((q * p).toFixed(2)))
}

function PurchaseOrderItemModal({
  open,
  onClose,
  poNo = '',
  itemOptions = [],
  selectedStoreId = '',
  isPurchaseReqRef = false,
  hasSelectedPr = false,
  uomOptions = [],
  initialItem = null,
  onSave = () => {},
}) {
  const [selectedOptValue, setSelectedOptValue] = useState('')
  const [purchaseReqDtlsId, setPurchaseReqDtlsId] = useState('')
  const [purchaseReqNo, setPurchaseReqNo] = useState('')
  const [itemId, setItemId] = useState('')
  const [itemName, setItemName] = useState('')
  const [selectedDisplayLabel, setSelectedDisplayLabel] = useState('')
  const [uomId, setUomId] = useState('')
  const [uomName, setUomName] = useState('')
  const [qty, setQty] = useState('')
  const [maxQty, setMaxQty] = useState(null)
  const [price, setPrice] = useState('')
  const [totalPrice, setTotalPrice] = useState('')
  const [specRows, setSpecRows] = useState([])
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!open) return
    if (initialItem) {
      const initQty = initialItem.QTY != null ? String(initialItem.QTY) : ''
      const initPrice = initialItem.PRICE != null ? String(initialItem.PRICE) : ''
      const initTotal =
        initialItem.TOTAL_PRICE != null && String(initialItem.TOTAL_PRICE) !== ''
          ? String(initialItem.TOTAL_PRICE)
          : calcTotalPrice(initQty, initPrice)

      const initPrDtlsId = initialItem.PURCHASE_REQ_DTLS_ID ? String(initialItem.PURCHASE_REQ_DTLS_ID) : ''
      const initItemId = String(initialItem.ITEM_ID || '')
      const matchedOpt =
        (initPrDtlsId && itemOptions.find((o) => String(o.purchaseReqDtlsId || o.value) === initPrDtlsId)) ||
        itemOptions.find((o) => String(o.itemId || o.value) === initItemId)

      setSelectedOptValue(matchedOpt ? String(matchedOpt.value) : initPrDtlsId || initItemId)
      setPurchaseReqDtlsId(initPrDtlsId)
      setPurchaseReqNo(initialItem.PURCHASE_REQ_NO || matchedOpt?.purchaseReqNo || '')
      setItemId(initItemId)
      setItemName(initialItem.ITEM_NAME || '')
      setSelectedDisplayLabel(
        matchedOpt?.label ||
          (initialItem.ITEM_NAME && initialItem.PURCHASE_REQ_NO
            ? `${initialItem.ITEM_NAME} (${initialItem.PURCHASE_REQ_NO})`
            : initialItem.ITEM_NAME || ''),
      )
      setUomId(String(initialItem.ITEM_UOM_ID || ''))
      setUomName(initialItem.ITEM_UOM_NAME || '')
      setQty(initQty)
      setMaxQty(matchedOpt?.maxQty != null ? Number(matchedOpt.maxQty) : null)
      setPrice(initPrice)
      setTotalPrice(initTotal)

      const savedSpecs = Array.isArray(initialItem.SPEC_DTLS) ? initialItem.SPEC_DTLS : []
      if (savedSpecs.length > 0) {
        setSpecRows(
          savedSpecs.map((s, idx) => ({
            ...s,
            SL_NO: idx + 1,
            IS_REQUIRED:
              s.IS_REQUIRED != null
                ? String(s.IS_REQUIRED)
                : String(s.ITEM_SPEC_VALUE || '').trim()
                  ? '1'
                  : '0',
          })),
        )
      } else if (matchedOpt?.specificationTemplates?.length) {
        setSpecRows(
          matchedOpt.specificationTemplates.map((t, idx) => ({
            ...t,
            SL_NO: idx + 1,
            IS_REQUIRED: t.IS_REQUIRED ?? '1',
          })),
        )
      } else {
        setSpecRows([])
      }
    } else {
      setSelectedOptValue('')
      setPurchaseReqDtlsId('')
      setPurchaseReqNo('')
      setItemId('')
      setItemName('')
      setSelectedDisplayLabel('')
      setUomId('')
      setUomName('')
      setQty('')
      setMaxQty(null)
      setPrice('')
      setTotalPrice('')
      setSpecRows([])
    }
    setErrors({})
  }, [open, initialItem, itemOptions])

  const handleSelectItem = (nextOptVal) => {
    const cleanVal = String(nextOptVal || '')
    setSelectedOptValue(cleanVal)
    const opt = itemOptions.find((o) => String(o.value) === cleanVal)
    if (opt) {
      setPurchaseReqDtlsId(opt.purchaseReqDtlsId || '')
      setPurchaseReqNo(opt.purchaseReqNo || '')
      setItemId(String(opt.itemId || opt.value || ''))
      setItemName(opt.itemName || opt.baseLabel || opt.label)
      setSelectedDisplayLabel(opt.label || opt.itemName || '')
      setUomId(opt.uomId || '')
      setUomName(opt.uomName || '')
      setMaxQty(opt.maxQty != null ? Number(opt.maxQty) : null)
      if (opt.defaultQty) {
        setQty(opt.defaultQty)
        setTotalPrice(calcTotalPrice(opt.defaultQty, price))
      }
      setSpecRows(
        (opt.specificationTemplates || []).map((tpl, idx) => ({
          ...tpl,
          SL_NO: idx + 1,
          IS_REQUIRED: tpl.IS_REQUIRED ?? '1',
        })),
      )
    } else {
      setPurchaseReqDtlsId('')
      setPurchaseReqNo('')
      setItemId('')
      setItemName('')
      setSelectedDisplayLabel('')
      setUomId('')
      setUomName('')
      setMaxQty(null)
      setSpecRows([])
    }
    if (errors.ITEM_ID) {
      setErrors((prev) => ({ ...prev, ITEM_ID: undefined }))
    }
  }

  const handleQtyChange = (val) => {
    setQty(val)
    setTotalPrice(calcTotalPrice(val, price))
    if (errors.QTY) setErrors((prev) => ({ ...prev, QTY: undefined }))
  }

  const handlePriceChange = (val) => {
    setPrice(val)
    setTotalPrice(calcTotalPrice(qty, val))
    if (errors.PRICE) setErrors((prev) => ({ ...prev, PRICE: undefined }))
  }

  const handleSpecValueChange = (index, value) => {
    setSpecRows((prev) =>
      prev.map((row, idx) => (idx === index ? { ...row, ITEM_SPEC_VALUE: value } : row)),
    )
    if (errors[`SPEC_${index}`] && String(value || '').trim()) {
      setErrors((prev) => {
        const copy = { ...prev }
        delete copy[`SPEC_${index}`]
        return copy
      })
    }
  }

  const handleSpecRequiredChange = (index, isRequired) => {
    setSpecRows((prev) =>
      prev.map((row, idx) =>
        idx === index ? { ...row, IS_REQUIRED: isRequired ? '1' : '0' } : row,
      ),
    )
    if (!isRequired && errors[`SPEC_${index}`]) {
      setErrors((prev) => {
        const copy = { ...prev }
        delete copy[`SPEC_${index}`]
        return copy
      })
    }
  }

  const handleConfirm = async (e) => {
    e?.preventDefault?.()
    e?.stopPropagation?.()
    if (saving) return

    const nextErrors = {}
    if (!itemId) {
      nextErrors.ITEM_ID = 'Item is required'
    }
    const qtyNum = Number(qty)
    if (qty === '' || Number.isNaN(qtyNum) || qtyNum <= 0) {
      nextErrors.QTY = 'Qty must be greater than 0'
    } else if (isPurchaseReqRef && maxQty != null && qtyNum > maxQty) {
      nextErrors.QTY = `Qty cannot exceed remaining requisition qty (${maxQty})`
    }
    const priceNum = Number(price)
    if (price === '' || Number.isNaN(priceNum) || priceNum < 0) {
      nextErrors.PRICE = 'Price is required'
    }

    specRows.forEach((row, idx) => {
      const isReq = String(row.IS_REQUIRED ?? '1') === '1'
      if (isReq && !String(row.ITEM_SPEC_VALUE || '').trim()) {
        nextErrors[`SPEC_${idx}`] = `${row.ITEM_SPEC_NAME || 'Specifications Value'} is required`
      }
    })

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      return
    }

    const normalizedSpecs = specRows.map((row, idx) => ({
      ...row,
      SL_NO: idx + 1,
      ITEM_SPEC_VALUE: String(row.ITEM_SPEC_VALUE || '').trim(),
    }))

    const resolvedUomName =
      uomName || uomOptions.find((u) => String(u.value) === String(uomId))?.label || ''
    const resolvedTotal = totalPrice || calcTotalPrice(qty, price)

    const itemData = {
      _key: initialItem?._key || `po-item-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      ID: initialItem?.ID || '',
      PURCHASE_REQ_DTLS_ID: purchaseReqDtlsId || '',
      PURCHASE_REQ_NO: purchaseReqNo || '',
      ITEM_ID: itemId,
      ITEM_NAME: itemName,
      ITEM_SPECIFICATION: buildSpecSummary(normalizedSpecs),
      ITEM_UOM_ID: uomId,
      ITEM_UOM_NAME: resolvedUomName,
      QTY: String(qty),
      PRICE: String(price),
      TOTAL_PRICE: String(resolvedTotal),
      STATUS: initialItem?.STATUS ?? '1',
      SPEC_DTLS: normalizedSpecs,
    }

    setSaving(true)
    try {
      const result = await onSave(itemData)
      if (result !== false) {
        onClose?.()
      }
    } finally {
      setSaving(false)
    }
  }

  if (!open) return null

  const cleanPoNo = String(poNo || '').trim()
  const modalTitle = initialItem
    ? `Edit Item for Order${cleanPoNo ? ` (${cleanPoNo})` : ''}`
    : `Add New Item for Order${cleanPoNo ? ` (${cleanPoNo})` : ''}`

  const modalContent = (
    <Modal
      title={modalTitle}
      open={open}
      onClose={onClose}
      panelClassName={'max-w-4xl w-full'}
    >
      <div className={'space-y-5 pt-1'}>
        {/* Section 1: Item Basic Information */}
        <div className={'space-y-3'}>
          <div className={'flex items-center gap-2 pb-2 border-b border-gray-100'}>
            <div className={'w-1.5 h-4 bg-[#038b8d] rounded-full'} />
            <h4 className={'text-sm font-semibold text-gray-800 tracking-tight'}>
              Item Basic Information
            </h4>
          </div>

          {/* Row 1: Item Dropdown */}
          <div className={'grid grid-cols-1 sm:grid-cols-12 gap-3 items-start'}>
            <div className={'sm:col-span-7'}>
              <label className={'block text-xs font-semibold text-gray-700 mb-1'}>
                Item Name<span className={'text-rose-500 ml-0.5'}>*</span>
              </label>
              <SearchableSelect
                hidePlaceholderOption
                name={'PO_MODAL_ITEM_ID'}
                value={selectedOptValue}
                placeholder={'--Select/Write Item Name--'}
                error={Boolean(errors.ITEM_ID)}
                inputClassName={'h-8'}
                options={itemOptions}
                fallbackDisplay={selectedDisplayLabel || itemName}
                onChange={handleSelectItem}
              />
              {errors.ITEM_ID && (
                <p className={'text-xs text-rose-600 mt-1 font-medium'}>{errors.ITEM_ID}</p>
              )}
              {!errors.ITEM_ID && isPurchaseReqRef && !hasSelectedPr && (
                <p className={'text-[11px] text-amber-600 mt-1 font-medium'}>
                  Please select Requisition No first to load items.
                </p>
              )}
              {!errors.ITEM_ID && isPurchaseReqRef && hasSelectedPr && itemOptions.length === 0 && (
                <p className={'text-[11px] text-amber-600 mt-1 font-medium'}>
                  No items found in the selected Purchase Requisition(s).
                </p>
              )}
              {!errors.ITEM_ID && !isPurchaseReqRef && !selectedStoreId && (
                <p className={'text-[11px] text-amber-600 mt-1 font-medium'}>
                  Please select an Item Store first to load items.
                </p>
              )}
              {!errors.ITEM_ID && !isPurchaseReqRef && selectedStoreId && itemOptions.length === 0 && (
                <p className={'text-[11px] text-amber-600 mt-1 font-medium'}>
                  No active items found for the selected Item Store.
                </p>
              )}
            </div>
          </div>

          {/* Row 2: Unit, Qty, Price, Total Price */}
          <div className={'grid grid-cols-2 sm:grid-cols-4 gap-3 items-start'}>
            {/* 2. Unit */}
            <div>
              <label className={'block text-xs font-semibold text-gray-700 mb-1'}>
                Unit
              </label>
              <input
                type={'text'}
                value={uomName}
                readOnly
                tabIndex={-1}
                placeholder={'Auto-filled'}
                className={
                  'w-full h-8 px-2.5 py-1 border border-gray-300 rounded text-xs bg-gray-100 text-gray-700 cursor-not-allowed focus:outline-none'
                }
              />
            </div>

            {/* 3. Qty */}
            <div>
              <label className={'block text-xs font-semibold text-gray-700 mb-1'}>
                Qty<span className={'text-rose-500 ml-0.5'}>*</span>
              </label>
              <input
                type={'number'}
                min={'0'}
                step={'any'}
                value={qty}
                onChange={(e) => handleQtyChange(e.target.value)}
                placeholder={'Enter Qty'}
                className={`w-full h-8 px-2.5 py-1 border rounded text-xs text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-teal-500 focus:border-teal-500 ${
                  errors.QTY ? 'border-rose-500 bg-rose-50/20' : 'border-gray-300 bg-white'
                }`}
              />
              {errors.QTY && (
                <p className={'text-xs text-rose-600 mt-1 font-medium'}>{errors.QTY}</p>
              )}
              {!errors.QTY && isPurchaseReqRef && maxQty != null && (
                <p className={'text-[11px] text-teal-700 mt-1 font-medium'}>
                  Remaining Qty: {maxQty}
                </p>
              )}
            </div>

            {/* 4. Price */}
            <div>
              <label className={'block text-xs font-semibold text-gray-700 mb-1'}>
                Price<span className={'text-rose-500 ml-0.5'}>*</span>
              </label>
              <input
                type={'number'}
                min={'0'}
                step={'any'}
                value={price}
                onChange={(e) => handlePriceChange(e.target.value)}
                placeholder={'Enter Price'}
                className={`w-full h-8 px-2.5 py-1 border rounded text-xs text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-teal-500 focus:border-teal-500 ${
                  errors.PRICE ? 'border-rose-500 bg-rose-50/20' : 'border-gray-300 bg-white'
                }`}
              />
              {errors.PRICE && (
                <p className={'text-xs text-rose-600 mt-1 font-medium'}>{errors.PRICE}</p>
              )}
            </div>

            {/* 5. Total Price */}
            <div>
              <label className={'block text-xs font-semibold text-gray-700 mb-1'}>
                Total Price
              </label>
              <input
                type={'text'}
                value={totalPrice}
                readOnly
                tabIndex={-1}
                placeholder={'0.00'}
                className={
                  'w-full h-8 px-2.5 py-1 border border-gray-300 rounded text-xs bg-gray-100 text-gray-800 font-semibold cursor-not-allowed focus:outline-none'
                }
              />
            </div>
          </div>
        </div>

        {/* Section 2: Item Specification Table */}
        <div className={'space-y-3'}>
          <div className={'flex items-center gap-2 pb-2 border-b border-gray-100'}>
            <div className={'w-1.5 h-4 bg-[#038b8d] rounded-full'} />
            <h4 className={'text-sm font-semibold text-gray-800 tracking-tight'}>
              Item Specification
            </h4>
          </div>

          <div className={'overflow-x-auto border border-gray-200 rounded'}>
            <table className={'w-full text-left border-collapse text-xs'}>
              <thead>
                <tr className={'bg-[#3f4b5b] text-white font-semibold'}>
                  <th className={'py-2.5 px-3 w-12 text-center'}>#</th>
                  <th className={'py-2.5 px-3'}>Item Name</th>
                  <th className={'py-2.5 px-3'}>Item Specifications</th>
                  <th className={'py-2.5 px-3'}>Specifications Value</th>
                  <th className={'py-2.5 px-3 w-28 text-center'}>Required</th>
                </tr>
              </thead>
              <tbody className={'divide-y divide-gray-200 bg-white'}>
                {specRows.length === 0 ? (
                  <tr>
                    <td colSpan={5} className={'py-6 text-center text-gray-400 italic'}>
                      {itemId
                        ? 'No specifications mapped for the selected item.'
                        : 'Select an Item above to load its specifications.'}
                    </td>
                  </tr>
                ) : (
                  specRows.map((row, index) => {
                    const isRequired = String(row.IS_REQUIRED ?? '1') === '1'
                    const rowError = errors[`SPEC_${index}`]
                    return (
                      <tr key={`${row.ITEM_ID}-${row.ITEM_SPEC_ID}-${index}`} className={'align-top'}>
                        <td className={'py-2 px-3 text-center font-medium text-gray-700 pt-3.5'}>
                          {index + 1}
                        </td>
                        <td className={'py-2 px-3'}>
                          <input
                            type={'text'}
                            value={row.ITEM_NAME || ''}
                            readOnly
                            tabIndex={-1}
                            className={
                              'w-full h-8 px-2.5 py-1 border border-gray-200 rounded text-xs bg-gray-100 text-gray-700 cursor-not-allowed focus:outline-none'
                            }
                          />
                        </td>
                        <td className={'py-2 px-3'}>
                          <input
                            type={'text'}
                            value={row.ITEM_SPEC_NAME || ''}
                            readOnly
                            tabIndex={-1}
                            className={
                              'w-full h-8 px-2.5 py-1 border border-gray-200 rounded text-xs bg-gray-100 text-gray-700 cursor-not-allowed focus:outline-none'
                            }
                          />
                        </td>
                        <td className={'py-2 px-3'}>
                          <input
                            type={'text'}
                            value={row.ITEM_SPEC_VALUE || ''}
                            onChange={(e) => handleSpecValueChange(index, e.target.value)}
                            placeholder={isRequired ? 'Enter value (Required)' : 'Enter value (Optional)'}
                            className={`w-full h-8 px-2.5 py-1 border rounded text-xs bg-white text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-teal-500 focus:border-teal-500 ${
                              rowError ? 'border-rose-500 bg-rose-50/20' : 'border-gray-300'
                            }`}
                          />
                          {rowError && (
                            <p className={'text-[11px] text-rose-600 mt-1 font-medium'}>
                              {rowError}
                            </p>
                          )}
                        </td>
                        <td className={'py-2 px-3'}>
                          <div className={'flex items-center justify-center h-8'}>
                            <label className={'erp-switch-field cursor-pointer !h-8 !w-auto !text-xs gap-2 flex items-center'}>
                              <input
                                className={'erp-switch-control'}
                                type={'checkbox'}
                                role={'switch'}
                                checked={isRequired}
                                onChange={(e) => handleSpecRequiredChange(index, e.target.checked)}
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
        </div>

        {/* Footer Buttons */}
        <div className={'flex items-center justify-end gap-2 pt-3 border-t border-gray-100'}>
          <button
            type={'button'}
            onClick={(e) => {
              e?.preventDefault?.()
              e?.stopPropagation?.()
              onClose?.()
            }}
            disabled={saving}
            className={
              'px-4 py-1.5 text-xs font-medium text-gray-700 bg-white hover:bg-gray-50 border border-gray-300 rounded shadow-xs transition-colors cursor-pointer disabled:opacity-50'
            }
          >
            Cancel
          </button>
          <button
            type={'button'}
            onClick={handleConfirm}
            disabled={saving}
            className={
              'inline-flex items-center px-4 py-1.5 text-xs font-semibold rounded bg-[#038b8d] hover:bg-[#027577] text-white shadow-xs transition-colors cursor-pointer disabled:opacity-50'
            }
          >
            {saving
              ? 'Saving...'
              : initialItem
                ? 'Update Item'
                : 'Add Item'}
          </button>
        </div>
      </div>
    </Modal>
  )

  if (typeof document !== 'undefined') {
    return createPortal(modalContent, document.body)
  }

  return modalContent
}

export default PurchaseOrderItemModal
