/**
 * @file Popup modal for Menu Permission entry/editing in Create Menu Bulk Entry.
 * Mirrors the Menu Permission block from CreateMenuForm (Create/Edit/View).
 */
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { confirmAction, showError } from '../../../../components/shared/actionAlerts'
import { createInitialMenuPermissionRow } from '../validation/createMenuValidation'

function tableInputClass(error, extraClasses = '') {
  return [
    'w-full h-7 px-2 py-0.5 border rounded text-xs text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-teal-500 focus:border-teal-500 transition-colors bg-white',
    error ? 'border-rose-500 bg-rose-50/20' : 'border-gray-300',
    extraClasses,
  ]
    .filter(Boolean)
    .join(' ')
}

function cloneRows(rows = []) {
  return rows.map((row, idx) => ({
    _ROW_ID: row._ROW_ID || `perm_row_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 7)}`,
    ID: row.ID != null ? String(row.ID) : '',
    PERMISSION_NAME: row.PERMISSION_NAME ?? '',
    PERMISSION_KEYWORD: row.PERMISSION_KEYWORD ?? '',
    SORT_ORDER: row.SORT_ORDER != null ? String(row.SORT_ORDER) : String(idx + 1),
    STATUS: row.STATUS != null ? String(row.STATUS) : '1',
    IN_USE: Boolean(row.IN_USE),
  }))
}

function validatePermissionDrafts(rows, isParentMenu = false) {
  const subRows = {}
  const seenNames = new Map()
  const duplicateNameRowIds = new Set()

  rows.forEach((row) => {
    const cleanName = String(row.PERMISSION_NAME ?? '').trim().toLowerCase()
    if (cleanName) {
      if (seenNames.has(cleanName)) {
        duplicateNameRowIds.add(row._ROW_ID)
        duplicateNameRowIds.add(seenNames.get(cleanName))
      } else {
        seenNames.set(cleanName, row._ROW_ID)
      }
    }
  })

  const normalizedRows = rows.map((row, idx) => {
    const rowErr = {}
    const pName = String(row.PERMISSION_NAME ?? '').trim()
    const pKeyword = String(row.PERMISSION_KEYWORD ?? '').trim()
    const pStatus = String(row.STATUS) === '0' ? '0' : '1'

    if (!pName) {
      rowErr.PERMISSION_NAME = 'Permission Name is required.'
    } else if (pName.length < 2) {
      rowErr.PERMISSION_NAME = 'Permission Name must be at least 2 characters.'
    } else if (pName.length > 100) {
      rowErr.PERMISSION_NAME = 'Permission Name must not exceed 100 characters.'
    } else if (duplicateNameRowIds.has(row._ROW_ID)) {
      rowErr.PERMISSION_NAME = 'Permission Name must be unique in this menu.'
    }

    if (!pKeyword) {
      rowErr.PERMISSION_KEYWORD = 'Permission Keyword is required.'
    } else if (pKeyword.length > 100) {
      rowErr.PERMISSION_KEYWORD = 'Permission Keyword must not exceed 100 characters.'
    }

    if (Object.keys(rowErr).length > 0) {
      subRows[row._ROW_ID] = rowErr
    }

    return {
      ...row,
      PERMISSION_NAME: pName,
      PERMISSION_KEYWORD: pKeyword,
      SORT_ORDER: String(idx + 1),
      STATUS: pStatus,
    }
  })

  let listError = ''
  if (!isParentMenu && normalizedRows.length === 0) {
    listError = 'Add at least one Menu Permission row.'
  }

  return {
    normalizedRows,
    subRows,
    listError,
    isValid: !listError && Object.keys(subRows).length === 0,
  }
}

