/**
 * @file Purchase Requisition Create page.
 */
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getApiErrorMessage } from '../../../../api/errors'
import useAuth from '../../../../auth/useAuth'
import FormPage from '../../../../components/shared/FormPage'
import { showError, showSuccess } from '../../../../components/shared/actionAlerts'
import { purchaseReqApi } from '../api/purchaseReqApi'
import PurchaseReqForm from '../components/PurchaseReqForm'
import { mapPurchaseReqToApi } from '../data/purchaseReqApiMapper'
import { loadPurchaseReqOptions } from '../data/purchaseReqOptions'
import {
  initialPurchaseReqValues,
  validatePurchaseReq,
} from '../validation/purchaseReqValidation'

const listPath = '/procure-to-pay/purchase-requisition'

function PurchaseReqCreate() {
  const navigate = useNavigate()
  const { session } = useAuth()
  const sessionGroupId = String(session?.bgId ?? session?.businessGroupId ?? '').trim()
  const sessionBuId = String(session?.buId ?? session?.businessUnitId ?? '').trim()
  const sessionEmpId = String(
    session?.userEmpId ?? session?.empId ?? session?.employeeId ?? '',
  ).trim()
  const sessionEmpName = String(session?.employeeName ?? '').trim()

  const [values, setValues] = useState(() => ({
    ...initialPurchaseReqValues,
    BG_ID: sessionGroupId || '1',
    BU_ID: sessionBuId || '1',
    PR_BY: sessionEmpId,
    PR_BY_NAME: sessionEmpName,
  }))
  const [autoPrNo, setAutoPrNo] = useState('')
  const [defaultPrBy, setDefaultPrBy] = useState({ id: sessionEmpId, name: sessionEmpName })
  const [employeeOptions, setEmployeeOptions] = useState([])
  const [storeOptions, setStoreOptions] = useState([])
  const [itemOptions, setItemOptions] = useState([])
  const [uomOptions, setUomOptions] = useState([])
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    let active = true
    const effectiveBuId = sessionBuId || '1'
    const effectiveBgId = sessionGroupId || '1'

    Promise.all([
      loadPurchaseReqOptions(effectiveBuId, effectiveBgId),
      purchaseReqApi.getNextCode(effectiveBuId).catch(() => null),
    ]).then(([opts, nextCodeRes]) => {
      if (!active) return
      const loadedEmps = opts.employeeOptions || []
      setEmployeeOptions(loadedEmps)
      setStoreOptions(opts.storeOptions || [])
      setItemOptions(opts.itemOptions || [])
      setUomOptions(opts.uomOptions || [])

      const matchedEmp =
        (sessionEmpId && loadedEmps.find((o) => String(o.value) === sessionEmpId)) ||
        (sessionEmpName &&
          loadedEmps.find((o) =>
            String(o.label || '').toLowerCase().includes(sessionEmpName.toLowerCase()),
          )) ||
        null
      const resolvedEmpId = matchedEmp ? String(matchedEmp.value) : sessionEmpId
      const resolvedEmpName = matchedEmp ? matchedEmp.label : sessionEmpName
      setDefaultPrBy({ id: resolvedEmpId, name: resolvedEmpName })

      const nextNo = nextCodeRes?.prNo || ''
      if (nextNo) {
        setAutoPrNo(nextNo)
      }
      setValues((prev) => ({
        ...prev,
        BG_ID: prev.BG_ID || effectiveBgId,
        BU_ID: prev.BU_ID || effectiveBuId,
        PR_NO: prev.PR_NO || nextNo,
        PR_BY: prev.PR_BY || resolvedEmpId,
        PR_BY_NAME: prev.PR_BY_NAME || resolvedEmpName,
      }))
    })

    return () => {
      active = false
    }
  }, [sessionBuId, sessionGroupId, sessionEmpId, sessionEmpName])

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
    const validation = validatePurchaseReq(values)
    if (!validation.isValid) {
      setErrors(validation.errors)
      return
    }
    setErrors({})

    const effectiveBgId = values.BG_ID || sessionGroupId || '1'
    const effectiveBuId = values.BU_ID || sessionBuId || '1'

    setSubmitting(true)
    try {
      const payload = mapPurchaseReqToApi({
        ...values,
        BG_ID: effectiveBgId,
        BU_ID: effectiveBuId,
      })
      await purchaseReqApi.create(payload)
      showSuccess('Purchase Requisition created successfully.')
      navigate(listPath)
    } catch (err) {
      showError(getApiErrorMessage(err, 'Unable to create purchase requisition.'))
    } finally {
      setSubmitting(false)
    }
  }

  const handleAddItemAsync = async (newItem) => {
    const validation = validatePurchaseReq(values)
    if (!validation.isValid) {
      setErrors(validation.errors)
      showError('Please fill the required Purchase Requisition fields first.')
      return false
    }
    setErrors({})

    const effectiveBgId = values.BG_ID || sessionGroupId || '1'
    const effectiveBuId = values.BU_ID || sessionBuId || '1'

    try {
      const payload = mapPurchaseReqToApi({
        ...values,
        BG_ID: effectiveBgId,
        BU_ID: effectiveBuId,
        ITEMS: [...(values.ITEMS || []), newItem],
      })
      const created = await purchaseReqApi.create(payload)
      showSuccess('Item added to Purchase Requisition successfully.')
      if (created?.id) {
        navigate(`${listPath}/${created.id}/edit`, { replace: true })
      } else {
        navigate(listPath)
      }
      return true
    } catch (err) {
      showError(getApiErrorMessage(err, 'Unable to save item to Purchase Requisition.'))
      return false
    }
  }

  const handleReset = () => {
    setValues({
      ...initialPurchaseReqValues,
      BG_ID: sessionGroupId || '1',
      BU_ID: sessionBuId || '1',
      PR_NO: autoPrNo,
      PR_BY: defaultPrBy.id,
      PR_BY_NAME: defaultPrBy.name,
    })
    setErrors({})
  }

  return (
    <FormPage
      title={'Create Purchase Requisition'}
      backTo={listPath}
      backLabel={'Back to List'}
      hideActions={true}
    >
      <PurchaseReqForm
        values={values}
        errors={errors}
        employeeOptions={employeeOptions}
        storeOptions={storeOptions}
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

export default PurchaseReqCreate
