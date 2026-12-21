/**
 * @file Employment Type Bulk Entry page (mirrors DepartmentBulkCreate).
 * Supports adding multiple employment types, instant duplicate validation per (bu_id, category),
 * drag-to-reorder rows, and ordered insertion scoped by login user's bg_id and bu_id.
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getApiErrorMessage } from '../../../../api/errors'
import useAuth from '../../../../auth/useAuth'
import FormPage from '../../../../components/shared/FormPage'
import { showError, showSuccess } from '../../../../components/shared/actionAlerts'
import { getNextSortOrder } from '../../../../utils/sortOrder'
import { employmentTypesApi } from '../api/employmentTypeApi'
import { mapEmploymentTypeToApi } from '../data/employmentTypeApiMapper'
import { EMPLOYMENT_TYPE_CATEGORY_OPTIONS } from '../validation/employmentTypeValidation'

const listPath = '/hris/employee-settings/employment-type'

let rowKeyCounter = 1
function createRow(sortOrder = 1) {
  rowKeyCounter += 1
  return {
    _key: `bulk-emp-type-${Date.now()}-${rowKeyCounter}`,
    CATEGORY: '',
    CATEGORY_CODE: '',
    TYPE_NAME: '',
    TYPE_NAME_CODE: '',
    SHORT_NAME: '',
    IS_DATE_FIELD_REQUIRED: '0',
    DATE_FIELD_LABEL: '',
    SORT_ORDER: String(sortOrder),
    STATUS: '1',
  }
}

function inputClass(hasError, readOnly = false) {
  return [
    'w-full h-8 px-2.5 py-1 border rounded text-xs text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-1 transition-colors',
    readOnly ? 'bg-gray-100 text-gray-400 cursor-not-allowed border-gray-200' : '',
    !readOnly && hasError
      ? 'border-rose-500 bg-rose-50/30 focus:ring-rose-500 focus:border-rose-500'
      : !readOnly
        ? 'border-gray-300 bg-white focus:ring-teal-500 focus:border-teal-500'
        : '',
  ]
    .filter(Boolean)
    .join(' ')
}

function EmploymentTypeBulkCreate() {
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
    const effectiveBgId = sessionGroupId || '1'

    Promise.all([
      employmentTypesApi.getNextCode(effectiveBuId).catch(() => null),
      employmentTypesApi.list({ bgId: effectiveBgId, buId: effectiveBuId }).catch(() => []),
    ]).then(([nextRes, records]) => {
      if (!active) return

      const list = Array.isArray(records) ? records : records?.content || records?.data || []
      const nameSet = new Set(
        list
          .map((item) => {
            const cat = String(item.category ?? '').trim().toUpperCase()
            const tName = String(item.typeName ?? item.type_name ?? '').trim().toLowerCase()
            return cat && tName ? `${cat}:${tName}` : ''
          })
          .filter(Boolean),
      )
      const shortSet = new Set(
        list
          .map((item) => {
            const cat = String(item.category ?? '').trim().toUpperCase()
            const sName = String(item.shortName ?? item.short_name ?? '').trim().toLowerCase()
            return cat && sName ? `${cat}:${sName}` : ''
          })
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
      const category = String(row.CATEGORY || '').trim().toUpperCase()
      const allowedBulkCategories = [
        'ET',
        'WS',
        'PS',
        'ES',
        'EMPLOYEE TYPE',
        'PROBATION STATUS',
        'WORK SCHEDULE',
        'EMPLOYMENT STATUS',
      ]
      if (!category) {
        if (showRequiredErrors) {
          rowErr.CATEGORY = 'Category is required'
        }
      } else if (!allowedBulkCategories.includes(category)) {
        rowErr.CATEGORY = 'Invalid category'
      }

      const trimmedCategoryCode = String(row.CATEGORY_CODE || '').trim()
      if (trimmedCategoryCode && trimmedCategoryCode.length > 50) {
        rowErr.CATEGORY_CODE = 'Category Code cannot exceed 50 characters'
      }

      const trimmedName = String(row.TYPE_NAME || '').trim()
      const normalizedName = trimmedName.toLowerCase()
      const nameScopeKey = `${category}:${normalizedName}`

      if (!trimmedName) {
        if (showRequiredErrors) {
          rowErr.TYPE_NAME = 'Type Name is required'
        }
      } else if (trimmedName.length < 2) {
        rowErr.TYPE_NAME = 'Type Name must be at least 2 characters'
      } else if (trimmedName.length > 150) {
        rowErr.TYPE_NAME = 'Type Name cannot exceed 150 characters'
      } else if (category && existingNames.has(nameScopeKey)) {
        rowErr.TYPE_NAME = `"${trimmedName}" already exists in category ${category}.`
      } else if (category && firstSeenIndexByName.has(nameScopeKey)) {
        const firstIdx = firstSeenIndexByName.get(nameScopeKey)
        rowErr.TYPE_NAME = `Duplicate entry: "${trimmedName}" is already entered in Row #${firstIdx + 1}.`
      } else if (category) {
        firstSeenIndexByName.set(nameScopeKey, index)
      }

      const trimmedTypeNameCode = String(row.TYPE_NAME_CODE || '').trim()
      if (trimmedTypeNameCode && trimmedTypeNameCode.length > 50) {
        rowErr.TYPE_NAME_CODE = 'Type Name Code cannot exceed 50 characters'
      }

      const trimmedShort = String(row.SHORT_NAME || '').trim()
      const normalizedShort = trimmedShort.toLowerCase()
      const shortScopeKey = `${category}:${normalizedShort}`
      if (trimmedShort) {
        if (trimmedShort.length < 2) {
          rowErr.SHORT_NAME = 'Short Name must be at least 2 characters'
        } else if (trimmedShort.length > 100) {
          rowErr.SHORT_NAME = 'Short Name cannot exceed 100 characters'
        } else if (category && existingShortNames.has(shortScopeKey)) {
          rowErr.SHORT_NAME = `"${trimmedShort}" already exists in category ${category}.`
        } else if (category && firstSeenIndexByShort.has(shortScopeKey)) {
          const firstIdx = firstSeenIndexByShort.get(shortScopeKey)
          rowErr.SHORT_NAME = `Duplicate entry: "${trimmedShort}" is already entered in Row #${firstIdx + 1}.`
        } else if (category) {
          firstSeenIndexByShort.set(shortScopeKey, index)
        }
      }

      const isDateRequired = String(row.IS_DATE_FIELD_REQUIRED) === '1'
      const trimmedDateLabel = String(row.DATE_FIELD_LABEL || '').trim()
      if (isDateRequired) {
        if (!trimmedDateLabel) {
          if (showRequiredErrors) {
            rowErr.DATE_FIELD_LABEL = 'Date Field Label is required'
          }
        } else if (trimmedDateLabel.length < 2) {
          rowErr.DATE_FIELD_LABEL = 'Must be at least 2 characters'
        } else if (trimmedDateLabel.length > 100) {
          rowErr.DATE_FIELD_LABEL = 'Cannot exceed 100 characters'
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
      prev.map((row, idx) => {
        if (idx !== index) return row
        const updated = { ...row, [field]: value }
        if (field === 'IS_DATE_FIELD_REQUIRED' && value === '0') {
          updated.DATE_FIELD_LABEL = ''
        }
        return updated
      }),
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

    const hasMissingRequired = rows.some(
      (r) =>
        !String(r.CATEGORY || '').trim() ||
        !String(r.TYPE_NAME || '').trim() ||
        (String(r.IS_DATE_FIELD_REQUIRED) === '1' && !String(r.DATE_FIELD_LABEL || '').trim()),
    )
    if (hasMissingRequired || hasAnyError) {
      showError('Please fix the highlighted errors before saving.')
      return
    }

    const effectiveBgId = sessionGroupId || '1'
    const effectiveBuId = sessionBuId || '1'

    const payloads = rows.map((row, idx) =>
      mapEmploymentTypeToApi({
        BG_ID: effectiveBgId,
        BU_ID: effectiveBuId,
        CATEGORY: row.CATEGORY,
        CATEGORY_CODE: row.CATEGORY_CODE,
        TYPE_NAME: row.TYPE_NAME,
        TYPE_NAME_CODE: row.TYPE_NAME_CODE,
        SHORT_NAME: row.SHORT_NAME,
        IS_DATE_FIELD_REQUIRED: row.IS_DATE_FIELD_REQUIRED,
        DATE_FIELD_LABEL: row.DATE_FIELD_LABEL,
        SORT_ORDER: row.SORT_ORDER !== '' ? row.SORT_ORDER : String(baseSortOrder + idx),
        STATUS: row.STATUS ?? '1',
      }),
    )

    setSubmitting(true)
    try {
      try {
        await employmentTypesApi.createBulk(payloads)
      } catch (bulkErr) {
        const status = bulkErr?.response?.status
        if (status === 404 || status === 405) {
          for (const payload of payloads) {
            await employmentTypesApi.create(payload)
          }
        } else {
          throw bulkErr
        }
      }
      showSuccess(
        `${payloads.length} employment type${payloads.length > 1 ? 's' : ''} created successfully.`,
      )
      navigate(listPath)
    } catch (err) {
      showError(getApiErrorMessage(err, 'Unable to save bulk employment types.'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <FormPage
      title={'Bulk Entry - Employment Type'}
      subtitle={'Add multiple employment types in order with drag-to-reorder and instant duplicate check'}
      backTo={listPath}
      backLabel={'Back to List'}
      hideCreate={true}
      hideActions={true}
    >
      <div className={'space-y-4 max-w-7xl'}>
        <div className={'bg-white rounded-lg border border-gray-200 shadow-sm p-5 space-y-4'}>
          {/* Header Bar */}
          <div className={'flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-gray-100'}>
            <div className={'flex items-center gap-2'}>
              <div className={'w-1.5 h-4 bg-[#1565c0] rounded-full'} />
              <h3 className={'text-sm font-semibold text-gray-800 tracking-tight'}>
                Employment Types ({rows.length})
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
                  <th className={'py-2.5 px-2 w-12 text-center'}>SL</th>
                  <th className={'py-2.5 px-2 min-w-[180px]'}>
                    Category<span className={'text-rose-500 ml-0.5'}>*</span>
                  </th>
                  <th className={'py-2.5 px-2 min-w-[130px]'}>Category Code</th>
                  <th className={'py-2.5 px-2 min-w-[200px]'}>
                    Type Name<span className={'text-rose-500 ml-0.5'}>*</span>
                  </th>
                  <th className={'py-2.5 px-2 min-w-[140px]'}>Type Name Code</th>
                  <th className={'py-2.5 px-2 min-w-[140px]'}>Short Name</th>
                  <th className={'py-2.5 px-2 w-28 text-center'}>Date Required?</th>
                  <th className={'py-2.5 px-2 min-w-[170px]'}>Date Field Label</th>
                  <th className={'py-2.5 px-2 w-24 text-center'}>Sort Order</th>
                  <th className={'py-2.5 px-2 w-32 text-center'}>Is Active?</th>
                  <th className={'py-2.5 px-2 w-16 text-center'}>Action</th>
                </tr>
              </thead>
              <tbody className={'divide-y divide-gray-100'}>
                {rows.map((row, index) => {
                  const err = rowErrors[row._key] || {}
                  const isDragging = draggedIndex === index
                  const isDragTarget = dragOverIndex === index && draggedIndex !== index
                  const isDateRequired = String(row.IS_DATE_FIELD_REQUIRED) === '1'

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
                      <td className={'py-2 px-2 text-center font-mono font-semibold text-gray-600'}>
                        {index + 1}
                      </td>

                      {/* Category */}
                      <td className={'py-2 px-2 align-top'}>
                        <select
                          ref={index === rows.length - 1 ? lastAddedInputRef : null}
                          value={row.CATEGORY}
                          onChange={(e) => handleRowChange(index, 'CATEGORY', e.target.value)}
                          className={inputClass(Boolean(err.CATEGORY))}
                        >
                          <option value={''}>--Select Category--</option>
                          {EMPLOYMENT_TYPE_CATEGORY_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                        {err.CATEGORY && (
                          <p className={'text-[11px] text-rose-600 mt-1 font-medium'}>
                            {err.CATEGORY}
                          </p>
                        )}
                      </td>

                      {/* Category Code */}
                      <td className={'py-2 px-2 align-top'}>
                        <input
                          type={'text'}
                          maxLength={50}
                          value={row.CATEGORY_CODE}
                          onChange={(e) => handleRowChange(index, 'CATEGORY_CODE', e.target.value)}
                          placeholder={'Optional'}
                          className={inputClass(Boolean(err.CATEGORY_CODE))}
                        />
                        {err.CATEGORY_CODE && (
                          <p className={'text-[11px] text-rose-600 mt-1 font-medium'}>
                            {err.CATEGORY_CODE}
                          </p>
                        )}
                      </td>

                      {/* Type Name */}
                      <td className={'py-2 px-2 align-top'}>
                        <input
                          type={'text'}
                          maxLength={150}
                          value={row.TYPE_NAME}
                          onChange={(e) => handleRowChange(index, 'TYPE_NAME', e.target.value)}
                          placeholder={'Enter type name'}
                          className={inputClass(Boolean(err.TYPE_NAME))}
                        />
                        {err.TYPE_NAME && (
                          <p className={'text-[11px] text-rose-600 mt-1 font-medium'}>
                            {err.TYPE_NAME}
                          </p>
                        )}
                      </td>

                      {/* Type Name Code */}
                      <td className={'py-2 px-2 align-top'}>
                        <input
                          type={'text'}
                          maxLength={50}
                          value={row.TYPE_NAME_CODE}
                          onChange={(e) => handleRowChange(index, 'TYPE_NAME_CODE', e.target.value)}
                          placeholder={'Optional'}
                          className={inputClass(Boolean(err.TYPE_NAME_CODE))}
                        />
                        {err.TYPE_NAME_CODE && (
                          <p className={'text-[11px] text-rose-600 mt-1 font-medium'}>
                            {err.TYPE_NAME_CODE}
                          </p>
                        )}
                      </td>

                      {/* Short Name */}
                      <td className={'py-2 px-2 align-top'}>
                        <input
                          type={'text'}
                          maxLength={100}
                          value={row.SHORT_NAME}
                          onChange={(e) => handleRowChange(index, 'SHORT_NAME', e.target.value)}
                          placeholder={'Optional'}
                          className={inputClass(Boolean(err.SHORT_NAME))}
                        />
                        {err.SHORT_NAME && (
                          <p className={'text-[11px] text-rose-600 mt-1 font-medium'}>
                            {err.SHORT_NAME}
                          </p>
                        )}
                      </td>

                      {/* Is Date Field Required? */}
                      <td className={'py-2 px-2 align-top'}>
                        <div className={'flex items-center justify-center h-8'}>
                          <label className={'erp-switch-field cursor-pointer !h-8 !w-auto !text-xs gap-1.5 flex items-center'}>
                            <input
                              className={'erp-switch-control'}
                              type={'checkbox'}
                              role={'switch'}
                              checked={isDateRequired}
                              onChange={(e) =>
                                handleRowChange(
                                  index,
                                  'IS_DATE_FIELD_REQUIRED',
                                  e.target.checked ? '1' : '0',
                                )
                              }
                            />
                            <span className={'text-xs font-medium text-gray-700 select-none'}>
                              {isDateRequired ? 'Yes' : 'No'}
                            </span>
                          </label>
                        </div>
                      </td>

                      {/* Date Field Label */}
                      <td className={'py-2 px-2 align-top'}>
                        <input
                          type={'text'}
                          maxLength={100}
                          value={isDateRequired ? row.DATE_FIELD_LABEL : ''}
                          readOnly={!isDateRequired}
                          onChange={(e) => handleRowChange(index, 'DATE_FIELD_LABEL', e.target.value)}
                          placeholder={isDateRequired ? 'Enter date label *' : 'Not required'}
                          className={inputClass(Boolean(err.DATE_FIELD_LABEL), !isDateRequired)}
                        />
                        {err.DATE_FIELD_LABEL && (
                          <p className={'text-[11px] text-rose-600 mt-1 font-medium'}>
                            {err.DATE_FIELD_LABEL}
                          </p>
                        )}
                      </td>

                      {/* Sort Order */}
                      <td className={'py-2 px-2 align-top'}>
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
                      <td className={'py-2 px-2 align-top'}>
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

                      {/* Remove Action */}
                      <td className={'py-2 px-2 align-top text-center'}>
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

export default EmploymentTypeBulkCreate
