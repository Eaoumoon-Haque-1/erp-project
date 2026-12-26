/**
 * @file Leave Type Bulk Entry page (mirrors ItemSpecificationBulkCreate).
 * Supports adding multiple leave types, instant duplicate validation (against DB and in-form rows),
 * drag-to-reorder rows, and ordered insertion.
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getApiErrorMessage } from '../../../../api/errors'
import useAuth from '../../../../auth/useAuth'
import FormPage from '../../../../components/shared/FormPage'
import { showError, showSuccess } from '../../../../components/shared/actionAlerts'
import { getNextSortOrder } from '../../../../utils/sortOrder'
import { leaveTypesApi } from '../api/leaveTypeApi'
import { mapLeaveTypeToApi } from '../data/leaveTypeApiMapper'

const listPath = '/hris/leave-settings/leave-type'

let rowKeyCounter = 1
function createRow(sortOrder = 1) {
  rowKeyCounter += 1
  return {
    _key: `bulk-leave-type-${Date.now()}-${rowKeyCounter}`,
    LEAVE_TYPE_NAME: '',
    SHORT_NAME: '',
    SORT_ORDER: String(sortOrder),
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

function LeaveTypeBulkCreate() {
  const navigate = useNavigate()
  const { session } = useAuth()
  const sessionGroupId = String(session?.bgId ?? session?.businessGroupId ?? '').trim()
  const sessionBuId = String(session?.buId ?? session?.businessUnitId ?? '').trim()

  const [baseSortOrder, setBaseSortOrder] = useState(1)
  const [existingNames, setExistingNames] = useState(() => new Set())
  const [rows, setRows] = useState(() => [createRow(1)])
  const [showRequiredErrors, setShowRequiredErrors] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [draggedIndex, setDraggedIndex] = useState(null)
  const [dragOverIndex, setDragOverIndex] = useState(null)
  const lastAddedInputRef = useRef(null)

  useEffect(() => {
    let active = true
    const effectiveBuId = sessionBuId || '1'

    Promise.all([
      leaveTypesApi.getNextCode(effectiveBuId).catch(() => null),
      leaveTypesApi.list().catch(() => []),
    ]).then(([nextRes, records]) => {
      if (!active) return

      const list = Array.isArray(records) ? records : records?.content || records?.data || []
      setExistingNames(
        new Set(
          list
            .map((item) =>
              String(item.leaveTypeName ?? item.typeName ?? '').trim().toLowerCase(),
            )
            .filter(Boolean),
        ),
      )

      let computedStart = 1
      if (nextRes?.nextSortOrder != null && !Number.isNaN(Number(nextRes.nextSortOrder))) {
        computedStart = Math.max(1, Math.floor(Number(nextRes.nextSortOrder)))
      } else if (list.length > 0) {
        const nextStr = getNextSortOrder(list)
        if (!Number.isNaN(Number(nextStr))) {
          computedStart = Math.max(1, Math.floor(Number(nextStr)))
        }
      }

      setBaseSortOrder(computedStart)
      setRows((prev) =>
        prev.map((row, idx) => ({
          ...row,
          SORT_ORDER: String(computedStart + idx),
        })),
      )
    })

    return () => {
      active = false
    }
  }, [sessionBuId])

  const rowErrors = useMemo(() => {
    const firstSeenIndexByName = new Map()
    const errs = {}

    rows.forEach((row, index) => {
      const rowErr = {}
      const trimmedName = String(row.LEAVE_TYPE_NAME || '').trim()
      const normalizedName = trimmedName.toLowerCase()

      if (!trimmedName) {
        if (showRequiredErrors) {
          rowErr.LEAVE_TYPE_NAME = 'Leave Type Name is required'
        }
      } else if (trimmedName.length < 2) {
        rowErr.LEAVE_TYPE_NAME = 'Leave Type Name must be at least 2 characters'
      } else if (trimmedName.length > 50) {
        rowErr.LEAVE_TYPE_NAME = 'Leave Type Name cannot exceed 50 characters'
      } else if (existingNames.has(normalizedName)) {
        rowErr.LEAVE_TYPE_NAME = `"${trimmedName}" already exists in Leave Type.`
      } else if (firstSeenIndexByName.has(normalizedName)) {
        const firstIdx = firstSeenIndexByName.get(normalizedName)
        rowErr.LEAVE_TYPE_NAME = `Duplicate entry: "${trimmedName}" is already entered in Row #${firstIdx + 1}.`
      } else {
        firstSeenIndexByName.set(normalizedName, index)
      }

      const trimmedShort = String(row.SHORT_NAME || '').trim()
      if (trimmedShort && trimmedShort.length < 2) {
        rowErr.SHORT_NAME = 'Short Name must be at least 2 characters'
      }

      if (Object.keys(rowErr).length > 0) {
        errs[row._key] = rowErr
      }
    })

    return errs
  }, [rows, existingNames, showRequiredErrors])

  const hasAnyError = Object.keys(rowErrors).length > 0

  const handleRowChange = (index, field, value) => {
    setRows((prev) =>
      prev.map((row, idx) => (idx === index ? { ...row, [field]: value } : row)),
    )
  }

  const handleAddRow = () => {
    setRows((prev) => {
      const nextOrder = baseSortOrder + prev.length
      return [...prev, createRow(nextOrder)]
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
        SORT_ORDER: String(baseSortOrder + idx),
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
        SORT_ORDER: String(baseSortOrder + idx),
      }))
    })
    setDraggedIndex(null)
    setDragOverIndex(null)
  }

  const handleReset = () => {
    setRows([createRow(baseSortOrder)])
    setShowRequiredErrors(false)
    setDraggedIndex(null)
    setDragOverIndex(null)
  }

  const handleSubmit = async (e) => {
    e?.preventDefault?.()
    setShowRequiredErrors(true)

    const hasEmptyName = rows.some((r) => !String(r.LEAVE_TYPE_NAME || '').trim())
    if (hasEmptyName || hasAnyError) {
      showError('Please fix the highlighted errors before saving.')
      return
    }

    const effectiveBgId = sessionGroupId || '1'
    const effectiveBuId = sessionBuId || '1'

    const payloads = rows.map((row, idx) =>
      mapLeaveTypeToApi({
        BG_ID: effectiveBgId,
        BU_ID: effectiveBuId,
        LEAVE_TYPE_NAME: row.LEAVE_TYPE_NAME,
        SHORT_NAME: row.SHORT_NAME,
        SORT_ORDER: row.SORT_ORDER !== '' ? row.SORT_ORDER : String(baseSortOrder + idx),
        STATUS: row.STATUS ?? '1',
      }),
    )

    setSubmitting(true)
    try {
      await leaveTypesApi.createBulk(payloads)
      showSuccess(`${payloads.length} leave type${payloads.length > 1 ? 's' : ''} created successfully.`)
      navigate(listPath)
    } catch (err) {
      showError(getApiErrorMessage(err, 'Unable to save bulk leave types.'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <FormPage
      title={'Bulk Entry - Leave Type'}
      subtitle={'Add multiple leave types in order with drag-to-reorder and instant duplicate check'}
      backTo={listPath}
      backLabel={'Back to List'}
      hideCreate={true}
      hideActions={true}
    >
      <div className={'space-y-4 max-w-5xl'}>
        <div className={'bg-white rounded-lg border border-gray-200 shadow-sm p-5 space-y-4'}>
          <div className={'flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-gray-100'}>
            <div className={'flex items-center gap-2'}>
              <div className={'w-1.5 h-4 bg-[#1565c0] rounded-full'} />
              <h3 className={'text-sm font-semibold text-gray-800 tracking-tight'}>
                Leave Types ({rows.length})
              </h3>
              <span className={'text-[11px] text-gray-400'}>
                Drag rows using ≡ to reorder before saving
              </span>
            </div>
          </div>

          <div className={'overflow-x-auto'}>
            <table className={'w-full text-left border-collapse text-xs'}>
              <thead>
                <tr className={'bg-gray-100/80 border-b border-gray-200 text-gray-700 font-semibold select-none'}>
                  <th className={'py-2.5 px-2 w-10 text-center'} title={'Drag to reorder'}>
                    ≡
                  </th>
                  <th className={'py-2.5 px-3 w-14 text-center'}>SL</th>
                  <th className={'py-2.5 px-3 min-w-[240px]'}>
                    Leave Type Name<span className={'text-rose-500 ml-0.5'}>*</span>
                  </th>
                  <th className={'py-2.5 px-3 min-w-[160px]'}>Short Name</th>
                  <th className={'py-2.5 px-3 w-28 text-center'}>Sort Order</th>
                  <th className={'py-2.5 px-3 w-36 text-center'}>Is Active?</th>
                  <th className={'py-2.5 px-3 w-20 text-center'}>Action</th>
                </tr>
              </thead>
              <tbody className={'divide-y divide-gray-100'}>
                {rows.map((row, index) => {
                  const err = rowErrors[row._key] || {}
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
                        'transition-colors',
                        isDragging ? 'opacity-45 bg-gray-50' : '',
                        isDragTarget ? 'bg-teal-50/70 border-t-2 border-teal-500' : '',
                      ].join(' ')}
                    >
                      <td
                        className={'py-2 px-2 text-center text-gray-400 hover:text-teal-700 cursor-grab active:cursor-grabbing select-none text-base'}
                        title={'Drag to reorder'}
                      >
                        ≡
                      </td>

                      <td className={'py-2 px-3 text-center font-mono font-semibold text-gray-600'}>
                        {index + 1}
                      </td>

                      <td className={'py-2 px-3 align-top'}>
                        <input
                          ref={index === rows.length - 1 ? lastAddedInputRef : null}
                          type={'text'}
                          maxLength={50}
                          value={row.LEAVE_TYPE_NAME}
                          onChange={(e) => handleRowChange(index, 'LEAVE_TYPE_NAME', e.target.value)}
                          placeholder={'Enter leave type name'}
                          className={inputClass(Boolean(err.LEAVE_TYPE_NAME))}
                        />
                        {err.LEAVE_TYPE_NAME && (
                          <p className={'text-[11px] text-rose-600 mt-1 font-medium'}>
                            {err.LEAVE_TYPE_NAME}
                          </p>
                        )}
                      </td>

                      <td className={'py-2 px-3 align-top'}>
                        <input
                          type={'text'}
                          maxLength={100}
                          value={row.SHORT_NAME}
                          onChange={(e) => handleRowChange(index, 'SHORT_NAME', e.target.value)}
                          placeholder={'e.g. CL'}
                          className={inputClass(Boolean(err.SHORT_NAME))}
                        />
                        {err.SHORT_NAME && (
                          <p className={'text-[11px] text-rose-600 mt-1 font-medium'}>
                            {err.SHORT_NAME}
                          </p>
                        )}
                      </td>

                      <td className={'py-2 px-3 align-top'}>
                        <input
                          type={'text'}
                          value={row.SORT_ORDER}
                          readOnly
                          tabIndex={-1}
                          className={
                            'w-full h-8 px-2.5 py-1 border border-gray-300 rounded text-xs text-center font-bold bg-gray-100 text-gray-700 cursor-not-allowed focus:outline-none'
                          }
                        />
                      </td>

                      <td className={'py-2 px-3 align-top'}>
                        <div className={'flex items-center justify-center h-8'}>
                          <label className={'erp-switch-field cursor-pointer !h-8 !w-auto !text-xs gap-2 flex items-center'}>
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

                      <td className={'py-2 px-3 align-top text-center'}>
                        <button
                          type={'button'}
                          onClick={() => handleRemoveRow(index)}
                          disabled={rows.length <= 1 || submitting}
                          title={'Remove row'}
                          className={
                            'inline-flex items-center justify-center h-8 w-8 rounded border-2 border-red-700 bg-red-600 text-white font-bold hover:bg-red-700 hover:border-red-800 shadow-xs transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed'
                          }
                        >
                          ✕
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          <div className={'flex items-center justify-between gap-2 pt-3 border-t border-gray-100'}>
            <button
              type={'button'}
              onClick={handleAddRow}
              disabled={submitting}
              className={
                'inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded bg-[#1565c0] hover:bg-[#0e4d9c] text-white shadow-xs transition-colors cursor-pointer disabled:opacity-50'
              }
            >
              + Add More
            </button>

            <div className={'flex items-center gap-2'}>
              <button
                type={'button'}
                onClick={handleReset}
                disabled={submitting}
                className={
                  'px-4 py-1.5 text-xs font-medium text-gray-700 bg-white hover:bg-gray-50 border border-gray-300 rounded shadow-xs transition-colors cursor-pointer disabled:opacity-50'
                }
              >
                Reset
              </button>
              <button
                type={'button'}
                onClick={handleSubmit}
                disabled={submitting || hasAnyError}
                className={
                  'inline-flex items-center px-4 py-1.5 text-xs font-semibold rounded bg-[#1565c0] hover:bg-[#0e4d9c] text-white shadow-xs focus:outline-none transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed'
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

export default LeaveTypeBulkCreate
