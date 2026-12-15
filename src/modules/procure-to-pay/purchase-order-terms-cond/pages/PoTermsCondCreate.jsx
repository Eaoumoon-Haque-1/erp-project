/**
 * @file Purchase Order Terms & Conditions Create page.
 */
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getApiErrorMessage } from '../../../../api/errors'
import useAuth from '../../../../auth/useAuth'
import FormPage from '../../../../components/shared/FormPage'
import { showError, showSuccess } from '../../../../components/shared/actionAlerts'
import { poTermsCondApi } from '../api/poTermsCondApi'
import PoTermsCondForm from '../components/PoTermsCondForm'
import { mapPoTermsCondToApi } from '../data/poTermsCondApiMapper'
import {
  initialPoTermsCondValues,
  validatePoTermsCond,
} from '../validation/poTermsCondValidation'

const listPath = '/procure-to-pay/purchase-order-terms-cond'

function PoTermsCondCreate() {
  const navigate = useNavigate()
  const { session } = useAuth()
  const sessionGroupId = String(session?.bgId ?? session?.businessGroupId ?? '').trim()
  const sessionBuId = String(session?.buId ?? session?.businessUnitId ?? '').trim()

  const [values, setValues] = useState(() => ({
    ...initialPoTermsCondValues,
    BG_ID: sessionGroupId || '1',
    BU_ID: sessionBuId || '1',
  }))
  const [autoSortOrder, setAutoSortOrder] = useState('1')
  const [autoCode, setAutoCode] = useState('POTC0001')
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    let active = true
    const effectiveBuId = sessionBuId || '1'
    poTermsCondApi
      .getNextCode(effectiveBuId)
      .then((res) => {
        if (!active) return
        const nextOrder = res?.nextSortOrder != null ? String(res.nextSortOrder) : '1'
        const nextCode = res?.nextCode ? String(res.nextCode) : 'POTC0001'
        setAutoSortOrder(nextOrder)
        setAutoCode(nextCode)
        setValues((prev) => ({
          ...prev,
          BG_ID: prev.BG_ID || sessionGroupId || '1',
          BU_ID: prev.BU_ID || effectiveBuId,
          SORT_ORDER: prev.SORT_ORDER || nextOrder,
          TERM_CONDITION_CODE: prev.TERM_CONDITION_CODE || nextCode,
        }))
      })
      .catch(() => {})

    return () => {
      active = false
    }
  }, [sessionBuId, sessionGroupId])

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

  const handleSubmit = async (e) => {
    e?.preventDefault?.()
    const validation = validatePoTermsCond(values)
    if (!validation.isValid) {
      setErrors(validation.errors)
      return
    }
    setErrors({})

    const effectiveBgId = values.BG_ID || sessionGroupId || '1'
    const effectiveBuId = values.BU_ID || sessionBuId || '1'

    setSubmitting(true)
    try {
      const payload = mapPoTermsCondToApi({
        ...values,
        BG_ID: effectiveBgId,
        BU_ID: effectiveBuId,
      })
      await poTermsCondApi.create(payload)
      showSuccess('PO Terms & Condition created successfully.')
      navigate(listPath)
    } catch (err) {
      showError(getApiErrorMessage(err, 'Unable to create PO Terms & Condition.'))
    } finally {
      setSubmitting(false)
    }
  }

  const handleReset = () => {
    setValues({
      ...initialPoTermsCondValues,
      BG_ID: sessionGroupId || '1',
      BU_ID: sessionBuId || '1',
      SORT_ORDER: autoSortOrder,
      TERM_CONDITION_CODE: autoCode,
    })
    setErrors({})
  }

  return (
    <FormPage
      title={'Create PO Terms & Condition'}
      backTo={listPath}
      backLabel={'Back to List'}
      actions={[{ label: 'Bulk Entry', to: `${listPath}/bulk-create`, variant: 'primary' }]}
      hideActions={true}
    >
      <PoTermsCondForm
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

export default PoTermsCondCreate
