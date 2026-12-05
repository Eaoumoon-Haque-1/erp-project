/** @file API-backed Asset Movement edit page. */
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { applyApiFormErrors, getApiErrorMessage } from '../../../../api/errors'
import useAuth from '../../../../auth/useAuth'
import FormPage from '../../../../components/shared/FormPage'
import { confirmAction, showError, showSuccess } from '../../../../components/shared/actionAlerts'
import { employeesApi } from '../../../hris/employee-information/api/employeeApi'
import { usersApi } from '../../../super-admin/user/api/userApi'
import { assetMovementApi } from '../api/assetMovementApi'
import AssetMovementForm from '../components/AssetMovementForm'
import {
  mapAssetMovementFromApi,
  mapAssetMovementToApi,
} from '../data/assetMovementApiMapper'
import { loadAssetMovementReferences } from '../data/assetMovementOptions'
import {
  ASSET_MOVEMENT_TABLE,
  initialAssetMovementValues,
  validateAssetMovement,
} from '../validation/assetMovementValidation'

const listPath = '/asset/asset-movement'
const fieldMap = {
  assetBookId: 'ASSET_BOOK_ID',
  movementType: 'MOVEMENT_TYPE',
  mAllocationType: 'M_ALLOCATION_TYPE',
  mAllocationRefId: 'M_ALLOCATION_REF_ID',
  mUsageStatus: 'M_USAGE_STATUS',
  mAssetCondition: 'M_ASSET_CONDITION',
  mAssetStatus: 'M_ASSET_STATUS',
  mAllocationDate: 'M_ALLOCATION_DATE',
  remarks: 'REMARKS',
  status: 'STATUS',
}

