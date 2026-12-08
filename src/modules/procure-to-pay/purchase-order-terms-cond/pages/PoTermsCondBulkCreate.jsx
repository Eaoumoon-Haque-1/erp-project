/**
 * @file Purchase Order Terms & Conditions Bulk Entry page.
 * Supports adding multiple terms & conditions, instant duplicate code validation
 * (against DB and in-form rows), drag-to-reorder rows, and ordered bulk insertion.
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getApiErrorMessage } from '../../../../api/errors'
import useAuth from '../../../../auth/useAuth'
import FormPage from '../../../../components/shared/FormPage'
import { showError, showSuccess } from '../../../../components/shared/actionAlerts'
import { poTermsCondApi } from '../api/poTermsCondApi'
import { mapPoTermsCondToApi } from '../data/poTermsCondApiMapper'

const listPath = '/procure-to-pay/purchase-order-terms-cond'

let rowKeyCounter = 1
function createRow(slNo = 1) {
  rowKeyCounter += 1
  return {
    _key: `bulk-tc-${Date.now()}-${rowKeyCounter}`,
    SL_NO: String(slNo),
    TERM_CONDITION_CODE: '',
    TERM_CONDITION: '',
    STATUS: '1',
  }
}

function inputClass(hasError) {
  return [
    'w-full h-8 px-2.5 py-1 border rounded text-xs text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-1 transition-colors',
    hasError
      ? 'border-rose-500 bg-rose-50/30 focus:ring-rose-500 focus:border-rose-500'
      : 'border-gray-300 bg-white focus:ring-teal-500 focus:border-teal-500',
  ].join(' ')
}

function PoTermsCondBulkCreate() {
  const navigate = useNavigate()
  const { session } = useAuth()
  const sessionGroupId = String(session?.bgId ?? session?.businessGroupId ?? '').trim()
  const sessionBuId = String(session?.buId ?? session?.businessUnitId ?? '').trim()

  const [baseSlNo, setBaseSlNo] = useState(1)
  const [existingCodes, setExistingCodes] = useState(() => new Set())
  const [rows, setRows] = useState(() => [createRow(1)])
  const [showRequiredErrors, setShowRequiredErrors] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [draggedIndex, setDraggedIndex] = useState(null)
  const [dragOverIndex, setDragOverIndex] = useState(null)
  const lastAddedInputRef = useRef(null)

  useEffect(() => {
    let active = true
    const effectiveBuId = sessionBuId || '1'
    const params = { buId: effectiveBuId }
    if (sessionGroupId) params.bgId = sessionGroupId

    Promise.all([
      poTermsCondApi.getNextCode(effectiveBuId).catch(() => null),
      poTermsCondApi.list(params).catch(() => []),
    ]).then(([nextRes, records]) => {
      if (!active) return

      const list = Array.isArray(records) ? records : records?.content || records?.data || []
      const codeSet = new Set(
        list
          .map((item) => String(item.termConditionCode ?? item.term_condition_code ?? '').trim().toLowerCase())
          .filter(Boolean),
      )
      setExistingCodes(codeSet)

      let computedStart = 1
      if (nextRes?.nextSlNo != null && !Number.isNaN(Number(nextRes.nextSlNo))) {
        computedStart = Math.max(1, Math.floor(Number(nextRes.nextSlNo)))
      } else if (list.length > 0) {
        const maxSl = list.reduce((max, r) => Math.max(max, Number(r.slNo ?? r.sl_no ?? 0) || 0), 0)
        computedStart = maxSl + 1
      }

      setBaseSlNo(computedStart)
      setRows((prev) =>
        prev.map((row, idx) => ({
          ...row,
          SL_NO: String(computedStart + idx),
        })),
      )
    })

    return () => {
      active = false
    }
  }, [sessionBuId, sessionGroupId])

  const rowErrors = useMemo(() => {
    const firstSeenIndexByCode = new Map()
    const errs = {}

    rows.forEach((row, index) => {
      const rowErr = {}
      const trimmedCode = String(row.TERM_CONDITION_CODE || '').trim()
      const normalized = trimmedCode.toLowerCase()
      const trimmedTerm = String(row.TERM_CONDITION || '').trim()

      if (!trimmedCode) {
        if (showRequiredErrors) {
          rowErr.TERM_CONDITION_CODE = 'Code is required'
        }
      } else if (trimmedCode.length > 100) {
        rowErr.TERM_CONDITION_CODE = 'Code cannot exceed 100 characters'
      } else if (existingCodes.has(normalized)) {
        rowErr.TERM_CONDITION_CODE = `"${trimmedCode}" already exists.`
      } else if (firstSeenIndexByCode.has(normalized)) {
        const firstIdx = firstSeenIndexByCode.get(normalized)
        rowErr.TERM_CONDITION_CODE = `Duplicate: "${trimmedCode}" is already in Row #${firstIdx + 1}.`
      } else {
        firstSeenIndexByCode.set(normalized, index)
      }

      if (!trimmedTerm && showRequiredErrors) {
        rowErr.TERM_CONDITION = 'Terms & Condition is required'
      }

      if (row.SL_NO !== '' && row.SL_NO != null) {
        const num = Number(row.SL_NO)
        if (Number.isNaN(num) || num < 0) {
          rowErr.SL_NO = 'Invalid SL No'
        }
      }

      if (Object.keys(rowErr).length > 0) {
        errs[row._key] = rowErr
      }
    })

    return errs
  }, [rows, existingCodes, showRequiredErrors])

  const hasAnyError = Object.keys(rowErrors).length > 0

  const handleRowChange = (index, field, value) => {
    setRows((prev) =>
      prev.map((row, idx) => (idx === index ? { ...row, [field]: value } : row)),
    )
  }

  const handleAddRow = () => {
    setRows((prev) => {
      const nextSl = baseSlNo + prev.length
      return [...prev, createRow(nextSl)]
    })
    setTimeout(() => {
      lastAddedInputRef.current?.focus()
    }, 30)
  }

  const handleRemoveRow = (index) => {
    setRows((prev) => {
      if (prev.length <= 1) return prev
      const filtered = prev.filter((_, idx) => idx !== index)
      return filtered.map((row, idx) => ({
        ...row,
        SL_NO: String(baseSlNo + idx),
      }))
    })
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
        SL_NO: String(baseSlNo + idx),
      }))
    })
    setDraggedIndex(null)
    setDragOverIndex(null)
  }

  const handleReset = () => {
    setRows([createRow(baseSlNo)])
    setShowRequiredErrors(false)
    setDraggedIndex(null)
    setDragOverIndex(null)
  }

  const handleSubmit = async (e) => {
    e?.preventDefault?.()
    setShowRequiredErrors(true)

    const hasEmpty = rows.some(
      (r) => !String(r.TERM_CONDITION_CODE || '').trim() || !String(r.TERM_CONDITION || '').trim(),
    )
    if (hasEmpty || hasAnyError) {
      showError('Please fix the highlighted errors before saving.')
      return
    }

    const effectiveBgId = sessionGroupId || '1'
    const effectiveBuId = sessionBuId || '1'

    const payloads = rows.map((row, idx) =>
      mapPoTermsCondToApi({
        BG_ID: effectiveBgId,
        BU_ID: effectiveBuId,
        SL_NO: row.SL_NO !== '' ? row.SL_NO : String(baseSlNo + idx),
        TERM_CONDITION_CODE: row.TERM_CONDITION_CODE,
        TERM_CONDITION: row.TERM_CONDITION,
        STATUS: row.STATUS ?? '1',
      }),
    )

    setSubmitting(true)
    try {
      try {
        await poTermsCondApi.createBulk(payloads)
      } catch (bulkErr) {
        const status = bulkErr?.response?.status
        if (status === 404 || status === 405) {
          for (const payload of payloads) {
            await poTermsCondApi.create(payload)
          }
        } else {
          throw bulkErr
        }
      }
      showSuccess(`${payloads.length} PO Terms & Condition${payloads.length > 1 ? 's' : ''} created successfully.`)
      navigate(listPath)
    } catch (err) {
      showError(getApiErrorMessage(err, 'Unable to save bulk PO Terms & Conditions.'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <FormPage
      title={'Bulk Entry - PO Terms & Conditions'}
      subtitle={'Add multiple PO Terms & Conditions in order with drag-to-reorder and instant duplicate code check'}
      backTo={listPath}
      backLabel={'Back to List'}
      actions={[{ label: 'Single Entry', to: `${listPath}/create`, variant: 'secondary' }]}
      hideActions={true}
    >
      <div className={'space-y-4 max-w-6xl'}>
        <div className={'bg-white rounded-lg border border-gray-200 shadow-sm p-5 space-y-4'}>
          <div className={'flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-gray-100'}>
            <div className={'flex items-center gap-2'}>
              <div className={'w-1.5 h-4 bg-[#038b8d] rounded-full'} />
              <h3 className={'text-sm font-semibold text-gray-800 tracking-tight'}>
                PO Terms &amp; Conditions ({rows.length})
              </h3>
              {rows.length > 1 && (
                <span className={'text-[11px] text-gray-400'}>
                  Drag rows using ≡ to reorder
                </span>
              )}
            </div>

            <button
              type={'button'}
              onClick={handleAddRow}
              disabled={submitting}
              className={
                'inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded bg-[#038b8d] hover:bg-[#027577] text-white shadow-xs transition-colors cursor-pointer disabled:opacity-50'
              }
            >
              + Add Row
            </button>
          </div>

          <div className={'overflow-x-auto border border-gray-200 rounded'}>
            <table className={'w-full text-left border-collapse text-xs'}>
              <thead>
                <tr className={'bg-[#3f4b5b] text-white font-semibold select-none'}>
                  <th className={'py-2.5 px-2 w-9 text-center'} title={'Drag to reorder'}>≡</th>
                  <th className={'py-2.5 px-2.5 w-12 text-center'}>#</th>
                  <th className={'py-2.5 px-3 w-24'}>SL No</th>
                  <th className={'py-2.5 px-3 w-48'}>
                    Code<span className={'text-rose-300 ml-0.5'}>*</span>
                  </th>
                  <th className={'py-2.5 px-3 min-w-[260px]'}>
                    Terms &amp; Condition<span className={'text-rose-300 ml-0.5'}>*</span>
                  </th>
                  <th className={'py-2.5 px-3 w-28 text-center'}>Status</th>
                  <th className={'py-2.5 px-3 w-20 text-center'}>Action</th>
                </tr>
              </thead>
              <tbody className={'divide-y divide-gray-200 bg-white'}>
                {rows.map((row, index) => {
                  const rErr = rowErrors[row._key] || {}
                  const isDragging = draggedIndex === index
                  const isDragTarget = dragOverIndex === index && draggedIndex !== index

                  return (
                    <tr
                      key={row._key}
                      draggable={!submitting}
                      onDragStart={(e) => {
                        setDraggedIndex(index)
                        e.dataTransfer.effectAllowed = 'move'
                      }}
                      onDragOver={(e) => {
                        e.preventDefault()
                        e.dataTransfer.dropEffect = 'move'
                        if (dragOverIndex !== index) setDragOverIndex(index)
                      }}
                      onDragLeave={() => {
                        if (dragOverIndex === index) setDragOverIndex(null)
                      }}
                      onDrop={(e) => {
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
                      <td className={'py-2.5 px-2 text-center text-gray-400 hover:text-teal-700 cursor-grab active:cursor-grabbing select-none text-base'}>
                        ≡
                      </td>
                      <td className={'py-2.5 px-2.5 text-center font-mono font-semibold text-gray-600 pt-3.5'}>
                        {index + 1}
                      </td>
                      <td className={'py-2 px-3'}>
                        <input
                          type={'number'}
                          min={'0'}
                          step={'1'}
                          value={row.SL_NO}
                          onChange={(e) => handleRowChange(index, 'SL_NO', e.target.value)}
                          className={inputClass(Boolean(rErr.SL_NO))}
                        />
                        {rErr.SL_NO && (
                          <p className={'text-[11px] text-rose-600 mt-1 font-medium'}>{rErr.SL_NO}</p>
                        )}
                      </td>
                      <td className={'py-2 px-3'}>
                        <input
                          ref={index === rows.length - 1 ? lastAddedInputRef : undefined}
                          type={'text'}
                          maxLength={100}
                          value={row.TERM_CONDITION_CODE}
                          onChange={(e) => handleRowChange(index, 'TERM_CONDITION_CODE', e.target.value)}
                          placeholder={'e.g. TC-001'}
                          className={inputClass(Boolean(rErr.TERM_CONDITION_CODE))}
                        />
                        {rErr.TERM_CONDITION_CODE && (
                          <p className={'text-[11px] text-rose-600 mt-1 font-medium'}>
                            {rErr.TERM_CONDITION_CODE}
                          </p>
                        )}
                      </td>
                      <td className={'py-2 px-3'}>
                        <textarea
                          rows={2}
                          value={row.TERM_CONDITION}
                          onChange={(e) => handleRowChange(index, 'TERM_CONDITION', e.target.value)}
                          placeholder={'Enter terms and condition...'}
                          className={`w-full px-2.5 py-1.5 border rounded text-xs text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-1 transition-colors resize-y ${
                            rErr.TERM_CONDITION
                              ? 'border-rose-500 bg-rose-50/30 focus:ring-rose-500 focus:border-rose-500'
                              : 'border-gray-300 bg-white focus:ring-teal-500 focus:border-teal-500'
                          }`}
                        />
                        {rErr.TERM_CONDITION && (
                          <p className={'text-[11px] text-rose-600 mt-1 font-medium'}>
                            {rErr.TERM_CONDITION}
                          </p>
                        )}
                      </td>
                      <td className={'py-2 px-3'}>
                        <div className={'flex items-center justify-center h-8'}>
                          <label className={'erp-switch-field cursor-pointer !h-8 !w-auto !text-xs gap-1.5 flex items-center'}>
                            <input
                              className={'erp-switch-control'}
                              type={'checkbox'}
                              role={'switch'}
                              checked={String(row.STATUS ?? '1') === '1'}
                              onChange={(e) =>
                                handleRowChange(index, 'STATUS', e.target.checked ? '1' : '0')
                              }
                            />
                            <span className={'text-xs font-medium text-gray-700 select-none'}>
                              {String(row.STATUS ?? '1') === '1' ? 'Active' : 'Inactive'}
                            </span>
                          </label>
                        </div>
                      </td>
                      <td className={'py-2 px-3 text-center'}>
                        <button
                          type={'button'}
                          onClick={() => handleRemoveRow(index)}
                          disabled={submitting || rows.length <= 1}
                          className={
                            'px-2.5 py-1 text-[11px] font-semibold rounded border border-red-700 bg-red-600 hover:bg-red-700 text-white shadow-xs transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed'
                          }
                        >
                          Remove
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          <div className={'flex items-center justify-between pt-3 border-t border-gray-100'}>
            <button
              type={'button'}
              onClick={handleAddRow}
              disabled={submitting}
              className={
                'inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded border border-teal-600 text-teal-700 bg-white hover:bg-teal-50 transition-colors cursor-pointer disabled:opacity-50'
              }
            >
              + Add Another Row
            </button>

            <div className={'flex items-center gap-3'}>
              <button
                type={'button'}
                onClick={handleReset}
                disabled={submitting}
                className={
                  'px-5 py-1.5 text-xs font-medium text-gray-700 bg-white hover:bg-gray-50 border border-gray-300 rounded shadow-xs transition-colors cursor-pointer disabled:opacity-50'
                }
              >
                Reset
              </button>
              <button
                type={'button'}
                onClick={handleSubmit}
                disabled={submitting}
                className={
                  'inline-flex items-center px-6 py-1.5 text-xs font-semibold rounded bg-[#038b8d] hover:bg-[#027577] text-white shadow-xs transition-colors cursor-pointer disabled:opacity-50'
                }
              >
                {submitting ? 'Saving...' : `Save All (${rows.length})`}
              </button>
            </div>
          </div>
        </div>
      </div>
    </FormPage>
  )
}

export default PoTermsCondBulkCreate
