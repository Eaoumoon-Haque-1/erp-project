/**
 * @file Bulk entry / Edit popup modal for Purchase Order Terms & Conditions.
 * Maps to purchase_order_terms_cond_map.
 * Columns: Sort Order, Terms & Condition Code (dropdown from active PurchaseOrderTermsCond), Terms & Condition (editable textarea).
 * Supports "+ Add More" bulk entry and drag-to-reorder.
 */
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import Modal from '../../../../components/shared/Modal'
import SearchableSelect from '../../../../components/shared/SearchableSelect'

let tcRowCounter = 1
function createEmptyRow(sortOrder = 1) {
  tcRowCounter += 1
  return {
    _key: `po-tc-modal-${Date.now()}-${tcRowCounter}`,
    ID: '',
    SORT_ORDER: String(sortOrder),
    TERM_CONDITION_CODE: '',
    TERM_CONDITION: '',
    STATUS: '1',
  }
}

function PurchaseOrderTermsModal({
  open,
  onClose,
  poNo = '',
  termsCondOptions = [],
  existingCodes = [],
  existingCount = 0,
  initialTerm = null,
  onSaveBulk = () => {},
  onSaveSingle = () => {},
}) {
  const isEditingSingle = Boolean(initialTerm)
  const [rows, setRows] = useState([])
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [draggedIndex, setDraggedIndex] = useState(null)
  const [dragOverIndex, setDragOverIndex] = useState(null)

  useEffect(() => {
    if (!open) return
    if (initialTerm) {
      setRows([
        {
          _key: initialTerm._key || `po-tc-edit-${initialTerm.ID || Date.now()}`,
          ID: initialTerm.ID || '',
          SORT_ORDER: initialTerm.SORT_ORDER != null ? String(initialTerm.SORT_ORDER) : '1',
          TERM_CONDITION_CODE: initialTerm.TERM_CONDITION_CODE || '',
          TERM_CONDITION: initialTerm.TERM_CONDITION || '',
          STATUS: initialTerm.STATUS ?? '1',
        },
      ])
    } else {
      setRows([createEmptyRow(existingCount + 1)])
    }
    setErrors({})
    setDraggedIndex(null)
    setDragOverIndex(null)
  }, [open, initialTerm, existingCount])

  const handleSelectCode = (index, nextCode) => {
    const cleanCode = String(nextCode || '').trim()
    const matched = termsCondOptions.find((o) => String(o.value) === cleanCode)
    setRows((prev) =>
      prev.map((row, idx) =>
        idx === index
          ? {
              ...row,
              TERM_CONDITION_CODE: cleanCode,
              TERM_CONDITION: matched ? matched.termCondition || '' : row.TERM_CONDITION,
            }
          : row,
      ),
    )
    setErrors((prev) => {
      const copy = { ...prev }
      delete copy[`CODE_${index}`]
      if (matched?.termCondition) delete copy[`TERM_${index}`]
      return copy
    })
  }

  const handleFieldChange = (index, field, value) => {
    setRows((prev) =>
      prev.map((row, idx) => (idx === index ? { ...row, [field]: value } : row)),
    )
    const errKey = field === 'TERM_CONDITION' ? `TERM_${index}` : field === 'SORT_ORDER' ? `SORT_${index}` : null
    if (errKey && errors[errKey]) {
      setErrors((prev) => {
        const copy = { ...prev }
        delete copy[errKey]
        return copy
      })
    }
  }

  const handleAddMore = () => {
    setRows((prev) => [...prev, createEmptyRow(existingCount + prev.length + 1)])
  }

  const handleRemoveRow = (index) => {
    setRows((prev) => {
      if (prev.length <= 1) return prev
      const filtered = prev.filter((_, idx) => idx !== index)
      return filtered.map((row, idx) => ({
        ...row,
        SORT_ORDER: String(existingCount + idx + 1),
      }))
    })
    setErrors({})
  }

  const handleDrop = (targetIndex) => {
    if (draggedIndex === null || draggedIndex === targetIndex) {
      setDraggedIndex(null)
      setDragOverIndex(null)
      return
    }
    setRows((prev) => {
      const updated = [...prev]
      const [moved] = updated.splice(draggedIndex, 1)
      updated.splice(targetIndex, 0, moved)
      return updated.map((row, idx) => ({
        ...row,
        SORT_ORDER: String(existingCount + idx + 1),
      }))
    })
    setDraggedIndex(null)
    setDragOverIndex(null)
  }

  const handleConfirm = async (e) => {
    e?.preventDefault?.()
    e?.stopPropagation?.()
    if (saving) return

    const nextErrors = {}
    const existingSet = new Set(
      (existingCodes || []).map((c) => String(c || '').trim().toLowerCase()).filter(Boolean),
    )
    const seenInModal = new Set()

    rows.forEach((row, idx) => {
      const code = String(row.TERM_CONDITION_CODE || '').trim()
      const norm = code.toLowerCase()
      if (!code) {
        nextErrors[`CODE_${idx}`] = 'Code is required'
      } else if (existingSet.has(norm)) {
        nextErrors[`CODE_${idx}`] = `"${code}" is already added to this Purchase Order`
      } else if (seenInModal.has(norm)) {
        nextErrors[`CODE_${idx}`] = `Duplicate code "${code}"`
      } else {
        seenInModal.add(norm)
      }
      if (!String(row.TERM_CONDITION || '').trim()) {
        nextErrors[`TERM_${idx}`] = 'Terms & Condition is required'
      }
    })

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      return
    }

    const normalized = rows.map((row, idx) => ({
      ...row,
      SORT_ORDER:
        row.SORT_ORDER !== '' && row.SORT_ORDER != null && !Number.isNaN(Number(row.SORT_ORDER))
          ? String(Math.floor(Number(row.SORT_ORDER)))
          : String(existingCount + idx + 1),
      TERM_CONDITION_CODE: String(row.TERM_CONDITION_CODE || '').trim(),
      TERM_CONDITION: String(row.TERM_CONDITION || '').trim(),
      STATUS: row.STATUS ?? '1',
    }))

    setSaving(true)
    try {
      const result = isEditingSingle
        ? await onSaveSingle(normalized[0])
        : await onSaveBulk(normalized)
      if (result !== false) {
        onClose?.()
      }
    } finally {
      setSaving(false)
    }
  }

  if (!open) return null

  const cleanPoNo = String(poNo || '').trim()
  const modalTitle = isEditingSingle
    ? `Edit Terms & Condition${cleanPoNo ? ` (${cleanPoNo})` : ''}`
    : `Add New Terms & Condition${cleanPoNo ? ` (${cleanPoNo})` : ''}`

  const existingCodeSet = new Set(
    (existingCodes || []).map((c) => String(c || '').trim().toLowerCase()).filter(Boolean),
  )

  const getAvailableOptionsForRow = (rowIndex) => {
    const currentCodeNorm = String(rows[rowIndex]?.TERM_CONDITION_CODE || '').trim().toLowerCase()
    const otherRowCodes = new Set(
      rows
        .filter((_, idx) => idx !== rowIndex)
        .map((r) => String(r.TERM_CONDITION_CODE || '').trim().toLowerCase())
        .filter(Boolean),
    )
    return termsCondOptions.filter((opt) => {
      const optNorm = String(opt.value || '').trim().toLowerCase()
      if (optNorm === currentCodeNorm) return true
      if (existingCodeSet.has(optNorm)) return false
      if (otherRowCodes.has(optNorm)) return false
      return true
    })
  }

  const modalContent = (
    <Modal
      title={modalTitle}
      open={open}
      onClose={onClose}
      panelClassName={'max-w-5xl w-full'}
    >
      <div className={'space-y-4 pt-1'}>
        {/* Top Action Bar (bulk mode) */}
        {!isEditingSingle && (
          <div className={'flex flex-wrap items-center justify-between gap-2'}>
            <div>
              {rows.length > 1 && (
                <span className={'text-[11px] text-gray-400'}>
                  Drag rows using ≡ to reorder
                </span>
              )}
            </div>
            <button
              type={'button'}
              onClick={handleAddMore}
              disabled={saving}
              className={
                'inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded bg-[#038b8d] hover:bg-[#027577] text-white shadow-xs transition-colors cursor-pointer disabled:opacity-50'
              }
            >
              + Add More
            </button>
          </div>
        )}

        {/* Bulk / Single Entry Table */}
        <div className={'overflow-x-auto border border-gray-200 rounded'}>
          <table className={'w-full text-left border-collapse text-xs'}>
            <thead>
              <tr className={'bg-[#3f4b5b] text-white font-semibold select-none'}>
                {!isEditingSingle && (
                  <th className={'py-2.5 px-2 w-9 text-center'} title={'Drag to reorder'}>
                    ≡
                  </th>
                )}
                <th className={'py-2.5 px-3 w-24 text-center'}>Sort Order</th>
                <th className={'py-2.5 px-3 w-56'}>
                  Terms &amp; Condition Code<span className={'text-rose-300 ml-0.5'}>*</span>
                </th>
                <th className={'py-2.5 px-3 min-w-[280px]'}>
                  Terms &amp; Condition<span className={'text-rose-300 ml-0.5'}>*</span>
                </th>
                {!isEditingSingle && (
                  <th className={'py-2.5 px-3 w-20 text-center'}>Action</th>
                )}
              </tr>
            </thead>
            <tbody className={'divide-y divide-gray-200 bg-white'}>
              {rows.map((row, index) => {
                const codeErr = errors[`CODE_${index}`]
                const termErr = errors[`TERM_${index}`]
                const isDragging = draggedIndex === index
                const isDragTarget = dragOverIndex === index && draggedIndex !== index
                const rowCodeOptions = getAvailableOptionsForRow(index)

                return (
                  <tr
                    key={row._key}
                    draggable={!isEditingSingle && !saving}
                    onDragStart={(e) => {
                      if (isEditingSingle) return
                      setDraggedIndex(index)
                      e.dataTransfer.effectAllowed = 'move'
                    }}
                    onDragOver={(e) => {
                      if (isEditingSingle) return
                      e.preventDefault()
                      e.dataTransfer.dropEffect = 'move'
                      if (dragOverIndex !== index) setDragOverIndex(index)
                    }}
                    onDragLeave={() => {
                      if (dragOverIndex === index) setDragOverIndex(null)
                    }}
                    onDrop={(e) => {
                      if (isEditingSingle) return
                      e.preventDefault()
                      handleDrop(index)
                    }}
                    onDragEnd={() => {
                      setDraggedIndex(null)
                      setDragOverIndex(null)
                    }}
                    className={[
                      'transition-colors align-top',
                      isDragging ? 'opacity-45 bg-gray-50' : 'hover:bg-gray-50/70',
                      isDragTarget ? 'bg-teal-50/70 border-t-2 border-teal-500' : '',
                    ].join(' ')}
                  >
                    {!isEditingSingle && (
                      <td className={'py-2.5 px-2 text-center text-gray-400 hover:text-teal-700 cursor-grab active:cursor-grabbing select-none text-base'}>
                        ≡
                      </td>
                    )}
                    <td className={'py-2 px-3'}>
                      <input
                        type={'text'}
                        value={row.SORT_ORDER}
                        readOnly
                        tabIndex={-1}
                        className={
                          'w-full h-8 px-2 py-1 border border-gray-200 rounded text-xs text-center font-mono text-gray-700 bg-gray-100 cursor-not-allowed focus:outline-none'
                        }
                      />
                    </td>
                    <td className={'py-2 px-3'}>
                      <SearchableSelect
                        hidePlaceholderOption
                        name={`PO_TC_CODE_${index}`}
                        value={row.TERM_CONDITION_CODE}
                        placeholder={'--Select/Write Code--'}
                        error={Boolean(codeErr)}
                        inputClassName={'h-8'}
                        options={rowCodeOptions}
                        fallbackDisplay={row.TERM_CONDITION_CODE}
                        onChange={(val) => handleSelectCode(index, val)}
                      />
                      {codeErr && (
                        <p className={'text-[11px] text-rose-600 mt-1 font-medium'}>{codeErr}</p>
                      )}
                    </td>
                    <td className={'py-2 px-3'}>
                      <textarea
                        rows={2}
                        value={row.TERM_CONDITION}
                        onChange={(e) => handleFieldChange(index, 'TERM_CONDITION', e.target.value)}
                        placeholder={'Select a Code above to load Terms & Condition (editable)...'}
                        className={`w-full px-2.5 py-1.5 border rounded text-xs text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-teal-500 focus:border-teal-500 resize-y ${
                          termErr ? 'border-rose-500 bg-rose-50/20' : 'border-gray-300 bg-white'
                        }`}
                      />
                      {termErr && (
                        <p className={'text-[11px] text-rose-600 mt-1 font-medium'}>{termErr}</p>
                      )}
                    </td>
                    {!isEditingSingle && (
                      <td className={'py-2 px-3 text-center'}>
                        <button
                          type={'button'}
                          onClick={() => handleRemoveRow(index)}
                          disabled={saving || rows.length <= 1}
                          className={
                            'px-2.5 py-1 text-[11px] font-semibold rounded border border-red-700 bg-red-600 hover:bg-red-700 text-white shadow-xs transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed'
                          }
                        >
                          Remove
                        </button>
                      </td>
                    )}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        {/* Footer Buttons */}
        <div className={'flex items-center justify-between pt-3 border-t border-gray-100'}>
          <div>
            {!isEditingSingle && (
              <button
                type={'button'}
                onClick={handleAddMore}
                disabled={saving}
                className={
                  'inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded border border-teal-600 text-teal-700 bg-white hover:bg-teal-50 transition-colors cursor-pointer disabled:opacity-50'
                }
              >
                + Add More
              </button>
            )}
          </div>

          <div className={'flex items-center gap-2'}>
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
                : isEditingSingle
                  ? 'Update Terms & Condition'
                  : `Save (${rows.length})`}
            </button>
          </div>
        </div>
      </div>
    </Modal>
  )

  if (typeof document !== 'undefined') {
    return createPortal(modalContent, document.body)
  }

  return modalContent
}

export default PurchaseOrderTermsModal
