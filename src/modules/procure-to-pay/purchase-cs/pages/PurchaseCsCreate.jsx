/**
 * @file Purchase CS Create page.
 */
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getApiErrorMessage } from '../../../../api/errors'
import useAuth from '../../../../auth/useAuth'
import FormPage from '../../../../components/shared/FormPage'
import { showError, showSuccess } from '../../../../components/shared/actionAlerts'
import { purchaseCsApi } from '../api/purchaseCsApi'
import PurchaseCsForm from '../components/PurchaseCsForm'
import { mapPurchaseCsToApi } from '../data/purchaseCsApiMapper'
import { loadPurchaseCsOptions } from '../data/purchaseCsOptions'
import {
  initialPurchaseCsValues,
  validatePurchaseCs,
} from '../validation/purchaseCsValidation'

const listPath = '/procure-to-pay/purchase-cs'

function PurchaseCsCreate() {
  const navigate = useNavigate()
  const { session } = useAuth()
  const sessionGroupId = String(session?.bgId ?? session?.businessGroupId ?? '').trim()
  const sessionBuId = String(session?.buId ?? session?.businessUnitId ?? '').trim()

  const [values, setValues] = useState(() => ({
    ...initialPurchaseCsValues,
    BG_ID: sessionGroupId || '1',
    BU_ID: sessionBuId || '1',
  }))
  const [autoCsNo, setAutoCsNo] = useState('')
  const [storeOptions, setStoreOptions] = useState([])
  const [purchaseReqOptions, setPurchaseReqOptions] = useState([])
  const [supplierOptions, setSupplierOptions] = useState([])
  const [itemOptions, setItemOptions] = useState([])
  const [uomOptions, setUomOptions] = useState([])
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    let active = true
    const effectiveBuId = sessionBuId || '1'
    const effectiveBgId = sessionGroupId || '1'

    Promise.all([
      loadPurchaseCsOptions(effectiveBuId, effectiveBgId),
      purchaseCsApi.getNextCode(effectiveBuId).catch(() => null),
    ]).then(([opts, nextCodeRes]) => {
      if (!active) return
      setStoreOptions(opts.storeOptions || [])
      setPurchaseReqOptions(opts.purchaseReqOptions || [])
      setSupplierOptions(opts.supplierOptions || [])
      setItemOptions(opts.itemOptions || [])
      setUomOptions(opts.uomOptions || [])
      const nextNo = nextCodeRes?.csNo || ''
      if (nextNo) {
        setAutoCsNo(nextNo)
        setValues((prev) => ({
          ...prev,
          BG_ID: prev.BG_ID || effectiveBgId,
          BU_ID: prev.BU_ID || effectiveBuId,
          CS_NO: prev.CS_NO || nextNo,
        }))
      }
    })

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
    const validation = validatePurchaseCs(values)
    if (!validation.isValid) {
      setErrors(validation.errors)
      return
    }
    setErrors({})

    const effectiveBgId = values.BG_ID || sessionGroupId || '1'
    const effectiveBuId = values.BU_ID || sessionBuId || '1'

    setSubmitting(true)
    try {
      const payload = mapPurchaseCsToApi({
        ...values,
        BG_ID: effectiveBgId,
        BU_ID: effectiveBuId,
      })
      await purchaseCsApi.create(payload)
      showSuccess('CS created successfully.')
      navigate(listPath)
    } catch (err) {
      showError(getApiErrorMessage(err, 'Unable to create CS.'))
    } finally {
      setSubmitting(false)
    }
  }

  const handleAddItemAsync = async (newItem) => {
    const validation = validatePurchaseCs(values)
    if (!validation.isValid) {
      setErrors(validation.errors)
      showError('Please fill the required CS fields first.')
      return false
    }
    setErrors({})

    const effectiveBgId = values.BG_ID || sessionGroupId || '1'
    const effectiveBuId = values.BU_ID || sessionBuId || '1'

    try {
      const payload = mapPurchaseCsToApi({
        ...values,
        BG_ID: effectiveBgId,
        BU_ID: effectiveBuId,
        ITEMS: [...(values.ITEMS || []), newItem],
      })
      const created = await purchaseCsApi.create(payload)
      showSuccess('Item added to CS successfully.')
      if (created?.id) {
        navigate(`${listPath}/${created.id}/edit`, { replace: true })
      } else {
        navigate(listPath)
      }
      return true
    } catch (err) {
      showError(getApiErrorMessage(err, 'Unable to save item to CS.'))
      return false
    }
  }

  const handleReset = () => {
    setValues({
      ...initialPurchaseCsValues,
      BG_ID: sessionGroupId || '1',
      BU_ID: sessionBuId || '1',
      CS_NO: autoCsNo,
    })
    setErrors({})
  }

  return (
    <FormPage
      title={'Create CS'}
      backTo={listPath}
      backLabel={'Back to List'}
      hideActions={true}
    >
      <PurchaseCsForm
        values={values}
        errors={errors}
        storeOptions={storeOptions}
        purchaseReqOptions={purchaseReqOptions}
        supplierOptions={supplierOptions}
        itemOptions={itemOptions}
        uomOptions={uomOptions}
        submitting={submitting}
        readOnly={false}
        isEdit={false}
        onChange={handleChange}
        onSubmit={handleSubmit}
        onReset={handleReset}
        onCancel={() => navigate(listPath)}
        onAddItemAsync={handleAddItemAsync}
      />
    </FormPage>
  )
}

export default PurchaseCsCreate
