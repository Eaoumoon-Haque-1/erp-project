/**
 * @file HR Lookup Type Create page (mirrors AfmLookupCreate).
 * Manages lookup type master creation and repeatable lookup value detail rows.
 */
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import useAuth from '../../../../auth/useAuth'
import FormPage from '../../../../components/shared/FormPage'
import { hrLookupTypesApi } from '../api/hrLookupTypeApi'
import HrLookupTypeForm from '../components/HrLookupTypeForm'
import { mapHrLookupTypeToApi } from '../data/hrLookupTypeApiMapper'
import useHrLookupForm from '../data/useHrLookupForm'
import {
  HR_LOOKUP_TYPE_TABLE,
  createInitialLookupValueRow,
  initialLookupTypeValues,
} from '../validation/hrLookupTypeValidation'

const listPath = '/hris/hr-lookup-settings/hr-lookup-type'

function HrLookupTypeCreate() {
  const navigate = useNavigate()
  const typeNameRef = useRef(null)
  const [submitting, setSubmitting] = useState(false)
  const { session } = useAuth()
  const sessionGroupId = String(session?.bgId ?? '')
  const sessionBusinessUnitId = String(session?.buId ?? '')
  const sessionValues = { BG_ID: sessionGroupId, BU_ID: sessionBusinessUnitId }
  const form = useHrLookupForm(
    { ...initialLookupTypeValues, ...sessionValues },
    [createInitialLookupValueRow({}, 1)],
  )
  const { setValues } = form

  useEffect(() => {
    setValues((current) => {
      const nextBgId = sessionGroupId || current.BG_ID
      const nextBuId = sessionBusinessUnitId || current.BU_ID
      if (current.BG_ID === nextBgId && current.BU_ID === nextBuId) return current
      return { ...current, BG_ID: nextBgId, BU_ID: nextBuId }
    })
  }, [sessionBusinessUnitId, sessionGroupId, setValues])

  const handleSubmit = async (event) => {
    event.preventDefault()
    const result = form.validate(sessionValues)
    if (!result.isValid) return

    setSubmitting(true)
    try {
      await hrLookupTypesApi.create(mapHrLookupTypeToApi(result.values, result.rows))
      navigate(listPath)
    } catch (error) {
      await form.failWithApiError(error, 'Unable to create HR Lookup Type.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleReset = () => {
    form.reset(
      {
        ...initialLookupTypeValues,
        ...sessionValues,
      },
      [createInitialLookupValueRow({}, 1)],
    )
    requestAnimationFrame(() => typeNameRef.current?.focus())
  }

  return (
    <FormPage
      title={'HR Lookup Type'}
      listTo={listPath}
      backTo={listPath}
      backLabel={'Back To List'}
      tableName={HR_LOOKUP_TYPE_TABLE}
      submitLabel={'Save'}
      onSubmit={handleSubmit}
      onValidate={() => form.validate(sessionValues).isValid}
      onReset={handleReset}
      submitting={submitting}
    >
      <HrLookupTypeForm
        values={form.values}
        errors={form.errors}
        rows={form.rows}
        typeNameRef={typeNameRef}
        onChange={form.handleChange}
        onRowChange={form.handleRowChange}
        onAddRow={form.handleAddRow}
        onRemoveRow={form.handleRemoveRow}
      />
    </FormPage>
  )
}

export default HrLookupTypeCreate
