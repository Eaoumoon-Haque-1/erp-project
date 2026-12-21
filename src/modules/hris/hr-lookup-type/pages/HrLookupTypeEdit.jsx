/**
 * @file HR Lookup Type Edit page (mirrors AfmLookupEdit).
 * Loads lookup type master and its detail values by ID, allowing edits and row modifications.
 */
import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { getApiErrorMessage } from '../../../../api/errors'
import useAuth from '../../../../auth/useAuth'
import FormPage from '../../../../components/shared/FormPage'
import { employeesApi } from '../../employee-information/api/employeeApi'
import { usersApi } from '../../../super-admin/user/api/userApi'
import { hrLookupTypesApi } from '../api/hrLookupTypeApi'
import HrLookupTypeForm from '../components/HrLookupTypeForm'
import {
  mapHrLookupTypeFromApi,
  mapHrLookupTypeToApi,
} from '../data/hrLookupTypeApiMapper'
import useHrLookupForm from '../data/useHrLookupForm'
import {
  HR_LOOKUP_TYPE_TABLE,
  initialLookupTypeValues,
} from '../validation/hrLookupTypeValidation'

const listPath = '/hris/hr-lookup-settings/hr-lookup-type'

function HrLookupTypeEdit() {
  const { lookupTypeId } = useParams()
  const navigate = useNavigate()
  const typeNameRef = useRef(null)
  const [submitting, setSubmitting] = useState(false)
  const [original, setOriginal] = useState(null)
  const [auditLog, setAuditLog] = useState(null)
  const { session } = useAuth()
  const sessionGroupId = String(session?.bgId ?? '')
  const sessionBusinessUnitId = String(session?.buId ?? '')
  const form = useHrLookupForm(
    { ...initialLookupTypeValues, BG_ID: sessionGroupId, BU_ID: sessionBusinessUnitId },
    [],
  )
  const { reset } = form

  useEffect(() => {
    let active = true
    Promise.all([
      hrLookupTypesApi.get(lookupTypeId),
      usersApi.list().catch(() => []),
      employeesApi.list().catch(() => []),
    ])
      .then(([record, users, employees]) => {
        if (!active) return
        const userMap = new Map(
          (users || []).map((u) => {
            const id = String(u.id ?? u.ID ?? '')
            const userName = u.userName ?? u.user_name ?? u.USER_NAME ?? id
            return [id, userName]
          }),
        )
        const empMap = new Map(
          (employees || []).map((e) => {
            const id = String(e.id ?? e.ID ?? '')
            const code = String(
              e.employeeCode ?? e.employee_code ?? e.EMPLOYEE_CODE ?? '',
            ).trim()
            const name = String(
              e.employeeName ?? e.employee_name ?? e.EMPLOYEE_NAME ?? '',
            ).trim()
            const display =
              code && name ? `${code}: ${name}` : code || name || id
            return [id, display]
          }),
        )
        const mapped = mapHrLookupTypeFromApi(
          record,
          new Map(),
          new Map(),
          userMap,
          empMap,
        )
        const loaded = {
          values: {
            ID: mapped.ID,
            BG_ID: sessionGroupId || mapped.BG_ID,
            BU_ID: sessionBusinessUnitId || mapped.BU_ID,
            TYPE_NAME: mapped.TYPE_NAME,
            TYPE_CODE: mapped.TYPE_CODE,
            STATUS: mapped.STATUS,
          },
          rows: mapped.LOOKUP_VALUES,
        }
        setOriginal(loaded)
        setAuditLog({
          CREATED_USER_ID: mapped.CREATED_USER_ID,
          CREATED_USER_NAME: mapped.CREATED_USER_NAME,
          CREATED_EMP_ID: mapped.CREATED_EMP_ID,
          CREATED_EMP_NAME: mapped.CREATED_EMP_NAME,
          CREATED_DATETIME: mapped.CREATED_DATETIME,
          CREATED_APP: mapped.CREATED_APP,
          UPDATED_USER_ID: mapped.UPDATED_USER_ID,
          UPDATED_USER_NAME: mapped.UPDATED_USER_NAME,
          UPDATED_EMP_ID: mapped.UPDATED_EMP_ID,
          UPDATED_EMP_NAME: mapped.UPDATED_EMP_NAME,
          UPDATED_DATETIME: mapped.UPDATED_DATETIME,
          UPDATED_APP: mapped.UPDATED_APP,
          STATUS: mapped.STATUS,
        })
        reset(loaded.values, loaded.rows)
      })
      .catch((error) => {
        if (!active) return
        getApiErrorMessage(error, 'Unable to load HR Lookup Type.')
        navigate(listPath, { replace: true })
      })

    return () => {
      active = false
    }
  }, [lookupTypeId, navigate, reset, sessionBusinessUnitId, sessionGroupId])

  const handleSubmit = async (event) => {
    event.preventDefault()
    const result = form.validate({
      BG_ID: sessionGroupId || form.values.BG_ID,
      BU_ID: sessionBusinessUnitId || form.values.BU_ID,
    })
    if (!result.isValid) return

    setSubmitting(true)
    try {
      await hrLookupTypesApi.update(lookupTypeId, mapHrLookupTypeToApi(result.values, result.rows))
      navigate(listPath)
    } catch (error) {
      await form.failWithApiError(error, 'Unable to update HR Lookup Type.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleReset = () => {
    if (original) form.reset(original.values, original.rows)
    requestAnimationFrame(() => typeNameRef.current?.focus())
  }

  return (
    <FormPage
      title={'HR Lookup Type Edit'}
      listTo={listPath}
      backTo={listPath}
      backLabel={'Back To List'}
      createTo={`${listPath}/create`}
      createLabel={'Create New'}
      tableName={HR_LOOKUP_TYPE_TABLE}
      submitLabel={'Update'}
      hideActions={true}
      onSubmit={handleSubmit}
      onValidate={() => form.validate({
        BG_ID: sessionGroupId || form.values.BG_ID,
        BU_ID: sessionBusinessUnitId || form.values.BU_ID,
      }).isValid}
      onReset={handleReset}
      submitting={submitting}
    >
      <HrLookupTypeForm
        values={form.values}
        errors={form.errors}
        rows={form.rows}
        auditLog={auditLog}
        submitLabel={'Update'}
        submitting={submitting}
        typeNameRef={typeNameRef}
        onChange={form.handleChange}
        onRowChange={form.handleRowChange}
        onAddRow={form.handleAddRow}
        onRemoveRow={form.handleRemoveRow}
      />
    </FormPage>
  )
}

export default HrLookupTypeEdit
