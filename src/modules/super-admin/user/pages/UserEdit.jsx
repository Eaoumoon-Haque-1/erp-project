/**
 * @file API-backed User edit page using the current User and BU/Employee assignment contracts.
 * Employee Name uses a searchable dropdown loaded from active hr_employee records matching
 * the logged-in user's bg_id and bu_id (formatted as "Employee ID : Employee Name").
 * Assign Employee tab displays only the user-wise assignment history list (active first, dd-mm-yyyy).
 */
import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import useAuth from '../../../../auth/useAuth'
import { applyApiFormErrors, getApiErrorMessage, normalizeApiError } from '../../../../api/errors'
import { showError } from '../../../../components/shared/actionAlerts'
import FormPage from '../../../../components/shared/FormPage'
import UserAssignmentTabs from '../../../../components/shared/UserAssignmentTabs'
import useBusinessOptions from '../../../../hooks/useBusinessOptions'
import useBusinessUnitRoleOptions from '../../../../hooks/useBusinessUnitRoleOptions'
import { employeesApi } from '../../../hris/employee-information/api/employeeApi'
import { businessUnitsApi } from '../../business-unit/api/businessUnitApi'
import { usersApi } from '../api/userApi'
import { userAssignmentsApi } from '../api/userAssignmentApi'
import UserAuditLogCard from '../components/UserAuditLogCard'
import UserForm from '../components/UserForm'
import {
  mapAssignedBusinessUnits,
  mapBusinessUnitAssignmentsToApi,
  mapEmployeeHistoryFromApi,
  mapEmployeeOptions,
} from '../data/userAssignmentApiMapper'
import { buildUserAuditLog, mapUserFromApi, mapUserToApi } from '../data/userApiMapper'
import {
  applyUserStatusToEmployeeRows,
  closeCurrentEmployee,
  findEmployeeAssignmentConflict,
  localDateString,
  syncEmployeeHistoryRows,
} from '../data/userEmployeeHistory'
import {
  filterUserTypesByBusinessUnit,
  isUserTypeAvailableForBusinessUnit,
  loadUserTypeBusinessUnitOptions,
} from '../data/userTypeBusinessUnitOptions'
import {
  USER_TABLE,
  createInitialUserValues,
  getConfirmPasswordError,
  getPasswordFormatError,
  getUserNameUniqueError,
  getUserValidityToDate,
  getValidityDateOrderError,
  validateUser,
} from '../validation/userValidation'

const listPath = '/super-admin/user-creation/user'

async function loadOptionalAssignment(request) {
  try {
    return await request
  } catch (error) {
    if (error.response?.status === 404) return null
    throw error
  }
}

