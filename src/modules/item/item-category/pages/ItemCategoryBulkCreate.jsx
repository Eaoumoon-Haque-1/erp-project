/**
 * @file Item Category Bulk Entry page.
 * Supports adding multiple categories, instant duplicate validation (against DB and in-form rows),
 * drag-to-reorder rows, and ordered insertion.
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getApiErrorMessage } from '../../../../api/errors'
import useAuth from '../../../../auth/useAuth'
import useMenuPermissions from '../../../../auth/useMenuPermissions'
import FormPage from '../../../../components/shared/FormPage'
import { showError, showSuccess } from '../../../../components/shared/actionAlerts'
import { itemCategoryApi } from '../api/itemCategoryApi'
import { mapItemCategoryToApi } from '../data/itemCategoryApiMapper'

const listPath = '/item/item-category'

let rowKeyCounter = 1
function createRow() {
  rowKeyCounter += 1
  return {
    _key: `bulk-cat-${Date.now()}-${rowKeyCounter}`,
    CATEGORY_NAME: '',
    CATEGORY_CODE: '',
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

function ItemCategoryBulkCreate() {
  const navigate = useNavigate()
  const { session } = useAuth()
  const { canList } = useMenuPermissions(listPath)
  const sessionGroupId = String(session?.bgId ?? session?.businessGroupId ?? '').trim()
  const sessionBuId = String(session?.buId ?? session?.businessUnitId ?? '').trim()

  const [existingNames, setExistingNames] = useState(() => new Set())
  const [existingCodes, setExistingCodes] = useState(() => new Set())
  const [rows, setRows] = useState(() => [createRow()])
  const [showRequiredErrors, setShowRequiredErrors] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [draggedIndex, setDraggedIndex] = useState(null)
  const [dragOverIndex, setDragOverIndex] = useState(null)
  const lastAddedInputRef = useRef(null)

  // Fetch existing categories for instant duplicate detection
  useEffect(() => {
    let active = true
    const effectiveBuId = sessionBuId || '1'
    const params = { buId: effectiveBuId }
    if (sessionGroupId) params.bgId = sessionGroupId

    itemCategoryApi
      .list(params)
      .then((records) => {
        if (!active) return
        const list = Array.isArray(records) ? records : records?.content || records?.data || []
        const nameSet = new Set(
          list
            .map((item) => String(item.categoryName ?? item.category_name ?? '').trim().toLowerCase())
            .filter(Boolean),
        )
        const codeSet = new Set(
          list
            .map((item) => String(item.categoryCode ?? item.category_code ?? '').trim().toLowerCase())
            .filter(Boolean),
        )
        setExistingNames(nameSet)
        setExistingCodes(codeSet)
      })
      .catch(() => {})

    return () => {
      active = false
    }
  }, [sessionBuId, sessionGroupId])

  // Instant validation computed live on every change / reorder / add / remove
  const rowErrors = useMemo(() => {
    const firstSeenName = new Map()
    const firstSeenCode = new Map()
    const errs = {}

    rows.forEach((row, index) => {
      const rowErr = {}
      const trimmedName = String(row.CATEGORY_NAME || '').trim()
      const normalizedName = trimmedName.toLowerCase()

      if (!trimmedName) {
        if (showRequiredErrors) {
          rowErr.CATEGORY_NAME = 'Category Name is required'
        }
      } else if (trimmedName.length > 150) {
        rowErr.CATEGORY_NAME = 'Category Name cannot exceed 150 characters'
      } else if (existingNames.has(normalizedName)) {
        rowErr.CATEGORY_NAME = `"${trimmedName}" already exists in Item Category.`
      } else if (firstSeenName.has(normalizedName)) {
        const firstIdx = firstSeenName.get(normalizedName)
        rowErr.CATEGORY_NAME = `Duplicate entry: "${trimmedName}" is already entered in Row #${firstIdx + 1}.`
      } else {
        firstSeenName.set(normalizedName, index)
      }

      const trimmedCode = String(row.CATEGORY_CODE || '').trim()
      const normalizedCode = trimmedCode.toLowerCase()
      if (trimmedCode) {
        if (trimmedCode.length > 50) {
          rowErr.CATEGORY_CODE = 'Category Code cannot exceed 50 characters'
        } else if (existingCodes.has(normalizedCode)) {
          rowErr.CATEGORY_CODE = `"${trimmedCode}" already exists in Item Category.`
        } else if (firstSeenCode.has(normalizedCode)) {
          const firstIdx = firstSeenCode.get(normalizedCode)
          rowErr.CATEGORY_CODE = `Duplicate code: "${trimmedCode}" is already entered in Row #${firstIdx + 1}.`
        } else {
          firstSeenCode.set(normalizedCode, index)
        }
      }

      if (Object.keys(rowErr).length > 0) {
        errs[row._key] = rowErr
      }
    })

    return errs
  }, [rows, existingNames, existingCodes, showRequiredErrors])

  const hasAnyError = Object.keys(rowErrors).length > 0

  const handleRowChange = (index, field, value) => {
    setRows((prev) =>
      prev.map((row, idx) => (idx === index ? { ...row, [field]: value } : row)),
    )
  }

  const handleAddRow = () => {
    setRows((prev) => [...prev, createRow()])
    setTimeout(() => {
      lastAddedInputRef.current?.focus()
    }, 30)
  }

  const handleRemoveRow = (index) => {
    setRows((prev) => {
      if (prev.length <= 1) return prev
      return prev.filter((_, idx) => idx !== index)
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
      return updated
    })
    setDraggedIndex(null)
    setDragOverIndex(null)
  }

  const handleReset = () => {
    setRows([createRow()])
    setShowRequiredErrors(false)
    setDraggedIndex(null)
    setDragOverIndex(null)
  }

  const handleSubmit = async (e) => {
    e?.preventDefault?.()
    setShowRequiredErrors(true)

    const hasEmptyName = rows.some((r) => !String(r.CATEGORY_NAME || '').trim())
    if (hasEmptyName || hasAnyError) {
      showError('Please fix the highlighted errors before saving.')
      return
    }

    const effectiveBgId = sessionGroupId || '1'
    const effectiveBuId = sessionBuId || '1'

    const payloads = rows.map((row) =>
      mapItemCategoryToApi({
        BG_ID: effectiveBgId,
        BU_ID: effectiveBuId,
        CATEGORY_NAME: row.CATEGORY_NAME,
        CATEGORY_CODE: row.CATEGORY_CODE,
        STATUS: row.STATUS ?? '1',
      }),
    )

    setSubmitting(true)
    try {
      try {
        await itemCategoryApi.createBulk(payloads)
      } catch (bulkErr) {
        const status = bulkErr?.response?.status
        if (status === 404 || status === 405) {
          for (const payload of payloads) {
            await itemCategoryApi.create(payload)
          }
        } else {
          throw bulkErr
        }
      }
      showSuccess(`${payloads.length} item categor${payloads.length > 1 ? 'ies' : 'y'} created successfully.`)
      if (canList) {
        navigate(listPath)
      } else {
        setExistingNames((prev) => {
          const next = new Set(prev)
          payloads.forEach((p) => {
            if (p.categoryName) next.add(String(p.categoryName).trim().toLowerCase())
          })
          return next
        })
        setExistingCodes((prev) => {
          const next = new Set(prev)
          payloads.forEach((p) => {
            if (p.categoryCode) next.add(String(p.categoryCode).trim().toLowerCase())
          })
          return next
        })
        setRows([createRow()])
        setShowRequiredErrors(false)
      }
    } catch (err) {
      showError(getApiErrorMessage(err, 'Unable to save bulk item categories.'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <FormPage
      title={'Bulk Entry - Item Category'}
      subtitle={'Add multiple item categories in order with drag-to-reorder and instant duplicate check'}
      backTo={canList ? listPath : undefined}
      backLabel={'Back to List'}
      hideCreate={true}
      hideActions={true}
    >
      <div className={'space-y-4 max-w-5xl'}>
        <div className={'bg-white rounded-lg border border-gray-200 shadow-sm p-5 space-y-4'}>
          {/* Header Bar */}
          <div className={'flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-gray-100'}>
            <div className={'flex items-center gap-2'}>
              <div className={'w-1.5 h-4 bg-[#1565c0] rounded-full'} />
              <h3 className={'text-sm font-semibold text-gray-800 tracking-tight'}>
                Item Categories ({rows.length})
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
                  <th className={'py-2.5 px-3 min-w-[220px]'}>
                    Category Name<span className={'text-rose-500 ml-0.5'}>*</span>
                  </th>
                  <th className={'py-2.5 px-3 min-w-[160px]'}>Category Code</th>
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

                      {/* Category Name */}
                      <td className={'py-2 px-3 align-top'}>
                        <input
                          ref={index === rows.length - 1 ? lastAddedInputRef : null}
                          type={'text'}
                          value={row.CATEGORY_NAME}
                          onChange={(e) => handleRowChange(index, 'CATEGORY_NAME', e.target.value)}
                          placeholder={'Enter category name (e.g. Furniture, IT Equipment)'}
                          className={inputClass(Boolean(err.CATEGORY_NAME))}
                        />
                        {err.CATEGORY_NAME && (
                          <p className={'text-[11px] text-rose-600 mt-1 font-medium'}>
                            {err.CATEGORY_NAME}
                          </p>
                        )}
                      </td>

                      {/* Category Code */}
                      <td className={'py-2 px-3 align-top'}>
                        <input
                          type={'text'}
                          value={row.CATEGORY_CODE}
                          onChange={(e) => handleRowChange(index, 'CATEGORY_CODE', e.target.value)}
                          placeholder={'Auto-generated if blank'}
                          className={inputClass(Boolean(err.CATEGORY_CODE))}
                        />
                        {err.CATEGORY_CODE && (
                          <p className={'text-[11px] text-rose-600 mt-1 font-medium'}>
                            {err.CATEGORY_CODE}
                          </p>
                        )}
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

export default ItemCategoryBulkCreate
