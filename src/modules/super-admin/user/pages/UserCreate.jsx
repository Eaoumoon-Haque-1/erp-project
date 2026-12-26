/**
 * @file Create-page controller for User.
 * Employee Name uses a searchable dropdown loaded from active hr_employee rows matching
 * the logged-in user's bg_id and bu_id (formatted as "Employee ID : Employee Name").
 * Assign Employee tab displays only the user-wise assignment list with dd-mm-yyyy dates.
 */
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import useAuth from '../../../../auth/useAuth'
import { usersApi } from '../api/userApi'
import { userAssignmentsApi } from '../api/userAssignmentApi'
import { employeesApi } from '../../../hris/employee-information/api/employeeApi'
import { applyApiFormErrors, getApiErrorMessage, normalizeApiError } from '../../../../api/errors'
import { showError } from '../../../../components/shared/actionAlerts'
import FormPage from '../../../../components/shared/FormPage'
import UserAssignmentTabs from '../../../../components/shared/UserAssignmentTabs'
import useBusinessOptions from '../../../../hooks/useBusinessOptions'
import useBusinessUnitRoleOptions from '../../../../hooks/useBusinessUnitRoleOptions'
import UserForm from '../components/UserForm'
import { mapUserToApi } from '../data/userApiMapper'
import {
  mapBusinessUnitAssignmentsToApi,
  mapEmployeeOptions,
} from '../data/userAssignmentApiMapper'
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

const existingMobileNumbers = []
const listPath = '/super-admin/user-creation/user'

