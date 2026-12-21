/**
 * @file HR Lookup Data page for HR Lookup Type & Values (hr_lookup_type / hr_lookup_value).
 * Mirrors EmploymentTypeSetupData layout, checkbox rules, Reset, confirmation, and Add To DB sync.
 */
import { useEffect, useState } from 'react'
import { getApiErrorMessage } from '../../../../api/errors'
import useAuth from '../../../../auth/useAuth'
import FormPage from '../../../../components/shared/FormPage'
import { confirmAction, showError, showSuccess } from '../../../../components/shared/actionAlerts'
import { hrLookupTypesApi } from '../api/hrLookupTypeApi'

const listPath = '/hris/hr-lookup-settings/hr-lookup-type'

const SETUP_BLOCKS = [
  {
    typeName: 'Nationality',
    typeCode: 'N001',
    items: [
      { number: 1, value: 'Bangladeshi' },
      { number: 2, value: 'Indian' },
      { number: 3, value: 'Pakistani' },
      { number: 4, value: 'Afghan' },
      { number: 5, value: 'Bhutanese' },
      { number: 6, value: 'Maldivian' },
      { number: 7, value: 'Nepali' },
      { number: 8, value: 'Sri Lankan' },
      { number: 9, value: 'Chinese' },
      { number: 10, value: 'Japanese' },
    ],
  },
  {
    typeName: 'Country',
    typeCode: 'C001',
    items: [
      { number: 1, value: 'Bangladesh' },
      { number: 2, value: 'India' },
      { number: 3, value: 'Pakistan' },
      { number: 4, value: 'Afghanistan' },
      { number: 5, value: 'Bhutan' },
      { number: 6, value: 'Maldives' },
      { number: 7, value: 'Nepal' },
      { number: 8, value: 'Sri Lanka' },
      { number: 9, value: 'China' },
      { number: 10, value: 'Japan' },
    ],
  },
]

function extractSelectedByType(records = []) {
  const list = Array.isArray(records) ? records : records?.content || records?.data || []
  const result = {}

  SETUP_BLOCKS.forEach((block) => {
    const targetType = list.find(
      (item) =>
        String(item?.typeName ?? '').trim().toLowerCase() === block.typeName.toLowerCase(),
    )
    const lookupValues = Array.isArray(targetType?.lookupValues) ? targetType.lookupValues : []
    const managedKeys = new Set(block.items.map((item) => item.value.toLowerCase()))
    const presentKeys = new Set(
      lookupValues
        .map((v) => String(v?.value ?? '').trim().toLowerCase())
        .filter((key) => managedKeys.has(key)),
    )
    result[block.typeName] = block.items
      .map((item) => item.value)
      .filter((val) => presentKeys.has(val.toLowerCase()))
  })

  return result
}

function emptySelectionState() {
  return Object.fromEntries(SETUP_BLOCKS.map((block) => [block.typeName, []]))
}

