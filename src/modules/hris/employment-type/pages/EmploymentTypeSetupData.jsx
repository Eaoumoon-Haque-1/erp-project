/**
 * @file Employee Setup Data page for Employment Type (hr_employment_type).
 * Displays 4 side-by-side category blocks (Employee Type, Probation Status,
 * Work Schedule, Employment Status) and syncs checked items in a single transaction
 * without editing or deleting external records created elsewhere.
 */
import { useEffect, useState } from 'react'
import { getApiErrorMessage } from '../../../../api/errors'
import useAuth from '../../../../auth/useAuth'
import FormPage from '../../../../components/shared/FormPage'
import { confirmAction, showError, showSuccess } from '../../../../components/shared/actionAlerts'
import { employmentTypesApi } from '../api/employmentTypeApi'

const listPath = '/hris/employee-settings/employment-type'

const SETUP_BLOCKS = [
  {
    category: 'Employee Type',
    items: [
      { number: 1, typeName: 'Permanent' },
      { number: 2, typeName: 'Probationary' },
      { number: 3, typeName: 'Contractual' },
      { number: 4, typeName: 'Temporary' },
      { number: 5, typeName: 'Intern' },
      { number: 6, typeName: 'Consultant' },
      { number: 7, typeName: 'Freelance' },
    ],
  },
  {
    category: 'Probation Status',
    items: [
      { number: 1, typeName: 'Not Applicable' },
      { number: 2, typeName: 'Not Started' },
      { number: 3, typeName: 'In Progress' },
      { number: 4, typeName: 'Completed' },
      { number: 5, typeName: 'Confirmed' },
      { number: 6, typeName: 'Extended' },
      { number: 7, typeName: 'Failed' },
      { number: 8, typeName: 'Terminated' },
    ],
  },
  {
    category: 'Work Schedule',
    items: [
      { number: 1, typeName: 'Full Time' },
      { number: 2, typeName: 'Part Time' },
      { number: 3, typeName: 'Day Shift' },
      { number: 4, typeName: 'Night Shift' },
      { number: 5, typeName: 'Rotational Shift' },
      { number: 6, typeName: 'Flexibe Shift' },
      { number: 7, typeName: 'Remote Work' },
      { number: 8, typeName: 'Hybrid Work' },
      { number: 9, typeName: 'Weekend Shift' },
      { number: 10, typeName: 'On Call' },
    ],
  },
  {
    category: 'Employment Status',
    items: [
      { number: 1, typeName: 'Active' },
      { number: 2, typeName: 'Inactive' },
      { number: 3, typeName: 'Resigned' },
      { number: 4, typeName: 'Terminated' },
      { number: 5, typeName: 'Retired' },
      { number: 6, typeName: 'On Leave' },
      { number: 7, typeName: 'Suspended' },
    ],
  },
]

function extractSelectedByCategory(records = []) {
  const list = Array.isArray(records) ? records : records?.content || records?.data || []
  const result = {}

  SETUP_BLOCKS.forEach((block) => {
    const catKey = block.category.toLowerCase()
    const managedKeys = new Set(block.items.map((item) => item.typeName.toLowerCase()))
    const presentKeys = new Set(
      list
        .filter((item) => String(item?.category ?? '').trim().toLowerCase() === catKey)
        .map((item) => String(item?.typeName ?? item?.type_name ?? '').trim().toLowerCase())
        .filter((key) => managedKeys.has(key)),
    )
    result[block.category] = block.items
      .map((item) => item.typeName)
      .filter((name) => presentKeys.has(name.toLowerCase()))
  })

  return result
}

function emptySelectionState() {
  return Object.fromEntries(SETUP_BLOCKS.map((block) => [block.category, []]))
}

