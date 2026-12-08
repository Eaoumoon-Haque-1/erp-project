/**
 * @file Purchase Order Terms & Conditions Edit page.
 */
import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { getApiErrorMessage } from '../../../../api/errors'
import useAuth from '../../../../auth/useAuth'
import FormPage from '../../../../components/shared/FormPage'
import { showError, showSuccess } from '../../../../components/shared/actionAlerts'
import { employeesApi } from '../../../hris/employee-information/api/employeeApi'
import { usersApi } from '../../../super-admin/user/api/userApi'
import { poTermsCondApi } from '../api/poTermsCondApi'
import PoTermsCondForm from '../components/PoTermsCondForm'
import { mapPoTermsCondFromApi, mapPoTermsCondToApi } from '../data/poTermsCondApiMapper'
import {
  initialPoTermsCondValues,
  validatePoTermsCond,
} from '../validation/poTermsCondValidation'

const listPath = '/procure-to-pay/purchase-order-terms-cond'

function PoTermsCondEdit() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { session } = useAuth()
  const sessionGroupId = String(session?.bgId ?? session?.businessGroupId ?? '').trim()
  const sessionBuId = String(session?.buId ?? session?.businessUnitId ?? '').trim()

  const [values, setValues] = useState(initialPoTermsCondValues)
  const [auditLog, setAuditLog] = useState(null)
  const [originalRecord, setOriginalRecord] = useState(null)
  const [loading, setLoading] = useState(true)
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const mapsRef = useRef({ userMap: new Map(), empMap: new Map() })

  useEffect(() => {
    let active = true

    Promise.all([
      poTermsCondApi.get(id),
      usersApi.list().catch(() => []),
      employeesApi.list().catch(() => []),
    ])
      .then(([record, users, employees]) => {
        if (!active) return
        const userList = Array.isArray(users) ? users : users?.content || users?.data || []
        const userMap = new Map(
          userList.map((u) => [String(u.id ?? u.ID ?? ''), u.userName ?? u.user_name ?? String(u.id ?? '')]),
        )
        const empList = Array.isArray(employees) ? employees : employees?.content || employees?.data || []
        const empMap = new Map(
          empList.map((e) => {
            const eId = String(e.id ?? e.ID ?? '')
            const code = String(e.employeeCode ?? e.employee_code ?? '').trim()
            const name = String(e.employeeName ?? e.employee_name ?? '').trim()
            return [eId, code && name ? `${code}: ${name}` : name || code || eId]
          }),
        )

        mapsRef.current = { userMap, empMap }
        setOriginalRecord(record)
        const mapped = mapPoTermsCondFromApi(record, userMap, empMap)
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
          showError(getApiErrorMessage(err, 'Unable to load PO Terms & Condition.'))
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

  const handleSubmit = async (e) => {
    e?.preventDefault?.()
    const validation = validatePoTermsCond(values)
    if (!validation.isValid) {
      setErrors(validation.errors)
      return
    }
    setErrors({})

    const effectiveBgId = values.BG_ID || originalRecord?.bgId || sessionGroupId || '1'
    const effectiveBuId = values.BU_ID || originalRecord?.buId || sessionBuId || '1'

    setSubmitting(true)
    try {
      const payload = mapPoTermsCondToApi(
        {
          ...values,
          BG_ID: effectiveBgId,
          BU_ID: effectiveBuId,
        },
        originalRecord,
      )
      await poTermsCondApi.update(id, payload)
      showSuccess('PO Terms & Condition updated successfully.')
      navigate(listPath)
    } catch (err) {
      showError(getApiErrorMessage(err, 'Unable to update PO Terms & Condition.'))
    } finally {
      setSubmitting(false)
    }
  }

  const handleReset = () => {
    if (originalRecord) {
      const mapped = mapPoTermsCondFromApi(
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
      <FormPage title={'Edit PO Terms & Condition'} backTo={listPath} backLabel={'Back to List'} hideActions={true}>
        <div className={'p-8 text-center text-gray-500'}>Loading...</div>
      </FormPage>
    )
  }

  return (
    <FormPage
      title={'Edit PO Terms & Condition'}
      backTo={listPath}
      backLabel={'Back to List'}
      hideActions={true}
    >
      <PoTermsCondForm
        values={values}
        errors={errors}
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

export default PoTermsCondEdit
