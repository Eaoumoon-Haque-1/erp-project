/** @file API-backed Shift edit page scoped to login user's bg_id and bu_id. */
import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import useAuth from '../../../../auth/useAuth'
import { applyApiFormErrors, getApiErrorMessage } from '../../../../api/errors'
import FormPage from '../../../../components/shared/FormPage'
import { employeesApi } from '../../employee-information/api/employeeApi'
import { usersApi } from '../../../super-admin/user/api/userApi'
import {
  AttendanceAuditLogCard,
  buildAuditActorMaps,
} from '../../components/AttendanceCrudShared'
import { shiftsApi } from '../api/shiftApi'
import ShiftForm from '../components/ShiftForm'
import { mapShiftFromApi, mapShiftToApi } from '../data/shiftApiMapper'
import {
  clearShiftFieldErrors,
  getShiftValuePatch,
  shiftFieldMap,
} from '../data/shiftFormState'
import { SHIFT_TABLE, createInitialShiftValues, validateShift } from '../validation/shiftValidation'

const listPath = '/hris/attendance-settings/shift'

function ShiftEdit() {
  const { shiftId } = useParams()
  const navigate = useNavigate()
  const { session } = useAuth()
  const sessionBgId = String(session?.bgId ?? session?.businessGroupId ?? '').trim()
  const sessionBuId = String(session?.buId ?? session?.businessUnitId ?? '').trim()

  const shiftTitleRef = useRef(null)
  const [values, setValues] = useState(createInitialShiftValues)
  const [originalValues, setOriginalValues] = useState(createInitialShiftValues)
  const [auditLog, setAuditLog] = useState(null)
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    let active = true
    Promise.all([
      shiftsApi.get(shiftId),
      usersApi.list().catch(() => []),
      employeesApi.list().catch(() => []),
    ])
      .then(([record, users, employees]) => {
        if (!active) return
        const { userMap, empMap } = buildAuditActorMaps(users, employees)
        const mapped = mapShiftFromApi(record, new Map(), userMap, empMap)
        const scopedMapped = {
          ...mapped,
          BG_ID: mapped.BG_ID || sessionBgId,
          BU_ID: mapped.BU_ID || sessionBuId,
        }
        setValues(scopedMapped)
        setOriginalValues(scopedMapped)
        setAuditLog(mapped.AUDIT_LOG)
      })
      .catch((error) => {
        if (active) getApiErrorMessage(error, 'Unable to load Shift.')
      })
    return () => { active = false }
  }, [shiftId, sessionBgId, sessionBuId])

  const handleChange = (event) => {
    if (!event?.target) return
    const { name, type, value, checked } = event.target
    const nextValue = type === 'checkbox' ? (checked ? '1' : '0') : value
    const patch = getShiftValuePatch(name, nextValue)
    setValues((current) => ({ ...current, ...patch }))
    setErrors((current) => clearShiftFieldErrors(current, Object.keys(patch)))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    const result = validateShift({
      ...values,
      BG_ID: sessionBgId || values.BG_ID,
      BU_ID: sessionBuId || values.BU_ID,
    })
    setValues(result.values)
    setErrors(result.errors)
    if (!result.isValid) {
      requestAnimationFrame(() => document.querySelector('[aria-invalid=true]')?.focus())
      return
    }

    setSubmitting(true)
    try {
      await shiftsApi.update(shiftId, mapShiftToApi({
        ...result.values,
        BG_ID: sessionBgId || result.values.BG_ID,
        BU_ID: sessionBuId || result.values.BU_ID,
      }))
      navigate(listPath)
    } catch (error) {
      applyApiFormErrors(error, setErrors, 'Unable to update Shift.', shiftFieldMap)
    } finally {
      setSubmitting(false)
    }
  }

  const handleReset = () => {
    setValues(originalValues)
    setErrors({})
    requestAnimationFrame(() => shiftTitleRef.current?.focus())
  }

  return (
    <FormPage
      title={'Shift Edit'}
      listTo={listPath}
      tableName={SHIFT_TABLE}
      onSubmit={handleSubmit}
      onReset={handleReset}
      submitLabel={'Update'}
      submitting={submitting}
      afterActions={
        auditLog ? (
          <div className={'mt-5'}>
            <AttendanceAuditLogCard auditLog={auditLog} status={values.STATUS} />
          </div>
        ) : null
      }
    >
      <ShiftForm
        values={values}
        errors={errors}
        onChange={handleChange}
        shiftTitleRef={shiftTitleRef}
      />
    </FormPage>
  )
}

export default ShiftEdit
