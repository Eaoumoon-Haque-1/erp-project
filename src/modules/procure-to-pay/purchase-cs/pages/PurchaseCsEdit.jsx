/**
 * @file Purchase CS Edit page.
 */
import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { getApiErrorMessage } from '../../../../api/errors'
import useAuth from '../../../../auth/useAuth'
import FormPage from '../../../../components/shared/FormPage'
import { confirmAction, showError, showSuccess } from '../../../../components/shared/actionAlerts'
import { employeesApi } from '../../../hris/employee-information/api/employeeApi'
import { usersApi } from '../../../super-admin/user/api/userApi'
import { purchaseCsApi } from '../api/purchaseCsApi'
import PurchaseCsForm from '../components/PurchaseCsForm'
import {
  mapPurchaseCsFromApi,
  mapPurchaseCsItemToApi,
  mapPurchaseCsQuotationToApi,
  mapPurchaseCsToApi,
} from '../data/purchaseCsApiMapper'
import { loadPurchaseCsOptions } from '../data/purchaseCsOptions'
import {
  initialPurchaseCsValues,
  validatePurchaseCs,
} from '../validation/purchaseCsValidation'

const listPath = '/procure-to-pay/purchase-cs'

function PurchaseCsEdit() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { session } = useAuth()
  const sessionGroupId = String(session?.bgId ?? session?.businessGroupId ?? '').trim()
  const sessionBuId = String(session?.buId ?? session?.businessUnitId ?? '').trim()

  const [values, setValues] = useState(initialPurchaseCsValues)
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
      purchaseCsApi.get(id),
      loadPurchaseCsOptions(effectiveBuId, effectiveBgId),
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

        const mapped = mapPurchaseCsFromApi(record, userMap, empMap)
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
          showError(getApiErrorMessage(err, 'Unable to load CS.'))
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
    const validation = validatePurchaseCs(values)
    if (!validation.isValid) {
      setErrors(validation.errors)
      return
    }
    setErrors({})

    const effectiveBgId = values.BG_ID || originalRecord?.bgId || sessionGroupId || '1'
    const effectiveBuId = values.BU_ID || originalRecord?.buId || sessionBuId || '1'

    setSubmitting(true)
    try {
      const payload = mapPurchaseCsToApi(
        {
          ...values,
          BG_ID: effectiveBgId,
          BU_ID: effectiveBuId,
        },
        originalRecord,
      )
      await purchaseCsApi.update(id, payload)
      showSuccess('CS updated successfully.')
      navigate(listPath)
    } catch (err) {
      showError(getApiErrorMessage(err, 'Unable to update CS.'))
    } finally {
      setSubmitting(false)
    }
  }

  const syncItemsFromSavedRecord = (savedRecord) => {
    setOriginalRecord(savedRecord)
    const mapped = mapPurchaseCsFromApi(
      savedRecord,
      mapsRef.current.userMap,
      mapsRef.current.empMap,
    )
    setValues((prev) => ({
      ...prev,
      ITEMS: mapped.ITEMS,
      SUPPLIER_QUOTATIONS: mapped.SUPPLIER_QUOTATIONS,
      TTL_AMOUNT_BEFORE_DISCOUNT: mapped.TTL_AMOUNT_BEFORE_DISCOUNT,
      NET_AMOUNT: mapped.NET_AMOUNT,
      BG_ID: prev.BG_ID || mapped.BG_ID || sessionGroupId || '1',
      BU_ID: prev.BU_ID || mapped.BU_ID || sessionBuId || '1',
    }))
    setAuditLog(mapped.AUDIT_LOG)
  }

  const refreshPurchaseReqOptions = () => {
    const effectiveBuId = sessionBuId || '1'
    const effectiveBgId = sessionGroupId || '1'
    loadPurchaseCsOptions(effectiveBuId, effectiveBgId)
      .then((opts) => {
        setPurchaseReqOptions(opts.purchaseReqOptions || [])
      })
      .catch(() => {})
  }

  const handleAddItemAsync = async (newItem) => {
    try {
      const updated = await purchaseCsApi.addItem(id, mapPurchaseCsItemToApi(newItem))
      syncItemsFromSavedRecord(updated)
      refreshPurchaseReqOptions()
      showSuccess('Item added to CS successfully.')
      return true
    } catch (err) {
      showError(getApiErrorMessage(err, 'Unable to add item to CS.'))
      return false
    }
  }

  const handleUpdateItemAsync = async (updatedItem) => {
    if (!updatedItem?.ID) return false
    try {
      const updated = await purchaseCsApi.updateItem(
        id,
        updatedItem.ID,
        mapPurchaseCsItemToApi(updatedItem),
      )
      syncItemsFromSavedRecord(updated)
      refreshPurchaseReqOptions()
      showSuccess('CS item updated successfully.')
      return true
    } catch (err) {
      showError(getApiErrorMessage(err, 'Unable to update CS item.'))
      return false
    }
  }

  const handleDeleteItemAsync = async (targetItem) => {
    const confirmed = await confirmAction({
      title: 'Delete Item?',
      text: 'Do you want to remove this item from the CS?',
    })
    if (!confirmed) return false
    if (!targetItem?.ID) return false
    try {
      const updated = await purchaseCsApi.deleteItem(id, targetItem.ID)
      syncItemsFromSavedRecord(updated)
      refreshPurchaseReqOptions()
      showSuccess('CS item deleted successfully.')
      return true
    } catch (err) {
      showError(getApiErrorMessage(err, 'Unable to delete CS item.'))
      return false
    }
  }

  const handleSaveItemQuotationsAsync = async (quotationsList, targetItem) => {
    const dtlsId = targetItem?.ID
    if (!dtlsId) return false
    try {
      const apiPayload = (Array.isArray(quotationsList) ? quotationsList : []).map(
        mapPurchaseCsQuotationToApi,
      )
      const updated = await purchaseCsApi.saveItemSupplierQuotations(id, dtlsId, apiPayload)
      syncItemsFromSavedRecord(updated)
      showSuccess('Supplier quotations saved successfully.')
      return true
    } catch (err) {
      showError(getApiErrorMessage(err, 'Unable to save supplier quotations.'))
      return false
    }
  }

  const handleDeleteQuotationAsync = async (targetQuotation) => {
    const confirmed = await confirmAction({
      title: 'Delete Supplier Quotation?',
      text: 'Do you want to remove this supplier quotation from the CS?',
    })
    if (!confirmed) return false
    if (!targetQuotation?.ID) return false
    try {
      const updated = await purchaseCsApi.deleteSupplierQuotation(id, targetQuotation.ID)
      syncItemsFromSavedRecord(updated)
      showSuccess('Supplier quotation deleted successfully.')
      return true
    } catch (err) {
      showError(getApiErrorMessage(err, 'Unable to delete supplier quotation.'))
      return false
    }
  }

  const handleReset = () => {
    if (originalRecord) {
      const mapped = mapPurchaseCsFromApi(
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
      <FormPage title={'Edit CS'} backTo={listPath} backLabel={'Back to List'} hideActions={true}>
        <div className={'p-8 text-center text-gray-500'}>Loading CS...</div>
      </FormPage>
    )
  }

  const isApproved =
    String(values.CS_APPROVAL_STATUS || '').trim().toLowerCase() === 'approved'

  return (
    <FormPage
      title={isApproved ? 'CS Details (Approved)' : 'Edit CS'}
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
        onSaveItemQuotationsAsync={isApproved ? undefined : handleSaveItemQuotationsAsync}
        onDeleteQuotationAsync={isApproved ? undefined : handleDeleteQuotationAsync}
      />
    </FormPage>
  )
}

export default PurchaseCsEdit
