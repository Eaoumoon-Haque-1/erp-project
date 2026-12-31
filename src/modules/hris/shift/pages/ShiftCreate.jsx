/** @file API-backed Shift create page scoped to login user's bg_id and bu_id. */
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import useAuth from '../../../../auth/useAuth'
import { applyApiFormErrors } from '../../../../api/errors'
import FormPage from '../../../../components/shared/FormPage'
import { shiftsApi } from '../api/shiftApi'
import ShiftForm from '../components/ShiftForm'
import { mapShiftToApi } from '../data/shiftApiMapper'
import { clearShiftFieldErrors, getShiftValuePatch, shiftFieldMap } from '../data/shiftFormState'
import { SHIFT_TABLE, createInitialShiftValues, validateShift } from '../validation/shiftValidation'

const listPath = '/hris/attendance-settings/shift'

function ShiftCreate() {
  const navigate = useNavigate()
  const { session } = useAuth()
  const sessionBgId = String(session?.bgId ?? session?.businessGroupId ?? '').trim()
  const sessionBuId = String(session?.buId ?? session?.businessUnitId ?? '').trim()

  const shiftTitleRef = useRef(null)
  const [values, setValues] = useState(() => ({
    ...createInitialShiftValues(),
    BG_ID: sessionBgId,
    BU_ID: sessionBuId,
  }))
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (sessionBgId || sessionBuId) {
      setValues((current) => ({
        ...current,
        BG_ID: sessionBgId || current.BG_ID,
        BU_ID: sessionBuId || current.BU_ID,
      }))
    }
  }, [sessionBgId, sessionBuId])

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
      await shiftsApi.create(mapShiftToApi({
        ...result.values,
        BG_ID: sessionBgId || result.values.BG_ID,
        BU_ID: sessionBuId || result.values.BU_ID,
      }))
      navigate(listPath)
    } catch (error) {
      applyApiFormErrors(error, setErrors, 'Unable to create Shift.', shiftFieldMap)
    } finally {
      setSubmitting(false)
    }
  }

  const handleReset = () => {
    setValues({
      ...createInitialShiftValues(),
      BG_ID: sessionBgId,
      BU_ID: sessionBuId,
    })
    setErrors({})
    requestAnimationFrame(() => shiftTitleRef.current?.focus())
  }

  return (
    <FormPage
      title={'Shift Create'}
      listTo={listPath}
      tableName={SHIFT_TABLE}
      onSubmit={handleSubmit}
      onReset={handleReset}
      submitting={submitting}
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

export default ShiftCreate