function EmploymentTypeSetupData() {
  const { session } = useAuth()
  const sessionBgId = String(session?.bgId ?? session?.businessGroupId ?? '').trim()
  const sessionBuId = String(session?.buId ?? session?.businessUnitId ?? '').trim()

  const [selectedByCategory, setSelectedByCategory] = useState(emptySelectionState)
  const [savedByCategory, setSavedByCategory] = useState(emptySelectionState)
  const [loading, setLoading] = useState(true)
  const [submittingCategory, setSubmittingCategory] = useState(null)

  useEffect(() => {
    let active = true
    setLoading(true)

    const effectiveBgId = sessionBgId || '1'
    const effectiveBuId = sessionBuId || '1'

    employmentTypesApi
      .list({ bgId: effectiveBgId, buId: effectiveBuId })
      .then((records) => {
        if (!active) return
        const scoped = (Array.isArray(records) ? records : []).filter(
          (item) =>
            String(item?.bgId ?? '') === effectiveBgId &&
            String(item?.buId ?? '') === effectiveBuId,
        )
        const existingSelection = extractSelectedByCategory(scoped)
        setSelectedByCategory(existingSelection)
        setSavedByCategory(existingSelection)
      })
      .catch((err) => {
        if (!active) return
        showError(getApiErrorMessage(err, 'Unable to load existing employee setup data.'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [sessionBgId, sessionBuId])

  const handleToggleBlock = (block, checked) => {
    const allNames = block.items.map((item) => item.typeName)
    setSelectedByCategory((prev) => ({
      ...prev,
      [block.category]: checked ? allNames : [],
    }))
  }

  const handleToggleItem = (block, typeName) => {
    const orderedNames = block.items.map((item) => item.typeName)
    setSelectedByCategory((prev) => {
      const current = prev[block.category] || []
      const next = current.includes(typeName)
        ? current.filter((name) => name !== typeName)
        : orderedNames.filter((name) => name === typeName || current.includes(name))
      return {
        ...prev,
        [block.category]: next,
      }
    })
  }

  const handleResetBlock = (category) => {
    setSelectedByCategory((prev) => ({
      ...prev,
      [category]: savedByCategory[category] || [],
    }))
  }

  const handleAddBlockToDb = async (block) => {
    if (submittingCategory) return
    const selectedNames = selectedByCategory[block.category] || []
    const savedNames = savedByCategory[block.category] || []
    if (selectedNames.length === 0 && savedNames.length === 0) {
      showError(`Please select at least one ${block.category} item.`)
      return
    }

    const confirmed = await confirmAction({
      title: `Save ${block.category} Data?`,
      text: `This will insert newly checked ${block.category} items and delete unchecked ${block.category} setup items from the database.`,
    })
    if (!confirmed) return

    const effectiveBgId = Number(sessionBgId || '1')
    const effectiveBuId = Number(sessionBuId || '1')

    setSubmittingCategory(block.category)
    try {
      const response = await employmentTypesApi.syncSetupData({
        bgId: effectiveBgId,
        buId: effectiveBuId,
        category: block.category,
        selectedTypeNames: selectedNames,
        managedTypeNames: block.items.map((item) => item.typeName),
      })

      const extracted = Array.isArray(response?.records)
        ? extractSelectedByCategory(response.records)[block.category] || []
        : selectedNames

      setSelectedByCategory((prev) => ({ ...prev, [block.category]: extracted }))
      setSavedByCategory((prev) => ({ ...prev, [block.category]: extracted }))

      const insertedCount = response?.createdCount ?? 0
      const deletedCount = response?.deletedCount ?? 0
      const updatedCount = response?.updatedCount ?? 0
      const summaryParts = [
        `${insertedCount} data inserted`,
        `${deletedCount} data deleted`,
      ]
      if (updatedCount > 0) {
        summaryParts.push(`${updatedCount} data updated`)
      }
      await showSuccess(`${summaryParts.join(', ')}.`)
    } catch (err) {
      showError(getApiErrorMessage(err, `Failed to save ${block.category} data.`))
    } finally {
      setSubmittingCategory(null)
    }
  }

  return (
    <FormPage
      title={'Employee Setup Data'}
      backTo={listPath}
      backLabel={'Back to List'}
      hideCreate={true}
      hideActions={true}
    >
      <div className={'w-full bg-white rounded-lg border border-gray-200 shadow-sm p-6'}>
        {loading ? (
          <div className={'py-8 text-center text-sm text-gray-500'}>
            Loading setup data...
          </div>
        ) : (
          <div className={'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 items-stretch'}>
            {SETUP_BLOCKS.map((block) => {
              const selectedNames = selectedByCategory[block.category] || []
              const isBlockChecked = selectedNames.length > 0
              const isSubmittingThis = submittingCategory === block.category
              const isBusy = Boolean(submittingCategory)

              return (
                <div
                  key={block.category}
                  className={'rounded-md border border-gray-200 bg-white p-4 flex flex-col'}
                >
                  {/* Category Header Checkbox */}
                  <label
                    className={
                      'flex items-center gap-3 text-[15px] font-bold text-gray-900 cursor-pointer select-none pb-3 mb-3 border-b border-gray-200'
                    }
                  >
                    <input
                      type={'checkbox'}
                      className={'h-4 w-4 rounded border-gray-300 accent-[#0d6efd] cursor-pointer shrink-0'}
                      checked={isBlockChecked}
                      disabled={isBusy}
                      onChange={(e) => handleToggleBlock(block, e.target.checked)}
                    />
                    <span>{block.category}</span>
                  </label>

                  {/* Numbered Category Items */}
                  <div className={'space-y-3 mb-4'}>
                    {block.items.map((item) => {
                      const checked = selectedNames.includes(item.typeName)
                      return (
                        <label
                          key={item.typeName}
                          className={
                            'flex items-center gap-3 text-sm font-normal text-gray-800 cursor-pointer select-none hover:text-gray-950'
                          }
                        >
                          <input
                            type={'checkbox'}
                            className={'h-4 w-4 rounded border-gray-300 accent-[#0d6efd] cursor-pointer shrink-0'}
                            checked={checked}
                            disabled={isBusy}
                            onChange={() => handleToggleItem(block, item.typeName)}
                          />
                          <span>
                            {item.number}. {item.typeName}
                          </span>
                        </label>
                      )
                    })}
                  </div>

                  {/* Per-Block Reset & Add To DB Actions */}
                  <div className={'mt-auto pt-3 border-t border-gray-100 flex items-center gap-2'}>
                    <button
                      type={'button'}
                      onClick={() => handleResetBlock(block.category)}
                      disabled={isBusy}
                      className={
                        'px-3 py-1.5 text-xs font-medium text-gray-700 bg-white hover:bg-gray-50 border border-gray-300 rounded shadow-xs transition-colors cursor-pointer disabled:opacity-50'
                      }
                    >
                      Reset
                    </button>
                    <button
                      type={'button'}
                      onClick={() => handleAddBlockToDb(block)}
                      disabled={isBusy}
                      className={
                        'inline-flex items-center px-3.5 py-1.5 text-xs font-semibold rounded bg-[#1565c0] hover:bg-[#0e4d9c] text-white shadow-xs focus:outline-none disabled:opacity-50 transition-colors cursor-pointer'
                      }
                    >
                      {isSubmittingThis ? 'Submitting...' : 'Add To DB'}
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </FormPage>
  )
}

export default EmploymentTypeSetupData
