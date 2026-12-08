/**
 * @file Purchase Order Edit page.
 */
import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { getApiErrorMessage } from '../../../../api/errors'
import useAuth from '../../../../auth/useAuth'
import FormPage from '../../../../components/shared/FormPage'
import { confirmAction, showError, showSuccess } from '../../../../components/shared/actionAlerts'
import { employeesApi } from '../../../hris/employee-information/api/employeeApi'
import { usersApi } from '../../../super-admin/user/api/userApi'
import { purchaseOrderApi } from '../api/purchaseOrderApi'
import PurchaseOrderForm from '../components/PurchaseOrderForm'
import {
  mapPurchaseOrderFromApi,
  mapPurchaseOrderItemToApi,
  mapPurchaseOrderToApi,
} from '../data/purchaseOrderApiMapper'
import { loadPurchaseOrderOptions } from '../data/purchaseOrderOptions'
import {
  initialPurchaseOrderValues,
  validatePurchaseOrder,
} from '../validation/purchaseOrderValidation'

const listPath = '/procure-to-pay/purchase-order'

function PurchaseOrderEdit() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { session } = useAuth()
  const sessionGroupId = String(session?.bgId ?? session?.businessGroupId ?? '').trim()
  const sessionBuId = String(session?.buId ?? session?.businessUnitId ?? '').trim()

  const [values, setValues] = useState(initialPurchaseOrderValues)
  const [auditLog, setAuditLog] = useState(null)
  const [originalRecord, setOriginalRecord] = useState(null)
  const [storeOptions, setStoreOptions] = useState([])
  const [purchaseReqOptions, setPurchaseReqOptions] = useState([])
  const [supplierOptions, setSupplierOptions] = useState([])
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
      purchaseOrderApi.get(id),
      loadPurchaseOrderOptions(effectiveBuId, effectiveBgId),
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
        setStoreOptions(opts.storeOptions || [])
        setPurchaseReqOptions(opts.purchaseReqOptions || [])
        setSupplierOptions(opts.supplierOptions || [])
        setItemOptions(opts.itemOptions || [])
        setUomOptions(opts.uomOptions || [])
        setOriginalRecord(record)

        const mapped = mapPurchaseOrderFromApi(record, userMap, empMap)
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
          showError(getApiErrorMessage(err, 'Unable to load purchase order.'))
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
    const validation = validatePurchaseOrder(values)
    if (!validation.isValid) {
      setErrors(validation.errors)
      return
    }
    setErrors({})

    const effectiveBgId = values.BG_ID || originalRecord?.bgId || sessionGroupId || '1'
    const effectiveBuId = values.BU_ID || originalRecord?.buId || sessionBuId || '1'

    setSubmitting(true)
    try {
      const payload = mapPurchaseOrderToApi(
        {
          ...values,
          BG_ID: effectiveBgId,
          BU_ID: effectiveBuId,
        },
        originalRecord,
      )
      await purchaseOrderApi.update(id, payload)
      showSuccess('Purchase Order updated successfully.')
      navigate(listPath)
    } catch (err) {
      showError(getApiErrorMessage(err, 'Unable to update purchase order.'))
    } finally {
      setSubmitting(false)
    }
  }

  const syncItemsFromSavedRecord = (savedRecord) => {
    setOriginalRecord(savedRecord)
    const mapped = mapPurchaseOrderFromApi(
      savedRecord,
      mapsRef.current.userMap,
      mapsRef.current.empMap,
    )
    setValues((prev) => ({
      ...prev,
      ITEMS: mapped.ITEMS,
      TTL_AMOUNT_BEFORE_DISCOUNT: mapped.TTL_AMOUNT_BEFORE_DISCOUNT,
      DISCOUNT_AMOUNT: mapped.DISCOUNT_AMOUNT,
      VAT_AMOUNT: mapped.VAT_AMOUNT,
      NET_AMOUNT: mapped.NET_AMOUNT,
      BG_ID: prev.BG_ID || mapped.BG_ID || sessionGroupId || '1',
      BU_ID: prev.BU_ID || mapped.BU_ID || sessionBuId || '1',
    }))
    setAuditLog(mapped.AUDIT_LOG)
  }

  const refreshPurchaseReqOptions = () => {
    const effectiveBuId = sessionBuId || '1'
    const effectiveBgId = sessionGroupId || '1'
    loadPurchaseOrderOptions(effectiveBuId, effectiveBgId)
      .then((opts) => {
        setPurchaseReqOptions(opts.purchaseReqOptions || [])
      })
      .catch(() => {})
  }

  const handleAddItemAsync = async (newItem) => {
    try {
      const updated = await purchaseOrderApi.addItem(id, mapPurchaseOrderItemToApi(newItem))
      syncItemsFromSavedRecord(updated)
      refreshPurchaseReqOptions()
      showSuccess('Item added to Purchase Order successfully.')
      return true
    } catch (err) {
      showError(getApiErrorMessage(err, 'Unable to add item to Purchase Order.'))
      return false
    }
  }

  const handleUpdateItemAsync = async (updatedItem) => {
    if (!updatedItem?.ID) return false
    try {
      const updated = await purchaseOrderApi.updateItem(
        id,
        updatedItem.ID,
        mapPurchaseOrderItemToApi(updatedItem),
      )
      syncItemsFromSavedRecord(updated)
      refreshPurchaseReqOptions()
      showSuccess('Order item updated successfully.')
      return true
    } catch (err) {
      showError(getApiErrorMessage(err, 'Unable to update order item.'))
      return false
    }
  }

  const handleDeleteItemAsync = async (targetItem) => {
    const confirmed = await confirmAction({
      title: 'Delete Item?',
      text: 'Do you want to remove this item from the Purchase Order?',
    })
    if (!confirmed) return false
    if (!targetItem?.ID) return false
    try {
      const updated = await purchaseOrderApi.deleteItem(id, targetItem.ID)
      syncItemsFromSavedRecord(updated)
      refreshPurchaseReqOptions()
      showSuccess('Order item deleted successfully.')
      return true
    } catch (err) {
      showError(getApiErrorMessage(err, 'Unable to delete order item.'))
      return false
    }
  }

  const handleReset = () => {
    if (originalRecord) {
      const mapped = mapPurchaseOrderFromApi(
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
      <FormPage title={'Edit Purchase Order'} backTo={listPath} backLabel={'Back to List'} hideActions={true}>
        <div className={'p-8 text-center text-gray-500'}>Loading purchase order...</div>
      </FormPage>
    )
  }

  return (
    <FormPage
      title={'Edit Purchase Order'}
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
        auditLog={auditLog}
        submitting={submitting}
        readOnly={false}
        isEdit={true}
        onChange={handleChange}
        onSubmit={handleSubmit}
        onReset={handleReset}
        onCancel={() => navigate(listPath)}
        onAddItemAsync={handleAddItemAsync}
        onUpdateItemAsync={handleUpdateItemAsync}
        onDeleteItemAsync={handleDeleteItemAsync}
      />
    </FormPage>
  )
}

export default PurchaseOrderEdit
