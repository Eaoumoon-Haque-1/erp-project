/**
 * @file Material Received Edit page.
 */
import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { getApiErrorMessage } from '../../../../api/errors'
import useAuth from '../../../../auth/useAuth'
import FormPage from '../../../../components/shared/FormPage'
import { confirmAction, showError, showSuccess } from '../../../../components/shared/actionAlerts'
import { employeesApi } from '../../../hris/employee-information/api/employeeApi'
import { usersApi } from '../../../super-admin/user/api/userApi'
import { materialRcvApi } from '../api/materialRcvApi'
import MaterialRcvForm from '../components/MaterialRcvForm'
import {
  mapMaterialRcvFromApi,
  mapMaterialRcvItemToApi,
  mapMaterialRcvToApi,
} from '../data/materialRcvApiMapper'
import { loadMaterialRcvOptions } from '../data/materialRcvOptions'
import {
  initialMaterialRcvValues,
  validateMaterialRcv,
} from '../validation/materialRcvValidation'

const listPath = '/procure-to-pay/material-received'

function MaterialRcvEdit() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { session } = useAuth()
  const sessionGroupId = String(session?.bgId ?? session?.businessGroupId ?? '').trim()
  const sessionBuId = String(session?.buId ?? session?.businessUnitId ?? '').trim()

  const [values, setValues] = useState(initialMaterialRcvValues)
  const [auditLog, setAuditLog] = useState(null)
  const [originalRecord, setOriginalRecord] = useState(null)
  const [employeeOptions, setEmployeeOptions] = useState([])
  const [storeOptions, setStoreOptions] = useState([])
  const [purchaseOrderOptions, setPurchaseOrderOptions] = useState([])
  const [supplierOptions, setSupplierOptions] = useState([])
  const [loading, setLoading] = useState(true)
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const mapsRef = useRef({ userMap: new Map(), empMap: new Map() })

  useEffect(() => {
    let active = true
    const effectiveBuId = sessionBuId || '1'
    const effectiveBgId = sessionGroupId || '1'

    Promise.all([
      materialRcvApi.get(id),
      loadMaterialRcvOptions(effectiveBuId, effectiveBgId),
      usersApi.list().catch(() => []),
      employeesApi.list().catch(() => []),
    ])
      .then(([record, opts, users, employees]) => {
        if (!active) return
        const userList = Array.isArray(users) ? users : users?.content || users?.data || []
        const userMap = new Map(
          userList.map((u) => [String(u.id ?? u.ID ?? ''), u.userName ?? u.user_name ?? String(u.id ?? '')]),
        )
        const empList = Array.isArray(employees) ? employees : employees?.content || employees?.data || []
        const empMap = new Map(
          empList.map((e) => {
            const eId = String(e.id ?? e.ID ?? '')
            const code = String(e.employeeCode ?? e.employee_code ?? '').trim()
            const name = String(e.employeeName ?? e.employee_name ?? '').trim()
            return [eId, code && name ? `${code}: ${name}` : name || code || eId]
          }),
        )

        mapsRef.current = { userMap, empMap }
        setEmployeeOptions(opts.employeeOptions || [])
        setStoreOptions(opts.storeOptions || [])
        setPurchaseOrderOptions(opts.purchaseOrderOptions || [])
        setSupplierOptions(opts.supplierOptions || [])
        setOriginalRecord(record)

        const mapped = mapMaterialRcvFromApi(record, userMap, empMap)
        setValues({
          ...mapped,
          BG_ID: mapped.BG_ID || sessionGroupId || '1',
          BU_ID: mapped.BU_ID || sessionBuId || '1',
        })
        setAuditLog(mapped.AUDIT_LOG)
        setLoading(false)
      })
      .catch((err) => {
        if (active) {
          showError(getApiErrorMessage(err, 'Unable to load material received record.'))
          setLoading(false)
        }
      })

    return () => {
      active = false
    }
  }, [id, sessionGroupId, sessionBuId])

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

    const effectiveBgId = values.BG_ID || originalRecord?.bgId || sessionGroupId || '1'
    const effectiveBuId = values.BU_ID || originalRecord?.buId || sessionBuId || '1'

    setSubmitting(true)
    try {
      const payload = mapMaterialRcvToApi(
        {
          ...values,
          BG_ID: effectiveBgId,
          BU_ID: effectiveBuId,
        },
        originalRecord,
      )
      await materialRcvApi.update(id, payload)
      showSuccess('Material Received updated successfully.')
      navigate(listPath)
    } catch (err) {
      showError(getApiErrorMessage(err, 'Unable to update material received record.'))
    } finally {
      setSubmitting(false)
    }
  }

  const handleUpdateItemAsync = async (updatedItem) => {
    if (!updatedItem?.ID) return false
    try {
      const updated = await materialRcvApi.updateItem(
        id,
        updatedItem.ID,
        mapMaterialRcvItemToApi(updatedItem),
      )
      setOriginalRecord(updated)
      const mapped = mapMaterialRcvFromApi(
        updated,
        mapsRef.current.userMap,
        mapsRef.current.empMap,
      )
      setValues((prev) => ({
        ...prev,
        ITEMS: mapped.ITEMS,
      }))
      setAuditLog(mapped.AUDIT_LOG)
      const effectiveBuId = sessionBuId || '1'
      const effectiveBgId = sessionGroupId || '1'
      loadMaterialRcvOptions(effectiveBuId, effectiveBgId)
        .then((opts) => setPurchaseOrderOptions(opts.purchaseOrderOptions || []))
        .catch(() => {})
      showSuccess('Material Received item updated successfully.')
      return true
    } catch (err) {
      showError(getApiErrorMessage(err, 'Unable to update Material Received item.'))
      return false
    }
  }

  const handleDeleteItemAsync = async (targetItem) => {
    const confirmed = await confirmAction({
      title: 'Remove Item?',
      text: 'Do you want to remove this item from Material Received Details?',
    })
    if (!confirmed) return false
    if (!targetItem?.ID) return false
    try {
      const updated = await materialRcvApi.deleteItem(id, targetItem.ID)
      setOriginalRecord(updated)
      const mapped = mapMaterialRcvFromApi(
        updated,
        mapsRef.current.userMap,
        mapsRef.current.empMap,
      )
      setValues((prev) => ({
        ...prev,
        ITEMS: mapped.ITEMS,
      }))
      setAuditLog(mapped.AUDIT_LOG)
      const effectiveBuId = sessionBuId || '1'
      const effectiveBgId = sessionGroupId || '1'
      loadMaterialRcvOptions(effectiveBuId, effectiveBgId)
        .then((opts) => setPurchaseOrderOptions(opts.purchaseOrderOptions || []))
        .catch(() => {})
      showSuccess('Item removed from Material Received successfully.')
      return true
    } catch (err) {
      showError(getApiErrorMessage(err, 'Unable to remove item from Material Received.'))
      return false
    }
  }

  const handleReset = () => {
    if (originalRecord) {
      const mapped = mapMaterialRcvFromApi(
        originalRecord,
        mapsRef.current.userMap,
        mapsRef.current.empMap,
      )
      setValues({
        ...mapped,
        BG_ID: mapped.BG_ID || sessionGroupId || '1',
        BU_ID: mapped.BU_ID || sessionBuId || '1',
      })
      setAuditLog(mapped.AUDIT_LOG)
    }
    setErrors({})
  }

  if (loading) {
    return (
      <FormPage title={'Edit Material Received'} backTo={listPath} backLabel={'Back to List'} hideActions={true}>
        <div className={'p-8 text-center text-gray-500'}>Loading material received record...</div>
      </FormPage>
    )
  }

  return (
    <FormPage
      title={'Edit Material Received'}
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
        auditLog={auditLog}
        submitting={submitting}
        readOnly={false}
        isEdit={true}
        onChange={handleChange}
        onSubmit={handleSubmit}
        onReset={handleReset}
        onCancel={() => navigate(listPath)}
        onUpdateItemAsync={handleUpdateItemAsync}
        onDeleteItemAsync={handleDeleteItemAsync}
      />
    </FormPage>
  )
}

export default MaterialRcvEdit
