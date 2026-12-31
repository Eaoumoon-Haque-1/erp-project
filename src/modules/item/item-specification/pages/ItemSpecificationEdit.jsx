/**
 * @file Item Specification Edit page.
 */
import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { getApiErrorMessage } from '../../../../api/errors'
import useAuth from '../../../../auth/useAuth'
import useMenuPermissions from '../../../../auth/useMenuPermissions'
import FormPage from '../../../../components/shared/FormPage'
import { showError, showSuccess } from '../../../../components/shared/actionAlerts'
import { employeesApi } from '../../../hris/employee-information/api/employeeApi'
import { usersApi } from '../../../super-admin/user/api/userApi'
import { itemSpecificationApi } from '../api/itemSpecificationApi'
import ItemSpecificationForm from '../components/ItemSpecificationForm'
import { mapItemSpecificationFromApi, mapItemSpecificationToApi } from '../data/itemSpecificationApiMapper'
import {
  initialItemSpecificationValues,
  validateItemSpecification,
} from '../validation/itemSpecificationValidation'

const listPath = '/item/item-specification'

function ItemSpecificationEdit() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { session } = useAuth()
  const { canBulkEntry, canView, canList } = useMenuPermissions(listPath)
  const sessionGroupId = String(session?.bgId ?? session?.businessGroupId ?? '').trim()
  const sessionBuId = String(session?.buId ?? session?.businessUnitId ?? '').trim()

  const [values, setValues] = useState(initialItemSpecificationValues)
  const [auditLog, setAuditLog] = useState(null)
  const [originalRecord, setOriginalRecord] = useState(null)
  const [loading, setLoading] = useState(true)
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const mapsRef = useRef({ userMap: new Map(), empMap: new Map() })

  useEffect(() => {
    let active = true

    Promise.all([
      itemSpecificationApi.get(id),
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
            const display =
              code && name ? `${code}: ${name}` : code || name || eId
            return [eId, display]
          }),
        )

        mapsRef.current = { userMap, empMap }
        setOriginalRecord(record)
        const mapped = mapItemSpecificationFromApi(record, userMap, empMap)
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
          showError(getApiErrorMessage(err, 'Unable to load item specification.'))
          setLoading(false)
        }
      })

    return () => {
      active = false
    }
  }, [id, sessionGroupId, sessionBuId])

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
    const validation = validateItemSpecification(values, { isEdit: true })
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

    const effectiveBgId = values.BG_ID || originalRecord?.bgId || sessionGroupId || '1'
    const effectiveBuId = values.BU_ID || originalRecord?.buId || sessionBuId || '1'

    setSubmitting(true)
    try {
      const payload = mapItemSpecificationToApi(
        {
          ...values,
          BG_ID: effectiveBgId,
          BU_ID: effectiveBuId,
        },
        originalRecord,
      )
      await itemSpecificationApi.update(id, payload)
      showSuccess('Item specification updated successfully.')
      if (canList) {
        navigate(listPath)
      } else if (canView) {
        navigate(`${listPath}/${id}/view`)
      }
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Unable to update item specification.')
      showError(msg)
    } finally {
      setSubmitting(false)
    }
  }

  const handleReset = () => {
    if (originalRecord) {
      const mapped = mapItemSpecificationFromApi(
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
        title={'Edit Item Specification'}
        backTo={canList ? listPath : undefined}
        backLabel={'Back to List'}
        hideCreate={true}
        hideActions={true}
      >
        <div className={'p-8 text-center text-gray-500'}>Loading specification details...</div>
      </FormPage>
    )
  }

  return (
    <FormPage
      title={'Edit Item Specification'}
      subtitle={`Editing specification: ${values.SPEC_NAME || id}`}
      backTo={canList ? listPath : undefined}
      backLabel={'Back to List'}
      actions={canBulkEntry ? [{ label: 'Bulk Entry', to: `${listPath}/bulk-create`, variant: 'primary' }] : []}
      hideCreate={true}
      hideActions={true}
    >
      <ItemSpecificationForm
        values={values}
        errors={errors}
        auditLog={auditLog}
        submitting={submitting}
        readOnly={false}
        isEdit={true}
        onChange={handleChange}
        onSubmit={handleSubmit}
        onReset={handleReset}
        onCancel={canList ? () => navigate(listPath) : undefined}
      />
    </FormPage>
  )
}

export default ItemSpecificationEdit