function AssetMovementEdit() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { session } = useAuth()
  const sessionGroupId = String(session?.bgId ?? session?.businessGroupId ?? '').trim()
  const sessionBusinessUnitId = String(session?.buId ?? session?.businessUnitId ?? '').trim()

  const [values, setValues] = useState(initialAssetMovementValues)
  const [originalValues, setOriginalValues] = useState(initialAssetMovementValues)
  const [auditLog, setAuditLog] = useState(null)
  const [errors, setErrors] = useState({})
  const [references, setReferences] = useState({})
  const [message, setMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    let active = true
    assetMovementApi
      .get(id)
      .then(async (record) => {
        if (!active) return
        const buId = sessionBusinessUnitId || String(record.buId ?? '')
        const bgId = sessionGroupId || String(record.bgId ?? '')

        const [loadedRefs, users, employees] = await Promise.all([
          loadAssetMovementReferences(buId, bgId),
          usersApi.list().catch(() => []),
          employeesApi.list().catch(() => []),
        ])
        if (!active) return

        const userMap = new Map(
          (users || []).map((u) => [String(u.id ?? u.ID ?? ''), u.userName ?? u.user_name ?? String(u.id ?? '')]),
        )
        const empMap = new Map(
          (employees || []).map((e) => {
            const eId = String(e.id ?? e.ID ?? '')
            const code = String(e.employeeCode ?? e.employee_code ?? '').trim()
            const name = String(e.employeeName ?? e.employee_name ?? '').trim()
            return [eId, code && name ? `${code}: ${name}` : code || name || eId]
          }),
        )

        const mapped = mapAssetMovementFromApi(record, loadedRefs, userMap, empMap)
        setReferences(loadedRefs)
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
      })
      .catch((error) => {
        if (active) {
          setMessage(getApiErrorMessage(error, 'Unable to load Asset Movement.'))
        }
      })
    return () => {
      active = false
    }
  }, [id, sessionBusinessUnitId, sessionGroupId])

  const handleChange = (event) => {
    const { name, type, value, checked } = event.target

    if (name === 'ASSET_BOOK_ID') {
      const selected = (references.assetOptions || []).find(
        (opt) => String(opt.value) === String(value),
      )
      const raw = selected?.raw || {}
      setValues((current) => ({
        ...current,
        ASSET_BOOK_ID: value,
        P_ALLOCATION_TYPE: raw.allocationType || '',
        P_ALLOCATION_REF_ID: raw.allocationRefId != null ? String(raw.allocationRefId) : '',
        P_USAGE_STATUS: raw.usageStatus || '',
        P_ASSET_CONDITION: raw.assetCondition || '',
        P_ASSET_STATUS: raw.assetStatus || '',
        P_ALLOCATION_DATE: raw.allocationDate || '',
      }))
      setErrors((current) => ({ ...current, ASSET_BOOK_ID: undefined }))
      return
    }

    if (name === 'M_ALLOCATION_TYPE') {
      setValues((current) => ({
        ...current,
        M_ALLOCATION_TYPE: value,
        M_ALLOCATION_REF_ID: current.M_ALLOCATION_TYPE !== value ? '' : current.M_ALLOCATION_REF_ID,
      }))
      setErrors((current) => ({
        ...current,
        M_ALLOCATION_TYPE: undefined,
        M_ALLOCATION_REF_ID: undefined,
      }))
      return
    }

    setValues((current) => ({
      ...current,
      [name]: type === 'checkbox' ? (checked ? '1' : '0') : value,
    }))
    setErrors((current) => ({ ...current, [name]: undefined }))
  }

  const isApproved =
    String(values.ASSET_MOVEMENT_APV_STATUS || '').trim().toLowerCase() === 'approved'

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (isApproved) return
    const result = validateAssetMovement(values)
    setValues({ ...values, ...result.values })
    setErrors(result.errors)
    if (!result.isValid) {
      requestAnimationFrame(() => document.querySelector('[aria-invalid="true"]')?.focus())
      return
    }

    setSubmitting(true)
    setMessage('')
    try {
      await assetMovementApi.update(
        id,
        mapAssetMovementToApi(result.values, {
          bgId: sessionGroupId || values.BG_ID,
          buId: sessionBusinessUnitId || values.BU_ID,
        }),
      )
      navigate(listPath)
    } catch (error) {
      setMessage(
        applyApiFormErrors(error, setErrors, 'Unable to update Asset Movement.', fieldMap),
      )
    } finally {
      setSubmitting(false)
    }
  }

  const handleApprove = async () => {
    if (isApproved) return
    const confirmed = await confirmAction({
      title: 'Approve Asset Movement?',
      text: 'Do you want to approve this Asset Movement?',
    })
    if (!confirmed) return

    setSubmitting(true)
    setMessage('')
    try {
      const updated = await assetMovementApi.approve(id)
      const mapped = mapAssetMovementFromApi(updated, references)
      setValues((current) => ({ ...current, ...mapped }))
      setOriginalValues((current) => ({ ...current, ...mapped }))
      await showSuccess('Asset Movement approved successfully.')
    } catch (error) {
      const errMsg = getApiErrorMessage(error, 'Unable to approve Asset Movement.')
      setMessage(errMsg)
      await showError(errMsg)
    } finally {
      setSubmitting(false)
    }
  }

  const handleReset = () => {
    setValues(originalValues)
    setErrors({})
    setMessage('')
  }

  return (
    <FormPage
      title={isApproved ? 'Asset Movement (Approved)' : 'Asset Movement Edit'}
      listTo={listPath}
      backTo={listPath}
      backLabel={'Back to List'}
      createTo={`${listPath}/create`}
      createLabel={'Create New'}
      tableName={ASSET_MOVEMENT_TABLE}
      submitLabel={isApproved ? '' : 'Update'}
      hideActions
      onSubmit={handleSubmit}
      onReset={handleReset}
      message={message}
      submitting={submitting}
    >
      <AssetMovementForm
        values={values}
        errors={errors}
        references={references}
        auditLog={auditLog}
        readOnly={isApproved}
        submitLabel={isApproved ? '' : 'Update'}
        submitting={submitting}
        onApprove={isApproved ? undefined : handleApprove}
        onChange={handleChange}
      />
    </FormPage>
  )
}

export default AssetMovementEdit
