/**
 * @file Business Unit Create page.
 * Mirrors Business Group Create page design & validation flow.
 */
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getApiErrorMessage } from '../../../../api/errors'
import useMenuPermissions from '../../../../auth/useMenuPermissions'
import FormPage from '../../../../components/shared/FormPage'
import { showError, showSuccess } from '../../../../components/shared/actionAlerts'
import { businessUnitsApi } from '../api/businessUnitApi'
import BusinessUnitForm from '../components/BusinessUnitForm'
import { mapBusinessUnitToApi } from '../data/businessUnitApiMapper'
import {
  initialBusinessUnitValues,
  validateBusinessUnit,
} from '../validation/businessUnitValidation'

const defaultListPath = '/super-admin/business-unit'

function BusinessUnitCreate() {
  const navigate = useNavigate()
  const listPath = defaultListPath
  const { canList } = useMenuPermissions(defaultListPath)

  const [values, setValues] = useState(initialBusinessUnitValues)
  const [existingUnits, setExistingUnits] = useState([])
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    let active = true
    businessUnitsApi
      .list()
      .then((data) => {
        if (!active) return
        setExistingUnits(Array.isArray(data) ? data : [])
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  const existingNames = existingUnits
    .map((item) => item?.businessUnit)
    .filter(Boolean)
  const existingEmails = existingUnits
    .map((item) => item?.email)
    .filter(Boolean)

  const handleChange = (field, value) => {
    setValues((prev) => ({
      ...prev,
      [field]: value,
      ...(field === 'STATUS' ? { IS_ACTIVE: String(value) === '1' } : {}),
    }))
    if (errors[field]) {
      setErrors((prev) => {
        const copy = { ...prev }
        delete copy[field]
        return copy
      })
    }
  }

  const handleValidate = () => {
    const validation = validateBusinessUnit(values, existingNames, existingEmails)
    if (!validation.isValid) {
      setErrors(validation.errors)
      showError('Please correct the highlighted form errors.')
      return false
    }
    return true
  }

  const handleReset = () => {
    setValues(initialBusinessUnitValues)
    setErrors({})
  }

  const handleSubmit = async (e) => {
    e?.preventDefault?.()
    if (!handleValidate()) return

    setSubmitting(true)
    try {
      const payload = await mapBusinessUnitToApi(values)
      await businessUnitsApi.create(payload)
      showSuccess('Business Unit created successfully!')
      if (canList) {
        navigate(listPath)
      } else {
        handleReset()
      }
    } catch (err) {
      showError(getApiErrorMessage(err, 'Unable to create business unit.'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <FormPage
      title={'New Business Unit'}
      listTo={canList ? listPath : undefined}
      submitLabel={'Save'}
      hideActions
      onSubmit={handleSubmit}
      onValidate={handleValidate}
      submitting={submitting}
    >
      <BusinessUnitForm
        values={values}
        errors={errors}
        submitting={submitting}
        onChange={handleChange}
        onSubmit={handleSubmit}
        onReset={handleReset}
        onCancel={canList ? () => navigate(listPath) : undefined}
      />
    </FormPage>
  )
}

export default BusinessUnitCreate
