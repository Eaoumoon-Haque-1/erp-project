/**
 * @file Create Menu View (Read-Only) page (mirrors ItemSpecificationView).
 */
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { getApiErrorMessage } from '../../../../api/errors'
import FormPage from '../../../../components/shared/FormPage'
import { showError } from '../../../../components/shared/actionAlerts'
import { employeesApi } from '../../../hris/employee-information/api/employeeApi'
import { modulesApi } from '../../module/api/moduleApi'
import { usersApi } from '../../user/api/userApi'
import { menusApi } from '../api/menuApi'
import CreateMenuForm from '../components/CreateMenuForm'
import { mapMenuFromApi } from '../data/menuApiMapper'
import { initialMenuValues } from '../validation/createMenuValidation'

const listPath = '/super-admin/menu-creation/create-menu'

function CreateMenuView() {
  const { menuId } = useParams()
  const navigate = useNavigate()

  const [values, setValues] = useState(initialMenuValues)
  const [auditLog, setAuditLog] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true

    Promise.all([
      menusApi.get(menuId),
      modulesApi.list().catch(() => []),
      menusApi.list().catch(() => []),
      usersApi.list().catch(() => []),
      employeesApi.list().catch(() => []),
    ])
      .then(([record, modules, allMenus, users, employees]) => {
        if (!active) return
        const moduleNames = new Map((Array.isArray(modules) ? modules : []).map((m) => [String(m.id), m.moduleName]))
        const menuNames = new Map((Array.isArray(allMenus) ? allMenus : []).map((m) => [String(m.id), m.menuName]))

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
            const code = String(e.employeeCode ?? e.employee_code ?? e.EMPLOYEE_CODE ?? '').trim()
            const name = String(e.employeeName ?? e.employee_name ?? e.EMPLOYEE_NAME ?? '').trim()
            const display = code && name ? `${code}: ${name}` : code || name || eId
            return [eId, display]
          }),
        )

        const mapped = mapMenuFromApi(record, {
          moduleNames,
          menuNames,
          userNames: userMap,
          employeeNames: empMap,
        })
        setValues(mapped)
        setAuditLog(mapped.AUDIT_LOG)
        setLoading(false)
      })
      .catch((err) => {
        if (active) {
          showError(getApiErrorMessage(err, 'Unable to load menu details.'))
          setLoading(false)
        }
      })

    return () => {
      active = false
    }
  }, [menuId])

  if (loading) {
    return (
      <FormPage
        title={'Menu Details'}
        backTo={listPath}
        backLabel={'Back to List'}
        hideCreate={true}
        hideActions={true}
      >
        <div className={'p-8 text-center text-gray-500'}>Loading menu details...</div>
      </FormPage>
    )
  }

  return (
    <FormPage
      title={'Menu Details'}
      subtitle={`Viewing menu: ${values.MENU_NAME || menuId}`}
      backTo={listPath}
      backLabel={'Back to List'}
      actions={[{ label: 'Bulk Entry', to: `${listPath}/bulk-create`, variant: 'primary' }]}
      hideCreate={true}
      hideActions={true}
    >
      <CreateMenuForm
        values={values}
        permissionRows={values.MENU_PERMISSIONS || []}
        auditLog={auditLog}
        readOnly={true}
        isEdit={false}
        onEdit={() => navigate(`${listPath}/${menuId}/edit`)}
        onCancel={() => navigate(listPath)}
      />
    </FormPage>
  )
}

export default CreateMenuView
