/**
 * @file Read-only User View page matching Create/Edit layout with Employee ID : Employee Name,
 * active-first Assign Employee history list, and dd-mm-yyyy date formatting.
 */
import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import useAuth from '../../../../auth/useAuth'
import { getApiErrorMessage } from '../../../../api/errors'
import FormPage from '../../../../components/shared/FormPage'
import UserAssignmentTabs from '../../../../components/shared/UserAssignmentTabs'
import { employeesApi } from '../../../hris/employee-information/api/employeeApi'
import { businessGroupsApi } from '../../business-group/api/businessGroupApi'
import { businessUnitsApi } from '../../business-unit/api/businessUnitApi'
import { rolesApi } from '../../role/api/roleApi'
import { userTypesApi } from '../../user-type/api/userTypeApi'
import { usersApi } from '../api/userApi'
import { userAssignmentsApi } from '../api/userAssignmentApi'
import UserAuditLogCard from '../components/UserAuditLogCard'
import UserForm from '../components/UserForm'
import {
  mapAssignedBusinessUnits,
  mapEmployeeHistoryFromApi,
  mapEmployeeOptions,
} from '../data/userAssignmentApiMapper'
import { buildUserAuditLog, mapUserFromApi } from '../data/userApiMapper'
import { createInitialUserValues } from '../validation/userValidation'

const listPath = '/super-admin/user-creation/user'

function UserView() {
  const { userId } = useParams()
  const { session } = useAuth()
  const authBgId = String(session?.bgId ?? session?.businessGroupId ?? '').trim()
  const authBuId = String(session?.buId ?? session?.businessUnitId ?? '').trim()

  const [values, setValues] = useState(createInitialUserValues)
  const [activeAssignmentTab, setActiveAssignmentTab] = useState('employee')
  const [employeeRows, setEmployeeRows] = useState([])
  const [businessUnitRows, setBusinessUnitRows] = useState([])
  const [groupOptions, setGroupOptions] = useState([])
  const [businessUnitOptions, setBusinessUnitOptions] = useState([])
  const [roleOptions, setRoleOptions] = useState([])
  const [userTypeOptions, setUserTypeOptions] = useState([])
  const [employeeOptions, setEmployeeOptions] = useState([])
  const [employeeDisplayValue, setEmployeeDisplayValue] = useState('')
  const [auditLog, setAuditLog] = useState(null)
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState('')

  useEffect(() => {
    let active = true
    const empParams = authBgId && authBuId ? { bgId: authBgId, buId: authBuId } : undefined

    Promise.all([
      usersApi.get(userId),
      businessGroupsApi.list().catch(() => []),
      businessUnitsApi.list().catch(() => []),
      rolesApi.list().catch(() => []),
      userTypesApi.list().catch(() => []),
      employeesApi.list(empParams).catch(() => []),
      employeesApi.list().catch(() => []),
      usersApi.list().catch(() => []),
      userAssignmentsApi.getEmployeeHistory(userId).catch(() => []),
      userAssignmentsApi.getBusinessUnits(userId).catch(() => null),
    ])
      .then(([user, groups, units, roles, userTypes, employees, allEmployees, allUsers, employeeHistory, unitAssignments]) => {
        if (!active) return
        const unit = units.find((record) => String(record.id) === String(user.buId))
        const mapped = mapUserFromApi(user, { businessGroupId: unit?.bgId })
        const empOptions = mapEmployeeOptions(employees, { bgId: authBgId, buId: authBuId })
        const nextEmployeeRows = mapEmployeeHistoryFromApi(employeeHistory)
        const activeHistoryRow = nextEmployeeRows.find((row) => String(row.STATUS) === '1')
        const resolvedEmployeeId = activeHistoryRow?.EMPL_ID || mapped.EMPLOYEE_ID || ''

        const matchedEmployee =
          empOptions.find((opt) => opt.value === String(resolvedEmployeeId)) ||
          (activeHistoryRow
            ? { value: activeHistoryRow.EMPL_ID, label: activeHistoryRow.DISPLAY_NAME }
            : null)

        const unitNames = new Map(units.map((record) => [String(record.id), record.businessUnit]))
        let nextBusinessUnitRows = mapAssignedBusinessUnits(unitAssignments, unitNames)
        if (user.buId && !nextBusinessUnitRows.some((row) => row.BU_ID === String(user.buId))) {
          nextBusinessUnitRows = [...nextBusinessUnitRows, {
            id: `business-unit-${user.buId}`,
            MAPPING_ID: null,
            BU_ID: String(user.buId),
            NAME: unitNames.get(String(user.buId)) || String(user.buId),
            STATUS: '1',
            ACTIVE_FROM: String(user.validFromDate ?? user.fromDate ?? '').slice(0, 10),
            ACTIVE_TO: '',
          }]
        }

        setGroupOptions(groups.map((g) => ({ value: String(g.id), label: g.groupName })))
        setBusinessUnitOptions(units.map((u) => ({ value: String(u.id), label: u.businessUnit })))
        setRoleOptions(roles.map((r) => ({ value: String(r.id), label: r.roleName })))
        setUserTypeOptions(userTypes.map((t) => ({ value: String(t.id), label: t.typeName })))
        setEmployeeOptions(
          matchedEmployee && !empOptions.some((opt) => opt.value === matchedEmployee.value)
            ? [matchedEmployee, ...empOptions]
            : empOptions,
        )
        setEmployeeDisplayValue(matchedEmployee?.label || '')
        setValues({
          ...mapped,
          EMPLOYEE_ID: resolvedEmployeeId,
        })
        setAuditLog(buildUserAuditLog(user, allUsers, allEmployees))
        setEmployeeRows(nextEmployeeRows)
        setBusinessUnitRows(nextBusinessUnitRows)
      })
      .catch((error) => {
        if (active) setMessage(getApiErrorMessage(error, 'Unable to load User.'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [authBgId, authBuId, userId])

  if (loading) {
    return (
      <FormPage
        title={'User View'}
        listTo={listPath}
        hideActions
      >
        <p className={'erp-empty-state'}>Loading User details...</p>
      </FormPage>
    )
  }

  return (
    <FormPage
      title={'User View'}
      listTo={listPath}
      createTo={`${listPath}/create`}
      actions={[{ label: 'Edit', to: `${listPath}/${userId}/edit`, variant: 'primary' }]}
      hideActions
      message={message}
      messageTone={'error'}
    >
      <UserForm
        values={values}
        groupOptions={groupOptions}
        businessUnitOptions={businessUnitOptions}
        roleOptions={roleOptions}
        userTypeOptions={userTypeOptions}
        employeeOptions={employeeOptions}
        employeeDisplayValue={employeeDisplayValue}
        showEmployeeField
        showPasswordFields={false}
        readOnly
      />
      <UserAssignmentTabs
        businessUnitOptions={businessUnitOptions}
        employeeRows={employeeRows}
        businessUnitRows={businessUnitRows}
        showEmployeeHistory
        showBusinessUnitHistory
        readOnly
        activeTab={activeAssignmentTab}
        onTabChange={setActiveAssignmentTab}
      />
      <UserAuditLogCard auditLog={auditLog} status={values.STATUS} />
    </FormPage>
  )
}

export default UserView
