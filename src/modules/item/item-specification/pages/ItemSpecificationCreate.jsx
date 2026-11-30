/**
 * @file Item Specification Create page.
 */
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getApiErrorMessage } from '../../../../api/errors'
import useAuth from '../../../../auth/useAuth'
import FormPage from '../../../../components/shared/FormPage'
import { showError, showSuccess } from '../../../../components/shared/actionAlerts'
import { getNextSortOrder } from '../../../../utils/sortOrder'
import { businessUnitsApi } from '../../../super-admin/business-unit/api/businessUnitApi'
import { itemSpecificationApi } from '../api/itemSpecificationApi'
import ItemSpecificationForm from '../components/ItemSpecificationForm'
import { mapItemSpecificationToApi } from '../data/itemSpecificationApiMapper'
import {
  initialItemSpecificationValues,
  validateItemSpecification,
} from '../validation/itemSpecificationValidation'

const listPath = '/item/item-specification'

function ItemSpecificationCreate() {
  const navigate = useNavigate()
  const { session } = useAuth()
  const sessionGroupId = String(session?.bgId ?? session?.businessGroupId ?? '').trim()
  const sessionBuId = String(session?.buId ?? session?.businessUnitId ?? '').trim()
  const sessionGroupName = session?.groupName || session?.businessGroupName || ''
  const sessionBuName = session?.businessUnitName || session?.buName || ''

  const [values, setValues] = useState(() => ({
    ...initialItemSpecificationValues,
    BG_ID: sessionGroupId || '1',
    BU_ID: sessionBuId || '1',
    GROUP_NAME: sessionGroupName,
    BUSINESS_UNIT: sessionBuName,
  }))

  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [autoCode, setAutoCode] = useState('')
  const [autoSortOrder, setAutoSortOrder] = useState('1')

  // Ensure BG_ID and BU_ID are populated whenever session updates
  useEffect(() => {
    if (sessionGroupId || sessionBuId) {
      setValues((prev) => ({
        ...prev,
        BG_ID: prev.BG_ID || sessionGroupId || '1',
        BU_ID: prev.BU_ID || sessionBuId || '1',
        GROUP_NAME: prev.GROUP_NAME || sessionGroupName,
        BUSINESS_UNIT: prev.BUSINESS_UNIT || sessionBuName,
      }))
    }
  }, [sessionGroupId, sessionBuId, sessionGroupName, sessionBuName])

  // Fetch the next available specification code and automatic sort order (+1 from previous)
  useEffect(() => {
    let active = true
    const effectiveBuId = sessionBuId || values.BU_ID || '1'

    Promise.all([
      itemSpecificationApi.getNextCode(effectiveBuId).catch(() => null),
      itemSpecificationApi.list({ buId: effectiveBuId }).catch(() => []),
    ]).then(([nextCodeRes, records]) => {
      if (!active) return

      let computedSortOrder = '1'
      if (nextCodeRes?.nextSortOrder != null) {
        computedSortOrder = String(nextCodeRes.nextSortOrder)
      } else if (Array.isArray(records) && records.length > 0) {
        computedSortOrder = getNextSortOrder(records)
      }

      setAutoSortOrder(computedSortOrder)

      const generatedCode = nextCodeRes?.specCode || ''
      if (generatedCode) {
        setAutoCode(generatedCode)
      }

      setValues((prev) => ({
        ...prev,
        SORT_ORDER: prev.SORT_ORDER || computedSortOrder,
        SPEC_CODE: prev.SPEC_CODE || generatedCode,
        SPAC_CODE: prev.SPAC_CODE || generatedCode,
      }))
    })

    return () => {
      active = false
    }
  }, [sessionBuId, values.BU_ID])

  const handleChange = (field, value) => {
    setValues((prev) => ({ ...prev, [field]: value }))
    if (errors[field]) {
      setErrors((prev) => {
        const copy = { ...prev }
        delete copy[field]
        return copy
      })
    }
  }

  const handleValidate = () => {
    const validation = validateItemSpecification(values, { isEdit: false })
    if (!validation.isValid) {
      setErrors(validation.errors)
      return false
    }
    setErrors({})
    return true
  }

  const handleSubmit = async (e) => {
    e?.preventDefault?.()
    if (!handleValidate()) return

    const effectiveBgId = values.BG_ID || sessionGroupId || '1'
    const effectiveBuId = values.BU_ID || sessionBuId || '1'

    setSubmitting(true)
    try {
      const payload = mapItemSpecificationToApi({
        ...values,
        BG_ID: effectiveBgId,
        BU_ID: effectiveBuId,
      })
      await itemSpecificationApi.create(payload)
      showSuccess('Item specification created successfully.')
      navigate(listPath)
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Unable to create item specification.')
      showError(msg)
    } finally {
      setSubmitting(false)
    }
  }

  const handleReset = () => {
    setValues({
      ...initialItemSpecificationValues,
      BG_ID: sessionGroupId || '1',
      BU_ID: sessionBuId || '1',
      GROUP_NAME: sessionGroupName,
      BUSINESS_UNIT: sessionBuName,
      SPEC_CODE: autoCode,
      SPAC_CODE: autoCode,
      SORT_ORDER: autoSortOrder,
    })
    setErrors({})
  }

  return (
    <FormPage
      title={'Create Item Specification'}
      subtitle={'Define a new item specification with code and sort order'}
      backTo={listPath}
      backLabel={'Back to List'}
      hideActions={true}
    >
      <ItemSpecificationForm
        values={values}
        errors={errors}
        submitting={submitting}
        readOnly={false}
        isEdit={false}
        onChange={handleChange}
        onSubmit={handleSubmit}
        onReset={handleReset}
        onCancel={() => navigate(listPath)}
      />
    </FormPage>
  )
}

export default ItemSpecificationCreate
