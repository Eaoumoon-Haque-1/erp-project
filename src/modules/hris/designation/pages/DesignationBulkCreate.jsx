/**
 * @file Designation Bulk Entry page (mirrors DepartmentBulkCreate / ItemSpecificationBulkCreate).
 * Supports adding multiple designations, instant duplicate validation (against DB and in-form rows),
 * drag-to-reorder rows, and ordered insertion scoped by login user's bg_id and bu_id.
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getApiErrorMessage } from '../../../../api/errors'
import useAuth from '../../../../auth/useAuth'
import FormPage from '../../../../components/shared/FormPage'
import { showError, showSuccess } from '../../../../components/shared/actionAlerts'
import { getNextSortOrder } from '../../../../utils/sortOrder'
import { designationsApi } from '../api/designationApi'
import { mapDesignationToApi } from '../data/designationApiMapper'

const listPath = '/hris/employee-settings/designation'

let rowKeyCounter = 1
function createRow(sortOrder = 1) {
  rowKeyCounter += 1
  return {
    _key: `bulk-desig-${Date.now()}-${rowKeyCounter}`,
    DESIGNATION_NAME: '',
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

function DesignationBulkCreate() {
  const navigate = useNavigate()
  const { session } = useAuth()
  const sessionGroupId = String(session?.bgId ?? session?.businessGroupId ?? '').trim()
  const sessionBuId = String(session?.buId ?? session?.businessUnitId ?? '').trim()

  const [baseSortOrder, setBaseSortOrder] = useState(1)
  const [existingNames, setExistingNames] = useState(() => new Set())
  const [existingShortNames, setExistingShortNames] = useState(() => new Set())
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
      designationsApi.getNextCode(effectiveBuId).catch(() => null),
      designationsApi.list(params).catch(() => []),
    ]).then(([nextRes, records]) => {
      if (!active) return

      const list = Array.isArray(records) ? records : records?.content || records?.data || []
      const nameSet = new Set(
        list
          .map((item) =>
            String(item.designationName ?? item.designation_name ?? '').trim().toLowerCase(),
          )
          .filter(Boolean),
      )
      const shortSet = new Set(
        list
          .map((item) => String(item.shortName ?? item.short_name ?? '').trim().toLowerCase())
          .filter(Boolean),
      )
      setExistingNames(nameSet)
      setExistingShortNames(shortSet)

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
  }, [sessionBuId, sessionGroupId])

  const rowErrors = useMemo(() => {
    const firstSeenIndexByName = new Map()
    const firstSeenIndexByShort = new Map()
    const errs = {}

    rows.forEach((row, index) => {
      const rowErr = {}
      const trimmedName = String(row.DESIGNATION_NAME || '').trim()
      const normalizedName = trimmedName.toLowerCase()

      if (!trimmedName) {
        if (showRequiredErrors) {
          rowErr.DESIGNATION_NAME = 'Designation Name is required'
        }
      } else if (trimmedName.length < 2) {
        rowErr.DESIGNATION_NAME = 'Designation Name must be at least 2 characters'
      } else if (trimmedName.length > 150) {
        rowErr.DESIGNATION_NAME = 'Designation Name cannot exceed 150 characters'
      } else if (existingNames.has(normalizedName)) {
        rowErr.DESIGNATION_NAME = `"${trimmedName}" already exists in Designation.`
      } else if (firstSeenIndexByName.has(normalizedName)) {
        const firstIdx = firstSeenIndexByName.get(normalizedName)
        rowErr.DESIGNATION_NAME = `Duplicate entry: "${trimmedName}" is already entered in Row #${firstIdx + 1}.`
      } else {
        firstSeenIndexByName.set(normalizedName, index)
      }

      const trimmedShort = String(row.SHORT_NAME || '').trim()
      const normalizedShort = trimmedShort.toLowerCase()
      if (trimmedShort) {
        if (trimmedShort.length < 2) {
          rowErr.SHORT_NAME = 'Short Name must be at least 2 characters'
        } else if (trimmedShort.length > 100) {
          rowErr.SHORT_NAME = 'Short Name cannot exceed 100 characters'
        } else if (existingShortNames.has(normalizedShort)) {
          rowErr.SHORT_NAME = `"${trimmedShort}" already exists in Designation.`
        } else if (firstSeenIndexByShort.has(normalizedShort)) {
          const firstIdx = firstSeenIndexByShort.get(normalizedShort)
          rowErr.SHORT_NAME = `Duplicate entry: "${trimmedShort}" is already entered in Row #${firstIdx + 1}.`
        } else {
          firstSeenIndexByShort.set(normalizedShort, index)
        }
      }

      if (row.SORT_ORDER !== '' && row.SORT_ORDER != null) {
        const num = Number(row.SORT_ORDER)
        if (Number.isNaN(num) || num < 0) {
          rowErr.SORT_ORDER = 'Must be a valid positive number'
        }
      }

      if (Object.keys(rowErr).length > 0) {
        errs[row._key] = rowErr
      }
    })

    return errs
  }, [rows, existingNames, existingShortNames, showRequiredErrors])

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

    const hasEmptyName = rows.some((r) => !String(r.DESIGNATION_NAME || '').trim())
    if (hasEmptyName || hasAnyError) {
      showError('Please fix the highlighted errors before saving.')
      return
    }

    const effectiveBgId = sessionGroupId || '1'
    const effectiveBuId = sessionBuId || '1'

    const payloads = rows.map((row, idx) =>
      mapDesignationToApi({
        BG_ID: effectiveBgId,
        BU_ID: effectiveBuId,
        DESIGNATION_NAME: row.DESIGNATION_NAME,
        SHORT_NAME: row.SHORT_NAME,
        SORT_ORDER: row.SORT_ORDER !== '' ? row.SORT_ORDER : String(baseSortOrder + idx),
        STATUS: row.STATUS ?? '1',
      }),
    )

    setSubmitting(true)
    try {
      try {
        await designationsApi.createBulk(payloads)
      } catch (bulkErr) {
        const status = bulkErr?.response?.status
        if (status === 404 || status === 405) {
          for (const payload of payloads) {
            await designationsApi.create(payload)
          }
        } else {
          throw bulkErr
        }
      }
      showSuccess(`${payloads.length} designation${payloads.length > 1 ? 's' : ''} created successfully.`)
      navigate(listPath)
    } catch (err) {
      showError(getApiErrorMessage(err, 'Unable to save bulk designations.'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <FormPage
      title={'Bulk Entry - Designation'}
      subtitle={'Add multiple designations in order with drag-to-reorder and instant duplicate check'}
      backTo={listPath}
      backLabel={'Back to List'}
      hideCreate={true}
      hideActions={true}
    >
      <div className={'space-y-4 max-w-6xl'}>
        <div className={'bg-white rounded-lg border border-gray-200 shadow-sm p-5 space-y-4'}>
          {/* Header Bar */}
          <div className={'flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-gray-100'}>
            <div className={'flex items-center gap-2'}>
              <div className={'w-1.5 h-4 bg-[#038b8d] rounded-full'} />
              <h3 className={'text-sm font-semibold text-gray-800 tracking-tight'}>
                Designations ({rows.length})
              </h3>
              <span className={'text-[11px] text-gray-400'}>
                Drag rows using ≡ to reorder before saving
              </span>
            </div>
          </div>

          {/* Bulk Entry Table */}
          <div className={'overflow-x-auto'}>
            <table className={'w-full text-left border-collapse text-xs'}>
              <thead>
                <tr className={'bg-gray-100/80 border-b border-gray-200 text-gray-700 font-semibold select-none'}>
                  <th className={'py-2.5 px-2 w-10 text-center'} title={'Drag to reorder'}>
                    ≡
                  </th>
                  <th className={'py-2.5 px-3 w-14 text-center'}>SL</th>
                  <th className={'py-2.5 px-3 min-w-[240px]'}>
                    Designation Name<span className={'text-rose-500 ml-0.5'}>*</span>
                  </th>
                  <th className={'py-2.5 px-3 min-w-[160px]'}>Short Name</th>
                  <th className={'py-2.5 px-3 w-32 text-center'}>Sort Order</th>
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
                      {/* Drag Handle */}
                      <td
                        className={'py-2 px-2 text-center text-gray-400 hover:text-teal-700 cursor-grab active:cursor-grabbing select-none text-base'}
                        title={'Drag to reorder'}
                      >
                        ≡
                      </td>

                      {/* SL No */}
                      <td className={'py-2 px-3 text-center font-mono font-semibold text-gray-600'}>
                        {index + 1}
                      </td>

                      {/* Designation Name */}
                      <td className={'py-2 px-3 align-top'}>
                        <input
                          ref={index === rows.length - 1 ? lastAddedInputRef : null}
                          type={'text'}
                          maxLength={150}
                          value={row.DESIGNATION_NAME}
                          onChange={(e) =>
                            handleRowChange(index, 'DESIGNATION_NAME', e.target.value)
                          }
                          placeholder={'Enter designation name (e.g. Software Engineer, Manager)'}
                          className={inputClass(Boolean(err.DESIGNATION_NAME))}
                        />
                        {err.DESIGNATION_NAME && (
                          <p className={'text-[11px] text-rose-600 mt-1 font-medium'}>
                            {err.DESIGNATION_NAME}
                          </p>
                        )}
                      </td>

                      {/* Short Name */}
                      <td className={'py-2 px-3 align-top'}>
                        <input
                          type={'text'}
                          maxLength={100}
                          value={row.SHORT_NAME}
                          onChange={(e) => handleRowChange(index, 'SHORT_NAME', e.target.value)}
                          placeholder={'Enter short name (optional)'}
                          className={inputClass(Boolean(err.SHORT_NAME))}
                        />
                        {err.SHORT_NAME && (
                          <p className={'text-[11px] text-rose-600 mt-1 font-medium'}>
                            {err.SHORT_NAME}
                          </p>
                        )}
                      </td>

                      {/* Sort Order */}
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

                      {/* Is Active? */}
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

                      {/* Remove Action */}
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

          {/* Footer Action Buttons */}
          <div className={'flex items-center justify-between gap-2 pt-3 border-t border-gray-100'}>
            <button
              type={'button'}
              onClick={handleAddRow}
              disabled={submitting}
              className={
                'inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded bg-[#038b8d] hover:bg-[#027577] text-white shadow-xs transition-colors cursor-pointer disabled:opacity-50'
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
                  'inline-flex items-center px-4 py-1.5 text-xs font-semibold rounded bg-[#038b8d] hover:bg-[#027577] text-white shadow-xs focus:outline-none transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed'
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

export default DesignationBulkCreate
