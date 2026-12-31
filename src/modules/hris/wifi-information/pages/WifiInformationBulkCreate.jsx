/**
 * @file WiFi Information Bulk Entry page (mirrors ItemSpecificationBulkCreate).
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getApiErrorMessage } from '../../../../api/errors'
import useAuth from '../../../../auth/useAuth'
import FormPage from '../../../../components/shared/FormPage'
import { showError, showSuccess } from '../../../../components/shared/actionAlerts'
import { wifiInformationsApi } from '../api/wifiInformationApi'
import { mapWifiInformationToApi } from '../data/wifiInformationApiMapper'
import { MAC_ADDRESS_REGEX, normalizeMacAddress } from '../validation/wifiInformationValidation'

const listPath = '/hris/attendance-settings/wifi-information'

let rowKeyCounter = 1
function createRow() {
  rowKeyCounter += 1
  return {
    _key: `bulk-wifi-${Date.now()}-${rowKeyCounter}`,
    WIFI_NAME: '',
    MAC_ADDRESS: '',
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

function WifiInformationBulkCreate() {
  const navigate = useNavigate()
  const { session } = useAuth()
  const sessionGroupId = String(session?.bgId ?? session?.businessGroupId ?? '').trim()
  const sessionBuId = String(session?.buId ?? session?.businessUnitId ?? '').trim()

  const [existingMacs, setExistingMacs] = useState(() => new Set())
  const [rows, setRows] = useState(() => [createRow()])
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

    wifiInformationsApi
      .list(params)
      .then((records) => {
        if (!active) return
        const list = Array.isArray(records) ? records : records?.content || records?.data || []
        setExistingMacs(
          new Set(
            list
              .map((item) => normalizeMacAddress(item.macAddress ?? item.mac_address ?? '').toLowerCase())
              .filter(Boolean),
          ),
        )
      })
      .catch(() => {})

    return () => {
      active = false
    }
  }, [sessionBuId, sessionGroupId])

  const rowErrors = useMemo(() => {
    const firstSeenIndexByMac = new Map()
    const errs = {}

    rows.forEach((row, index) => {
      const rowErr = {}
      const trimmedName = String(row.WIFI_NAME || '').trim()
      const normalizedMac = normalizeMacAddress(row.MAC_ADDRESS)
      const macKey = normalizedMac.toLowerCase()

      if (!trimmedName) {
        if (showRequiredErrors) {
          rowErr.WIFI_NAME = 'WiFi Name is required'
        }
      } else if (trimmedName.length < 2) {
        rowErr.WIFI_NAME = 'Must be at least 2 characters'
      } else if (trimmedName.length > 100) {
        rowErr.WIFI_NAME = 'Cannot exceed 100 characters'
      }

      if (!normalizedMac) {
        if (showRequiredErrors) {
          rowErr.MAC_ADDRESS = 'MAC Address is required'
        }
      } else if (!MAC_ADDRESS_REGEX.test(normalizedMac)) {
        rowErr.MAC_ADDRESS = 'Use format AA:BB:CC:DD:EE:FF'
      } else if (existingMacs.has(macKey)) {
        rowErr.MAC_ADDRESS = `"${normalizedMac}" already exists in WiFi Information.`
      } else if (firstSeenIndexByMac.has(macKey)) {
        const firstIdx = firstSeenIndexByMac.get(macKey)
        rowErr.MAC_ADDRESS = `Duplicate entry: "${normalizedMac}" is already in Row #${firstIdx + 1}.`
      } else {
        firstSeenIndexByMac.set(macKey, index)
      }

      if (Object.keys(rowErr).length > 0) {
        errs[row._key] = rowErr
      }
    })

    return errs
  }, [rows, existingMacs, showRequiredErrors])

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
    setRows((prev) => (prev.length <= 1 ? prev : prev.filter((_, idx) => idx !== index)))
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

    const hasMissing = rows.some(
      (r) => !String(r.WIFI_NAME || '').trim() || !String(r.MAC_ADDRESS || '').trim(),
    )
    if (hasMissing || hasAnyError) {
      showError('Please fix the highlighted errors before saving.')
      return
    }

    const effectiveBgId = sessionGroupId || '1'
    const effectiveBuId = sessionBuId || '1'

    const payloads = rows.map((row) =>
      mapWifiInformationToApi({
        BG_ID: effectiveBgId,
        BU_ID: effectiveBuId,
        WIFI_NAME: row.WIFI_NAME,
        MAC_ADDRESS: row.MAC_ADDRESS,
        STATUS: row.STATUS ?? '1',
      }),
    )

    setSubmitting(true)
    try {
      await wifiInformationsApi.createBulk(payloads)
      showSuccess(`${payloads.length} WiFi record${payloads.length > 1 ? 's' : ''} created successfully.`)
      navigate(listPath)
    } catch (err) {
      showError(getApiErrorMessage(err, 'Unable to save bulk WiFi information.'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <FormPage
      title={'Bulk Entry - WiFi Information'}
      subtitle={'Add multiple WiFi access points with drag-to-reorder and instant duplicate MAC check'}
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
                WiFi Access Points ({rows.length})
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
                  <th className={'py-2.5 px-2 w-10 text-center'} title={'Drag to reorder'}>≡</th>
                  <th className={'py-2.5 px-3 w-14 text-center'}>SL</th>
                  <th className={'py-2.5 px-3 min-w-[220px]'}>
                    WiFi Name<span className={'text-rose-500 ml-0.5'}>*</span>
                  </th>
                  <th className={'py-2.5 px-3 min-w-[200px]'}>
                    MAC Address<span className={'text-rose-500 ml-0.5'}>*</span>
                  </th>
                  <th className={'py-2.5 px-3 w-32 text-center'}>Is Active?</th>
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
                      <td className={'py-2 px-2 text-center text-gray-400 hover:text-teal-700 cursor-grab active:cursor-grabbing select-none text-base'} title={'Drag to reorder'}>
                        ≡
                      </td>
                      <td className={'py-2 px-3 text-center font-mono font-semibold text-gray-600'}>
                        {index + 1}
                      </td>
                      <td className={'py-2 px-3 align-top'}>
                        <input
                          ref={index === rows.length - 1 ? lastAddedInputRef : null}
                          type={'text'}
                          value={row.WIFI_NAME}
                          maxLength={100}
                          onChange={(e) => handleRowChange(index, 'WIFI_NAME', e.target.value)}
                          placeholder={'Enter WiFi name'}
                          className={inputClass(Boolean(err.WIFI_NAME))}
                        />
                        {err.WIFI_NAME && (
                          <p className={'text-[11px] text-rose-600 mt-1 font-medium'}>{err.WIFI_NAME}</p>
                        )}
                      </td>
                      <td className={'py-2 px-3 align-top'}>
                        <input
                          type={'text'}
                          value={row.MAC_ADDRESS}
                          maxLength={100}
                          onChange={(e) => handleRowChange(index, 'MAC_ADDRESS', e.target.value)}
                          placeholder={'AA:BB:CC:DD:EE:FF'}
                          className={inputClass(Boolean(err.MAC_ADDRESS))}
                        />
                        {err.MAC_ADDRESS && (
                          <p className={'text-[11px] text-rose-600 mt-1 font-medium'}>{err.MAC_ADDRESS}</p>
                        )}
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

export default WifiInformationBulkCreate
