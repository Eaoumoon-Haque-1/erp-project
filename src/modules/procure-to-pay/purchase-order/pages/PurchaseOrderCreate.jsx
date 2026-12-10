/**
 * @file Purchase Order Create page.
 */
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getApiErrorMessage } from '../../../../api/errors'
import useAuth from '../../../../auth/useAuth'
import FormPage from '../../../../components/shared/FormPage'
import { showError, showSuccess } from '../../../../components/shared/actionAlerts'
import { purchaseOrderApi } from '../api/purchaseOrderApi'
import PurchaseOrderForm from '../components/PurchaseOrderForm'
import { mapPurchaseOrderToApi } from '../data/purchaseOrderApiMapper'
import { loadPurchaseOrderOptions } from '../data/purchaseOrderOptions'
import {
  initialPurchaseOrderValues,
  validatePurchaseOrder,
} from '../validation/purchaseOrderValidation'

const listPath = '/procure-to-pay/purchase-order'

function PurchaseOrderCreate() {
  const navigate = useNavigate()
  const { session } = useAuth()
  const sessionGroupId = String(session?.bgId ?? session?.businessGroupId ?? '').trim()
  const sessionBuId = String(session?.buId ?? session?.businessUnitId ?? '').trim()

  const [values, setValues] = useState(() => ({
    ...initialPurchaseOrderValues,
    BG_ID: sessionGroupId || '1',
    BU_ID: sessionBuId || '1',
  }))
  const [autoPoNo, setAutoPoNo] = useState('')
  const [storeOptions, setStoreOptions] = useState([])
  const [purchaseReqOptions, setPurchaseReqOptions] = useState([])
  const [supplierOptions, setSupplierOptions] = useState([])
  const [itemOptions, setItemOptions] = useState([])
  const [uomOptions, setUomOptions] = useState([])
  const [termsCondOptions, setTermsCondOptions] = useState([])
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    let active = true
    const effectiveBuId = sessionBuId || '1'
    const effectiveBgId = sessionGroupId || '1'

    Promise.all([
      loadPurchaseOrderOptions(effectiveBuId, effectiveBgId),
      purchaseOrderApi.getNextCode(effectiveBuId).catch(() => null),
    ]).then(([opts, nextCodeRes]) => {
      if (!active) return
      setStoreOptions(opts.storeOptions || [])
      setPurchaseReqOptions(opts.purchaseReqOptions || [])
      setSupplierOptions(opts.supplierOptions || [])
      setItemOptions(opts.itemOptions || [])
      setUomOptions(opts.uomOptions || [])
      setTermsCondOptions(opts.termsCondOptions || [])
      const nextNo = nextCodeRes?.poNo || ''
      if (nextNo) {
        setAutoPoNo(nextNo)
        setValues((prev) => ({
          ...prev,
          BG_ID: prev.BG_ID || effectiveBgId,
          BU_ID: prev.BU_ID || effectiveBuId,
          PO_NO: prev.PO_NO || nextNo,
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
    const validation = validatePurchaseOrder(values)
    if (!validation.isValid) {
      setErrors(validation.errors)
      return
    }
    setErrors({})

    const effectiveBgId = values.BG_ID || sessionGroupId || '1'
    const effectiveBuId = values.BU_ID || sessionBuId || '1'

    setSubmitting(true)
    try {
      const payload = mapPurchaseOrderToApi({
        ...values,
        BG_ID: effectiveBgId,
        BU_ID: effectiveBuId,
      })
      await purchaseOrderApi.create(payload)
      showSuccess('Purchase Order created successfully.')
      navigate(listPath)
    } catch (err) {
      showError(getApiErrorMessage(err, 'Unable to create purchase order.'))
    } finally {
      setSubmitting(false)
    }
  }

  const handleAddItemAsync = async (newItem) => {
    const validation = validatePurchaseOrder(values, { skipAmounts: true })
    if (!validation.isValid) {
      setErrors(validation.errors)
      showError('Please fill the required Purchase Order fields first.')
      return false
    }
    setErrors({})

    const effectiveBgId = values.BG_ID || sessionGroupId || '1'
    const effectiveBuId = values.BU_ID || sessionBuId || '1'

    try {
      const payload = mapPurchaseOrderToApi({
        ...values,
        BG_ID: effectiveBgId,
        BU_ID: effectiveBuId,
        ITEMS: [...(values.ITEMS || []), newItem],
      })
      const created = await purchaseOrderApi.create(payload)
      showSuccess('Item added to Purchase Order successfully.')
      if (created?.id) {
        navigate(`${listPath}/${created.id}/edit`, { replace: true })
      } else {
        navigate(listPath)
      }
      return true
    } catch (err) {
      showError(getApiErrorMessage(err, 'Unable to save item to Purchase Order.'))
      return false
    }
  }

  const handleAddTermsAsync = async (newTerms) => {
    const validation = validatePurchaseOrder(values, { skipAmounts: true })
    if (!validation.isValid) {
      setErrors(validation.errors)
      showError('Please fill the required Purchase Order fields first.')
      return false
    }
    setErrors({})

    const effectiveBgId = values.BG_ID || sessionGroupId || '1'
    const effectiveBuId = values.BU_ID || sessionBuId || '1'

    try {
      const payload = mapPurchaseOrderToApi({
        ...values,
        BG_ID: effectiveBgId,
        BU_ID: effectiveBuId,
        TERMS_CONDITIONS: [...(values.TERMS_CONDITIONS || []), ...newTerms],
      })
      const created = await purchaseOrderApi.create(payload)
      showSuccess('Terms & Conditions added to Purchase Order successfully.')
      if (created?.id) {
        navigate(`${listPath}/${created.id}/edit`, { replace: true })
      } else {
        navigate(listPath)
      }
      return true
    } catch (err) {
      showError(getApiErrorMessage(err, 'Unable to save Terms & Conditions to Purchase Order.'))
      return false
    }
  }

  const handleReset = () => {
    setValues({
      ...initialPurchaseOrderValues,
      BG_ID: sessionGroupId || '1',
      BU_ID: sessionBuId || '1',
      PO_NO: autoPoNo,
    })
    setErrors({})
  }

  return (
    <FormPage
      title={'Create Purchase Order'}
      backTo={listPath}
      backLabel={'Back to List'}
      hideActions={true}
    >
      <PurchaseOrderForm
        values={values}
        errors={errors}
        storeOptions={storeOptions}
        purchaseReqOptions={purchaseReqOptions}
        supplierOptions={supplierOptions}
        itemOptions={itemOptions}
        uomOptions={uomOptions}
        termsCondOptions={termsCondOptions}
        submitting={submitting}
        readOnly={false}
        isEdit={false}
        onChange={handleChange}
        onSubmit={handleSubmit}
        onReset={handleReset}
        onCancel={() => navigate(listPath)}
        onAddItemAsync={handleAddItemAsync}
        onAddTermsAsync={handleAddTermsAsync}
      />
    </FormPage>
  )
}

export default PurchaseOrderCreate