function UserEdit() {
  const { userId } = useParams()
  const navigate = useNavigate()
  const { session } = useAuth()
  const authBgId = String(session?.bgId ?? session?.businessGroupId ?? '').trim()
  const authBuId = String(session?.buId ?? session?.businessUnitId ?? '').trim()

  const userNameRef = useRef(null)
  const initialValues = createInitialUserValues()
  const [values, setValues] = useState(initialValues)
  const [originalValues, setOriginalValues] = useState(initialValues)
  const [activeAssignmentTab, setActiveAssignmentTab] = useState('employee')
  const [employeeRows, setEmployeeRows] = useState([])
  const [originalEmployeeRows, setOriginalEmployeeRows] = useState([])
  const [businessUnitRows, setBusinessUnitRows] = useState([])
  const [originalBusinessUnitRows, setOriginalBusinessUnitRows] = useState([])
  const [employeeOptions, setEmployeeOptions] = useState([])
  const [existingUserNames, setExistingUserNames] = useState([])
  const [activeAssignments, setActiveAssignments] = useState([])
  const [auditLog, setAuditLog] = useState(null)
  const [employeesLoading, setEmployeesLoading] = useState(true)
  const [userTypeOptions, setUserTypeOptions] = useState([])
  const [userTypesLoading, setUserTypesLoading] = useState(true)
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const { groupOptions, businessUnitOptions, groupsLoading, unitsLoading } = useBusinessOptions(values.BG_ID, {
    preserveGroupId: originalValues.BG_ID,
    preserveUnitId: originalValues.BU_ID,
  })
  const { roleOptions, rolesLoading, rolesError } = useBusinessUnitRoleOptions(values.BU_ID)

  useEffect(() => {
    let active = true
    const empParams = authBgId && authBuId ? { bgId: authBgId, buId: authBuId } : undefined

    Promise.all([
      usersApi.get(userId),
      loadUserTypeBusinessUnitOptions().catch(() => []),
      employeesApi.list(empParams),
      employeesApi.list().catch(() => []),
      usersApi.list().catch(() => []),
      loadOptionalAssignment(userAssignmentsApi.getEmployeeHistory(userId)).catch(() => []),
      loadOptionalAssignment(userAssignmentsApi.getBusinessUnits(userId)).catch(() => null),
      businessUnitsApi.list().catch(() => []),
      userAssignmentsApi.getActiveEmployeeAssignments().catch(() => []),
    ])
      .then(async ([user, userTypes, scopedEmployees, allEmployees, allUsers, employeeHistory, unitAssignments, units, assignments]) => {
        const employees = scopedEmployees
        const unit = user.buId ? await businessUnitsApi.get(user.buId).catch(() => null) : null
        if (!active) return
        const mapped = mapUserFromApi(user, { businessGroupId: unit?.bgId })
        const options = mapEmployeeOptions(employees, { bgId: authBgId, buId: authBuId })
        const nextEmployeeRows = mapEmployeeHistoryFromApi(employeeHistory)
        const activeHistoryRow = nextEmployeeRows.find((row) => String(row.STATUS) === '1')
        const resolvedEmployeeId = activeHistoryRow?.EMPL_ID || mapped.EMPLOYEE_ID || ''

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

        const mappedWithEmployee = {
          ...mapped,
          EMPLOYEE_ID: resolvedEmployeeId,
          DEPT_ID: activeHistoryRow?.DEPT_ID || mapped.DEPT_ID || '',
          DESIG_ID: activeHistoryRow?.DESIG_ID || mapped.DESIG_ID || '',
        }

        const mappedWithEligibleUserType = isUserTypeAvailableForBusinessUnit(
          userTypes,
          mappedWithEmployee.USER_TYPE_ID,
          mappedWithEmployee.BU_ID,
        ) ? mappedWithEmployee : { ...mappedWithEmployee, USER_TYPE_ID: '' }

        setValues(mappedWithEligibleUserType)
        setOriginalValues(mappedWithEligibleUserType)
        setEmployeeRows(nextEmployeeRows)
        setOriginalEmployeeRows(nextEmployeeRows)
        setBusinessUnitRows(nextBusinessUnitRows)
        setOriginalBusinessUnitRows(nextBusinessUnitRows)
        setEmployeeOptions(options)
        setActiveAssignments(Array.isArray(assignments) ? assignments : [])
        setExistingUserNames(
          (Array.isArray(allUsers) ? allUsers : [])
            .filter((u) => String(u.id ?? u.ID ?? '') !== String(userId))
            .map((u) => String(u.userName ?? u.user_name ?? u.USER_NAME ?? '').trim())
            .filter(Boolean),
        )
        setAuditLog(buildUserAuditLog(user, allUsers, allEmployees))
        setUserTypeOptions(userTypes)
      })
      .catch((error) => {
        if (active) setMessage(getApiErrorMessage(error, 'Unable to load User.'))
      })
      .finally(() => {
        if (active) {
          setUserTypesLoading(false)
          setEmployeesLoading(false)
        }
      })
    return () => { active = false }
  }, [authBgId, authBuId, userId])

  const resolveOptionForId = (employeeId) => {
    const idStr = String(employeeId || '')
    if (!idStr) return null
    const fromOptions = employeeOptions.find((option) => option.value === idStr)
    if (fromOptions) return fromOptions
    const fromHistory = originalEmployeeRows.find((row) => String(row.EMPL_ID) === idStr)
    if (fromHistory) {
      return {
        value: fromHistory.EMPL_ID,
        code: fromHistory.CODE,
        name: fromHistory.NAME,
        label: fromHistory.DISPLAY_NAME,
        bgId: fromHistory.BG_ID,
        buId: fromHistory.BU_ID,
        deptId: fromHistory.DEPT_ID,
        desigId: fromHistory.DESIG_ID,
      }
    }
    return null
  }

  const handleEmployeeChange = async (nextEmployeeId, selectedOption) => {
    const chosen = selectedOption || resolveOptionForId(nextEmployeeId)

    if (chosen) {
      let currentAssignments = activeAssignments
      try {
        const fresh = await userAssignmentsApi.getActiveEmployeeAssignments()
        if (Array.isArray(fresh)) {
          currentAssignments = fresh
          setActiveAssignments(fresh)
        }
      } catch {
        // Fallback to cached active assignments
      }

      const msg = findEmployeeAssignmentConflict(currentAssignments, chosen, userId)
      if (msg) {
        setErrors((current) => ({ ...current, EMPLOYEE_ID: msg }))
        void showError(msg)
        return
      }
    }

    setValues((current) => ({
      ...current,
      EMPLOYEE_ID: chosen ? chosen.value : '',
      DEPT_ID: chosen ? chosen.deptId : '',
      DESIG_ID: chosen ? chosen.desigId : '',
    }))
    setEmployeeRows(
      syncEmployeeHistoryRows(originalEmployeeRows, chosen, {
        validFromDate: values.FROM_DATE,
        validToDate: values.TO_DATE,
        userStatus: values.STATUS,
      }),
    )
    setErrors((current) => ({
      ...current,
      EMPLOYEE_ID: undefined,
      ASSIGNMENTS: undefined,
    }))
  }

  const handleChange = (event) => {
    const { name, type, value, checked } = event.target
    const nextValue = type === 'checkbox' ? (checked ? '1' : '0') : value

    if (name === 'FROM_DATE' && nextValue && values.TO_DATE && nextValue >= values.TO_DATE) {
      const dateErr = getValidityDateOrderError(nextValue, values.TO_DATE, 'FROM_DATE')
      setErrors((current) => ({ ...current, FROM_DATE: dateErr }))
      void showError(dateErr)
      return
    }
    if (name === 'TO_DATE' && nextValue && values.FROM_DATE && nextValue <= values.FROM_DATE) {
      const dateErr = getValidityDateOrderError(values.FROM_DATE, nextValue, 'TO_DATE')
      setErrors((current) => ({ ...current, TO_DATE: dateErr }))
      void showError(dateErr)
      return
    }

    const nextFromDate = name === 'FROM_DATE' ? nextValue : values.FROM_DATE
    const nextToDate =
      name === 'FROM_DATE' && !values.TO_DATE
        ? getUserValidityToDate(nextValue)
        : name === 'TO_DATE'
          ? nextValue
          : values.TO_DATE

    setValues((current) => ({
      ...current,
      [name]: nextValue,
      ...(name === 'BG_ID' ? { BU_ID: '', ROLE_ID: '' } : {}),
      ...(name === 'BU_ID' ? { ROLE_ID: '' } : {}),
      ...(name === 'BG_ID' || (name === 'BU_ID' && !isUserTypeAvailableForBusinessUnit(
        userTypeOptions,
        current.USER_TYPE_ID,
        nextValue,
      )) ? { USER_TYPE_ID: '' } : {}),
      ...(name === 'FROM_DATE' && !current.TO_DATE
        ? { TO_DATE: getUserValidityToDate(nextValue) }
        : {}),
    }))

    if (name === 'BG_ID') {
      setBusinessUnitRows([])
      setEmployeeRows([])
    }
    if (name === 'BU_ID') {
      const selectedUnit = businessUnitOptions.find((option) => option.value === nextValue)
      if (selectedUnit) {
        setBusinessUnitRows((current) => {
          const existing = current.find((row) => row.BU_ID === nextValue)
          if (existing) return current.map((row) => row.BU_ID === nextValue ? { ...row, STATUS: '1', ACTIVE_TO: '' } : row)
          return [...current, { id: `business-unit-map-${Date.now()}`, MAPPING_ID: null, BU_ID: nextValue, NAME: selectedUnit.label, STATUS: '1', ACTIVE_FROM: localDateString(), ACTIVE_TO: '' }]
        })
      }
      setEmployeeRows((current) => closeCurrentEmployee(current, nextValue))
    }
    if (name === 'FROM_DATE' || name === 'TO_DATE') {
      const currentOption = resolveOptionForId(values.EMPLOYEE_ID)
      if (currentOption || originalEmployeeRows.length > 0) {
        setEmployeeRows(
          syncEmployeeHistoryRows(originalEmployeeRows, currentOption, {
            validFromDate: nextFromDate,
            validToDate: nextToDate,
            userStatus: values.STATUS,
          }),
        )
      }
    }
    if (name === 'STATUS') setEmployeeRows((current) => applyUserStatusToEmployeeRows(current, nextValue))

    const nextPassword = name === 'PASSWORD' ? nextValue : values.PASSWORD
    const nextConfirmPassword = name === 'CONFIRM_PASSWORD' ? nextValue : values.CONFIRM_PASSWORD
    setErrors((current) => ({
      ...current,
      [name]: undefined,
      ...(name === 'USER_NAME'
        ? { USER_NAME: getUserNameUniqueError(nextValue, existingUserNames) }
        : {}),
      ...(name === 'PASSWORD'
        ? {
            PASSWORD: getPasswordFormatError(nextPassword),
            CONFIRM_PASSWORD: getConfirmPasswordError(nextPassword, nextConfirmPassword),
          }
        : {}),
      ...(name === 'CONFIRM_PASSWORD'
        ? {
            CONFIRM_PASSWORD: getConfirmPasswordError(nextPassword, nextConfirmPassword),
          }
        : {}),
      ...(name === 'BG_ID' ? { BU_ID: undefined, ROLE_ID: undefined } : {}),
      ...(name === 'BU_ID' ? { ROLE_ID: undefined } : {}),
      ...((name === 'BG_ID' || name === 'BU_ID') ? { USER_TYPE_ID: undefined } : {}),
      ...((name === 'FROM_DATE' || name === 'TO_DATE') ? { FROM_DATE: undefined, TO_DATE: undefined } : {}),
    }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    const valuesWithEligibleRole = values.ROLE_ID
      && !roleOptions.some((option) => option.value === values.ROLE_ID)
      ? { ...values, ROLE_ID: '' }
      : values
    const result = validateUser(valuesWithEligibleRole, existingUserNames, [], { requirePassword: false })
    setValues(result.values)
    setErrors(result.errors)
    if (!result.isValid) return

    setSubmitting(true)
    setMessage('')
    const selectedEmployee =
      employeeRows.find((row) => String(row.STATUS) === '1' || row.IS_CURRENT === '1') ||
      resolveOptionForId(result.values.EMPLOYEE_ID) ||
      null

    try {
      await usersApi.update(userId, mapUserToApi(result.values, selectedEmployee))
      try {
        await userAssignmentsApi.saveBusinessUnits(
          userId,
          mapBusinessUnitAssignmentsToApi(userId, result.values.BG_ID, businessUnitRows),
        )
      } catch (assignmentError) {
        const detail = normalizeApiError(assignmentError, 'Unable to save User Business Unit assignments.').message
        const partialMessage = `The User was updated, but its Business Unit assignments were not fully saved. ${detail}`
        setMessage(getApiErrorMessage(new Error(partialMessage), partialMessage))
        return
      }
      navigate(listPath)
    } catch (error) {
      setMessage(applyApiFormErrors(error, setErrors, 'Unable to update User.', {
        userName: 'USER_NAME', username: 'USER_NAME', fullName: 'FULL_NAME', bgId: 'BG_ID', buId: 'BU_ID',
        employeeId: 'EMPLOYEE_ID', deptId: 'ASSIGNMENTS', desigId: 'ASSIGNMENTS',
        businessGroup: 'BG_ID', businessUnit: 'BU_ID', email: 'EMAIL', mobileNo: 'MOBILE_NO',
        password: 'PASSWORD', fromDate: 'FROM_DATE', toDate: 'TO_DATE',
        validFromDate: 'FROM_DATE', validToDate: 'TO_DATE', roleId: 'ROLE_ID',
        userTypeId: 'USER_TYPE_ID', androidId: 'ANDROID_ID',
      }))
    } finally {
      setSubmitting(false)
    }
  }

  const handleReset = () => {
    setValues(originalValues)
    setEmployeeRows(originalEmployeeRows)
    setBusinessUnitRows(originalBusinessUnitRows)
    setActiveAssignmentTab('employee')
    setErrors({})
    setMessage('')
    requestAnimationFrame(() => userNameRef.current?.focus())
  }

  const activeEmployeeRow = employeeRows.find((row) => String(row.STATUS) === '1' || row.IS_CURRENT === '1')
  const selectedOption = resolveOptionForId(values.EMPLOYEE_ID)
  const employeeDisplayValue =
    selectedOption?.label || activeEmployeeRow?.DISPLAY_NAME || ''
  const visibleUserTypeOptions = filterUserTypesByBusinessUnit(userTypeOptions, values.BU_ID)

  const removeBusinessUnit = (indexToRemove) => {
    const removed = businessUnitRows[indexToRemove]
    const remaining = businessUnitRows.filter((_, index) => index !== indexToRemove)
    setBusinessUnitRows(remaining)
    if (removed?.BU_ID === values.BU_ID) {
      const nextMainUnitId = remaining.find((row) => row.STATUS === '1')?.BU_ID || ''
      setValues((current) => ({ ...current, BU_ID: nextMainUnitId }))
      setEmployeeRows((current) => closeCurrentEmployee(current, nextMainUnitId))
    }
  }

  return (
    <FormPage title={'User Edit'} listTo={listPath} tableName={USER_TABLE} onSubmit={handleSubmit} onReset={handleReset} submitLabel={'Update'} message={rolesError ? getApiErrorMessage(rolesError, 'Unable to load Roles for this Business Unit.') : message} messageTone={'error'} submitting={submitting}>
      <UserForm
        values={values}
        errors={errors}
        groupOptions={groupOptions}
        groupsLoading={groupsLoading}
        unitsLoading={unitsLoading}
        userNameRef={userNameRef}
        businessUnitOptions={businessUnitOptions}
        businessUnitReadOnly
        roleOptions={roleOptions}
        rolesLoading={rolesLoading}
        userTypeOptions={visibleUserTypeOptions}
        userTypesLoading={userTypesLoading}
        employeeOptions={employeeOptions}
        employeesLoading={employeesLoading}
        employeeDisplayValue={employeeDisplayValue}
        showEmployeeField
        requirePassword={false}
        onChange={handleChange}
        onEmployeeChange={handleEmployeeChange}
      />
      <UserAssignmentTabs
        businessUnitOptions={businessUnitOptions}
        employeeRows={employeeRows}
        businessUnitRows={businessUnitRows}
        showEmployeeHistory
        showBusinessUnitHistory
        activeTab={activeAssignmentTab}
        generalError={errors.ASSIGNMENTS}
        onTabChange={setActiveAssignmentTab}
        onAddBusinessUnit={(row) => {
          setBusinessUnitRows((current) => [...current, row])
          if (!values.BU_ID) setValues((current) => ({ ...current, BU_ID: row.BU_ID }))
          setErrors((current) => ({ ...current, ASSIGNMENTS: undefined }))
        }}
        onRemoveBusinessUnit={removeBusinessUnit}
      />
      <UserAuditLogCard auditLog={auditLog} status={values.STATUS} />
    </FormPage>
  )
}

export default UserEdit