function HrLookupTypeSetupData() {
  const { session } = useAuth()
  const sessionBgId = String(session?.bgId ?? session?.businessGroupId ?? '').trim()
  const sessionBuId = String(session?.buId ?? session?.businessUnitId ?? '').trim()

  const [selectedByType, setSelectedByType] = useState(emptySelectionState)
  const [savedByType, setSavedByType] = useState(emptySelectionState)
  const [loading, setLoading] = useState(true)
  const [submittingType, setSubmittingType] = useState(null)

  useEffect(() => {
    let active = true
    setLoading(true)

    const effectiveBgId = sessionBgId || '1'
    const effectiveBuId = sessionBuId || '1'

    hrLookupTypesApi
      .list({ bgId: effectiveBgId, buId: effectiveBuId })
      .then((records) => {
        if (!active) return
        const scoped = (Array.isArray(records) ? records : []).filter(
          (item) =>
            String(item?.buId ?? '') === effectiveBuId &&
            (!sessionBgId || String(item?.bgId ?? '') === effectiveBgId),
        )
        const existingSelection = extractSelectedByType(scoped)
        setSelectedByType(existingSelection)
        setSavedByType(existingSelection)
      })
      .catch((err) => {
        if (!active) return
        showError(getApiErrorMessage(err, 'Unable to load existing HR lookup data.'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [sessionBgId, sessionBuId])

  const handleToggleBlock = (block, checked) => {
    const allValues = block.items.map((item) => item.value)
    setSelectedByType((prev) => ({
      ...prev,
      [block.typeName]: checked ? allValues : [],
    }))
  }

  const handleToggleItem = (block, value) => {
    const orderedValues = block.items.map((item) => item.value)
    setSelectedByType((prev) => {
      const current = prev[block.typeName] || []
      const next = current.includes(value)
        ? current.filter((item) => item !== value)
        : orderedValues.filter((item) => item === value || current.includes(item))
      return {
        ...prev,
        [block.typeName]: next,
      }
    })
  }

  const handleResetBlock = (typeName) => {
    setSelectedByType((prev) => ({
      ...prev,
      [typeName]: savedByType[typeName] || [],
    }))
  }

  const handleAddBlockToDb = async (block) => {
    if (submittingType) return
    const selectedValues = selectedByType[block.typeName] || []
    const savedValues = savedByType[block.typeName] || []
    if (selectedValues.length === 0 && savedValues.length === 0) {
      showError(`Please select at least one ${block.typeName} item.`)
      return
    }

    const confirmed = await confirmAction({
      title: `Save ${block.typeName} Data?`,
      text: `This will insert newly checked ${block.typeName} values and delete unchecked ${block.typeName} setup values from the database.`,
    })
    if (!confirmed) return

    const effectiveBgId = Number(sessionBgId || '1')
    const effectiveBuId = Number(sessionBuId || '1')

    setSubmittingType(block.typeName)
    try {
      const response = await hrLookupTypesApi.syncSetupData({
        bgId: effectiveBgId,
        buId: effectiveBuId,
        typeName: block.typeName,
        typeCode: block.typeCode,
        selectedValues,
        managedValues: block.items.map((item) => item.value),
      })

      const extracted = Array.isArray(response?.records)
        ? extractSelectedByType(response.records)[block.typeName] || []
        : selectedValues

      setSelectedByType((prev) => ({ ...prev, [block.typeName]: extracted }))
      setSavedByType((prev) => ({ ...prev, [block.typeName]: extracted }))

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
      showError(getApiErrorMessage(err, `Failed to save ${block.typeName} data.`))
    } finally {
      setSubmittingType(null)
    }
  }

  return (
    <FormPage
      title={'HR Lookup Data'}
      backTo={listPath}
      backLabel={'Back to List'}
      hideCreate={true}
      hideActions={true}
    >
      <div className={'w-full bg-white rounded-lg border border-gray-200 shadow-sm p-6'}>
        {loading ? (
          <div className={'py-8 text-center text-sm text-gray-500'}>
            Loading lookup data...
          </div>
        ) : (
          <div className={'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 items-stretch'}>
            {SETUP_BLOCKS.map((block) => {
              const selectedValues = selectedByType[block.typeName] || []
              const isBlockChecked = selectedValues.length > 0
              const isSubmittingThis = submittingType === block.typeName
              const isBusy = Boolean(submittingType)

              return (
                <div
                  key={block.typeName}
                  className={'rounded-md border border-gray-200 bg-white p-4 flex flex-col'}
                >
                  {/* Lookup Type Header Checkbox */}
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
                    <span>{block.typeName}</span>
                  </label>

                  {/* Numbered Lookup Value Items */}
                  <div className={'space-y-3 mb-4'}>
                    {block.items.map((item) => {
                      const checked = selectedValues.includes(item.value)
                      return (
                        <label
                          key={item.value}
                          className={
                            'flex items-center gap-3 text-sm font-normal text-gray-800 cursor-pointer select-none hover:text-gray-950'
                          }
                        >
                          <input
                            type={'checkbox'}
                            className={'h-4 w-4 rounded border-gray-300 accent-[#0d6efd] cursor-pointer shrink-0'}
                            checked={checked}
                            disabled={isBusy}
                            onChange={() => handleToggleItem(block, item.value)}
                          />
                          <span>
                            {item.number}. {item.value}
                          </span>
                        </label>
                      )
                    })}
                  </div>

                  {/* Per-Block Reset & Add To DB Actions */}
                  <div className={'mt-auto pt-3 border-t border-gray-100 flex items-center gap-2'}>
                    <button
                      type={'button'}
                      onClick={() => handleResetBlock(block.typeName)}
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

export default HrLookupTypeSetupData
