/**
 * @file Modal dialog for quick-creating an Item Specification directly from Item Master.
 * Uses createPortal to mount outside FormPage form and avoid nested form submission conflicts.
 */
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { getApiErrorMessage } from '../../../../api/errors'
import useAuth from '../../../../auth/useAuth'
import Modal from '../../../../components/shared/Modal'
import { showError, showSuccess } from '../../../../components/shared/actionAlerts'
import { itemSpecificationApi } from '../../item-specification/api/itemSpecificationApi'
import {
  initialItemSpecificationValues,
  validateItemSpecification,
} from '../../item-specification/validation/itemSpecificationValidation'

function FieldError({ message }) {
  if (!message) return null
  return <p className={'text-xs text-rose-600 mt-1 font-medium'}>{message}</p>
}

function ItemSpecificationQuickModal({
  open,
  onClose,
  bgId = '',
  buId = '',
  onSuccess = () => {},
}) {
  const { session } = useAuth()
  const sessionGroupId = String(session?.bgId ?? session?.businessGroupId ?? '').trim()
  const sessionBuId = String(session?.buId ?? session?.businessUnitId ?? '').trim()

  const [values, setValues] = useState(() => ({
    ...initialItemSpecificationValues,
    BG_ID: String(bgId || sessionGroupId || '1'),
    BU_ID: String(buId || sessionBuId || '1'),
    STATUS: '1',
  }))
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [autoCode, setAutoCode] = useState('')
  const inputRef = useRef(null)

  // Reset and fetch next code when modal opens
  useEffect(() => {
    if (!open) return
    const effectiveBgId = String(bgId || sessionGroupId || '1').trim()
    const effectiveBuId = String(buId || sessionBuId || '1').trim()

    setValues({
      ...initialItemSpecificationValues,
      BG_ID: effectiveBgId,
      BU_ID: effectiveBuId,
      STATUS: '1',
    })
    setErrors({})
    setAutoCode('')

    let active = true
    itemSpecificationApi
      .getNextCode(effectiveBuId)
      .then((res) => {
        if (!active) return
        const nextCode = res?.specCode || ''
        const nextSortOrder = res?.nextSortOrder != null ? String(res.nextSortOrder) : '1'
        setAutoCode(nextCode)
        setValues((prev) => ({
          ...prev,
          SPEC_CODE: prev.SPEC_CODE || nextCode,
          SPAC_CODE: prev.SPAC_CODE || nextCode,
          SORT_ORDER: prev.SORT_ORDER || nextSortOrder,
        }))
      })
      .catch((err) => {
        console.warn('Could not auto-fetch next specification code:', err)
      })

    const timer = setTimeout(() => {
      inputRef.current?.focus()
    }, 120)

    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [open, bgId, buId, sessionGroupId, sessionBuId])

  const handleChange = (field, value) => {
    setValues((prev) => ({ ...prev, [field]: value }))
    if (errors[field]) {
      setErrors((prev) => {
        const copy = { ...prev }
        delete copy[field]
        return copy
      })
    }
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      e.stopPropagation()
      handleSubmit()
    }
  }

  const handleSubmit = async (e) => {
    e?.preventDefault?.()
    e?.stopPropagation?.()

    const validation = validateItemSpecification(values, { isEdit: false })
    if (!validation.isValid) {
      setErrors(validation.errors)
      return
    }

    const effectiveBgId = String(values.BG_ID || bgId || sessionGroupId || '1').trim()
    const effectiveBuId = String(values.BU_ID || buId || sessionBuId || '1').trim()

    const code = (values.SPEC_CODE || values.SPAC_CODE || autoCode || '').trim() || null
    const sortOrderNum =
      values.SORT_ORDER !== '' && values.SORT_ORDER != null
        ? Number(values.SORT_ORDER)
        : null

    const payload = {
      bgId: Number(effectiveBgId),
      buId: Number(effectiveBuId),
      specName: String(values.SPEC_NAME).trim(),
      specCode: code,
      spacCode: code,
      sortOrder: sortOrderNum,
      status: values.STATUS != null ? Number(values.STATUS) : 1,
    }

    setSubmitting(true)
    try {
      console.log('ItemSpecificationQuickModal: Creating item specification with payload:', payload)
      const created = await itemSpecificationApi.create(payload)
      console.log('ItemSpecificationQuickModal: Created item specification successfully:', created)
      showSuccess('Item specification created successfully.')
      onSuccess?.(created)
      onClose?.()
    } catch (err) {
      console.error('ItemSpecificationQuickModal: Failed to create item specification:', err)
      const msg = getApiErrorMessage(err, 'Unable to create item specification.')
      showError(msg)
    } finally {
      setSubmitting(false)
    }
  }

  if (!open) return null

  const modalContent = (
    <Modal
      title={'New Item Specification'}
      open={open}
      onClose={onClose}
      panelClassName={'max-w-md w-full'}
    >
      <div className={'space-y-4 pt-1'}>
        {/* Specification Name */}
        <div>
          <label className={'block text-xs font-semibold text-gray-700 mb-1'}>
            Specification Name <span className={'text-rose-500 font-bold ml-0.5'}>*</span>
          </label>
          <input
            ref={inputRef}
            type={'text'}
            value={values.SPEC_NAME || ''}
            onChange={(e) => handleChange('SPEC_NAME', e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={'Enter specification name (e.g. RAM, Processor, Color)'}
            className={`w-full h-8 px-2.5 py-1 border rounded text-xs text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-teal-500 focus:border-teal-500 transition-colors ${
              errors.SPEC_NAME ? 'border-rose-500 bg-rose-50/20' : 'border-gray-300 bg-white'
            }`}
          />
          <FieldError message={errors.SPEC_NAME} />
        </div>

        {/* Specification Code */}
        <div>
          <label className={'block text-xs font-semibold text-gray-700 mb-1'}>
            Specification Code
          </label>
          <input
            type={'text'}
            value={values.SPEC_CODE || ''}
            onChange={(e) => {
              handleChange('SPEC_CODE', e.target.value)
              handleChange('SPAC_CODE', e.target.value)
            }}
            onKeyDown={handleKeyDown}
            placeholder={autoCode ? `Auto: ${autoCode}` : 'Auto-generated if left blank'}
            className={`w-full h-8 px-2.5 py-1 border rounded text-xs text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-teal-500 focus:border-teal-500 transition-colors ${
              errors.SPEC_CODE ? 'border-rose-500 bg-rose-50/20' : 'border-gray-300 bg-white'
            }`}
          />
          <FieldError message={errors.SPEC_CODE} />
        </div>

        {/* Sort Order */}
        <div>
          <label className={'block text-xs font-semibold text-gray-700 mb-1'}>
            Sort Order
          </label>
          <input
            type={'number'}
            value={values.SORT_ORDER || ''}
            onChange={(e) => handleChange('SORT_ORDER', e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={'Enter sort order (e.g. 1, 2, 3)'}
            className={`w-full h-8 px-2.5 py-1 border rounded text-xs text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-teal-500 focus:border-teal-500 transition-colors ${
              errors.SORT_ORDER ? 'border-rose-500 bg-rose-50/20' : 'border-gray-300 bg-white'
            }`}
          />
          <FieldError message={errors.SORT_ORDER} />
        </div>

        {/* Is Active? */}
        <div>
          <span className={'block text-xs font-semibold text-gray-700 mb-1'}>
            Is Active?
          </span>
          <div className={'flex items-center h-8'}>
            <label className={'erp-switch-field cursor-pointer !h-8 !w-auto !text-xs gap-2 flex items-center'}>
              <input
                className={'erp-switch-control'}
                type={'checkbox'}
                role={'switch'}
                checked={String(values.STATUS ?? '1') === '1'}
                onChange={(e) => handleChange('STATUS', e.target.checked ? '1' : '0')}
              />
              <span className={'text-xs font-medium text-gray-700 select-none'}>
                {String(values.STATUS ?? '1') === '1' ? 'Active' : 'Inactive'}
              </span>
            </label>
          </div>
        </div>

        {/* Action Buttons */}
        <div className={'flex items-center justify-end gap-2 pt-4 border-t border-gray-100'}>
          <button
            type={'button'}
            onClick={(e) => {
              e?.preventDefault?.()
              e?.stopPropagation?.()
              onClose?.()
            }}
            disabled={submitting}
            className={'px-4 py-1.5 text-xs font-medium text-gray-700 bg-white hover:bg-gray-50 border border-gray-300 rounded shadow-xs transition-colors cursor-pointer'}
          >
            Cancel
          </button>
          <button
            type={'button'}
            onClick={handleSubmit}
            disabled={submitting}
            className={'inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold rounded bg-[#038b8d] hover:bg-[#027577] text-white shadow-xs focus:outline-none transition-colors cursor-pointer disabled:opacity-50'}
          >
            {submitting ? 'Saving...' : 'Save Specification'}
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

export default ItemSpecificationQuickModal
