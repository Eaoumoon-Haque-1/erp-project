/**
 * @file Material Received Create page.
 */
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getApiErrorMessage } from '../../../../api/errors'
import useAuth from '../../../../auth/useAuth'
import FormPage from '../../../../components/shared/FormPage'
import { showError, showSuccess } from '../../../../components/shared/actionAlerts'
import { materialRcvApi } from '../api/materialRcvApi'
import MaterialRcvForm from '../components/MaterialRcvForm'
import { mapMaterialRcvToApi } from '../data/materialRcvApiMapper'
import { loadMaterialRcvOptions } from '../data/materialRcvOptions'
import {
  initialMaterialRcvValues,
  validateMaterialRcv,
} from '../validation/materialRcvValidation'

const listPath = '/procure-to-pay/material-received'

function MaterialRcvCreate() {
  const navigate = useNavigate()
  const { session } = useAuth()
  const sessionGroupId = String(session?.bgId ?? session?.businessGroupId ?? '').trim()
  const sessionBuId = String(session?.buId ?? session?.businessUnitId ?? '').trim()
  const sessionEmpId = String(
    session?.userEmpId ?? session?.empId ?? session?.employeeId ?? '',
  ).trim()
  const sessionEmpName = String(session?.employeeName ?? '').trim()

  const [values, setValues] = useState(() => ({
    ...initialMaterialRcvValues,
    BG_ID: sessionGroupId || '1',
    BU_ID: sessionBuId || '1',
    MR_BY: sessionEmpId,
    MR_BY_NAME: sessionEmpName,
  }))
  const [autoMrNo, setAutoMrNo] = useState('')
  const [defaultMrBy, setDefaultMrBy] = useState({ id: sessionEmpId, name: sessionEmpName })
  const [employeeOptions, setEmployeeOptions] = useState([])
  const [storeOptions, setStoreOptions] = useState([])
  const [purchaseOrderOptions, setPurchaseOrderOptions] = useState([])
  const [supplierOptions, setSupplierOptions] = useState([])
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    let active = true
    const effectiveBuId = sessionBuId || '1'
    const effectiveBgId = sessionGroupId || '1'

    Promise.all([
      loadMaterialRcvOptions(effectiveBuId, effectiveBgId),
      materialRcvApi.getNextCode(effectiveBuId).catch(() => null),
    ]).then(([opts, nextCodeRes]) => {
      if (!active) return
      const loadedEmps = opts.employeeOptions || []
      setEmployeeOptions(loadedEmps)
      setStoreOptions(opts.storeOptions || [])
      setPurchaseOrderOptions(opts.purchaseOrderOptions || [])
      setSupplierOptions(opts.supplierOptions || [])

      const matchedEmp =
        (sessionEmpId && loadedEmps.find((o) => String(o.value) === sessionEmpId)) ||
        (sessionEmpName &&
          loadedEmps.find((o) =>
            String(o.label || '').toLowerCase().includes(sessionEmpName.toLowerCase()),
          )) ||
        null
      const resolvedEmpId = matchedEmp ? String(matchedEmp.value) : sessionEmpId
      const resolvedEmpName = matchedEmp ? matchedEmp.label : sessionEmpName
      setDefaultMrBy({ id: resolvedEmpId, name: resolvedEmpName })

      const nextNo = nextCodeRes?.mrNo || ''
      if (nextNo) setAutoMrNo(nextNo)

      setValues((prev) => ({
        ...prev,
        BG_ID: prev.BG_ID || effectiveBgId,
        BU_ID: prev.BU_ID || effectiveBuId,
        MR_NO: prev.MR_NO || nextNo,
        MR_BY: prev.MR_BY || resolvedEmpId,
        MR_BY_NAME: prev.MR_BY_NAME || resolvedEmpName,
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
    const validation = validateMaterialRcv(values)
    if (!validation.isValid) {
      setErrors(validation.errors)
      return
    }
    setErrors({})

    const effectiveBgId = values.BG_ID || sessionGroupId || '1'
    const effectiveBuId = values.BU_ID || sessionBuId || '1'

    setSubmitting(true)
    try {
      const payload = mapMaterialRcvToApi({
        ...values,
        BG_ID: effectiveBgId,
        BU_ID: effectiveBuId,
      })
      await materialRcvApi.create(payload)
      showSuccess('Material Received created successfully.')
      navigate(listPath)
    } catch (err) {
      showError(getApiErrorMessage(err, 'Unable to create material received record.'))
    } finally {
      setSubmitting(false)
    }
  }

  const handleReset = () => {
    setValues({
      ...initialMaterialRcvValues,
      BG_ID: sessionGroupId || '1',
      BU_ID: sessionBuId || '1',
      MR_NO: autoMrNo,
      MR_BY: defaultMrBy.id,
      MR_BY_NAME: defaultMrBy.name,
    })
    setErrors({})
  }

  return (
    <FormPage
      title={'Create Material Received'}
      backTo={listPath}
      backLabel={'Back to List'}
      hideActions={true}
    >
      <MaterialRcvForm
        values={values}
        errors={errors}
        employeeOptions={employeeOptions}
        storeOptions={storeOptions}
        purchaseOrderOptions={purchaseOrderOptions}
        supplierOptions={supplierOptions}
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

export default MaterialRcvCreate
