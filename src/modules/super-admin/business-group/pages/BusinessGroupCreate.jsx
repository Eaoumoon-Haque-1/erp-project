/**
 * @file Business Group Create page (mirrors ItemBrandCreate).
 */
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getApiErrorMessage } from '../../../../api/errors'
import useMenuPermissions from '../../../../auth/useMenuPermissions'
import FormPage from '../../../../components/shared/FormPage'
import { showError, showSuccess } from '../../../../components/shared/actionAlerts'
import { businessGroupsApi } from '../api/businessGroupApi'
import BusinessGroupForm from '../components/BusinessGroupForm'
import { mapBusinessGroupToApi } from '../data/businessGroupApiMapper'
import {
  initialBusinessGroupValues,
  validateBusinessGroup,
} from '../validation/businessGroupValidation'

const defaultListPath = '/super-admin/business-group'

function BusinessGroupCreate() {
  const navigate = useNavigate()
  const listPath = defaultListPath
  const { canList } = useMenuPermissions(defaultListPath)

  const groupNameRef = useRef(null)
  const logoInputRef = useRef(null)
  const [values, setValues] = useState(initialBusinessGroupValues)
  const [existingGroupNames, setExistingGroupNames] = useState([])
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    let active = true
    businessGroupsApi
      .list()
      .then((records) => {
        if (!active) return
        setExistingGroupNames(
          (Array.isArray(records) ? records : [])
            .map((r) => String(r?.groupName ?? '').trim())
            .filter(Boolean),
        )
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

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

  const handleValidate = () => {
    const validation = validateBusinessGroup(values, existingGroupNames)
    if (!validation.isValid) {
      setErrors(validation.errors)
      showError('Please correct the highlighted form errors.')
      if (validation.errors.GROUP_NAME) groupNameRef.current?.focus()
      return false
    }
    return true
  }

  const handleSubmit = async (e) => {
    e?.preventDefault?.()

    if (!handleValidate()) return

    setSubmitting(true)
    try {
      const payload = await mapBusinessGroupToApi(values)
      await businessGroupsApi.create(payload)
      showSuccess('Business Group created successfully!')
      if (canList) {
        navigate(listPath)
      } else {
        handleReset()
      }
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Unable to create business group.')
      showError(msg)
    } finally {
      setSubmitting(false)
    }
  }

  const handleReset = () => {
    setValues(initialBusinessGroupValues)
    setErrors({})
    if (logoInputRef.current) logoInputRef.current.value = ''
    requestAnimationFrame(() => groupNameRef.current?.focus())
  }

  return (
    <FormPage
      title={'New Business Group'}
      listTo={canList ? listPath : undefined}
      submitLabel={'Save'}
      hideActions
      onSubmit={handleSubmit}
      onValidate={handleValidate}
      submitting={submitting}
    >
      <BusinessGroupForm
        values={values}
        errors={errors}
        groupNameRef={groupNameRef}
        logoInputRef={logoInputRef}
        submitting={submitting}
        onChange={handleChange}
        onSubmit={handleSubmit}
        onReset={handleReset}
        onCancel={canList ? () => navigate(listPath) : undefined}
      />
    </FormPage>
  )
}

export default BusinessGroupCreate
