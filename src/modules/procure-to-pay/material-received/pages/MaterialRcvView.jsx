/**
 * @file Material Received View (Read-Only) page.
 */
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { getApiErrorMessage } from '../../../../api/errors'
import FormPage from '../../../../components/shared/FormPage'
import { showError } from '../../../../components/shared/actionAlerts'
import { employeesApi } from '../../../hris/employee-information/api/employeeApi'
import { usersApi } from '../../../super-admin/user/api/userApi'
import { materialRcvApi } from '../api/materialRcvApi'
import MaterialRcvForm from '../components/MaterialRcvForm'
import { mapMaterialRcvFromApi } from '../data/materialRcvApiMapper'
import { initialMaterialRcvValues } from '../validation/materialRcvValidation'

const listPath = '/procure-to-pay/material-received'

function MaterialRcvView() {
  const { id } = useParams()
  const navigate = useNavigate()

  const [values, setValues] = useState(initialMaterialRcvValues)
  const [auditLog, setAuditLog] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true

    Promise.all([
      materialRcvApi.get(id),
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

        const mapped = mapMaterialRcvFromApi(record, userMap, empMap)
        setValues(mapped)
        setAuditLog(mapped.AUDIT_LOG)
        setLoading(false)
      })
      .catch((err) => {
        if (active) {
          showError(getApiErrorMessage(err, 'Unable to load material received record.'))
          setLoading(false)
        }
      })

    return () => {
      active = false
    }
  }, [id])

  if (loading) {
    return (
      <FormPage title={'Material Received Details'} backTo={listPath} backLabel={'Back to List'} hideActions={true}>
        <div className={'p-8 text-center text-gray-500'}>Loading material received record...</div>
      </FormPage>
    )
  }

  return (
    <FormPage
      title={'Material Received Details'}
      backTo={listPath}
      backLabel={'Back to List'}
      hideActions={true}
    >
      <MaterialRcvForm
        values={values}
        auditLog={auditLog}
        readOnly={true}
        isEdit={false}
        onEdit={() => navigate(`${listPath}/${id}/edit`)}
        onCancel={() => navigate(listPath)}
      />
    </FormPage>
  )
}

export default MaterialRcvView
