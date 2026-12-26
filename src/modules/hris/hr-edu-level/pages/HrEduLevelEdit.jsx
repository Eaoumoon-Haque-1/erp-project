/** @file API-backed HR Education Level edit page. */
import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { applyApiFormErrors, getApiErrorMessage } from '../../../../api/errors'
import FormPage from '../../../../components/shared/FormPage'
import { hrEduLevelsApi } from '../api/hrEduLevelApi'
import HrEduLevelForm from '../components/HrEduLevelForm'
import {
  mapHrEduLevelFromApi,
  mapHrEduLevelToApi,
} from '../data/hrEduLevelApiMapper'
import {
  HR_EDU_LEVEL_TABLE,
  initialHrEduLevelValues,
  validateHrEduLevel,
} from '../validation/hrEduLevelValidation'

const listPath = '/hris/employee-settings/hr-edu-level'

function HrEduLevelEdit() {
  const { hrEduLevelId } = useParams()
  const navigate = useNavigate()
  const eduLevelRef = useRef(null)
  const [values, setValues] = useState(initialHrEduLevelValues)
  const [originalValues, setOriginalValues] = useState(initialHrEduLevelValues)
  const [existingRecords, setExistingRecords] = useState([])
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    let active = true
    Promise.all([
      hrEduLevelsApi.get(hrEduLevelId),
      hrEduLevelsApi.list(),
    ])
      .then(([record, records]) => {
        if (!active) return
        const mapped = mapHrEduLevelFromApi(record)
        setValues(mapped)
        setOriginalValues(mapped)
        setExistingRecords(
          records.filter((item) => String(item.id) !== String(hrEduLevelId)),
        )
      })
      .catch((error) => {
        if (active) setMessage(getApiErrorMessage(error, 'Unable to load Level of Education.'))
      })
    return () => {
      active = false
    }
  }, [hrEduLevelId])

  const handleChange = (event) => {
    if (!event?.target) return
    const { name, type, value, checked } = event.target
    setValues((current) => ({
      ...current,
      [name]: type === 'checkbox' ? (checked ? '1' : '0') : value,
    }))
    setErrors((current) => ({ ...current, [name]: undefined }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    const result = validateHrEduLevel(
      values,
      existingRecords.map((record) => record.eduLevelName),
    )
    setValues(result.values)
    setErrors(result.errors)
    if (!result.isValid) {
      requestAnimationFrame(() => document.querySelector('[aria-invalid="true"]')?.focus())
      return
    }

    setSubmitting(true)
    setMessage('')
    try {
      await hrEduLevelsApi.update(hrEduLevelId, mapHrEduLevelToApi(result.values))
      navigate(listPath)
    } catch (error) {
      setMessage(
        applyApiFormErrors(error, setErrors, 'Unable to update Level of Education.', {
          eduLevelName: 'EDU_LEVEL_NAME',
          shortName: 'SHORT_NAME',
          sortOrder: 'SORT_ORDER',
        }),
      )
    } finally {
      setSubmitting(false)
    }
  }

  const handleReset = () => {
    setValues(originalValues)
    setErrors({})
    setMessage('')
    requestAnimationFrame(() => eduLevelRef.current?.focus())
  }

  return (
    <FormPage
      title={'Level of Education Edit'}
      listTo={listPath}
      tableName={HR_EDU_LEVEL_TABLE}
      onSubmit={handleSubmit}
      onReset={handleReset}
      submitLabel={'Update'}
      submitting={submitting}
      message={message}
    >
      <HrEduLevelForm
        values={values}
        errors={errors}
        eduLevelRef={eduLevelRef}
        onChange={handleChange}
      />
    </FormPage>
  )
}

export default HrEduLevelEdit
