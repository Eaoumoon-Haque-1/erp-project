/**
 * @file Designation Department Mapping Bulk Entry page.
 * Matches provided layout:
 * - Department Name * dropdown at top (Active departments matching login user's bg_id and bu_id)
 * - Draggable table: ≡ | SL | Designation Name * (Active designations matching login bg_id/bu_id) | Is Active? | Action
 * - Bottom-left: + Add More, Bottom-right: Reset | Save All (N)
 */
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getApiErrorMessage } from '../../../../api/errors'
import useAuth from '../../../../auth/useAuth'
import FormPage from '../../../../components/shared/FormPage'
import SearchableSelect from '../../../../components/shared/SearchableSelect'
import { showError, showSuccess } from '../../../../components/shared/actionAlerts'
import { departmentsApi } from '../../department/api/departmentApi'
import { designationsApi } from '../../designation/api/designationApi'
import { designationDepartmentMappingsApi } from '../api/designationDepartmentMappingApi'
import { mapDesignationDepartmentMappingToApi } from '../data/designationDepartmentMappingApiMapper'

const listPath = '/hris/employee-settings/designation-department-mapping'

let rowKeyCounter = 1
function createRow() {
  rowKeyCounter += 1
  return {
    _key: `bulk-ddm-${Date.now()}-${rowKeyCounter}`,
    DESIG_ID: '',
    STATUS: '1',
  }
}

