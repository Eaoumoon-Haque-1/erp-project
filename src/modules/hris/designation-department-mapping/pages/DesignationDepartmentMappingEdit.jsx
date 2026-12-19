/**
 * @file Designation Department Mapping Edit page (mirrors DepartmentEdit / DesignationEdit).
 * bg_id and bu_id are hidden and preserved from record / login session.
 */
import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { getApiErrorMessage } from '../../../../api/errors'
import useAuth from '../../../../auth/useAuth'
import FormPage from '../../../../components/shared/FormPage'
import { showError, showSuccess } from '../../../../components/shared/actionAlerts'
import { employeesApi } from '../../employee-information/api/employeeApi'
import { usersApi } from '../../../super-admin/user/api/userApi'
import { designationDepartmentMappingsApi } from '../api/designationDepartmentMappingApi'
import DesignationDepartmentMappingForm from '../components/DesignationDepartmentMappingForm'
import {
  mapDesignationDepartmentMappingFromApi,
  mapDesignationDepartmentMappingToApi,
} from '../data/designationDepartmentMappingApiMapper'
import useDesignationDepartmentMappingOptions from '../hooks/useDesignationDepartmentMappingOptions'
import {
  initialDesignationDepartmentMappingValues,
  validateDesignationDepartmentMapping,
} from '../validation/designationDepartmentMappingValidation'

const listPath = '/hris/employee-settings/designation-department-mapping'

function DesignationDepartmentMappingEdit() {
  const { mappingId } = useParams()
  const navigate = useNavigate()
  const { session } = useAuth()
  const sessionGroupId = String(session?.bgId ?? session?.businessGroupId ?? '').trim()
  const sessionBuId = String(session?.buId ?? session?.businessUnitId ?? '').trim()

  const [values, setValues] = useState(initialDesignationDepartmentMappingValues)
  const [auditLog, setAuditLog] = useState(null)
  const [originalRecord, setOriginalRecord] = useState(null)
  const [loading, setLoading] = useState(true)
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const mapsRef = useRef({ userMap: new Map(), empMap: new Map() })

  const effectiveBgId = values.BG_ID || originalRecord?.bgId || sessionGroupId || '1'
  const effectiveBuId = values.BU_ID || originalRecord?.buId || sessionBuId || '1'
  const options = useDesignationDepartmentMappingOptions(
    {
      bgId: String(effectiveBgId),
      buId: String(effectiveBuId),
      deptId: values.DEPT_ID,
      excludeMappingId: mappingId,
    },
    { DEPT_ID: originalRecord?.deptId, DESIG_ID: originalRecord?.desigId },
  )

  useEffect(() => {
    let active = true

    Promise.all([
      designationDepartmentMappingsApi.get(mappingId),
      usersApi.list().catch(() => []),
      employeesApi.list().catch(() => []),
    ])
      .then(([record, users, employees]) => {
        if (!active) return
        const userList = Array.isArray(users) ? users : users?.content || users?.data || []
        const userMap = new Map(
          userList.map((u) => {
            const uId = String(u.id ?? u.ID ?? '')
            const userName = u.userName ?? u.user_name ?? u.USER_NAME ?? uId
            return [uId, userName]
          }),
        )
        const empList = Array.isArray(employees) ? employees : employees?.content || employees?.data || []
        const empMap = new Map(
          empList.map((e) => {
            const eId = String(e.id ?? e.ID ?? '')
            const code = String(
              e.employeeCode ?? e.employee_code ?? e.EMPLOYEE_CODE ?? '',
            ).trim()
            const name = String(
              e.employeeName ?? e.employee_name ?? e.EMPLOYEE_NAME ?? '',
            ).trim()
            const display = code && name ? `${code}: ${name}` : code || name || eId
            return [eId, display]
          }),
        )

        mapsRef.current = { userMap, empMap }
        setOriginalRecord(record)
        const mapped = mapDesignationDepartmentMappingFromApi(record, userMap, empMap)
        setValues({
          ...mapped,
          BG_ID: mapped.BG_ID || sessionGroupId || '1',
          BU_ID: mapped.BU_ID || sessionBuId || '1',
        })
        setAuditLog(mapped.AUDIT_LOG)
        setLoading(false)
      })
      .catch((err) => {
        if (active) {
          showError(getApiErrorMessage(err, 'Unable to load mapping.'))
          setLoading(false)
        }
      })

    return () => {
      active = false
    }
  }, [mappingId, sessionGroupId, sessionBuId])

  const handleChange = (field, value) => {
    setValues((prev) => {
      const next = { ...prev, [field]: value }
      if (field === 'DEPT_ID' && prev.DESIG_ID) {
        const nextDeptId = String(value || '').trim()
        const isAlreadyMapped = (options.existingMappings || []).some(
          (m) =>
            String(m.id ?? '') !== String(mappingId) &&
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
    const validation = validateDesignationDepartmentMapping(
      values,
      options.existingMappings,
      mappingId,
    )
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
      const payload = mapDesignationDepartmentMappingToApi(
        {
          ...values,
          BG_ID: effectiveBgId,
          BU_ID: effectiveBuId,
        },
        originalRecord,
      )
      await designationDepartmentMappingsApi.update(mappingId, payload)
      showSuccess('Designation department mapping updated successfully.')
      navigate(listPath)
    } catch (err) {
      showError(getApiErrorMessage(err, 'Unable to update mapping.'))
    } finally {
      setSubmitting(false)
    }
  }

  const handleReset = () => {
    if (originalRecord) {
      const mapped = mapDesignationDepartmentMappingFromApi(
        originalRecord,
        mapsRef.current.userMap,
        mapsRef.current.empMap,
      )
      setValues({
        ...mapped,
        BG_ID: mapped.BG_ID || sessionGroupId || '1',
        BU_ID: mapped.BU_ID || sessionBuId || '1',
      })
      setAuditLog(mapped.AUDIT_LOG)
    }
    setErrors({})
  }

  if (loading) {
    return (
      <FormPage
        title={'Edit Designation Department Mapping'}
        backTo={listPath}
        backLabel={'Back to List'}
        hideCreate={true}
        hideActions={true}
      >
        <div className={'p-8 text-center text-gray-500'}>Loading mapping details...</div>
      </FormPage>
    )
  }

  return (
    <FormPage
      title={'Edit Designation Department Mapping'}
      subtitle={`Editing mapping: ${values.DEPARTMENT_NAME || ''} - ${values.DESIGNATION_NAME || mappingId}`}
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
        auditLog={auditLog}
        submitting={submitting}
        readOnly={false}
        isEdit={true}
        onChange={handleChange}
        onSubmit={handleSubmit}
        onReset={handleReset}
        onCancel={() => navigate(listPath)}
      />
    </FormPage>
  )
}

export default DesignationDepartmentMappingEdit
