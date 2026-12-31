/**
 * @file Business Group Edit page (mirrors ItemBrandEdit).
 */
import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { getApiErrorMessage } from '../../../../api/errors'
import useMenuPermissions from '../../../../auth/useMenuPermissions'
import FormPage from '../../../../components/shared/FormPage'
import { showError, showSuccess } from '../../../../components/shared/actionAlerts'
import { employeesApi } from '../../../hris/employee-information/api/employeeApi'
import { usersApi } from '../../user/api/userApi'
import { businessGroupsApi } from '../api/businessGroupApi'
import BusinessGroupForm from '../components/BusinessGroupForm'
import {
  mapBusinessGroupFromApi,
  mapBusinessGroupToApi,
} from '../data/businessGroupApiMapper'
import {
  initialBusinessGroupValues,
  validateBusinessGroup,
} from '../validation/businessGroupValidation'

const defaultListPath = '/super-admin/business-group'

function BusinessGroupEdit() {
  const { businessGroupId } = useParams()
  const navigate = useNavigate()
  const listPath = defaultListPath
  const { canCreate, canView, canList } = useMenuPermissions(defaultListPath)

  const groupNameRef = useRef(null)
  const logoInputRef = useRef(null)
  const [values, setValues] = useState(initialBusinessGroupValues)
  const [existingGroupNames, setExistingGroupNames] = useState([])
  const [auditLog, setAuditLog] = useState(null)
  const [originalRecord, setOriginalRecord] = useState(null)
  const [loading, setLoading] = useState(true)
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    let active = true

    Promise.all([
      businessGroupsApi.get(businessGroupId),
      businessGroupsApi.list().catch(() => []),
      usersApi.list().catch(() => []),
      employeesApi.list().catch(() => []),
    ])
      .then(([record, allGroups, users, employees]) => {
        if (!active) return
        const userMap = new Map(
          (users || []).map((u) => {
            const id = String(u.id ?? u.ID ?? '')
            const userName = u.userName ?? u.user_name ?? u.USER_NAME ?? id
            return [id, userName]
          }),
        )
        const empMap = new Map(
          (employees || []).map((e) => {
            const id = String(e.id ?? e.ID ?? '')
            const code = String(
              e.employeeCode ?? e.employee_code ?? e.EMPLOYEE_CODE ?? '',
            ).trim()
            const name = String(
              e.employeeName ?? e.employee_name ?? e.EMPLOYEE_NAME ?? '',
            ).trim()
            const display =
              code && name ? `${code}: ${name}` : code || name || id
            return [id, display]
          }),
        )

        setOriginalRecord(record)
        setExistingGroupNames(
          (Array.isArray(allGroups) ? allGroups : [])
            .filter((g) => String(g?.id ?? '') !== String(businessGroupId))
            .map((g) => String(g?.groupName ?? '').trim())
            .filter(Boolean),
        )
        const mapped = mapBusinessGroupFromApi(record, userMap, empMap)
        setValues(mapped)
        setAuditLog(mapped.AUDIT_LOG)
        setLoading(false)
      })
      .catch((err) => {
        if (active) {
          showError(getApiErrorMessage(err, 'Unable to load business group.'))
          setLoading(false)
        }
      })

    return () => {
      active = false
    }
  }, [businessGroupId])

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
      await businessGroupsApi.update(businessGroupId, payload)
      showSuccess('Business Group updated successfully!')
      if (canList) {
        navigate(listPath)
      } else if (canView) {
        navigate(`${listPath}/${businessGroupId}/view`)
      }
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Unable to update business group.')
      showError(msg)
    } finally {
      setSubmitting(false)
    }
  }

  const handleReset = () => {
    if (originalRecord) {
      const mapped = mapBusinessGroupFromApi(originalRecord)
      setValues(mapped)
      setAuditLog(mapped.AUDIT_LOG)
    }
    setErrors({})
    if (logoInputRef.current) logoInputRef.current.value = ''
    requestAnimationFrame(() => groupNameRef.current?.focus())
  }

  if (loading) {
    return (
      <FormPage title={'Edit Business Group'} listTo={canList ? listPath : undefined} hideCreate={!canCreate} hideActions>
        <div className={'py-12 text-center text-xs text-gray-500'}>
          Loading business group data...
        </div>
      </FormPage>
    )
  }

  return (
    <FormPage
      title={'Edit Business Group'}
      listTo={canList ? listPath : undefined}
      createTo={canCreate ? `${listPath}/create` : undefined}
      hideCreate={!canCreate}
      hideActions
      onSubmit={handleSubmit}
      onValidate={handleValidate}
      submitting={submitting}
    >
      <BusinessGroupForm
        isEdit={true}
        values={values}
        errors={errors}
        auditLog={auditLog}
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

export default BusinessGroupEdit
