/**
 * @file Controlled Purchase Requisition Form.
 * Fields:
 * - Requisition Date (date)
 * - Requisition No (text, auto-generated if blank)
 * - Requisition By (SearchableSelect dropdown from hr_employee)
 * - Item Store (SearchableSelect dropdown from item_store)
 * - Remark (textarea)
 * - Is Active? (Active / Inactive switch, default Active)
 * - Audit Log Block (on edit / view)
 */
import { useId, useState } from 'react'
import SearchableSelect from '../../../../components/shared/SearchableSelect'
import PurchaseReqItemModal from './PurchaseReqItemModal'

function FieldError({ id, message }) {
  if (!message) return null
  return (
    <p id={id} className={'text-xs text-rose-600 mt-1 font-medium'}>
      {message}
    </p>
  )
}

function inputClass(error, readOnly = false) {
  return [
    'w-full h-8 px-2.5 py-1 border rounded text-xs text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-teal-500 focus:border-teal-500 transition-colors',
    readOnly ? 'bg-gray-100 text-gray-700 cursor-not-allowed' : 'bg-white',
    error ? 'border-rose-500 bg-rose-50/20' : 'border-gray-300',
  ].join(' ')
}

function approvalStatusBadgeClass(status) {
  const s = String(status || 'Draft').trim().toLowerCase()
  if (s === 'approved') return 'bg-emerald-100 text-emerald-800 border-emerald-200'
  if (s === 'rejected') return 'bg-rose-100 text-rose-800 border-rose-200'
  if (s === 'pending' || s === 'submitted') return 'bg-amber-100 text-amber-800 border-amber-200'
  return 'bg-slate-100 text-slate-700 border-slate-200'
}

function formatAuditDateTime(value) {
  if (!value) return '-'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return String(value)
  const day = String(date.getDate()).padStart(2, '0')
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const year = date.getFullYear()
  const time = date.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  })
  return `${day}/${month}/${year} ${time}`
}

