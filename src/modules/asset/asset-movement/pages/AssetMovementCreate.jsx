/** @file API-backed Asset Movement create page. */
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { applyApiFormErrors, getApiErrorMessage } from '../../../../api/errors'
import useAuth from '../../../../auth/useAuth'
import FormPage from '../../../../components/shared/FormPage'
import { assetMovementApi } from '../api/assetMovementApi'
import AssetMovementForm from '../components/AssetMovementForm'
import { mapAssetMovementToApi } from '../data/assetMovementApiMapper'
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

function AssetMovementCreate() {
  const navigate = useNavigate()
  const { session } = useAuth()
  const sessionGroupId = String(session?.bgId ?? session?.businessGroupId ?? '').trim()
  const sessionBusinessUnitId = String(session?.buId ?? session?.businessUnitId ?? '').trim()

  const [values, setValues] = useState(() => ({
    ...initialAssetMovementValues,
    BG_ID: sessionGroupId,
    BU_ID: sessionBusinessUnitId,
  }))
  const [errors, setErrors] = useState({})
  const [references, setReferences] = useState({})
  const [message, setMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    let active = true
    loadAssetMovementReferences(sessionBusinessUnitId, sessionGroupId)
      .then((loadedRefs) => {
        if (active) setReferences(loadedRefs)
      })
      .catch((error) => {
        if (active) {
          setMessage(getApiErrorMessage(error, 'Unable to load Asset Movement references.'))
        }
      })
    return () => {
      active = false
    }
  }, [sessionBusinessUnitId, sessionGroupId])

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

  const handleSubmit = async (event) => {
    event.preventDefault()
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
      await assetMovementApi.create(
        mapAssetMovementToApi(result.values, {
          bgId: sessionGroupId,
          buId: sessionBusinessUnitId,
        }),
      )
      navigate(listPath)
    } catch (error) {
      setMessage(
        applyApiFormErrors(error, setErrors, 'Unable to create Asset Movement.', fieldMap),
      )
    } finally {
      setSubmitting(false)
    }
  }

  const handleReset = () => {
    setValues({
      ...initialAssetMovementValues,
      BG_ID: sessionGroupId,
      BU_ID: sessionBusinessUnitId,
    })
    setErrors({})
    setMessage('')
  }

  return (
    <FormPage
      title={'Asset Movement Create'}
      listTo={listPath}
      backTo={listPath}
      backLabel={'Back to List'}
      tableName={ASSET_MOVEMENT_TABLE}
      submitLabel={'Save'}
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
        submitLabel={'Save'}
        submitting={submitting}
        onChange={handleChange}
      />
    </FormPage>
  )
}

export default AssetMovementCreate
