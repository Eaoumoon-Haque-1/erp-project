/** @file API-backed batch-style HrEduLevelDegreeMap create page. */
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { applyApiFormErrors, getApiErrorMessage } from '../../../../api/errors'
import FormPage from '../../../../components/shared/FormPage'
import { getNextSortOrder } from '../../../../utils/sortOrder'
import { hrEduLevelsApi } from '../../hr-edu-level/api/hrEduLevelApi'
import { hrEduLevelDegreeMapsApi } from '../api/hrEduLevelDegreeMapApi'
import HrEduLevelDegreeMapForm from '../components/HrEduLevelDegreeMapForm'
import { mapHrEduLevelDegreeMapToApi } from '../data/hrEduLevelDegreeMapApiMapper'
import {
  HR_EDU_LEVEL_DEGREE_MAP_TABLE,
  initialDegreeEntryValues,
  validateDegreeEntry,
  validateDegreeSubmission,
} from '../validation/hrEduLevelDegreeMapValidation'

const listPath = '/hris/employee-settings/hr-edu-level-degree-map'
let nextRowId = 0

function HrEduLevelDegreeMapCreate() {
  const navigate = useNavigate()
  const degreeNameRef = useRef(null)
  const [hrEduLevelId, setHrEduLevelId] = useState('')
  const [levelOptions, setLevelOptions] = useState([])
  const [existingDegrees, setExistingDegrees] = useState([])
  const [entryValues, setEntryValues] = useState(initialDegreeEntryValues)
  const [rows, setRows] = useState([])
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    let active = true
    Promise.all([hrEduLevelsApi.list(), hrEduLevelDegreeMapsApi.list()])
      .then(([levels, degrees]) => {
        if (!active) return
        setLevelOptions(
          levels
            .filter((level) => String(level.status ?? 1) === '1')
            .map((level) => ({
              value: String(level.id),
              label: level.eduLevelName ?? level.levelOfEdu,
            })),
        )
        setExistingDegrees(degrees)
      })
      .catch((error) => {
        if (active) getApiErrorMessage(error, 'Unable to load Degree options.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const getDegreeLevelId = (degree) => String(degree.hrEduLevelId ?? degree.levelOfEduId ?? '')

  const existingRowsForLevel = existingDegrees
    .filter((degree) => getDegreeLevelId(degree) === hrEduLevelId)
    .map((degree) => ({ DEGREE_NAME: degree.degreeName }))

  const handleLevelChange = (event) => {
    const nextLevelId = event.target.value
    const recordsForLevel = [
      ...existingDegrees.filter((degree) => getDegreeLevelId(degree) === nextLevelId),
      ...rows.filter((row) => row.HR_EDU_LEVEL_ID === nextLevelId),
    ]
    setHrEduLevelId(nextLevelId)
    setEntryValues((current) => ({
      ...current,
      SORT_ORDER: getNextSortOrder(recordsForLevel),
    }))
    setErrors((current) => ({ ...current, HR_EDU_LEVEL_ID: undefined }))
  }

  const handleEntryChange = (event) => {
    const { name, type, value, checked } = event.target
    setEntryValues((current) => ({
      ...current,
      [name]: type === 'checkbox' ? (checked ? '1' : '0') : value,
    }))
    setErrors((current) => ({ ...current, [name]: undefined, DEGREES: undefined }))
  }

  const handleAdd = () => {
    if (!hrEduLevelId) {
      setErrors((current) => ({ ...current, HR_EDU_LEVEL_ID: 'Level of Education is required.' }))
      return
    }
    const result = validateDegreeEntry(entryValues, [...existingRowsForLevel, ...rows])
    setEntryValues(result.values)
    setErrors((current) => ({ ...current, ...result.errors }))
    if (!result.isValid) return

    nextRowId += 1
    const nextRow = {
      ID: `degree-row-${nextRowId}`,
      HR_EDU_LEVEL_ID: hrEduLevelId,
      ...result.values,
    }
    setRows((current) => [...current, nextRow])
    setEntryValues({
      ...initialDegreeEntryValues,
      SORT_ORDER: getNextSortOrder([
        ...existingDegrees.filter((degree) => getDegreeLevelId(degree) === hrEduLevelId),
        ...rows.filter((row) => row.HR_EDU_LEVEL_ID === hrEduLevelId),
        nextRow,
      ]),
    })
    setErrors({})
    requestAnimationFrame(() => degreeNameRef.current?.focus())
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    const result = validateDegreeSubmission(hrEduLevelId, rows)
    setErrors((current) => ({ ...current, ...result.errors }))
    if (!result.isValid) return

    setSubmitting(true)
    for (let index = 0; index < rows.length; index += 1) {
      const row = rows[index]
      try {
        await hrEduLevelDegreeMapsApi.create(mapHrEduLevelDegreeMapToApi(row))
      } catch (error) {
        const savedCount = index
        const fallback = savedCount > 0
          ? `${savedCount} degree(s) were saved. Unable to save ${row.DEGREE_NAME}.`
          : `Unable to create ${row.DEGREE_NAME}.`
        const mergeErrors = (update) => {
          const resolved = typeof update === 'function' ? update({}) : update
          setErrors((current) => ({ ...current, ...resolved }))
        }
        applyApiFormErrors(error, mergeErrors, fallback, {
          hrEduLevelId: 'HR_EDU_LEVEL_ID',
          levelOfEduId: 'HR_EDU_LEVEL_ID',
          degreeName: 'DEGREE_NAME',
          shortName: 'SHORT_NAME',
          sortOrder: 'SORT_ORDER',
          status: 'STATUS',
        })
        if (savedCount > 0) setRows((current) => current.slice(index))
        setSubmitting(false)
        return
      }
    }
    navigate(listPath)
  }

  const handleReset = () => {
    setHrEduLevelId('')
    setEntryValues({ ...initialDegreeEntryValues, SORT_ORDER: '1' })
    setRows([])
    setErrors({})
    requestAnimationFrame(() => degreeNameRef.current?.focus())
  }

  return (
    <FormPage
      title={'Degree & Education Mapping Create'}
      listTo={listPath}
      tableName={HR_EDU_LEVEL_DEGREE_MAP_TABLE}
      onSubmit={handleSubmit}
      onReset={handleReset}
      submitting={submitting}
    >
      <HrEduLevelDegreeMapForm
        hrEduLevelId={hrEduLevelId}
        levelOfEducationOptions={levelOptions}
        levelsLoading={loading}
        entryValues={entryValues}
        errors={errors}
        rows={rows}
        degreeNameRef={degreeNameRef}
        onLevelChange={handleLevelChange}
        onEntryChange={handleEntryChange}
        onAdd={handleAdd}
        onRemove={(id) => setRows((current) => current.filter((row) => row.ID !== id))}
      />
    </FormPage>
  )
}

export default HrEduLevelDegreeMapCreate
