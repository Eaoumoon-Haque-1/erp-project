/** @file API-backed HrEduLevelDegreeMap edit page. */
import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { applyApiFormErrors, getApiErrorMessage } from '../../../../api/errors'
import FormPage from '../../../../components/shared/FormPage'
import { hrEduLevelsApi } from '../../hr-edu-level/api/hrEduLevelApi'
import { hrEduLevelDegreeMapsApi } from '../api/hrEduLevelDegreeMapApi'
import HrEduLevelDegreeMapEditForm from '../components/HrEduLevelDegreeMapEditForm'
import {
  mapHrEduLevelDegreeMapFromApi,
  mapHrEduLevelDegreeMapToApi,
} from '../data/hrEduLevelDegreeMapApiMapper'
import {
  HR_EDU_LEVEL_DEGREE_MAP_TABLE,
  initialDegreeEntryValues,
  validateDegreeEntry,
} from '../validation/hrEduLevelDegreeMapValidation'

const listPath = '/hris/employee-settings/hr-edu-level-degree-map'
const initialValues = { HR_EDU_LEVEL_ID: '', ...initialDegreeEntryValues }

function HrEduLevelDegreeMapEdit() {
  const { hrEduLevelDegreeMapId } = useParams()
  const navigate = useNavigate()
  const degreeNameRef = useRef(null)
  const [values, setValues] = useState(initialValues)
  const [originalValues, setOriginalValues] = useState(initialValues)
  const [levelOptions, setLevelOptions] = useState([])
  const [existingDegrees, setExistingDegrees] = useState([])
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    let active = true
    Promise.all([
      hrEduLevelDegreeMapsApi.get(hrEduLevelDegreeMapId),
      hrEduLevelDegreeMapsApi.list(),
      hrEduLevelsApi.list(),
    ])
      .then(([degree, degrees, levels]) => {
        if (!active) return
        const mapped = mapHrEduLevelDegreeMapFromApi(degree)
        setValues(mapped)
        setOriginalValues(mapped)
        setExistingDegrees(
          degrees.filter((item) => String(item.id) !== String(hrEduLevelDegreeMapId)),
        )
        setLevelOptions(
          levels
            .filter(
              (level) =>
                String(level.status ?? 1) === '1' || String(level.id) === mapped.HR_EDU_LEVEL_ID,
            )
            .map((level) => ({
              value: String(level.id),
              label: level.eduLevelName ?? level.levelOfEdu,
            })),
        )
      })
      .catch((error) => {
        if (active) getApiErrorMessage(error, 'Unable to load Degree.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [hrEduLevelDegreeMapId])

  const handleChange = (event) => {
    const { name, type, value, checked } = event.target
    setValues((current) => ({
      ...current,
      [name]: type === 'checkbox' ? (checked ? '1' : '0') : value,
    }))
    setErrors((current) => ({ ...current, [name]: undefined }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    const duplicates = existingDegrees
      .filter((degree) => String(degree.hrEduLevelId ?? degree.levelOfEduId) === values.HR_EDU_LEVEL_ID)
      .map((degree) => ({ DEGREE_NAME: degree.degreeName }))
    const result = validateDegreeEntry(values, duplicates)
    const nextValues = { ...values, ...result.values }
    const nextErrors = { ...result.errors }
    if (!values.HR_EDU_LEVEL_ID) nextErrors.HR_EDU_LEVEL_ID = 'Level of Education is required.'
    setValues(nextValues)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    setSubmitting(true)
    try {
      await hrEduLevelDegreeMapsApi.update(
        hrEduLevelDegreeMapId,
        mapHrEduLevelDegreeMapToApi(nextValues),
      )
      navigate(listPath)
    } catch (error) {
      applyApiFormErrors(error, setErrors, 'Unable to update Degree.', {
        hrEduLevelId: 'HR_EDU_LEVEL_ID',
        levelOfEduId: 'HR_EDU_LEVEL_ID',
        degreeName: 'DEGREE_NAME',
        shortName: 'SHORT_NAME',
        sortOrder: 'SORT_ORDER',
        status: 'STATUS',
      })
    } finally {
      setSubmitting(false)
    }
  }

  const handleReset = () => {
    setValues(originalValues)
    setErrors({})
    requestAnimationFrame(() => degreeNameRef.current?.focus())
  }

  return (
    <FormPage
      title={'Degree & Education Mapping Edit'}
      listTo={listPath}
      tableName={HR_EDU_LEVEL_DEGREE_MAP_TABLE}
      onSubmit={handleSubmit}
      onReset={handleReset}
      submitLabel={'Update'}
      submitting={submitting}
    >
      <HrEduLevelDegreeMapEditForm
        values={values}
        errors={errors}
        levelOptions={levelOptions}
        loadingLevels={loading}
        degreeNameRef={degreeNameRef}
        onChange={handleChange}
      />
    </FormPage>
  )
}

export default HrEduLevelDegreeMapEdit
