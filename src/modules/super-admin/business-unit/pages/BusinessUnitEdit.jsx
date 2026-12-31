/**
 * @file Business Unit Edit page.
 * Mirrors Business Group Edit page design, audit log enrichment, and validation flow.
 */
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { getApiErrorMessage } from '../../../../api/errors'
import useMenuPermissions from '../../../../auth/useMenuPermissions'
import FormPage from '../../../../components/shared/FormPage'
import { showError, showSuccess } from '../../../../components/shared/actionAlerts'
import { employeesApi } from '../../../hris/employee-information/api/employeeApi'
import { usersApi } from '../../user/api/userApi'
import { businessUnitsApi } from '../api/businessUnitApi'
import BusinessUnitForm from '../components/BusinessUnitForm'
import {
  mapBusinessUnitFromApi,
  mapBusinessUnitToApi,
} from '../data/businessUnitApiMapper'
import {
  initialBusinessUnitValues,
  validateBusinessUnit,
} from '../validation/businessUnitValidation'

const defaultListPath = '/super-admin/business-unit'

function BusinessUnitEdit() {
  const { businessUnitId } = useParams()
  const navigate = useNavigate()
  const listPath = defaultListPath
  const { canCreate, canView, canList } = useMenuPermissions(defaultListPath)

  const [values, setValues] = useState(initialBusinessUnitValues)
  const [auditLog, setAuditLog] = useState(null)
  const [originalRecord, setOriginalRecord] = useState(null)
  const [existingUnits, setExistingUnits] = useState([])
  const [loading, setLoading] = useState(true)
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [userMap, setUserMap] = useState(() => new Map())
  const [empMap, setEmpMap] = useState(() => new Map())

  useEffect(() => {
    let active = true

    Promise.all([
      businessUnitsApi.get(businessUnitId),
      businessUnitsApi.list().catch(() => []),
      usersApi.list().catch(() => []),
      employeesApi.list().catch(() => []),
    ])
      .then(([record, allUnits, users, employees]) => {
        if (!active) return

        const nextUserMap = new Map(
          (users || []).map((u) => {
            const id = String(u.id ?? u.ID ?? '')
            const userName = u.userName ?? u.user_name ?? u.USER_NAME ?? id
            return [id, userName]
          }),
        )
        const nextEmpMap = new Map(
          (employees || []).map((emp) => {
            const id = String(emp.id ?? emp.ID ?? '')
            const code = String(
              emp.employeeCode ?? emp.employee_code ?? emp.EMPLOYEE_CODE ?? '',
            ).trim()
            const name = String(
              emp.employeeName ?? emp.employee_name ?? emp.EMPLOYEE_NAME ?? '',
            ).trim()
            const display =
              code && name ? `${code}: ${name}` : code || name || id
            return [id, display]
          }),
        )

        setUserMap(nextUserMap)
        setEmpMap(nextEmpMap)
        setOriginalRecord(record)
        setExistingUnits(Array.isArray(allUnits) ? allUnits : [])

        const mapped = mapBusinessUnitFromApi(record, nextUserMap, nextEmpMap)
        setValues(mapped)
        setAuditLog(mapped.AUDIT_LOG)
        setLoading(false)
      })
      .catch((err) => {
        if (active) {
          showError(getApiErrorMessage(err, 'Unable to load business unit.'))
          setLoading(false)
        }
      })

    return () => {
      active = false
    }
  }, [businessUnitId])

  const existingNames = existingUnits
    .filter((item) => String(item?.id) !== String(businessUnitId))
    .map((item) => item?.businessUnit)
    .filter(Boolean)

  const existingEmails = existingUnits
    .filter((item) => String(item?.id) !== String(businessUnitId))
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
    if (originalRecord) {
      const mapped = mapBusinessUnitFromApi(originalRecord, userMap, empMap)
      setValues(mapped)
      setAuditLog(mapped.AUDIT_LOG)
    }
    setErrors({})
  }

  const handleSubmit = async (e) => {
    e?.preventDefault?.()
    if (!handleValidate()) return

    setSubmitting(true)
    try {
      const payload = await mapBusinessUnitToApi(values)
      await businessUnitsApi.update(businessUnitId, payload)
      showSuccess('Business Unit updated successfully!')
      if (canList) {
        navigate(listPath)
      } else if (canView) {
        navigate(`${listPath}/${businessUnitId}/view`)
      }
    } catch (err) {
      showError(getApiErrorMessage(err, 'Unable to update business unit.'))
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <FormPage
        title={'Edit Business Unit'}
        listTo={canList ? listPath : undefined}
        hideCreate={!canCreate}
        hideActions
      >
        <div className={'py-12 text-center text-xs text-gray-500'}>
          Loading business unit data...
        </div>
      </FormPage>
    )
  }

  return (
    <FormPage
      title={`Edit Business Unit: ${values.BUSINESS_UNIT || ''}`}
      listTo={canList ? listPath : undefined}
      createTo={canCreate ? `${listPath}/create` : undefined}
      hideCreate={!canCreate}
      submitLabel={'Update'}
      hideActions
      onSubmit={handleSubmit}
      onValidate={handleValidate}
      submitting={submitting}
    >
      <BusinessUnitForm
        values={values}
        errors={errors}
        auditLog={auditLog}
        submitting={submitting}
        isEdit={true}
        onChange={handleChange}
        onSubmit={handleSubmit}
        onReset={handleReset}
        onCancel={canList ? () => navigate(listPath) : undefined}
      />
    </FormPage>
  )
}

export default BusinessUnitEdit
