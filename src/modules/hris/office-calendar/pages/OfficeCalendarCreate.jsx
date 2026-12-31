/** @file API-backed Office Calendar create page. */
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import useAuth from '../../../../auth/useAuth'
import { applyApiFormErrors, getApiErrorMessage } from '../../../../api/errors'
import FormPage from '../../../../components/shared/FormPage'
import { officeCalendarsApi } from '../api/officeCalendarApi'
import OfficeCalendarForm from '../components/OfficeCalendarForm'
import { mapOfficeCalendarToApi, officeCalendarFieldMap } from '../data/officeCalendarApiMapper'
import {
  getOfficeCalendarEventTypeOptions,
  loadOfficeCalendarReferences,
} from '../data/officeCalendarReferences'
import {
  OFFICE_CALENDAR_TABLE,
  createInitialOfficeCalendarValues,
  createOfficeCalendarRows,
  officeCalendarMonthOptions,
  validateOfficeCalendar,
} from '../validation/officeCalendarValidation'

const listPath = '/hris/attendance-settings/office-calendar'
function OfficeCalendarCreate() {
  const navigate = useNavigate()
  const { session } = useAuth()
  const sessionBgId = String(session?.bgId ?? session?.businessGroupId ?? '').trim()
  const sessionBuId = String(session?.buId ?? session?.businessUnitId ?? '').trim()
  const yearRef = useRef(null)
  const [values, setValues] = useState(() =>
    createInitialOfficeCalendarValues({
      BG_ID: sessionBgId,
      BU_ID: sessionBuId ? [sessionBuId] : [],
    }),
  )
  const [rows, setRows] = useState([])
  const [errors, setErrors] = useState({})
  const [rowErrors, setRowErrors] = useState({})
  const [businessUnitOptions, setBusinessUnitOptions] = useState([])
  const [references, setReferences] = useState(null)
  const [referencesLoading, setReferencesLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    setValues((current) => ({
      ...current,
      BG_ID: sessionBgId || current.BG_ID,
      BU_ID: sessionBuId ? [sessionBuId] : current.BU_ID,
    }))
  }, [sessionBgId, sessionBuId])

  useEffect(() => {
    let active = true
    setReferencesLoading(true)
    loadOfficeCalendarReferences({ bgId: sessionBgId, buId: sessionBuId })
      .then((references) => {
        if (!active) return
        setReferences(references)
        setBusinessUnitOptions(references.businessUnitOptions)
      })
      .catch((error) => {
        if (active) getApiErrorMessage(error, 'Unable to load Office Calendar options.')
      })
      .finally(() => {
        if (active) setReferencesLoading(false)
      })
    return () => { active = false }
  }, [sessionBgId, sessionBuId])

  const eventTypeOptions = useMemo(
    () => getOfficeCalendarEventTypeOptions(references, values.BU_ID),
    [references, values.BU_ID],
  )

  const handleChange = (event) => {
    const { name, type, value, checked } = event.target
    const nextValue = name === 'YEAR'
      ? value.replace(/\D/g, '').slice(0, 4)
      : type === 'checkbox' ? (checked ? '1' : '0') : value

    setValues((current) => {
      const next = { ...current, [name]: nextValue }
      if (name === 'YEAR' || name === 'MONTH_ID') {
        setRows(createOfficeCalendarRows(next.YEAR, next.MONTH_ID))
        setRowErrors({})
      }
      return next
    })
    setErrors((current) => ({
      ...current,
      [name]: undefined,
      ...((name === 'YEAR' || name === 'MONTH_ID') ? { DETAILS: undefined } : {}),
    }))
  }

  const handleRowChange = (date, field, value) => {
    setRows((current) => current.map((row) =>
      row.CALENDER_DATE === date ? { ...row, [field]: value } : row,
    ))
    setRowErrors((current) => ({
      ...current,
      [date]: { ...(current[date] ?? {}), [field]: undefined },
    }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    const scopedValues = {
      ...values,
      BG_ID: sessionBgId || values.BG_ID,
      BU_ID: sessionBuId ? [sessionBuId] : values.BU_ID,
    }
    const result = validateOfficeCalendar(scopedValues, rows, {
      requireBusinessUnit: false,
    })
    setValues(result.values)
    setRows(result.rows)
    setErrors(result.errors)
    setRowErrors(result.rowErrors)
    if (!result.isValid) {
      requestAnimationFrame(() => document.querySelector('[aria-invalid="true"]')?.focus())
      return
    }

    setSubmitting(true)
    try {
      await officeCalendarsApi.create(mapOfficeCalendarToApi(result.values, result.rows))
      navigate(listPath)
    } catch (error) {
      applyApiFormErrors(error, setErrors, 'Unable to create Office Calendar.', officeCalendarFieldMap)
    } finally {
      setSubmitting(false)
    }
  }

  const handleReset = () => {
    setValues(
      createInitialOfficeCalendarValues({
        BG_ID: sessionBgId,
        BU_ID: sessionBuId ? [sessionBuId] : [],
      }),
    )
    setRows([])
    setErrors({})
    setRowErrors({})
    requestAnimationFrame(() => yearRef.current?.focus())
  }

  return (
    <FormPage
      title={'Office Calendar Create'}
      listTo={listPath}
      tableName={OFFICE_CALENDAR_TABLE}
      onSubmit={handleSubmit}
      onReset={handleReset}
      submitting={submitting}
    >
      <OfficeCalendarForm
        values={values}
        rows={rows}
        errors={errors}
        rowErrors={rowErrors}
        businessUnitOptions={businessUnitOptions}
        showBusinessUnit={false}
        months={officeCalendarMonthOptions}
        eventTypes={eventTypeOptions}
        referencesLoading={referencesLoading}
        yearRef={yearRef}
        onChange={handleChange}
        onRowChange={handleRowChange}
      />
    </FormPage>
  )
}

export default OfficeCalendarCreate