function MenuPermissionModal({
  isOpen,
  moduleName = '',
  menuName = '',
  isParentMenu = false,
  initialRows = [],
  submitting = false,
  onClose = () => {},
  onDraftPreserve = () => {},
  onSave = async () => ({ ok: true }),
}) {
  const [draftRows, setDraftRows] = useState([])
  const [subErrors, setSubErrors] = useState({})
  const [bannerError, setBannerError] = useState('')
  const [draggedIndex, setDraggedIndex] = useState(null)
  const [dragOverIndex, setDragOverIndex] = useState(null)
  const [dragHandleIndex, setDragHandleIndex] = useState(null)
  const lastRowInputRef = useRef(null)

  useEffect(() => {
    if (isOpen) {
      const initial = Array.isArray(initialRows) && initialRows.length > 0
        ? cloneRows(initialRows)
        : [createInitialMenuPermissionRow({}, 1)]
      setDraftRows(initial)
      setSubErrors({})
      setBannerError('')
      setDraggedIndex(null)
      setDragOverIndex(null)
      setDragHandleIndex(null)
      setTimeout(() => {
        lastRowInputRef.current?.focus()
      }, 40)
    }
  }, [isOpen, initialRows])

  if (!isOpen) return null

  const handleRowChange = (rowId, field, value) => {
    setDraftRows((current) =>
      current.map((row) => (row._ROW_ID === rowId ? { ...row, [field]: value } : row)),
    )
    setSubErrors((current) => {
      if (!current[rowId]?.[field]) return current
      const nextRow = { ...current[rowId] }
      delete nextRow[field]
      const copy = { ...current, [rowId]: nextRow }
      if (Object.keys(nextRow).length === 0) delete copy[rowId]
      return copy
    })
    if (bannerError) setBannerError('')
  }

  const handleAddRow = () => {
    setDraftRows((current) => [
      ...current,
      createInitialMenuPermissionRow({}, current.length + 1),
    ])
    setBannerError('')
    setTimeout(() => {
      lastRowInputRef.current?.focus()
    }, 30)
  }

  const handleRemoveRow = async (row) => {
    if (row.ID && row.IN_USE) {
      await showError(
        `Cannot remove Permission '${row.PERMISSION_NAME || row.ID}' because it is used in Menu Assign to Role.`,
      )
      return
    }
    if (row.ID) {
      const confirmed = await confirmAction({
        action: 'delete',
        entityName: 'Menu Permission',
        title: 'Remove menu permission?',
        text: 'This permission will be permanently removed when you click Save.',
      })
      if (!confirmed) return
    }
    setDraftRows((current) =>
      current
        .filter((item) => item._ROW_ID !== row._ROW_ID)
        .map((item, idx) => ({ ...item, SORT_ORDER: String(idx + 1) })),
    )
    setSubErrors((current) => {
      if (!current[row._ROW_ID]) return current
      const copy = { ...current }
      delete copy[row._ROW_ID]
      return copy
    })
  }

  const handleDrop = (targetIndex) => {
    if (draggedIndex === null || draggedIndex === targetIndex) {
      setDraggedIndex(null)
      setDragOverIndex(null)
      return
    }
    setDraftRows((current) => {
      const updated = [...current]
      const [moved] = updated.splice(draggedIndex, 1)
      updated.splice(targetIndex, 0, moved)
      return updated.map((row, idx) => ({
        ...row,
        SORT_ORDER: String(idx + 1),
      }))
    })
    setDraggedIndex(null)
    setDragOverIndex(null)
  }

  const handleSaveClick = async (e) => {
    e?.preventDefault?.()
    e?.stopPropagation?.()
    if (submitting) return

    const validation = validatePermissionDrafts(draftRows, isParentMenu)
    setDraftRows(validation.normalizedRows)
    setSubErrors(validation.subRows)
    setBannerError(validation.listError)

    if (!validation.isValid) {
      return
    }

    const result = await onSave(validation.normalizedRows)
    if (result && result.ok === false) {
      if (result.bannerError) {
        setBannerError(result.bannerError)
      }
      // Keep the entered draft rows on the row when save is blocked by missing parent row fields
      if (result.preserveDraft) {
        onDraftPreserve(validation.normalizedRows)
      }
    }
  }

  const modalContent = (
    <div
      className={'fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-xs'}
      onClick={(e) => e.stopPropagation()}
      role={'dialog'}
      aria-modal={'true'}
      aria-label={'Menu Permission'}
    >
      <div className={'relative w-full max-w-4xl bg-white rounded-lg shadow-2xl border border-gray-200 flex flex-col max-h-[90vh]'}>
        {/* Close Button Top Right */}
        <button
          type={'button'}
          onClick={(e) => {
            e.stopPropagation()
            if (!submitting) onClose()
          }}
          disabled={submitting}
          aria-label={'Close'}
          className={
            'absolute -top-3 -right-3 z-10 w-8 h-8 rounded-full bg-[#0b3072] text-white hover:bg-gray-800 flex items-center justify-center shadow-md transition-transform hover:scale-105 focus:outline-none cursor-pointer disabled:opacity-50'
          }
        >
          <svg className={'w-4 h-4'} fill={'none'} stroke={'currentColor'} viewBox={'0 0 24 24'}>
            <path strokeLinecap={'round'} strokeLinejoin={'round'} strokeWidth={2.5} d={'M6 18L18 6M6 6l12 12'} />
          </svg>
        </button>

        {/* Modal Header */}
        <div className={'px-5 py-3.5 border-b border-gray-200 bg-gray-50/70 rounded-t-lg'}>
          <h3 className={'text-base font-bold text-gray-800'}>Menu Permission</h3>
          <div className={'mt-1 flex flex-wrap items-center gap-3 text-xs text-gray-600'}>
            <span>
              Module Name: <strong className={'text-gray-800'}>{moduleName || '-'}</strong>
            </span>
            <span className={'text-gray-300'}>|</span>
            <span>
              Menu Name: <strong className={'text-gray-800'}>{menuName || '-'}</strong>
            </span>
          </div>
        </div>

        {/* Modal Body: Menu Permission block */}
        <div className={'p-4 overflow-y-auto flex-1'}>
          <div className={'bg-white p-3.5 rounded-lg border border-gray-200 shadow-xs'}>
            <div className={'flex items-center justify-between pb-2 mb-2.5 border-b border-gray-100'}>
              <div className={'flex items-center gap-2'}>
                <div className={'w-1.5 h-4 bg-[#1453b8] rounded-full'} />
                <h4 className={'text-sm font-semibold text-gray-800 tracking-tight'}>
                  Menu Permission
                </h4>
                <span className={'ml-2 px-1.5 py-0.5 text-[11px] font-medium bg-teal-50 text-teal-700 border border-teal-200 rounded'}>
                  {draftRows.length} {draftRows.length === 1 ? 'Permission' : 'Permissions'}
                </span>
              </div>
            </div>

            {bannerError && (
              <div className={'mb-2.5 px-3 py-2 rounded border border-rose-200 bg-rose-50 text-xs text-rose-700 font-medium'}>
                {bannerError}
              </div>
            )}

            <div className={'erp-table-wrap overflow-x-auto rounded border border-gray-200 mt-1'}>
              <table className={'w-full text-xs text-left border-collapse'} data-table={'PERMISSIONS'}>
                <thead className={'bg-[#1453b8] text-white font-semibold'}>
                  <tr>
                    <th className={'w-10 px-2 py-1.5 text-center border-r border-[#1046a0]'} title={'Drag to rearrange'}>
                      ≡
                    </th>
                    <th className={'w-12 px-2 py-1.5 text-center border-r border-[#1046a0]'}>#</th>
                    <th className={'min-w-[200px] px-2.5 py-1.5 border-r border-[#1046a0]'}>
                      Permission name <span className={'text-amber-300 font-bold'}>*</span>
                    </th>
                    <th className={'min-w-[200px] px-2.5 py-1.5 border-r border-[#1046a0]'}>
                      Permission keyword <span className={'text-amber-300 font-bold'}>*</span>
                    </th>
                    <th className={'min-w-[120px] w-32 px-2 py-1.5 text-center border-r border-[#1046a0]'}>
                      Is Active?
                    </th>
                    <th className={'w-28 px-2 py-1.5 text-center'}>Action</th>
                  </tr>
                </thead>
                <tbody className={'divide-y divide-gray-200 bg-white'}>
                  {draftRows.length === 0 ? (
                    <tr>
                      <td colSpan={6} className={'px-3 py-6 text-center text-gray-500 bg-gray-50/50'}>
                        <p className={'text-xs font-medium text-gray-600'}>No Menu Permission added yet.</p>
                        <p className={'text-[11px] text-gray-400 mt-0.5'}>
                          Click &quot;+ Add More&quot; below to add permissions for this menu.
                        </p>
                      </td>
                    </tr>
                  ) : (
                    draftRows.map((row, index) => {
                      const rowErr = subErrors[row._ROW_ID] || {}
                      const isDragging = draggedIndex === index
                      const isDragTarget = dragOverIndex === index && draggedIndex !== index

                      return (
                        <tr
                          key={row._ROW_ID}
                          draggable={!submitting && dragHandleIndex === index}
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
                            setDragHandleIndex(null)
                          }}
                          className={[
                            'transition-colors',
                            index % 2 === 1 ? 'bg-gray-50/40' : 'bg-white',
                            'hover:bg-teal-50/20',
                            isDragging ? 'opacity-45 bg-gray-100' : '',
                            isDragTarget ? 'bg-teal-50/70 border-t-2 border-teal-500' : '',
                          ].join(' ')}
                        >
                          <td
                            className={'px-2 py-1 text-center text-gray-400 hover:text-[#1453b8] cursor-grab active:cursor-grabbing select-none text-base border-r border-gray-100'}
                            title={'Drag to rearrange'}
                            onMouseDown={() => setDragHandleIndex(index)}
                            onMouseUp={() => setDragHandleIndex(null)}
                          >
                            ≡
                          </td>

                          <td className={'px-2 py-1 text-center text-gray-500 font-mono text-xs border-r border-gray-100'}>
                            {index + 1}
                          </td>

                          <td className={'px-1.5 py-1 border-r border-gray-100 align-top'}>
                            <input
                              ref={index === draftRows.length - 1 ? lastRowInputRef : null}
                              id={`MODAL_PERM_NAME-${row._ROW_ID}`}
                              name={'PERMISSION_NAME'}
                              type={'text'}
                              maxLength={100}
                              disabled={submitting}
                              className={tableInputClass(rowErr.PERMISSION_NAME)}
                              value={row.PERMISSION_NAME || ''}
                              placeholder={'e.g. Bank List'}
                              aria-label={`Permission Name ${index + 1}`}
                              aria-invalid={Boolean(rowErr.PERMISSION_NAME)}
                              onChange={(e) => handleRowChange(row._ROW_ID, 'PERMISSION_NAME', e.target.value)}
                            />
                            {rowErr.PERMISSION_NAME && (
                              <p className={'text-xs text-rose-600 mt-1 font-medium'}>{rowErr.PERMISSION_NAME}</p>
                            )}
                          </td>

                          <td className={'px-1.5 py-1 border-r border-gray-100 align-top'}>
                            <input
                              id={`MODAL_PERM_KEYWORD-${row._ROW_ID}`}
                              name={'PERMISSION_KEYWORD'}
                              type={'text'}
                              maxLength={100}
                              disabled={submitting}
                              className={tableInputClass(rowErr.PERMISSION_KEYWORD)}
                              value={row.PERMISSION_KEYWORD || ''}
                              placeholder={'e.g. bank_list'}
                              aria-label={`Permission Keyword ${index + 1}`}
                              aria-invalid={Boolean(rowErr.PERMISSION_KEYWORD)}
                              onChange={(e) => handleRowChange(row._ROW_ID, 'PERMISSION_KEYWORD', e.target.value)}
                            />
                            {rowErr.PERMISSION_KEYWORD && (
                              <p className={'text-xs text-rose-600 mt-1 font-medium'}>{rowErr.PERMISSION_KEYWORD}</p>
                            )}
                          </td>

                          <td className={'px-1.5 py-1 text-center border-r border-gray-100'}>
                            <div className={'flex items-center justify-center'}>
                              <label className={'erp-switch-field justify-center cursor-pointer !h-auto !w-auto !text-xs gap-2'}>
                                <input
                                  id={`MODAL_PERM_STATUS-${row._ROW_ID}`}
                                  name={`MODAL_PERM_STATUS-${row._ROW_ID}`}
                                  className={'erp-switch-control'}
                                  type={'checkbox'}
                                  role={'switch'}
                                  disabled={submitting}
                                  checked={String(row.STATUS ?? '1') === '1'}
                                  aria-label={`Menu permission row ${index + 1} status`}
                                  onChange={(e) =>
                                    handleRowChange(row._ROW_ID, 'STATUS', e.target.checked ? '1' : '0')
                                  }
                                />
                                <span className={'text-xs font-medium text-gray-700 select-none'}>
                                  {String(row.STATUS ?? '1') === '1' ? 'Active' : 'Inactive'}
                                </span>
                              </label>
                            </div>
                          </td>

                          <td className={'px-1.5 py-1 text-center'}>
                            <button
                              type={'button'}
                              disabled={submitting}
                              aria-disabled={Boolean(row.ID && row.IN_USE)}
                              className={[
                                'inline-flex items-center justify-center gap-1 h-6 px-2 rounded text-white font-medium text-xs transition-colors shadow-xs',
                                row.ID && row.IN_USE
                                  ? 'bg-gray-400 cursor-not-allowed opacity-75'
                                  : 'bg-rose-500 hover:bg-rose-600 cursor-pointer',
                              ].join(' ')}
                              aria-label={`Remove menu permission row ${index + 1}`}
                              title={
                                row.ID && row.IN_USE
                                  ? 'Cannot remove: this Permission is used in Menu Assign to Role'
                                  : 'Remove'
                              }
                              onClick={() => handleRemoveRow(row)}
                            >
                              <span className={'text-sm leading-none font-bold'}>
                                {row.ID && row.IN_USE ? '🔒' : '❌'}
                              </span>
                              <span>{row.ID && row.IN_USE ? 'In Use' : 'Remove'}</span>
                            </button>
                          </td>
                        </tr>
                      )
                    })
                  )}
                </tbody>
              </table>
            </div>

            <div className={'mt-2.5 flex flex-wrap items-center justify-between gap-2'}>
              <button
                type={'button'}
                disabled={submitting}
                className={'inline-flex items-center gap-1 h-7 px-3 bg-[#1453b8] hover:bg-[#1046a0] text-white rounded text-xs font-medium cursor-pointer transition-colors shadow-xs disabled:opacity-50'}
                onClick={handleAddRow}
              >
                <span className={'text-sm font-bold'}>+</span> Add More
              </button>
              <span className={'text-[11px] text-gray-400'}>
                Drag rows using ≡ to rearrange order. Click &quot;❌ Remove&quot; to delete any row.
              </span>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className={'px-5 py-3 border-t border-gray-200 bg-gray-50/70 rounded-b-lg flex items-center justify-end gap-2'}>
          <button
            type={'button'}
            disabled={submitting}
            onClick={(e) => {
              e.stopPropagation()
              onClose()
            }}
            className={'px-4 py-1.5 text-xs font-medium text-gray-700 bg-white hover:bg-gray-50 border border-gray-300 rounded shadow-xs transition-colors cursor-pointer disabled:opacity-50'}
          >
            Close
          </button>
          <button
            type={'button'}
            disabled={submitting}
            onClick={handleSaveClick}
            className={'inline-flex items-center px-4 py-1.5 text-xs font-semibold rounded bg-[#1565c0] hover:bg-[#0e4d9c] text-white shadow-xs transition-colors cursor-pointer disabled:opacity-50'}
          >
            {submitting ? 'Saving...' : 'Save'}
          </button>
        </div>
      </div>
    </div>
  )

  return createPortal(modalContent, document.body)
}

export default MenuPermissionModal
