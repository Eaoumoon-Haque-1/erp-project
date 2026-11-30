/** @file API-backed edit controller for Unit of Measure (UOM). */
import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { applyApiFormErrors, getApiErrorMessage } from '../../../../api/errors'
import useAuth from '../../../../auth/useAuth'
import FormPage from '../../../../components/shared/FormPage'
import { employeesApi } from '../../../hris/employee-information/api/employeeApi'
import { usersApi } from '../../../super-admin/user/api/userApi'
import { assetUnitsOfMeasureApi } from '../api/assetUnitOfMeasureApi'
import AssetUnitOfMeasureForm from '../components/AssetUnitOfMeasureForm'
import { mapAssetUnitOfMeasureFromApi, mapAssetUnitOfMeasureToApi } from '../data/assetUnitOfMeasureApiMapper'
import { ASSET_UNIT_OF_MEASURE_TABLE, createInitialAssetUnitOfMeasureValues, validateAssetUnitOfMeasure } from '../validation/assetUnitOfMeasureValidation'

const listPath = '/asset/asset-unit-of-measure'
const fieldMap = { unitName: 'UNIT_NAME', sortOrder: 'SORT_ORDER', status: 'STATUS' }

function AssetUnitOfMeasureEdit() {
  const { assetUnitOfMeasureId } = useParams()
  const navigate = useNavigate()
  const { session } = useAuth()
  const sessionGroupId = String(session?.bgId ?? '')
  const sessionBusinessUnitId = String(session?.buId ?? '')
  const unitNameRef = useRef(null)
  const [values, setValues] = useState(createInitialAssetUnitOfMeasureValues)
  const [originalValues, setOriginalValues] = useState(createInitialAssetUnitOfMeasureValues)
  const [auditLog, setAuditLog] = useState(null)
  const [existingRecords, setExistingRecords] = useState([])
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    let active = true
    Promise.all([
      assetUnitsOfMeasureApi.get(assetUnitOfMeasureId),
      assetUnitsOfMeasureApi.list(sessionBusinessUnitId),
      usersApi.list().catch(() => []),
      employeesApi.list().catch(() => []),
    ])
      .then(([record, records, users, employees]) => {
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
            const display = code && name ? `${code}: ${name}` : code || name || id
            return [id, display]
          }),
        )

        const mapped = mapAssetUnitOfMeasureFromApi(record, userMap, empMap)
        setValues(mapped)
        setOriginalValues(mapped)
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
        setExistingRecords(
          records
            .filter((item) => String(item.id) !== String(assetUnitOfMeasureId))
            .map((item) => mapAssetUnitOfMeasureFromApi(item, userMap, empMap)),
        )
      })
      .catch((error) => {
        if (active) setMessage(getApiErrorMessage(error, 'Unable to load Unit of Measure.'))
      })
    return () => { active = false }
  }, [assetUnitOfMeasureId, sessionBusinessUnitId])

  const handleChange = (event) => {
    const { name, type, value, checked } = event.target
    setValues((current) => ({ ...current, [name]: type === 'checkbox' ? (checked ? '1' : '0') : value }))
    setErrors((current) => ({ ...current, [name]: undefined }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    const result = validateAssetUnitOfMeasure(values, existingRecords)
    setValues({ ...values, ...result.values })
    setErrors(result.errors)
    if (!result.isValid) {
      requestAnimationFrame(() => document.querySelector('[aria-invalid="true"]')?.focus())
      return
    }

    setSubmitting(true)
    setMessage('')
    try {
      await assetUnitsOfMeasureApi.update(assetUnitOfMeasureId, mapAssetUnitOfMeasureToApi(result.values, {
        bgId: sessionGroupId || values.BG_ID,
        buId: sessionBusinessUnitId || values.BU_ID,
      }))
      navigate(listPath)
    } catch (error) {
      setMessage(applyApiFormErrors(error, setErrors, 'Unable to update Unit of Measure.', fieldMap))
    } finally {
      setSubmitting(false)
    }
  }

  const handleReset = () => {
    setValues(originalValues)
    setErrors({})
    setMessage('')
    requestAnimationFrame(() => unitNameRef.current?.focus())
  }

  return (
    <FormPage
      title={'Unit of Measure (UOM) Edit'}
      listTo={listPath}
      backTo={listPath}
      backLabel={'Back to List'}
      createTo={`${listPath}/create`}
      createLabel={'Create New'}
      tableName={ASSET_UNIT_OF_MEASURE_TABLE}
      submitLabel={'Update'}
      hideActions
      onSubmit={handleSubmit}
      onReset={handleReset}
      message={message}
      submitting={submitting}
    >
      <AssetUnitOfMeasureForm
        values={values}
        errors={errors}
        auditLog={auditLog}
        submitLabel={'Update'}
        submitting={submitting}
        unitNameRef={unitNameRef}
        onChange={handleChange}
      />
    </FormPage>
  )
}

export default AssetUnitOfMeasureEdit
