/**
 * @file Purchase Requisition Edit page.
 */
import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { getApiErrorMessage } from '../../../../api/errors'
import useAuth from '../../../../auth/useAuth'
import FormPage from '../../../../components/shared/FormPage'
import { confirmAction, showError, showSuccess } from '../../../../components/shared/actionAlerts'
import { employeesApi } from '../../../hris/employee-information/api/employeeApi'
import { usersApi } from '../../../super-admin/user/api/userApi'
import { purchaseReqApi } from '../api/purchaseReqApi'
import PurchaseReqForm from '../components/PurchaseReqForm'
import {
  mapPurchaseReqFromApi,
  mapPurchaseReqItemToApi,
  mapPurchaseReqToApi,
} from '../data/purchaseReqApiMapper'
import { loadPurchaseReqOptions } from '../data/purchaseReqOptions'
import {
  initialPurchaseReqValues,
  validatePurchaseReq,
} from '../validation/purchaseReqValidation'

const listPath = '/procure-to-pay/purchase-requisition'

function PurchaseReqEdit() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { session } = useAuth()
  const sessionGroupId = String(session?.bgId ?? session?.businessGroupId ?? '').trim()
  const sessionBuId = String(session?.buId ?? session?.businessUnitId ?? '').trim()

  const [values, setValues] = useState(initialPurchaseReqValues)
  const [auditLog, setAuditLog] = useState(null)
  const [originalRecord, setOriginalRecord] = useState(null)
  const [employeeOptions, setEmployeeOptions] = useState([])
  const [storeOptions, setStoreOptions] = useState([])
  const [itemOptions, setItemOptions] = useState([])
  const [uomOptions, setUomOptions] = useState([])
  const [loading, setLoading] = useState(true)
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const mapsRef = useRef({ userMap: new Map(), empMap: new Map() })

  useEffect(() => {
    let active = true
    const effectiveBuId = sessionBuId || '1'
    const effectiveBgId = sessionGroupId || '1'

    Promise.all([
      purchaseReqApi.get(id),
      loadPurchaseReqOptions(effectiveBuId, effectiveBgId),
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
        setItemOptions(opts.itemOptions || [])
        setUomOptions(opts.uomOptions || [])
        setOriginalRecord(record)

        const mapped = mapPurchaseReqFromApi(record, userMap, empMap)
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
          showError(getApiErrorMessage(err, 'Unable to load purchase requisition.'))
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
    const validation = validatePurchaseReq(values)
    if (!validation.isValid) {
      setErrors(validation.errors)
      return
    }
    setErrors({})

    const effectiveBgId = values.BG_ID || originalRecord?.bgId || sessionGroupId || '1'
    const effectiveBuId = values.BU_ID || originalRecord?.buId || sessionBuId || '1'

    setSubmitting(true)
    try {
      const payload = mapPurchaseReqToApi(
        {
          ...values,
          BG_ID: effectiveBgId,
          BU_ID: effectiveBuId,
        },
        originalRecord,
      )
      await purchaseReqApi.update(id, payload)
      showSuccess('Purchase Requisition updated successfully.')
      navigate(listPath)
    } catch (err) {
      showError(getApiErrorMessage(err, 'Unable to update purchase requisition.'))
    } finally {
      setSubmitting(false)
    }
  }

  const syncFromSavedRecord = (savedRecord) => {
    setOriginalRecord(savedRecord)
    const mapped = mapPurchaseReqFromApi(
      savedRecord,
      mapsRef.current.userMap,
      mapsRef.current.empMap,
    )
    setValues((prev) => ({
      ...prev,
      ...mapped,
      BG_ID: mapped.BG_ID || sessionGroupId || '1',
      BU_ID: mapped.BU_ID || sessionBuId || '1',
    }))
    setAuditLog(mapped.AUDIT_LOG)
  }

  const handleAddItemAsync = async (newItem) => {
    try {
      const updated = await purchaseReqApi.addItem(id, mapPurchaseReqItemToApi(newItem))
      syncFromSavedRecord(updated)
      showSuccess('Item added to Purchase Requisition successfully.')
      return true
    } catch (err) {
      showError(getApiErrorMessage(err, 'Unable to add item to Purchase Requisition.'))
      return false
    }
  }

  const handleUpdateItemAsync = async (updatedItem) => {
    if (!updatedItem?.ID) return false
    try {
      const updated = await purchaseReqApi.updateItem(
        id,
        updatedItem.ID,
        mapPurchaseReqItemToApi(updatedItem),
      )
      syncFromSavedRecord(updated)
      showSuccess('Requisition item updated successfully.')
      return true
    } catch (err) {
      showError(getApiErrorMessage(err, 'Unable to update requisition item.'))
      return false
    }
  }

  const handleDeleteItemAsync = async (targetItem) => {
    const confirmed = await confirmAction({
      title: 'Delete Item?',
      text: 'Do you want to remove this item from the Purchase Requisition?',
    })
    if (!confirmed) return false
    if (!targetItem?.ID) return false
    try {
      const updated = await purchaseReqApi.deleteItem(id, targetItem.ID)
      syncFromSavedRecord(updated)
      showSuccess('Requisition item deleted successfully.')
      return true
    } catch (err) {
      showError(getApiErrorMessage(err, 'Unable to delete requisition item.'))
      return false
    }
  }

  const handleReset = () => {
    if (originalRecord) {
      const mapped = mapPurchaseReqFromApi(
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
      <FormPage title={'Edit Purchase Requisition'} backTo={listPath} backLabel={'Back to List'} hideActions={true}>
        <div className={'p-8 text-center text-gray-500'}>Loading purchase requisition...</div>
      </FormPage>
    )
  }

  const isApproved =
    String(values.PR_APPROVAL_STATUS || '').trim().toLowerCase() === 'approved'

  return (
    <FormPage
      title={isApproved ? 'Purchase Requisition Details (Approved)' : 'Edit Purchase Requisition'}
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
        auditLog={auditLog}
        submitting={submitting}
        readOnly={isApproved}
        isEdit={!isApproved}
        onChange={handleChange}
        onSubmit={handleSubmit}
        onReset={isApproved ? undefined : handleReset}
        onCancel={() => navigate(listPath)}
        onAddItemAsync={isApproved ? undefined : handleAddItemAsync}
        onUpdateItemAsync={isApproved ? undefined : handleUpdateItemAsync}
        onDeleteItemAsync={isApproved ? undefined : handleDeleteItemAsync}
      />
    </FormPage>
  )
}

export default PurchaseReqEdit
