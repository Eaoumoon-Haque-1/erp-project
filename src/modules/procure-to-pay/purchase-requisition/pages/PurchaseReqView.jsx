/**
 * @file Purchase Requisition View (Read-Only) page.
 */
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { getApiErrorMessage } from '../../../../api/errors'
import FormPage from '../../../../components/shared/FormPage'
import { showError } from '../../../../components/shared/actionAlerts'
import { employeesApi } from '../../../hris/employee-information/api/employeeApi'
import { usersApi } from '../../../super-admin/user/api/userApi'
import { purchaseReqApi } from '../api/purchaseReqApi'
import PurchaseReqForm from '../components/PurchaseReqForm'
import { mapPurchaseReqFromApi } from '../data/purchaseReqApiMapper'
import { initialPurchaseReqValues } from '../validation/purchaseReqValidation'

const listPath = '/procure-to-pay/purchase-requisition'

function PurchaseReqView() {
  const { id } = useParams()
  const navigate = useNavigate()

  const [values, setValues] = useState(initialPurchaseReqValues)
  const [auditLog, setAuditLog] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true

    Promise.all([
      purchaseReqApi.get(id),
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

        const mapped = mapPurchaseReqFromApi(record, userMap, empMap)
        setValues(mapped)
        setAuditLog(mapped.AUDIT_LOG)
        setLoading(false)
      })
      .catch((err) => {
        if (active) {
          showError(getApiErrorMessage(err, 'Unable to load purchase requisition.'))
          setLoading(false)
        }
      })

    return () => {
      active = false
    }
  }, [id])

  if (loading) {
    return (
      <FormPage title={'Purchase Requisition Details'} backTo={listPath} backLabel={'Back to List'} hideActions={true}>
        <div className={'p-8 text-center text-gray-500'}>Loading purchase requisition...</div>
      </FormPage>
    )
  }

  const isApproved =
    String(values.PR_APPROVAL_STATUS || '').trim().toLowerCase() === 'approved'

  return (
    <FormPage
      title={'Purchase Requisition Details'}
      backTo={listPath}
      backLabel={'Back to List'}
      hideActions={true}
    >
      <PurchaseReqForm
        values={values}
        auditLog={auditLog}
        readOnly={true}
        isEdit={false}
        onEdit={isApproved ? undefined : () => navigate(`${listPath}/${id}/edit`)}
        onCancel={() => navigate(listPath)}
      />
    </FormPage>
  )
}

export default PurchaseReqView