function PurchaseReqForm({
  values,
  errors = {},
  employeeOptions = [],
  storeOptions = [],
  itemOptions = [],
  uomOptions = [],
  auditLog = null,
  submitting = false,
  readOnly = false,
  isEdit = false,
  onChange = () => {},
  onSubmit = () => {},
  onReset,
  onEdit,
  onCancel,
  onAddItemAsync,
  onUpdateItemAsync,
  onDeleteItemAsync,
}) {
  const formId = useId()
  const [itemModalOpen, setItemModalOpen] = useState(false)
  const [editingItemIndex, setEditingItemIndex] = useState(null)
  const [draggedItemIndex, setDraggedItemIndex] = useState(null)
  const [dragOverItemIndex, setDragOverItemIndex] = useState(null)

  const reqItems = Array.isArray(values.ITEMS) ? values.ITEMS : []
  const now = new Date()
  const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
  const prDateStr = String(values.PR_DATE || '').trim()
  const minRequiredDate = prDateStr && prDateStr > todayStr ? prDateStr : todayStr
  const selectedStoreId = String(values.ITEM_STORE_ID || '').trim()
  const hasMandatoryHeaderData = Boolean(
    String(values.PR_DATE || '').trim() &&
      String(values.PR_NO || '').trim() &&
      String(values.PR_BY || '').trim() &&
      selectedStoreId,
  )
  const modalItemOptions = selectedStoreId
    ? itemOptions.filter(
        (opt) => Array.isArray(opt.itemStoreIds) && opt.itemStoreIds.includes(selectedStoreId),
      )
    : []

  const formatItemSpecDisplay = (item) => {
    if (item.ITEM_SPECIFICATION && String(item.ITEM_SPECIFICATION).trim()) {
      return item.ITEM_SPECIFICATION
    }
    const specs = Array.isArray(item.SPEC_DTLS) ? item.SPEC_DTLS : []
    const groups = new Map()
    specs.forEach((s) => {
      const val = String(s.ITEM_SPEC_VALUE || '').trim()
      if (!val) return
      const itemLabel = String(s.ITEM_NAME || '').trim() || 'Item'
      const specLabel = String(s.ITEM_SPEC_NAME || '').trim()
      const pair = specLabel ? `${specLabel} = ${val}` : val
      if (!groups.has(itemLabel)) groups.set(itemLabel, [])
      groups.get(itemLabel).push(pair)
    })
    return Array.from(groups.entries())
      .map(([itemLabel, pairs]) => `Item Name: ${itemLabel} , Item Specifications - ${pairs.join(', ')}.`)
      .join('\n')
  }

  const handleOpenAddItem = () => {
    if (!hasMandatoryHeaderData) return
    setEditingItemIndex(null)
    setItemModalOpen(true)
  }

  const handleOpenEditItem = (index) => {
    setEditingItemIndex(index)
    setItemModalOpen(true)
  }

  const handleSaveItem = async (savedItem) => {
    const isUpdating =
      editingItemIndex != null && editingItemIndex >= 0 && editingItemIndex < reqItems.length

    if (isUpdating && onUpdateItemAsync) {
      const ok = await onUpdateItemAsync(savedItem, editingItemIndex)
      if (ok !== false) setEditingItemIndex(null)
      return ok
    }
    if (!isUpdating && onAddItemAsync) {
      const ok = await onAddItemAsync(savedItem)
      if (ok !== false) setEditingItemIndex(null)
      return ok
    }

    const nextItems = [...reqItems]
    if (isUpdating) {
      nextItems[editingItemIndex] = savedItem
    } else {
      nextItems.push(savedItem)
    }
    onChange('ITEMS', nextItems)
    setEditingItemIndex(null)
    return true
  }

  const handleRemoveItem = async (index) => {
    const target = reqItems[index]
    if (onDeleteItemAsync && target) {
      await onDeleteItemAsync(target, index)
      return
    }
    const nextItems = reqItems.filter((_, idx) => idx !== index)
    onChange('ITEMS', nextItems)
  }

  const handleItemDrop = (targetIndex) => {
    if (draggedItemIndex === null || draggedItemIndex === targetIndex) {
      setDraggedItemIndex(null)
      setDragOverItemIndex(null)
      return
    }
    const reordered = [...reqItems]
    const [moved] = reordered.splice(draggedItemIndex, 1)
    reordered.splice(targetIndex, 0, moved)
    onChange('ITEMS', reordered)
    setDraggedItemIndex(null)
    setDragOverItemIndex(null)
  }

  return (
    <div className={'space-y-5 max-w-6xl'}>
      {/* Purchase Requisition Form Card */}
      <div className={'bg-white rounded-lg border border-gray-200 shadow-sm p-5 space-y-4'}>
        {/* Row 1: Requisition Date, Requisition No, Requisition By */}
        <div className={'grid grid-cols-1 sm:grid-cols-12 gap-4 items-start'}>
          {/* 1. Requisition Date */}
          <div className={'sm:col-span-3'}>
            <label
              htmlFor={`${formId}-pr-date`}
              className={'block text-xs font-semibold text-gray-700 mb-1'}
            >
              Requisition Date<span className={'text-rose-500 ml-0.5'}>*</span>
            </label>
            <input
              id={`${formId}-pr-date`}
              name={'PR_DATE'}
              type={'date'}
              readOnly={readOnly}
              disabled={readOnly}
              value={values.PR_DATE || ''}
              onChange={(e) => onChange('PR_DATE', e.target.value)}
              className={inputClass(errors.PR_DATE, readOnly)}
            />
            <FieldError id={`${formId}-pr-date-err`} message={errors.PR_DATE} />
          </div>

          {/* 2. Requisition No */}
          <div className={'sm:col-span-3'}>
            <label
              htmlFor={`${formId}-pr-no`}
              className={'block text-xs font-semibold text-gray-700 mb-1'}
            >
              Requisition No<span className={'text-rose-500 ml-0.5'}>*</span>
            </label>
            <input
              id={`${formId}-pr-no`}
              name={'PR_NO'}
              type={'text'}
              maxLength={50}
              readOnly={readOnly}
              value={values.PR_NO || ''}
              onChange={(e) => onChange('PR_NO', e.target.value)}
              placeholder={'Enter Requisition No'}
              className={inputClass(errors.PR_NO, readOnly)}
            />
            <FieldError id={`${formId}-pr-no-err`} message={errors.PR_NO} />
          </div>

          {/* 3. Requisition By (Dropdown) */}
          <div className={'sm:col-span-4'}>
            <label
              htmlFor={`${formId}-pr-by`}
              className={'block text-xs font-semibold text-gray-700 mb-1'}
            >
              Requisition By<span className={'text-rose-500 ml-0.5'}>*</span>
            </label>
            {readOnly ? (
              <div className={'h-8 px-2.5 py-1 bg-gray-100 text-gray-700 rounded text-xs flex items-center border border-gray-200 font-medium'}>
                {values.PR_BY_NAME ||
                  employeeOptions.find((o) => String(o.value) === String(values.PR_BY))?.label ||
                  '-'}
              </div>
            ) : (
              <SearchableSelect
                hidePlaceholderOption
                id={`${formId}-pr-by`}
                name={'PR_BY'}
                value={String(values.PR_BY || '')}
                placeholder={'--Select Requisition By--'}
                error={Boolean(errors.PR_BY)}
                inputClassName={'h-8'}
                options={employeeOptions}
                fallbackDisplay={values.PR_BY_NAME || ''}
                onChange={(nextValue) => {
                  const opt = employeeOptions.find((o) => String(o.value) === String(nextValue))
                  onChange('PR_BY', nextValue || '')
                  onChange('PR_BY_NAME', opt ? opt.label : '')
                }}
              />
            )}
            <FieldError id={`${formId}-pr-by-err`} message={errors.PR_BY} />
          </div>
        </div>

        {/* Row 2: Item Store, Required Date, Is Active? */}
        <div className={'grid grid-cols-1 sm:grid-cols-12 gap-4 items-start'}>
          {/* 4. Item Store (Dropdown) */}
          <div className={'sm:col-span-4'}>
            <label
              htmlFor={`${formId}-item-store`}
              className={'block text-xs font-semibold text-gray-700 mb-1'}
            >
              Item Store<span className={'text-rose-500 ml-0.5'}>*</span>
            </label>
            {readOnly ? (
              <div className={'h-8 px-2.5 py-1 bg-gray-100 text-gray-700 rounded text-xs flex items-center border border-gray-200 font-medium'}>
                {values.ITEM_STORE_NAME ||
                  storeOptions.find((o) => String(o.value) === String(values.ITEM_STORE_ID))?.label ||
                  '-'}
              </div>
            ) : (
              <SearchableSelect
                hidePlaceholderOption
                id={`${formId}-item-store`}
                name={'ITEM_STORE_ID'}
                value={String(values.ITEM_STORE_ID || '')}
                placeholder={'--Select Item Store--'}
                error={Boolean(errors.ITEM_STORE_ID)}
                inputClassName={'h-8'}
                options={storeOptions}
                fallbackDisplay={values.ITEM_STORE_NAME || ''}
                onChange={(nextValue) => {
                  const opt = storeOptions.find((o) => String(o.value) === String(nextValue))
                  onChange('ITEM_STORE_ID', nextValue || '')
                  onChange('ITEM_STORE_NAME', opt ? opt.label : '')
                }}
              />
            )}
            <FieldError id={`${formId}-item-store-err`} message={errors.ITEM_STORE_ID} />
          </div>

          {/* 5. Required Date */}
          <div className={'sm:col-span-3'}>
            <label
              htmlFor={`${formId}-required-date`}
              className={'block text-xs font-semibold text-gray-700 mb-1'}
            >
              Required Date
            </label>
            <input
              id={`${formId}-required-date`}
              name={'REQUIRED_DATE'}
              type={'date'}
              min={readOnly ? undefined : minRequiredDate}
              readOnly={readOnly}
              disabled={readOnly}
              value={values.REQUIRED_DATE || ''}
              onChange={(e) => onChange('REQUIRED_DATE', e.target.value)}
              className={inputClass(errors.REQUIRED_DATE, readOnly)}
            />
            <FieldError id={`${formId}-required-date-err`} message={errors.REQUIRED_DATE} />
          </div>

          {/* 6. Is Active? */}
          <div className={'sm:col-span-2'}>
            <label className={'block text-xs font-semibold text-gray-700 mb-1'}>
              Is Active?
            </label>
            {readOnly ? (
              <div className={'flex items-center h-8'}>
                <span
                  className={[
                    'inline-flex rounded-[4px] px-2.5 py-1 text-xs font-bold leading-none text-white',
                    String(values.STATUS ?? '1') === '1' ? 'bg-[#32c497]' : 'bg-[#fa5c70]',
                  ].join(' ')}
                >
                  {String(values.STATUS ?? '1') === '1' ? 'Active' : 'Inactive'}
                </span>
              </div>
            ) : (
              <div className={'flex items-center h-8'}>
                <label className={'erp-switch-field cursor-pointer !h-8 !w-auto !text-xs gap-2 flex items-center'}>
                  <input
                    id={`${formId}-status`}
                    className={'erp-switch-control'}
                    type={'checkbox'}
                    role={'switch'}
                    name={'STATUS'}
                    checked={String(values.STATUS ?? '1') === '1'}
                    onChange={(e) => onChange('STATUS', e.target.checked ? '1' : '0')}
                  />
                  <span className={'text-xs font-medium text-gray-700 select-none'}>
                    {String(values.STATUS ?? '1') === '1' ? 'Active' : 'Inactive'}
                  </span>
                </label>
              </div>
            )}
          </div>

          {/* 7. Approval Status */}
          <div className={'sm:col-span-3'}>
            <label className={'block text-xs font-semibold text-gray-700 mb-1'}>
              Approval Status
            </label>
            <div className={'flex items-center h-8'}>
              <span
                className={[
                  'inline-flex items-center rounded px-2.5 py-1 text-xs font-semibold border',
                  approvalStatusBadgeClass(values.PR_APPROVAL_STATUS),
                ].join(' ')}
              >
                {values.PR_APPROVAL_STATUS || 'Draft'}
              </span>
            </div>
          </div>
        </div>

        {/* Row 3: Remarks */}
        <div>
          <label
            htmlFor={`${formId}-remarks`}
            className={'block text-xs font-semibold text-gray-700 mb-1'}
          >
            Remarks
          </label>
          <textarea
            id={`${formId}-remarks`}
            name={'REMARKS'}
            rows={3}
            maxLength={1000}
            readOnly={readOnly}
            value={values.REMARKS || ''}
            onChange={(e) => onChange('REMARKS', e.target.value)}
            placeholder={'Enter remarks...'}
            className={[
              'w-full px-2.5 py-2 border rounded text-xs text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-teal-500 focus:border-teal-500 transition-colors resize-y',
              readOnly ? 'bg-gray-100 text-gray-700 cursor-not-allowed' : 'bg-white',
              errors.REMARKS ? 'border-rose-500 bg-rose-50/20' : 'border-gray-300',
            ].join(' ')}
          />
          <FieldError id={`${formId}-remarks-err`} message={errors.REMARKS} />
        </div>
      </div>

      {/* Section 2: Purchase Requisition Details Block */}
      <div className={'bg-white rounded-lg border border-gray-200 shadow-sm p-5 space-y-4'}>
        <div className={'flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-gray-100'}>
          <div className={'flex items-center gap-2'}>
            <div className={'w-1.5 h-4 bg-[#038b8d] rounded-full'} />
            <h3 className={'text-sm font-semibold text-gray-800 tracking-tight'}>
              Purchase Requisition Details
              {reqItems.length > 0 ? ` (${reqItems.length})` : ''}
            </h3>
            {!readOnly && reqItems.length > 1 && (
              <span className={'text-[11px] text-gray-400'}>
                Drag rows using ≡ to reorder
              </span>
            )}
          </div>

          {!readOnly && (
            <button
              type={'button'}
              onClick={handleOpenAddItem}
              disabled={submitting || !hasMandatoryHeaderData}
              title={
                !hasMandatoryHeaderData
                  ? 'Please fill Requisition Date, Requisition No, Requisition By, and Item Store first'
                  : undefined
              }
              className={
                'inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded bg-[#038b8d] hover:bg-[#027577] text-white shadow-xs transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-[#038b8d]'
              }
            >
              + Add New Item for Requisition
            </button>
          )}
        </div>

        <div className={'overflow-x-auto border border-gray-200 rounded'}>
          <table className={'w-full text-left border-collapse text-xs'}>
            <thead>
              <tr className={'bg-[#3f4b5b] text-white font-semibold select-none'}>
                {!readOnly && (
                  <th className={'py-2.5 px-2 w-9 text-center'} title={'Drag to reorder'}>
                    ≡
                  </th>
                )}
                <th className={'py-2.5 px-2.5 w-10 text-center'}>#</th>
                <th className={'py-2.5 px-3 min-w-[150px]'}>Item Name</th>
                <th className={'py-2.5 px-3 min-w-[300px]'}>Item Specifications</th>
                <th className={'py-2.5 px-3 w-24'}>Unit</th>
                <th className={'py-2.5 px-3 w-20 text-center'}>Qty</th>
                <th className={'py-2.5 px-3 w-24 text-center'}>Priority</th>
                {!readOnly && <th className={'py-2.5 px-3 w-28 text-center'}>Action</th>}
              </tr>
            </thead>
            <tbody className={'divide-y divide-gray-200 bg-white'}>
              {reqItems.length === 0 ? (
                <tr>
                  <td
                    colSpan={readOnly ? 6 : 8}
                    className={'py-6 text-center text-gray-400 italic'}
                  >
                    {readOnly
                      ? 'No requisition items added.'
                      : 'No items added yet. Click "+ Add New Item for Requisition" to add items.'}
                  </td>
                </tr>
              ) : (
                reqItems.map((it, idx) => {
                  const isDragging = draggedItemIndex === idx
                  const isDragTarget = dragOverItemIndex === idx && draggedItemIndex !== idx
                  const displayItemName =
                    it.ITEM_NAME ||
                    itemOptions.find((o) => String(o.value) === String(it.ITEM_ID))?.label ||
                    '-'
                  const displaySpecs = formatItemSpecDisplay(it) || '-'
                  const displayUnit =
                    it.ITEM_UOM_NAME ||
                    uomOptions.find((u) => String(u.value) === String(it.ITEM_UOM_ID))?.label ||
                    '-'

                  return (
                    <tr
                      key={it._key || it.ID || idx}
                      draggable={!readOnly && !submitting}
                      onDragStart={(e) => {
                        if (readOnly) return
                        setDraggedItemIndex(idx)
                        e.dataTransfer.effectAllowed = 'move'
                      }}
                      onDragOver={(e) => {
                        if (readOnly) return
                        e.preventDefault()
                        e.dataTransfer.dropEffect = 'move'
                        if (dragOverItemIndex !== idx) setDragOverItemIndex(idx)
                      }}
                      onDragLeave={() => {
                        if (dragOverItemIndex === idx) setDragOverItemIndex(null)
                      }}
                      onDrop={(e) => {
                        if (readOnly) return
                        e.preventDefault()
                        handleItemDrop(idx)
                      }}
                      onDragEnd={() => {
                        setDraggedItemIndex(null)
                        setDragOverItemIndex(null)
                      }}
                      className={[
                        'transition-colors align-top',
                        isDragging ? 'opacity-45 bg-gray-50' : 'hover:bg-gray-50/70',
                        isDragTarget ? 'bg-teal-50/70 border-t-2 border-teal-500' : '',
                      ].join(' ')}
                    >
                      {!readOnly && (
                        <td
                          className={'py-2.5 px-2 text-center text-gray-400 hover:text-teal-700 cursor-grab active:cursor-grabbing select-none text-base'}
                          title={'Drag to reorder'}
                        >
                          ≡
                        </td>
                      )}
                      <td className={'py-2.5 px-2.5 text-center font-mono font-semibold text-gray-600'}>
                        {idx + 1}
                      </td>
                      <td className={'py-2.5 px-3'}>
                        <div className={'px-2.5 py-1.5 rounded border border-gray-200 bg-gray-100 text-gray-800 font-semibold'}>
                          {displayItemName}
                        </div>
                      </td>
                      <td className={'py-2.5 px-3'}>
                        <div className={'px-2.5 py-1.5 rounded border border-gray-200 bg-gray-100 text-gray-700 whitespace-pre-line leading-relaxed'}>
                          {displaySpecs}
                        </div>
                      </td>
                      <td className={'py-2.5 px-3'}>
                        <div className={'px-2.5 py-1.5 rounded border border-gray-200 bg-gray-100 text-gray-700 font-medium'}>
                          {displayUnit}
                        </div>
                      </td>
                      <td className={'py-2.5 px-3'}>
                        <div className={'px-2.5 py-1.5 rounded border border-gray-200 bg-gray-100 text-gray-800 font-mono font-bold text-center'}>
                          {it.QTY || '-'}
                        </div>
                      </td>
                      <td className={'py-2.5 px-3'}>
                        <div className={'px-2.5 py-1.5 rounded border border-gray-200 bg-gray-100 text-gray-800 font-medium text-center'}>
                          {it.PRIORITY || '-'}
                        </div>
                      </td>
                      {!readOnly && (
                        <td className={'py-2.5 px-3 text-center'}>
                          <div className={'inline-flex items-center gap-1.5'}>
                            <button
                              type={'button'}
                              onClick={() => handleOpenEditItem(idx)}
                              disabled={submitting}
                              className={
                                'px-2.5 py-1 text-[11px] font-semibold rounded bg-[#038b8d] hover:bg-[#027577] text-white shadow-xs transition-colors cursor-pointer disabled:opacity-50'
                              }
                            >
                              Edit
                            </button>
                            <button
                              type={'button'}
                              onClick={() => handleRemoveItem(idx)}
                              disabled={submitting}
                              className={
                                'px-2.5 py-1 text-[11px] font-semibold rounded border border-red-700 bg-red-600 hover:bg-red-700 text-white shadow-xs transition-colors cursor-pointer disabled:opacity-50'
                              }
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Action Buttons */}
        {readOnly ? (
          <div className={'flex items-center gap-2 pt-2'}>
            {onCancel && (
              <button
                type={'button'}
                onClick={onCancel}
                className={
                  'px-4 py-1.5 text-xs font-medium text-gray-700 bg-white hover:bg-gray-50 border border-gray-300 rounded shadow-xs transition-colors cursor-pointer'
                }
              >
                Back to List
              </button>
            )}
            {onEdit && (
              <button
                type={'button'}
                onClick={onEdit}
                className={
                  'inline-flex items-center px-4 py-1.5 text-xs font-semibold rounded bg-[#038b8d] hover:bg-[#027577] text-white shadow-xs transition-colors cursor-pointer'
                }
              >
                Edit Purchase Requisition
              </button>
            )}
          </div>
        ) : (
          <div className={'flex items-center justify-center gap-3 pt-3 border-t border-gray-100'}>
            {onReset && (
              <button
                type={'button'}
                onClick={onReset}
                disabled={submitting}
                className={
                  'px-5 py-1.5 text-xs font-medium text-gray-700 bg-white hover:bg-gray-50 border border-gray-300 rounded shadow-xs transition-colors cursor-pointer disabled:opacity-50'
                }
              >
                Reset
              </button>
            )}
            <button
              type={'button'}
              onClick={onSubmit}
              disabled={submitting}
              className={
                'inline-flex items-center px-6 py-1.5 text-xs font-semibold rounded bg-[#038b8d] hover:bg-[#027577] text-white shadow-xs transition-colors cursor-pointer disabled:opacity-50'
              }
            >
              {submitting ? (isEdit ? 'Updating...' : 'Saving...') : isEdit ? 'Update' : 'Save'}
            </button>
          </div>
        )}
      </div>

      {/* Add/Edit Item Popup Modal */}
      <PurchaseReqItemModal
        open={itemModalOpen}
        onClose={() => {
          setItemModalOpen(false)
          setEditingItemIndex(null)
        }}
        itemOptions={modalItemOptions}
        selectedStoreId={selectedStoreId}
        uomOptions={uomOptions}
        initialItem={editingItemIndex != null ? reqItems[editingItemIndex] : null}
        onSave={handleSaveItem}
      />

      {/* Audit Log Block */}
      {auditLog && (
        <div className={'bg-white p-3.5 rounded border border-gray-200 shadow-xs'}>
          <div className={'flex items-center justify-between pb-2 mb-3 border-b border-gray-100'}>
            <div className={'flex items-center gap-2'}>
              <div className={'w-1.5 h-4 bg-[#038b8d] rounded-full'} />
              <h3 className={'text-sm font-semibold text-gray-800 tracking-tight'}>
                Audit Log :
              </h3>
            </div>
            <span
              className={[
                'inline-flex rounded-[4px] px-2 py-0.5 text-[11px] font-bold leading-none text-white',
                String(values.STATUS ?? auditLog.STATUS ?? '1') === '1'
                  ? 'bg-[#32c497]'
                  : 'bg-[#fa5c70]',
              ].join(' ')}
            >
              {String(values.STATUS ?? auditLog.STATUS ?? '1') === '1' ? 'Active' : 'Inactive'}
            </span>
          </div>

          <div className={'space-y-3 text-xs'}>
            <div className={'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3'}>
              <div className={'p-2.5 rounded border border-gray-100 bg-gray-50/70'}>
                <span className={'block text-[11px] font-medium text-gray-500 mb-0.5'}>Created By (User):</span>
                <span className={'font-semibold text-gray-800 break-words'}>
                  {auditLog.CREATED_USER_NAME || auditLog.CREATED_USER_ID || '-'}
                </span>
              </div>
              <div className={'p-2.5 rounded border border-gray-100 bg-gray-50/70'}>
                <span className={'block text-[11px] font-medium text-gray-500 mb-0.5'}>Created By (Employee):</span>
                <span className={'font-semibold text-gray-800 break-words'}>
                  {auditLog.CREATED_EMP_NAME || auditLog.CREATED_EMP_ID || '-'}
                </span>
              </div>
              <div className={'p-2.5 rounded border border-gray-100 bg-gray-50/70'}>
                <span className={'block text-[11px] font-medium text-gray-500 mb-0.5'}>Created At:</span>
                <span className={'font-semibold text-gray-800'}>
                  {formatAuditDateTime(auditLog.CREATED_DATETIME)}
                </span>
              </div>
              <div className={'p-2.5 rounded border border-gray-100 bg-gray-50/70'}>
                <span className={'block text-[11px] font-medium text-gray-500 mb-0.5'}>Created From:</span>
                <span className={'font-semibold text-gray-800 break-words'}>
                  {auditLog.CREATED_APP || '-'}
                </span>
              </div>
            </div>

            <div className={'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3'}>
              <div className={'p-2.5 rounded border border-gray-100 bg-gray-50/70'}>
                <span className={'block text-[11px] font-medium text-gray-500 mb-0.5'}>Updated By (User):</span>
                <span className={'font-semibold text-gray-800 break-words'}>
                  {auditLog.UPDATED_USER_NAME || auditLog.UPDATED_USER_ID || '-'}
                </span>
              </div>
              <div className={'p-2.5 rounded border border-gray-100 bg-gray-50/70'}>
                <span className={'block text-[11px] font-medium text-gray-500 mb-0.5'}>Updated By (Employee):</span>
                <span className={'font-semibold text-gray-800 break-words'}>
                  {auditLog.UPDATED_EMP_NAME || auditLog.UPDATED_EMP_ID || '-'}
                </span>
              </div>
              <div className={'p-2.5 rounded border border-gray-100 bg-gray-50/70'}>
                <span className={'block text-[11px] font-medium text-gray-500 mb-0.5'}>Updated At:</span>
                <span className={'font-semibold text-gray-800'}>
                  {formatAuditDateTime(auditLog.UPDATED_DATETIME)}
                </span>
              </div>
              <div className={'p-2.5 rounded border border-gray-100 bg-gray-50/70'}>
                <span className={'block text-[11px] font-medium text-gray-500 mb-0.5'}>Updated From:</span>
                <span className={'font-semibold text-gray-800 break-words'}>
                  {auditLog.UPDATED_APP || '-'}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default PurchaseReqForm
