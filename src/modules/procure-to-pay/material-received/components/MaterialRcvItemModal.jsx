/**
 * @file Popup modal form for editing a Material Received item.
 * Matches Purchase Order Item modal design with read-only Item/Unit/Price/Total Price,
 * editable Qty, auto-calculated Balance Qty & Total Price, and Item Specification table
 * (mapping to purchase_mrr_spec_dtls).
 */
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import Modal from '../../../../components/shared/Modal'
import {
  buildPurchaseOrderSpecSummary,
  normalizeWarGuarApplicable,
} from '../../purchase-order/data/purchaseOrderApiMapper'

function calcBalanceQty(availNum, qtyVal) {
  if (availNum == null || Number.isNaN(availNum)) return ''
  const q = qtyVal === '' ? 0 : Number(qtyVal)
  if (!Number.isFinite(q)) return String(availNum)
  return String(Math.max(0, Number((availNum - q).toFixed(4))))
}

function calcTotalPrice(qtyVal, priceVal) {
  const q = Number(qtyVal)
  const p = Number(priceVal)
  if (qtyVal === '' || priceVal === '' || Number.isNaN(q) || Number.isNaN(p)) return ''
  return String(Number((q * p).toFixed(2)))
}

function MaterialRcvItemModal({
  open,
  onClose,
  mrNo = '',
  poNo = '',
  initialItem = null,
  fallbackSpecs = [],
  onSave = () => {},
}) {
  const [qty, setQty] = useState('')
  const [balanceQty, setBalanceQty] = useState('')
  const [availQty, setAvailQty] = useState(null)
  const [price, setPrice] = useState('')
  const [totalPrice, setTotalPrice] = useState('')
  const [specRows, setSpecRows] = useState([])
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!open || !initialItem) return

    const initQty = initialItem.QTY != null ? String(initialItem.QTY) : ''
    const initPrice = initialItem.PRICE != null ? String(initialItem.PRICE) : ''
    const resolvedAvail =
      initialItem.AVAILABLE_QTY !== '' && initialItem.AVAILABLE_QTY != null
        ? Number(initialItem.AVAILABLE_QTY)
        : initialItem.PURCHASE_ORDER_DTLS_ID
          ? (Number(initialItem.QTY) || 0) + (Number(initialItem.BALANCE_QTY) || 0)
          : null

    const initBalance =
      resolvedAvail != null && !Number.isNaN(resolvedAvail)
        ? calcBalanceQty(resolvedAvail, initQty)
        : initialItem.BALANCE_QTY != null
          ? String(initialItem.BALANCE_QTY)
          : '0'
    const initTotal =
      initialItem.TOTAL_PRICE != null && String(initialItem.TOTAL_PRICE) !== ''
        ? String(initialItem.TOTAL_PRICE)
        : calcTotalPrice(initQty, initPrice)

    setQty(initQty)
    setAvailQty(resolvedAvail != null && !Number.isNaN(resolvedAvail) ? resolvedAvail : null)
    setBalanceQty(initBalance)
    setPrice(initPrice)
    setTotalPrice(initTotal)

    const savedSpecs = Array.isArray(initialItem.SPEC_DTLS) ? initialItem.SPEC_DTLS : []
    const sourceSpecs = savedSpecs.length > 0 ? savedSpecs : Array.isArray(fallbackSpecs) ? fallbackSpecs : []
    setSpecRows(
      sourceSpecs.map((s, idx) => ({
        ID: savedSpecs.length > 0 ? s.ID || '' : '',
        SL_NO: s.SL_NO ?? s.slNo ?? idx + 1,
        ITEM_ID: s.ITEM_ID ?? (s.itemId != null ? String(s.itemId) : ''),
        ITEM_NAME: s.ITEM_NAME ?? s.itemName ?? '',
        ITEM_SPEC_ID: s.ITEM_SPEC_ID ?? (s.itemSpecId != null ? String(s.itemSpecId) : ''),
        ITEM_SPEC_NAME: s.ITEM_SPEC_NAME ?? s.itemSpecName ?? '',
        ITEM_SPEC_VALUE: s.ITEM_SPEC_VALUE ?? s.itemSpecValue ?? '',
        IS_WAR_GUAR_APPLICABLE: normalizeWarGuarApplicable(
          s.IS_WAR_GUAR_APPLICABLE ?? s.isWarGuarApplicable,
        ),
        WAR_GUAR_DETAILS: s.WAR_GUAR_DETAILS ?? s.warGuarDetails ?? '',
        WAR_GUAR_NO_OF_DAYS:
          (s.WAR_GUAR_NO_OF_DAYS ?? s.warGuarNoOfDays) != null
            ? String(s.WAR_GUAR_NO_OF_DAYS ?? s.warGuarNoOfDays)
            : '',
        IS_REQUIRED:
          s.IS_REQUIRED != null
            ? String(s.IS_REQUIRED)
            : String(s.ITEM_SPEC_VALUE ?? s.itemSpecValue ?? '').trim()
              ? '1'
              : '0',
        STATUS: s.STATUS ?? (s.status != null ? String(s.status) : '1'),
      })),
    )
    setErrors({})
  }, [open, initialItem, fallbackSpecs])

  const handleQtyChange = (val) => {
    setQty(val)
    if (availQty != null) {
      setBalanceQty(calcBalanceQty(availQty, val))
    }
    setTotalPrice(calcTotalPrice(val, price))
    if (errors.QTY) {
      setErrors((prev) => ({ ...prev, QTY: undefined }))
    }
  }

  const isAssetItem =
    String(initialItem?.IS_ASSET_ITEM ?? '0') === '1' ||
    String(initialItem?.IS_ASSET_ITEM ?? '').toLowerCase() === 'yes'

  const handleSpecWarGuarApplicableChange = (index, nextVal) => {
    const warGuarType = normalizeWarGuarApplicable(nextVal)
    setSpecRows((prev) =>
      prev.map((row, idx) => {
        if (idx !== index) return row
        if (warGuarType === 'None') {
          return {
            ...row,
            IS_WAR_GUAR_APPLICABLE: 'None',
            WAR_GUAR_DETAILS: '',
            WAR_GUAR_NO_OF_DAYS: '',
          }
        }
        return { ...row, IS_WAR_GUAR_APPLICABLE: warGuarType }
      }),
    )
    if (warGuarType === 'None' && errors[`SPEC_DAYS_${index}`]) {
      setErrors((prev) => {
        const copy = { ...prev }
        delete copy[`SPEC_DAYS_${index}`]
        return copy
      })
    }
  }

  const handleSpecWarGuarDetailsChange = (index, value) => {
    setSpecRows((prev) =>
      prev.map((row, idx) => (idx === index ? { ...row, WAR_GUAR_DETAILS: value } : row)),
    )
  }

  const handleSpecWarGuarDaysChange = (index, value) => {
    setSpecRows((prev) =>
      prev.map((row, idx) => (idx === index ? { ...row, WAR_GUAR_NO_OF_DAYS: value } : row)),
    )
    if (errors[`SPEC_DAYS_${index}`]) {
      setErrors((prev) => {
        const copy = { ...prev }
        delete copy[`SPEC_DAYS_${index}`]
        return copy
      })
    }
  }

  const handleConfirm = async (e) => {
    e?.preventDefault?.()
    e?.stopPropagation?.()
    if (saving || !initialItem) return

    const nextErrors = {}
    const qtyNum = Number(qty)
    if (qty === '' || Number.isNaN(qtyNum) || qtyNum <= 0) {
      nextErrors.QTY = 'Qty must be greater than 0'
    } else if (availQty != null && qtyNum > availQty) {
      nextErrors.QTY = `Qty cannot exceed remaining PO qty (${availQty})`
    }

    if (isAssetItem) {
      specRows.forEach((row, idx) => {
        const warGuarType = normalizeWarGuarApplicable(row.IS_WAR_GUAR_APPLICABLE)
        if (warGuarType === 'Warranty' || warGuarType === 'Guarantee') {
          const rawDays = String(row.WAR_GUAR_NO_OF_DAYS ?? '').trim()
          if (rawDays !== '') {
            const parsed = Number(rawDays)
            if (!Number.isInteger(parsed) || parsed < 0) {
              nextErrors[`SPEC_DAYS_${idx}`] = 'No. of Days must be a non-negative integer'
            }
          }
        }
      })
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      return
    }

    const normalizedSpecs = specRows.map((row, idx) => {
      const warGuarType = isAssetItem
        ? normalizeWarGuarApplicable(row.IS_WAR_GUAR_APPLICABLE)
        : 'None'
      const isApplicable =
        isAssetItem && (warGuarType === 'Warranty' || warGuarType === 'Guarantee')
      return {
        ...row,
        SL_NO: idx + 1,
        ITEM_SPEC_VALUE: String(row.ITEM_SPEC_VALUE || '').trim(),
        IS_WAR_GUAR_APPLICABLE: warGuarType,
        WAR_GUAR_DETAILS: isApplicable ? String(row.WAR_GUAR_DETAILS || '').trim() : '',
        WAR_GUAR_NO_OF_DAYS:
          isApplicable && row.WAR_GUAR_NO_OF_DAYS !== '' && row.WAR_GUAR_NO_OF_DAYS != null
            ? String(row.WAR_GUAR_NO_OF_DAYS).trim()
            : '',
      }
    })

    const resolvedSpecSummary =
      normalizedSpecs.length > 0
        ? buildPurchaseOrderSpecSummary(normalizedSpecs) || initialItem.ITEM_SPECIFICATION || ''
        : initialItem.ITEM_SPECIFICATION || ''

    const resolvedTotal = calcTotalPrice(qty, price) || initialItem.TOTAL_PRICE || '0'
    const updatedItem = {
      ...initialItem,
      QTY: String(qty),
      BALANCE_QTY: String(balanceQty || '0'),
      TOTAL_PRICE: String(resolvedTotal),
      ITEM_SPECIFICATION: resolvedSpecSummary,
      SPEC_DTLS: normalizedSpecs,
    }

    setSaving(true)
    try {
      const result = await onSave(updatedItem)
      if (result !== false) {
        onClose?.()
      }
    } finally {
      setSaving(false)
    }
  }

  if (!open || !initialItem) return null

  const cleanMrNo = String(mrNo || '').trim()
  const resolvedPoNo = String(initialItem.PO_NO || poNo || '').trim()
  const displayItemName =
    initialItem.ITEM_NAME && resolvedPoNo
      ? `${initialItem.ITEM_NAME} (${resolvedPoNo})`
      : initialItem.ITEM_NAME || '-'
  const modalTitle = `Edit Item for Material Received${cleanMrNo ? ` (${cleanMrNo})` : ''}`

  const modalContent = (
    <Modal
      title={modalTitle}
      open={open}
      onClose={onClose}
      panelClassName={isAssetItem ? 'max-w-6xl w-full' : 'max-w-4xl w-full'}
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

          {/* Row 1: Item Name (Read-only) */}
          <div className={'grid grid-cols-1 sm:grid-cols-12 gap-3 items-start'}>
            <div className={'sm:col-span-7'}>
              <label className={'block text-xs font-semibold text-gray-700 mb-1'}>
                Item Name
              </label>
              <input
                type={'text'}
                value={displayItemName}
                readOnly
                tabIndex={-1}
                className={
                  'w-full h-8 px-2.5 py-1 border border-gray-300 rounded text-xs bg-gray-100 text-gray-800 font-semibold cursor-not-allowed focus:outline-none'
                }
              />
            </div>
          </div>

          {/* Row 2: Unit, Qty, Balance Qty, Price, Total Price */}
          <div className={'grid grid-cols-2 sm:grid-cols-5 gap-3 items-start'}>
            {/* 1. Unit */}
            <div>
              <label className={'block text-xs font-semibold text-gray-700 mb-1'}>
                Unit
              </label>
              <input
                type={'text'}
                value={initialItem.ITEM_UOM_NAME || '-'}
                readOnly
                tabIndex={-1}
                className={
                  'w-full h-8 px-2.5 py-1 border border-gray-300 rounded text-xs bg-gray-100 text-gray-700 cursor-not-allowed focus:outline-none'
                }
              />
            </div>

            {/* 2. Qty (Editable) */}
            <div>
              <label className={'block text-xs font-semibold text-gray-700 mb-1'}>
                Qty<span className={'text-rose-500 ml-0.5'}>*</span>
              </label>
              <input
                type={'number'}
                min={'0'}
                max={availQty != null ? availQty : undefined}
                step={'any'}
                value={qty}
                onChange={(e) => handleQtyChange(e.target.value)}
                placeholder={'Enter Qty'}
                className={`w-full h-8 px-2.5 py-1 border rounded text-xs font-mono font-bold text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-teal-500 focus:border-teal-500 ${
                  errors.QTY ? 'border-rose-500 bg-rose-50/20' : 'border-gray-300 bg-white'
                }`}
              />
              {errors.QTY && (
                <p className={'text-xs text-rose-600 mt-1 font-medium'}>{errors.QTY}</p>
              )}
              {!errors.QTY && availQty != null && (
                <p className={'text-[11px] text-teal-700 mt-1 font-medium'}>
                  Remaining PO Qty: {availQty}
                </p>
              )}
            </div>

            {/* 3. Balance Qty */}
            <div>
              <label className={'block text-xs font-semibold text-gray-700 mb-1'}>
                Balance Qty
              </label>
              <input
                type={'text'}
                value={balanceQty}
                readOnly
                tabIndex={-1}
                className={
                  'w-full h-8 px-2.5 py-1 border border-gray-300 rounded text-xs bg-gray-100 text-gray-700 font-mono font-semibold cursor-not-allowed focus:outline-none'
                }
              />
            </div>

            {/* 4. Price */}
            <div>
              <label className={'block text-xs font-semibold text-gray-700 mb-1'}>
                Price
              </label>
              <input
                type={'text'}
                value={price}
                readOnly
                tabIndex={-1}
                className={
                  'w-full h-8 px-2.5 py-1 border border-gray-300 rounded text-xs bg-gray-100 text-gray-700 font-mono font-medium cursor-not-allowed focus:outline-none'
                }
              />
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
                className={
                  'w-full h-8 px-2.5 py-1 border border-gray-300 rounded text-xs bg-gray-100 text-gray-800 font-mono font-bold cursor-not-allowed focus:outline-none'
                }
              />
            </div>
          </div>
        </div>

        {/* Section 2: Item Specification Table (maps to purchase_mrr_spec_dtls) */}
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
                  <th className={'py-2.5 px-3 min-w-[130px]'}>Item Name</th>
                  <th className={'py-2.5 px-3 min-w-[140px]'}>Item Specifications</th>
                  <th className={'py-2.5 px-3 min-w-[140px]'}>Specifications Value</th>
                  {isAssetItem && (
                    <>
                      <th className={'py-2.5 px-3 w-36 text-center'}>Facility Applicable</th>
                      <th className={'py-2.5 px-3 min-w-[190px]'}>
                        {(() => {
                          const hasW = specRows.some(
                            (r) =>
                              normalizeWarGuarApplicable(r?.IS_WAR_GUAR_APPLICABLE) === 'Warranty',
                          )
                          const hasG = specRows.some(
                            (r) =>
                              normalizeWarGuarApplicable(r?.IS_WAR_GUAR_APPLICABLE) === 'Guarantee',
                          )
                          if (hasW && !hasG) return 'Warranty Details'
                          if (hasG && !hasW) return 'Guarantee Details'
                          return 'Warranty / Guarantee Details'
                        })()}
                      </th>
                      <th className={'py-2.5 px-3 w-28 text-center'}>No. of Days</th>
                    </>
                  )}
                  <th className={'py-2.5 px-3 w-24 text-center'}>Required</th>
                </tr>
              </thead>
              <tbody className={'divide-y divide-gray-200 bg-white'}>
                {specRows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={isAssetItem ? 8 : 5}
                      className={'py-6 text-center text-gray-400 italic'}
                    >
                      No specifications found for this item.
                    </td>
                  </tr>
                ) : (
                  specRows.map((row, index) => {
                    const isRequired = String(row.IS_REQUIRED ?? '1') === '1'
                    const warGuarType = normalizeWarGuarApplicable(row.IS_WAR_GUAR_APPLICABLE)
                    const isWarGuarApplicable =
                      warGuarType === 'Warranty' || warGuarType === 'Guarantee'
                    const warGuarDetailsLabel =
                      warGuarType === 'Warranty'
                        ? 'Warranty Details'
                        : warGuarType === 'Guarantee'
                          ? 'Guarantee Details'
                          : 'Warranty / Guarantee Details'
                    const daysError = errors[`SPEC_DAYS_${index}`]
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
                            readOnly
                            tabIndex={-1}
                            className={
                              'w-full h-8 px-2.5 py-1 border border-gray-200 rounded text-xs bg-gray-100 text-gray-700 cursor-not-allowed focus:outline-none'
                            }
                          />
                        </td>
                        {isAssetItem && (
                          <>
                            <td className={'py-2 px-3'}>
                              <select
                                id={`mr-spec-war-guar-applicable-${index}`}
                                name={`MR_SPEC_WAR_GUAR_APPLICABLE_${index}`}
                                value={warGuarType}
                                onChange={(e) =>
                                  handleSpecWarGuarApplicableChange(index, e.target.value)
                                }
                                className={
                                  'w-full h-8 px-2 py-1 border border-gray-300 rounded text-xs bg-white text-gray-800 focus:outline-none focus:ring-1 focus:ring-teal-500 focus:border-teal-500'
                                }
                              >
                                <option value={'None'}>None</option>
                                <option value={'Warranty'}>Warranty</option>
                                <option value={'Guarantee'}>Guarantee</option>
                              </select>
                            </td>
                            <td className={'py-2 px-3'}>
                              <textarea
                                id={`mr-spec-war-guar-details-${index}`}
                                name={`MR_SPEC_WAR_GUAR_DETAILS_${index}`}
                                aria-label={warGuarDetailsLabel}
                                rows={2}
                                readOnly={!isWarGuarApplicable}
                                value={row.WAR_GUAR_DETAILS ?? ''}
                                onChange={(e) =>
                                  handleSpecWarGuarDetailsChange(index, e.target.value)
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
                            <td className={'py-2 px-3'}>
                              <input
                                id={`mr-spec-war-guar-days-${index}`}
                                name={`MR_SPEC_WAR_GUAR_NO_OF_DAYS_${index}`}
                                type={'number'}
                                min={0}
                                step={1}
                                readOnly={!isWarGuarApplicable}
                                value={row.WAR_GUAR_NO_OF_DAYS ?? ''}
                                onChange={(e) =>
                                  handleSpecWarGuarDaysChange(index, e.target.value)
                                }
                                placeholder={isWarGuarApplicable ? 'Days' : '-'}
                                className={[
                                  'w-full h-8 px-2 py-1 border rounded text-xs text-center placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-teal-500 focus:border-teal-500',
                                  !isWarGuarApplicable
                                    ? 'bg-gray-100 text-gray-700 cursor-not-allowed border-gray-300'
                                    : daysError
                                      ? 'border-rose-500 bg-rose-50/20 text-gray-800'
                                      : 'bg-white border-gray-300 text-gray-800',
                                ].join(' ')}
                              />
                              {daysError && (
                                <p className={'text-[11px] text-rose-600 mt-1 font-medium'}>
                                  {daysError}
                                </p>
                              )}
                            </td>
                          </>
                        )}
                        <td className={'py-2 px-3'}>
                          <div className={'flex items-center justify-center h-8'}>
                            <label className={'erp-switch-field cursor-not-allowed opacity-75 !h-8 !w-auto !text-xs gap-2 flex items-center'}>
                              <input
                                className={'erp-switch-control'}
                                type={'checkbox'}
                                role={'switch'}
                                checked={isRequired}
                                disabled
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
              'px-5 py-1.5 text-xs font-semibold rounded bg-[#038b8d] hover:bg-[#027577] text-white shadow-xs transition-colors cursor-pointer disabled:opacity-50'
            }
          >
            {saving ? 'Updating...' : 'Update Item'}
          </button>
        </div>
      </div>
    </Modal>
  )

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent
}

export default MaterialRcvItemModal
