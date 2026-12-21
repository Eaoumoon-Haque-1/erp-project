/** @file API-backed HR Lookup Value create page. */
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { applyApiFormErrors, getApiErrorMessage } from '../../../../api/errors'
import useAuth from '../../../../auth/useAuth'
import FormPage from '../../../../components/shared/FormPage'
import useBusinessOptions from '../../../../hooks/useBusinessOptions'
import { getNextSortOrder } from '../../../../utils/sortOrder'
import { hrLookupTypesApi } from '../../hr-lookup-type/api/hrLookupTypeApi'
import { hrLookupValuesApi } from '../api/hrLookupValueApi'
import HrLookupValueForm from '../components/HrLookupValueForm'
import { mapHrLookupValueToApi } from '../data/hrLookupValueApiMapper'
import {
  LOOKUP_VALUE_TABLE,
  initialHrLookupValueValues,
  validateHrLookupValue,
} from '../validation/hrLookupValueValidation'

const listPath = '/hris/hr-lookup-settings/hr-lookup-value'

function HrLookupValueCreate() {
  const navigate = useNavigate()
  const { session } = useAuth()
  const typeRef = useRef(null)
  const [values, setValues] = useState(initialHrLookupValueValues)
  const [errors, setErrors] = useState({})
  const [typeOptions, setTypeOptions] = useState([])
  const [existingRecords, setExistingRecords] = useState([])
  const [message, setMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const { groupOptions } = useBusinessOptions('', { loadUnits: false })

  useEffect(() => {
    let active = true
    Promise.all([hrLookupTypesApi.list(), hrLookupValuesApi.list()])
      .then(([types, lookupValues]) => {
        if (!active) return
        setTypeOptions(types
          .filter((record) => String(record.status ?? 1) === '1')
          .map((record) => ({
            value: String(record.id),
            label: record.typeName,
            typeCode: record.typeCode ?? record.code ?? '',
          })))
        setExistingRecords(lookupValues)
      })
      .catch((error) => {
        if (active) setMessage(getApiErrorMessage(error, 'Unable to load HR Lookup Types.'))
      })
    return () => {
      active = false
    }
  }, [])

  const handleChange = (event) => {
    const { name, type, value, checked } = event.target
    setValues((current) => {
      const next = {
        ...current,
        [name]: type === 'checkbox' ? (checked ? '1' : '0') : value,
      }
      if (name === 'TYPE_NAME_ID') {
        const selectedType = typeOptions.find((opt) => String(opt.value) === String(value))
        next.TYPE_CODE = selectedType?.typeCode ?? ''
      }
      if (['BG_ID', 'TYPE_NAME_ID'].includes(name)) {
        next.SORT_ORDER = getNextSortOrder(existingRecords.filter((record) => (
          String(record.bgId) === String(next.BG_ID)
          && String(record.typeNameId ?? record.typeId) === String(next.TYPE_NAME_ID)
        )))
      }
      return next
    })
    setErrors((current) => ({ ...current, [name]: undefined }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    const result = validateHrLookupValue({
      ...values,
      BU_ID: values.BU_ID || String(session?.buId ?? session?.businessUnitId ?? '1'),
    })
    setValues(result.values)
    setErrors(result.errors)
    if (!result.isValid) {
      requestAnimationFrame(() => document.querySelector('[aria-invalid="true"]')?.focus())
      return
    }

    setSubmitting(true)
    setMessage('')
    try {
      await hrLookupValuesApi.create(mapHrLookupValueToApi(result.values))
      navigate(listPath)
    } catch (error) {
      setMessage(applyApiFormErrors(error, setErrors, 'Unable to create HR Lookup Value.'))
    } finally {
      setSubmitting(false)
    }
  }

  const handleReset = () => {
    setValues({ ...initialHrLookupValueValues, SORT_ORDER: '1' })
    setErrors({})
    setMessage('')
    requestAnimationFrame(() => typeRef.current?.focus())
  }

  return (
    <FormPage
      title={'HR Lookup Value Create'}
      listTo={listPath}
      tableName={LOOKUP_VALUE_TABLE}
      onSubmit={handleSubmit}
      onReset={handleReset}
      message={message}
      submitting={submitting}
    >
      <HrLookupValueForm
        values={values}
        errors={errors}
        businessGroupOptions={groupOptions}
        hrLookupTypeOptions={typeOptions}
        typeRef={typeRef}
        onChange={handleChange}
      />
    </FormPage>
  )
}

export default HrLookupValueCreate
