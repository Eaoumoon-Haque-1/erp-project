/**
 * @file Designation Department Mapping Create page (mirrors DepartmentCreate / DesignationCreate).
 * bg_id and bu_id are hidden and populated from logged-in user session.
 */
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getApiErrorMessage } from '../../../../api/errors'
import useAuth from '../../../../auth/useAuth'
import FormPage from '../../../../components/shared/FormPage'
import { showError, showSuccess } from '../../../../components/shared/actionAlerts'
import { designationDepartmentMappingsApi } from '../api/designationDepartmentMappingApi'
import DesignationDepartmentMappingForm from '../components/DesignationDepartmentMappingForm'
import { mapDesignationDepartmentMappingToApi } from '../data/designationDepartmentMappingApiMapper'
import useDesignationDepartmentMappingOptions from '../hooks/useDesignationDepartmentMappingOptions'
import {
  initialDesignationDepartmentMappingValues,
  validateDesignationDepartmentMapping,
} from '../validation/designationDepartmentMappingValidation'

const listPath = '/hris/employee-settings/designation-department-mapping'

function DesignationDepartmentMappingCreate() {
  const navigate = useNavigate()
  const { session } = useAuth()
  const sessionGroupId = String(session?.bgId ?? session?.businessGroupId ?? '').trim()
  const sessionBuId = String(session?.buId ?? session?.businessUnitId ?? '').trim()
  const sessionGroupName = session?.groupName || session?.businessGroupName || ''
  const sessionBuName = session?.businessUnitName || session?.buName || ''

  const [values, setValues] = useState(() => ({
    ...initialDesignationDepartmentMappingValues,
    BG_ID: sessionGroupId || '1',
    BU_ID: sessionBuId || '1',
    GROUP_NAME: sessionGroupName,
    BUSINESS_UNIT: sessionBuName,
  }))

  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)

  const effectiveBgId = values.BG_ID || sessionGroupId || '1'
  const effectiveBuId = values.BU_ID || sessionBuId || '1'
  const options = useDesignationDepartmentMappingOptions({
    bgId: effectiveBgId,
    buId: effectiveBuId,
    deptId: values.DEPT_ID,
  })

  useEffect(() => {
    if (sessionGroupId || sessionBuId) {
      setValues((prev) => ({
        ...prev,
        BG_ID: prev.BG_ID || sessionGroupId || '1',
        BU_ID: prev.BU_ID || sessionBuId || '1',
        GROUP_NAME: prev.GROUP_NAME || sessionGroupName,
        BUSINESS_UNIT: prev.BUSINESS_UNIT || sessionBuName,
      }))
    }
  }, [sessionGroupId, sessionBuId, sessionGroupName, sessionBuName])

  const handleChange = (field, value) => {
    setValues((prev) => {
      const next = { ...prev, [field]: value }
      if (field === 'DEPT_ID' && prev.DESIG_ID) {
        const nextDeptId = String(value || '').trim()
        const isAlreadyMapped = (options.existingMappings || []).some(
          (m) =>
            String(m.deptId ?? '') === nextDeptId &&
            String(m.desigId ?? '') === String(prev.DESIG_ID),
        )
        if (isAlreadyMapped) {
          next.DESIG_ID = ''
          next.DESIGNATION_NAME = ''
        }
      }
      return next
    })
    if (errors[field]) {
      setErrors((prev) => {
        const copy = { ...prev }
        delete copy[field]
        return copy
      })
    }
  }

  const handleValidate = () => {
    const validation = validateDesignationDepartmentMapping(values, options.existingMappings)
    if (!validation.isValid) {
      setErrors(validation.errors)
      return false
    }
    setErrors({})
    return true
  }

  const handleSubmit = async (e) => {
    e?.preventDefault?.()
    if (!handleValidate()) return

    setSubmitting(true)
    try {
      const payload = mapDesignationDepartmentMappingToApi({
        ...values,
        BG_ID: effectiveBgId,
        BU_ID: effectiveBuId,
      })
      await designationDepartmentMappingsApi.create(payload)
      showSuccess('Designation department mapping created successfully.')
      navigate(listPath)
    } catch (err) {
      showError(getApiErrorMessage(err, 'Unable to create mapping.'))
    } finally {
      setSubmitting(false)
    }
  }

  const handleReset = () => {
    setValues({
      ...initialDesignationDepartmentMappingValues,
      BG_ID: sessionGroupId || '1',
      BU_ID: sessionBuId || '1',
      GROUP_NAME: sessionGroupName,
      BUSINESS_UNIT: sessionBuName,
    })
    setErrors({})
  }

  return (
    <FormPage
      title={'Create Designation Department Mapping'}
      subtitle={'Map a department and designation'}
      backTo={listPath}
      backLabel={'Back to List'}
      actions={[{ label: 'Bulk Entry', to: `${listPath}/bulk-create`, variant: 'primary' }]}
      hideCreate={true}
      hideActions={true}
    >
      <DesignationDepartmentMappingForm
        values={values}
        errors={errors}
        {...options}
        submitting={submitting}
        readOnly={false}
        isEdit={false}
        onChange={handleChange}
        onSubmit={handleSubmit}
        onReset={handleReset}
        onCancel={() => navigate(listPath)}
      />
    </FormPage>
  )
}

export default DesignationDepartmentMappingCreate