function UserCreate({ fixedBusinessContext = false, title = 'User Create' }) {
  const navigate = useNavigate()
  const { session } = useAuth()
  const authBgId = String(session?.bgId ?? session?.businessGroupId ?? '').trim()
  const authBuId = String(session?.buId ?? session?.businessUnitId ?? '').trim()
  const sessionGroupId = fixedBusinessContext ? authBgId : ''
  const sessionBusinessUnitId = fixedBusinessContext ? authBuId : ''
  const createSessionBusinessUnitRow = () => sessionBusinessUnitId ? [{
    id: `business-unit-session-${sessionBusinessUnitId}`,
    MAPPING_ID: null,
    BU_ID: sessionBusinessUnitId,
    NAME: session?.businessUnitName || sessionBusinessUnitId,
    STATUS: '1',
    ACTIVE_FROM: localDateString(),
    ACTIVE_TO: '',
  }] : []
  const userNameRef = useRef(null)
  const [values, setValues] = useState(() => ({
    ...createInitialUserValues(sessionGroupId),
    BU_ID: sessionBusinessUnitId,
  }))
  const [errors, setErrors] = useState({})
  const [activeAssignmentTab, setActiveAssignmentTab] = useState('employee')
  const [employeeRows, setEmployeeRows] = useState([])
  const [businessUnitRows, setBusinessUnitRows] = useState(
    createSessionBusinessUnitRow,
  )
  const [employeeOptions, setEmployeeOptions] = useState([])
  const [existingUserNames, setExistingUserNames] = useState([])
  const [activeAssignments, setActiveAssignments] = useState([])
  const [employeesLoading, setEmployeesLoading] = useState(true)
  const [createdUserId, setCreatedUserId] = useState('')
  const [autoMainBusinessUnitId, setAutoMainBusinessUnitId] = useState(
    sessionBusinessUnitId,
  )
  const [userTypeOptions, setUserTypeOptions] = useState([])
  const [userTypesLoading, setUserTypesLoading] = useState(true)
  const [message, setMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const {
    groupOptions,
    businessUnitOptions,
    groupsLoading,
    unitsLoading,
  } = useBusinessOptions(values.BG_ID)
  const { roleOptions, rolesLoading, rolesError } = useBusinessUnitRoleOptions(values.BU_ID)

  useEffect(() => {
    let active = true
    const empParams = authBgId && authBuId ? { bgId: authBgId, buId: authBuId } : undefined
    Promise.all([
      loadUserTypeBusinessUnitOptions().catch(() => []),
      employeesApi.list(empParams),
      userAssignmentsApi.getActiveEmployeeAssignments().catch(() => []),
      usersApi.list().catch(() => []),
    ])
      .then(([userTypes, employees, assignments, allUsers]) => {
        if (!active) return
        setUserTypeOptions(userTypes)
        setEmployeeOptions(
          mapEmployeeOptions(employees, { bgId: authBgId, buId: authBuId }),
        )
        setActiveAssignments(Array.isArray(assignments) ? assignments : [])
        setExistingUserNames(
          (Array.isArray(allUsers) ? allUsers : [])
            .map((u) => String(u.userName ?? u.user_name ?? u.USER_NAME ?? '').trim())
            .filter(Boolean),
        )
      })
      .catch((error) => {
        if (active) setMessage(getApiErrorMessage(error, 'Unable to load User options.'))
      })
      .finally(() => {
        if (active) {
          setUserTypesLoading(false)
          setEmployeesLoading(false)
        }
      })
    return () => {
      active = false
    }
  }, [authBgId, authBuId])

  const handleEmployeeChange = async (nextEmployeeId, selectedOption) => {
    const chosen =
      selectedOption ||
      employeeOptions.find((option) => option.value === String(nextEmployeeId || '')) ||
      null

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

      const msg = findEmployeeAssignmentConflict(currentAssignments, chosen, createdUserId)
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
      syncEmployeeHistoryRows([], chosen, {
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
      setAutoMainBusinessUnitId('')
    }
    if (name === 'BU_ID') {
      const selectedUnit = businessUnitOptions.find((option) => option.value === nextValue)
      const targetWasManuallyAdded = businessUnitRows.some((row) => (
        row.BU_ID === nextValue && row.BU_ID !== autoMainBusinessUnitId
      ))
      setBusinessUnitRows((current) => {
        const rowsWithoutReplacedAutoUnit = !createdUserId
          && autoMainBusinessUnitId
          && autoMainBusinessUnitId !== nextValue
          ? current.filter((row) => row.BU_ID !== autoMainBusinessUnitId)
          : current
        if (selectedUnit) {
          const activeFrom = localDateString()
          const existing = rowsWithoutReplacedAutoUnit.find((row) => row.BU_ID === nextValue)
          if (existing) {
            return rowsWithoutReplacedAutoUnit.map((row) => row.BU_ID === nextValue
              ? { ...row, STATUS: '1', ACTIVE_TO: '' }
              : row)
          }
          return [...rowsWithoutReplacedAutoUnit, {
            id: `business-unit-map-${Date.now()}`,
            MAPPING_ID: null,
            BU_ID: nextValue,
            NAME: selectedUnit.label,
            STATUS: '1',
            ACTIVE_FROM: activeFrom,
            ACTIVE_TO: '',
          }]
        }
        return rowsWithoutReplacedAutoUnit
      })
      if (!createdUserId) {
        setAutoMainBusinessUnitId(selectedUnit && !targetWasManuallyAdded ? nextValue : '')
      }
      setEmployeeRows((current) => closeCurrentEmployee(current, nextValue))
    }
    if (name === 'FROM_DATE' || name === 'TO_DATE') {
      const currentOption = employeeOptions.find((option) => option.value === values.EMPLOYEE_ID) || null
      if (currentOption) {
        setEmployeeRows(
          syncEmployeeHistoryRows([], currentOption, {
            validFromDate: nextFromDate,
            validToDate: nextToDate,
            userStatus: values.STATUS,
          }),
        )
      }
    }
    if (name === 'STATUS') {
      setEmployeeRows((current) => applyUserStatusToEmployeeRows(current, nextValue))
    }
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

  const visibleUserTypeOptions = filterUserTypesByBusinessUnit(userTypeOptions, values.BU_ID)
  const selectedEmployee =
    employeeRows.find((row) => row.IS_CURRENT === '1') ||
    (values.EMPLOYEE_ID
      ? employeeOptions.find((option) => option.value === values.EMPLOYEE_ID) || null
      : null)

  const handleSubmit = async (event) => {
    event.preventDefault()
    const valuesWithEligibleRole = values.ROLE_ID
      && !roleOptions.some((option) => option.value === values.ROLE_ID)
      ? { ...values, ROLE_ID: '' }
      : values
    const result = validateUser(valuesWithEligibleRole, existingUserNames, existingMobileNumbers)
    setValues(result.values)
    setErrors(result.errors)
    if (!result.isValid) {
      requestAnimationFrame(() => document.querySelector('[aria-invalid=true]')?.focus())
      return
    }
    setSubmitting(true)
    setMessage('')
    try {
      const savedUser = createdUserId
        ? await usersApi.update(createdUserId, mapUserToApi(result.values, selectedEmployee))
        : await usersApi.create(mapUserToApi(result.values, selectedEmployee))
      const userId = String(savedUser?.id ?? createdUserId)
      if (!userId) throw new Error('The User was saved without returning its ID, so assignments could not be saved.')
      if (!createdUserId) setCreatedUserId(userId)
      setAutoMainBusinessUnitId('')

      try {
        const assignmentRequests = []
        if (businessUnitRows.length > 0) {
          assignmentRequests.push(userAssignmentsApi.saveBusinessUnits(
            userId,
            mapBusinessUnitAssignmentsToApi(userId, result.values.BG_ID, businessUnitRows),
          ))
        }
        await Promise.all(assignmentRequests)
      } catch (assignmentError) {
        const detail = normalizeApiError(assignmentError, 'Unable to save User assignments.').message
        const partialMessage = `The User was saved, but its Business Unit assignments were not fully saved. ${detail}`
        setMessage(getApiErrorMessage(new Error(partialMessage), partialMessage))
        return
      }
      navigate(listPath)
    } catch (error) {
      setMessage(applyApiFormErrors(error, setErrors, error.response ? 'Unable to create User.' : error.message || 'Unable to create User.', {
        userName: 'USER_NAME',
        username: 'USER_NAME',
        fullName: 'FULL_NAME',
        bgId: 'BG_ID',
        buId: 'BU_ID',
        businessGroup: 'BG_ID',
        businessUnit: 'BU_ID',
        email: 'EMAIL',
        mobileNo: 'MOBILE_NO',
        password: 'PASSWORD',
        fromDate: 'FROM_DATE',
        toDate: 'TO_DATE',
        validFromDate: 'FROM_DATE',
        validToDate: 'TO_DATE',
        roleId: 'ROLE_ID',
        userTypeId: 'USER_TYPE_ID',
        androidId: 'ANDROID_ID',
        employeeId: 'EMPLOYEE_ID',
        deptId: 'ASSIGNMENTS',
        desigId: 'ASSIGNMENTS',
      }))
    } finally {
      setSubmitting(false)
    }
  }

  const handleReset = () => {
    setValues({
      ...createInitialUserValues(sessionGroupId),
      BU_ID: sessionBusinessUnitId,
    })
    setErrors({})
    setActiveAssignmentTab('employee')
    setEmployeeRows([])
    setBusinessUnitRows(fixedBusinessContext ? createSessionBusinessUnitRow() : [])
    setCreatedUserId('')
    setAutoMainBusinessUnitId(sessionBusinessUnitId)
    requestAnimationFrame(() => userNameRef.current?.focus())
  }

  return (
    <FormPage title={title} listTo={listPath} tableName={USER_TABLE} onSubmit={handleSubmit} onReset={handleReset} message={rolesError ? getApiErrorMessage(rolesError, 'Unable to load Roles for this Business Unit.') : message} messageTone={'error'} submitting={submitting}>
      <UserForm
        values={values}
        errors={errors}
        groupOptions={groupOptions}
        groupsLoading={groupsLoading}
        unitsLoading={unitsLoading}
        businessGroupReadOnly={fixedBusinessContext}
        businessUnitReadOnly={fixedBusinessContext}
        userNameRef={userNameRef}
        businessUnitOptions={businessUnitOptions}
        roleOptions={roleOptions}
        rolesLoading={rolesLoading}
        userTypeOptions={visibleUserTypeOptions}
        userTypesLoading={userTypesLoading}
        employeeOptions={employeeOptions}
        employeesLoading={employeesLoading}
        employeeDisplayValue={selectedEmployee?.DISPLAY_NAME || selectedEmployee?.label || ''}
        showEmployeeField
        requirePassword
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
          if (!values.BU_ID) {
            setValues((current) => ({ ...current, BU_ID: row.BU_ID }))
          }
          setErrors((current) => ({ ...current, ASSIGNMENTS: undefined }))
        }}
        protectedBusinessUnitId={fixedBusinessContext ? sessionBusinessUnitId : ''}
        onRemoveBusinessUnit={(indexToRemove) => {
          const removed = businessUnitRows[indexToRemove]
          const remaining = businessUnitRows.filter((_, index) => index !== indexToRemove)
          setBusinessUnitRows(remaining)
          if (removed?.BU_ID === autoMainBusinessUnitId) setAutoMainBusinessUnitId('')
          if (removed?.BU_ID === values.BU_ID) {
            const nextMainUnitId = remaining.find((row) => row.STATUS === '1')?.BU_ID || ''
            setValues((current) => ({ ...current, BU_ID: nextMainUnitId }))
            setEmployeeRows((current) => closeCurrentEmployee(current, nextMainUnitId))
          }
        }}
      />
    </FormPage>
  )
}

export default UserCreate