function DesignationDepartmentMappingBulkCreate() {
  const navigate = useNavigate()
  const { session } = useAuth()
  const sessionGroupId = String(session?.bgId ?? session?.businessGroupId ?? '').trim()
  const sessionBuId = String(session?.buId ?? session?.businessUnitId ?? '').trim()

  const [deptId, setDeptId] = useState('')
  const [rows, setRows] = useState(() => [createRow()])
  const [departments, setDepartments] = useState([])
  const [designations, setDesignations] = useState([])
  const [existingMappings, setExistingMappings] = useState([])
  const [optionsLoading, setOptionsLoading] = useState(true)
  const [showRequiredErrors, setShowRequiredErrors] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [draggedIndex, setDraggedIndex] = useState(null)
  const [dragOverIndex, setDragOverIndex] = useState(null)

  useEffect(() => {
    let active = true
    setOptionsLoading(true)

    const effectiveBgId = sessionGroupId || '1'
    const effectiveBuId = sessionBuId || '1'
    const params = { bgId: effectiveBgId, buId: effectiveBuId }

    Promise.all([
      departmentsApi.list({ ...params, status: 1 }).catch(() => []),
      designationsApi.list({ ...params, status: 1 }).catch(() => []),
      designationDepartmentMappingsApi.list(params).catch(() => []),
    ])
      .then(([deptRes, desigRes, mapRes]) => {
        if (!active) return
        const deptList = Array.isArray(deptRes)
          ? deptRes
          : deptRes?.content || deptRes?.data || []
        const desigList = Array.isArray(desigRes)
          ? desigRes
          : desigRes?.content || desigRes?.data || []
        const mapList = Array.isArray(mapRes)
          ? mapRes
          : mapRes?.content || mapRes?.data || []

        setDepartments(
          deptList
            .filter(
              (d) =>
                String(d.status ?? 1) === '1' &&
                String(d.bgId ?? '') === effectiveBgId &&
                String(d.buId ?? '') === effectiveBuId,
            )
            .sort((a, b) => {
              const ao = Number(a.sortOrder ?? 999999)
              const bo = Number(b.sortOrder ?? 999999)
              if (ao !== bo) return ao - bo
              return String(a.departmentName || '').localeCompare(String(b.departmentName || ''))
            }),
        )

        setDesignations(
          desigList
            .filter(
              (d) =>
                String(d.status ?? 1) === '1' &&
                String(d.bgId ?? '') === effectiveBgId &&
                String(d.buId ?? '') === effectiveBuId,
            )
            .sort((a, b) => {
              const ao = Number(a.sortOrder ?? 999999)
              const bo = Number(b.sortOrder ?? 999999)
              if (ao !== bo) return ao - bo
              return String(a.designationName || '').localeCompare(String(b.designationName || ''))
            }),
        )

        setExistingMappings(
          mapList.filter(
            (m) =>
              String(m.bgId ?? '') === effectiveBgId &&
              String(m.buId ?? '') === effectiveBuId,
          ),
        )
      })
      .finally(() => {
        if (active) setOptionsLoading(false)
      })

    return () => {
      active = false
    }
  }, [sessionGroupId, sessionBuId])

  const departmentOptions = useMemo(
    () =>
      departments.map((d) => ({
        value: String(d.id),
        label: d.departmentName || '',
      })),
    [departments],
  )

  const designationOptions = useMemo(
    () =>
      designations.map((d) => ({
        value: String(d.id),
        label: d.designationName || '',
      })),
    [designations],
  )

  const designationNameMap = useMemo(
    () => new Map(designationOptions.map((o) => [String(o.value), o.label])),
    [designationOptions],
  )

  const existingMappedDesigIdsForDept = useMemo(() => {
    const cleanDept = String(deptId || '').trim()
    if (!cleanDept) return new Set()
    return new Set(
      existingMappings
        .filter((m) => String(m.deptId ?? '') === cleanDept)
        .map((m) => String(m.desigId ?? '')),
    )
  }, [existingMappings, deptId])

  const deptError =
    showRequiredErrors && !String(deptId || '').trim()
      ? 'Department Name is required'
      : ''

  const rowErrors = useMemo(() => {
    const firstSeenIndexByDesig = new Map()
    const errs = {}

    rows.forEach((row, index) => {
      const rowErr = {}
      const dId = String(row.DESIG_ID || '').trim()

      if (!dId) {
        if (showRequiredErrors) {
          rowErr.DESIG_ID = 'Designation Name is required'
        }
      } else if (existingMappedDesigIdsForDept.has(dId)) {
        const name = designationNameMap.get(dId) || 'Selected designation'
        rowErr.DESIG_ID = `"${name}" is already mapped to this Department.`
      } else if (firstSeenIndexByDesig.has(dId)) {
        const firstIdx = firstSeenIndexByDesig.get(dId)
        const name = designationNameMap.get(dId) || 'Designation'
        rowErr.DESIG_ID = `Duplicate entry: "${name}" is already selected in Row #${firstIdx + 1}.`
      } else {
        firstSeenIndexByDesig.set(dId, index)
      }

      if (Object.keys(rowErr).length > 0) {
        errs[row._key] = rowErr
      }
    })

    return errs
  }, [rows, existingMappedDesigIdsForDept, designationNameMap, showRequiredErrors])

  const hasAnyError = Boolean(deptError) || Object.keys(rowErrors).length > 0

  const handleRowChange = (index, field, value) => {
    setRows((prev) =>
      prev.map((row, idx) => (idx === index ? { ...row, [field]: value } : row)),
    )
  }

  const handleDepartmentChange = (nextDeptId) => {
    const cleanNext = String(nextDeptId || '').trim()
    setDeptId(cleanNext)
    if (!cleanNext) return
    const alreadyMapped = new Set(
      existingMappings
        .filter((m) => String(m.deptId ?? '') === cleanNext)
        .map((m) => String(m.desigId ?? '')),
    )
    if (alreadyMapped.size > 0) {
      setRows((prev) =>
        prev.map((r) =>
          r.DESIG_ID && alreadyMapped.has(String(r.DESIG_ID)) ? { ...r, DESIG_ID: '' } : r,
        ),
      )
    }
  }

  const handleAddRow = () => {
    if (!optionsLoading && deptId && designationOptions.length > 0) {
      const availableTotal = designationOptions.filter(
        (opt) => !existingMappedDesigIdsForDept.has(String(opt.value)),
      ).length
      if (rows.length >= availableTotal) {
        showError('All available designations have already been mapped or selected for this department.')
        return
      }
    }
    setRows((prev) => [...prev, createRow()])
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
    setDeptId('')
    setRows([createRow()])
    setShowRequiredErrors(false)
    setDraggedIndex(null)
    setDragOverIndex(null)
  }

  const handleSubmit = async (e) => {
    e?.preventDefault?.()
    setShowRequiredErrors(true)

    const cleanDeptId = String(deptId || '').trim()
    const hasEmptyDesig = rows.some((r) => !String(r.DESIG_ID || '').trim())
    if (!cleanDeptId || hasEmptyDesig || hasAnyError) {
      showError('Please fix the highlighted errors before saving.')
      return
    }

    const effectiveBgId = sessionGroupId || '1'
    const effectiveBuId = sessionBuId || '1'

    const payloads = rows.map((row) =>
      mapDesignationDepartmentMappingToApi({
        BG_ID: effectiveBgId,
        BU_ID: effectiveBuId,
        DEPT_ID: cleanDeptId,
        DESIG_ID: row.DESIG_ID,
        STATUS: row.STATUS ?? '1',
      }),
    )

    setSubmitting(true)
    try {
      try {
        await designationDepartmentMappingsApi.createBulk(payloads)
      } catch (bulkErr) {
        const status = bulkErr?.response?.status
        if (status === 404 || status === 405) {
          for (const payload of payloads) {
            await designationDepartmentMappingsApi.create(payload)
          }
        } else {
          throw bulkErr
        }
      }
      showSuccess(
        `${payloads.length} designation department mapping${payloads.length > 1 ? 's' : ''} created successfully.`,
      )
      navigate(listPath)
    } catch (err) {
      showError(getApiErrorMessage(err, 'Unable to save bulk mappings.'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <FormPage
      title={'Bulk Entry - Designation Department Mapping'}
      subtitle={'Map multiple active designations to a department in order'}
      backTo={listPath}
      backLabel={'Back to List'}
      hideCreate={true}
      hideActions={true}
    >
      <div className={'space-y-4 max-w-5xl'}>
        <div className={'bg-white rounded-lg border border-gray-200 shadow-sm p-5 space-y-5'}>
          {/* Top Department Name Dropdown */}
          <div className={'max-w-md'}>
            <label className={'block text-xs font-semibold text-gray-700 mb-1'}>
              Department Name<span className={'text-rose-500 ml-0.5'}>*</span>
            </label>
            <SearchableSelect
              hidePlaceholderOption
              name={'DEPT_ID'}
              value={String(deptId || '')}
              placeholder={optionsLoading ? 'Loading...' : '--Select Department--'}
              disabled={optionsLoading || submitting}
              error={Boolean(deptError)}
              inputClassName={'h-8'}
              options={departmentOptions}
              onChange={handleDepartmentChange}
            />
            {deptError && (
              <p className={'text-[11px] text-rose-600 mt-1 font-medium'}>{deptError}</p>
            )}
          </div>

          {/* Bulk Entry Table matching provided image */}
          <div className={'overflow-x-auto'}>
            <table className={'w-full text-left border-collapse text-xs'}>
              <thead>
                <tr className={'bg-gray-100/80 border-b border-gray-200 text-gray-700 font-semibold select-none'}>
                  <th className={'py-2.5 px-2 w-10 text-center'} title={'Drag to reorder'}>
                    ≡
                  </th>
                  <th className={'py-2.5 px-3 w-14 text-center'}>SL</th>
                  <th className={'py-2.5 px-3 min-w-[280px]'}>
                    Designation Name<span className={'text-rose-500 ml-0.5'}>*</span>
                  </th>
                  <th className={'py-2.5 px-3 w-36 text-center'}>Is Active?</th>
                  <th className={'py-2.5 px-3 w-20 text-center'}>Action</th>
                </tr>
              </thead>
              <tbody className={'divide-y divide-gray-100'}>
                {rows.map((row, index) => {
                  const err = rowErrors[row._key] || {}
                  const isDragging = draggedIndex === index
                  const isDragTarget = dragOverIndex === index && draggedIndex !== index

                  const selectedOtherDesigIds = new Set(
                    rows
                      .filter((_, otherIdx) => otherIdx !== index)
                      .map((r) => String(r.DESIG_ID || '').trim())
                      .filter(Boolean),
                  )
                  const availableDesignationOptions = designationOptions.filter(
                    (opt) =>
                      String(opt.value) === String(row.DESIG_ID || '') ||
                      (!selectedOtherDesigIds.has(String(opt.value)) &&
                        !existingMappedDesigIdsForDept.has(String(opt.value))),
                  )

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

                      {/* Designation Name Dropdown */}
                      <td className={'py-2 px-3 align-top'}>
                        <SearchableSelect
                          hidePlaceholderOption
                          name={`DESIG_ID_${index}`}
                          value={String(row.DESIG_ID || '')}
                          placeholder={optionsLoading ? 'Loading...' : '--Select Designation--'}
                          disabled={optionsLoading || submitting}
                          error={Boolean(err.DESIG_ID)}
                          inputClassName={'h-8'}
                          options={availableDesignationOptions}
                          fallbackDisplay={designationNameMap.get(String(row.DESIG_ID || '')) || ''}
                          onChange={(nextVal) => handleRowChange(index, 'DESIG_ID', nextVal || '')}
                        />
                        {err.DESIG_ID && (
                          <p className={'text-[11px] text-rose-600 mt-1 font-medium'}>
                            {err.DESIG_ID}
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

          {/* Footer Action Buttons matching provided image */}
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

export default DesignationDepartmentMappingBulkCreate
