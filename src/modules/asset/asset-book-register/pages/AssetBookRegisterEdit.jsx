/** @file API-backed Asset Book Register edit page. */
import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { applyApiFormErrors, getApiErrorMessage } from '../../../../api/errors'
import useAuth from '../../../../auth/useAuth'
import FormPage from '../../../../components/shared/FormPage'
import { employeesApi } from '../../../hris/employee-information/api/employeeApi'
import { usersApi } from '../../../super-admin/user/api/userApi'
import { assetBookRegisterApi } from '../api/assetBookRegisterApi'
import AssetBookRegisterForm from '../components/AssetBookRegisterForm'
import {
  mapAssetBookRegisterFromApi,
  mapAssetBookRegisterToApi,
} from '../data/assetBookRegisterApiMapper'
import { loadAssetBookRegisterReferences } from '../data/assetBookRegisterOptions'
import {
  ASSET_BOOK_REGISTER_TABLE,
  initialAssetBookRegisterValues,
  validateAssetBookRegister,
} from '../validation/assetBookRegisterValidation'

const listPath = '/asset/asset-book-register'
const fieldMap = {
  assetNo: 'ASSET_NO',
  assetItemId: 'ASSET_ITEM_ID',
  isSetItem: 'IS_SET_ITEM',
  assetMajorCategoryId: 'ASSET_MAJOR_CATEGORY_ID',
  assetOwnerId: 'ASSET_OWNER_ID',
  allocationType: 'ALLOCATION_TYPE',
  allocationRefId: 'ALLOCATION_REF_ID',
  usageStatus: 'USAGE_STATUS',
  assetCondition: 'ASSET_CONDITION',
  assetStatus: 'ASSET_STATUS',
  allocationDate: 'ALLOCATION_DATE',
  purchaseMrrId: 'PURCHASE_MRR_ID',
  purchaseOrderId: 'PURCHASE_ORDER_ID',
  purchaseOrderNo: 'PURCHASE_ORDER_NO',
  supplierId: 'SUPPLIER_ID',
  receivedDate: 'RECEIVED_DATE',
  warCoverage: 'WAR_COVERAGE',
  warProviderType: 'WAR_PROVIDER_TYPE',
  warProviderSupplierId: 'WAR_PROVIDER_SUPPLIER_ID',
  warRefNo: 'WAR_REF_NO',
  warTerms: 'WAR_TERMS',
  warStatus: 'WAR_STATUS',
  guarCoverage: 'GUAR_COVERAGE',
  guarProviderType: 'GUAR_PROVIDER_TYPE',
  guarProviderSupplierId: 'GUAR_PROVIDER_SUPPLIER_ID',
  guarRefNo: 'GUAR_REF_NO',
  guarTerms: 'GUAR_TERMS',
  guarStatus: 'GUAR_STATUS',
  assetValue: 'ASSET_VALUE',
  salvageValue: 'SALVAGE_VALUE',
  depriciationValue: 'DEPRICIATION_VALUE',
  depriciationMethodId: 'DEPRICIATION_METHOD_ID',
  depriciationFrequency: 'DEPRICIATION_FREQUENCY',
  usefulLife: 'USEFUL_LIFE',
  depriciationStartDate: 'DEPRICIATION_START_DATE',
  depriciationEndDate: 'DEPRICIATION_END_DATE',
  accumulatedDepriciation: 'ACCUMULATED_DEPRICIATION',
  assetBookValue: 'ASSET_BOOK_VALUE',
  assetApprovalStatus: 'ASSET_APPROVAL_STATUS',
  status: 'STATUS',
}

function AssetBookRegisterEdit() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { session } = useAuth()
  const sessionGroupId = String(session?.bgId ?? session?.businessGroupId ?? '').trim()
  const sessionBusinessUnitId = String(session?.buId ?? session?.businessUnitId ?? '').trim()
  const assetNoRef = useRef(null)

  const [values, setValues] = useState(initialAssetBookRegisterValues)
  const [originalValues, setOriginalValues] = useState(initialAssetBookRegisterValues)
  const [auditLog, setAuditLog] = useState(null)
  const [errors, setErrors] = useState({})
  const [references, setReferences] = useState({})
  const [existingRecords, setExistingRecords] = useState([])
  const [message, setMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    let active = true
    assetBookRegisterApi
      .get(id)
      .then(async (record) => {
        if (!active) return
        const buId = sessionBusinessUnitId || String(record.buId ?? '')
        const bgId = sessionGroupId || String(record.bgId ?? '')

        const [loadedReferences, records, users, employees] = await Promise.all([
          loadAssetBookRegisterReferences(buId, bgId),
          assetBookRegisterApi.list(buId).catch(() => []),
          usersApi.list().catch(() => []),
          employeesApi.list().catch(() => []),
        ])
        if (!active) return

        const userMap = new Map(
          (users || []).map((u) => {
            const uId = String(u.id ?? u.ID ?? '')
            const userName = u.userName ?? u.user_name ?? u.USER_NAME ?? uId
            return [uId, userName]
          }),
        )
        const empMap = new Map(
          (employees || []).map((e) => {
            const eId = String(e.id ?? e.ID ?? '')
            const code = String(e.employeeCode ?? e.employee_code ?? e.EMPLOYEE_CODE ?? '').trim()
            const name = String(e.employeeName ?? e.employee_name ?? e.EMPLOYEE_NAME ?? '').trim()
            const display = code && name ? `${code}: ${name}` : code || name || eId
            return [eId, display]
          }),
        )

        const mapped = mapAssetBookRegisterFromApi(record, loadedReferences, userMap, empMap)
        if (
          record.assetItemId &&
          !loadedReferences.itemOptions?.some((o) => String(o.value) === String(record.assetItemId))
        ) {
          loadedReferences.itemOptions = [
            ...(loadedReferences.itemOptions || []),
            {
              value: String(record.assetItemId),
              label:
                mapped.ASSET_ITEM_NAME && record.assetItemCode
                  ? `${mapped.ASSET_ITEM_NAME} (${record.assetItemCode})`
                  : mapped.ASSET_ITEM_NAME || `Item #${record.assetItemId}`,
              itemUnit: mapped.ASSET_UNIT || 'Piece',
              assetMajorCategoryId: mapped.ASSET_MAJOR_CATEGORY_ID || '',
              assetMajorCategoryName: mapped.ASSET_MAJOR_CATEGORY_NAME || '',
              assetOwnerId: mapped.ASSET_OWNER_ID || '',
              assetOwnerName: mapped.ASSET_OWNER_NAME || '',
              depriMethodId: mapped.DEPRICIATION_METHOD_ID || '',
              depriMethodName: mapped.DEPRICIATION_METHOD_NAME || '',
              depriPercentage: mapped.DEPRICIATION_RATE ? String(mapped.DEPRICIATION_RATE).replace('%', '') : '',
              depriLife: mapped.USEFUL_LIFE || '',
              specificationTemplates: mapped.ITEM_SPECIFICATIONS || [],
            },
          ]
        }
        setReferences(loadedReferences)
        setValues(mapped)
        setOriginalValues(mapped)
        setAuditLog({
          CREATED_USER_ID: mapped.CREATED_USER_ID,
          CREATED_USER_NAME: mapped.CREATED_USER_NAME,
          CREATED_EMP_ID: mapped.CREATED_EMP_ID,
          CREATED_EMP_NAME: mapped.CREATED_EMP_NAME,
          CREATED_DATETIME: mapped.CREATED_DATETIME,
          CREATED_APP: mapped.CREATED_APP,
          UPDATED_USER_ID: mapped.UPDATED_USER_ID,
          UPDATED_USER_NAME: mapped.UPDATED_USER_NAME,
          UPDATED_EMP_ID: mapped.UPDATED_EMP_ID,
          UPDATED_EMP_NAME: mapped.UPDATED_EMP_NAME,
          UPDATED_DATETIME: mapped.UPDATED_DATETIME,
          UPDATED_APP: mapped.UPDATED_APP,
          STATUS: mapped.STATUS,
        })
        setExistingRecords(
          (records || [])
            .filter((item) => String(item.id) !== String(id))
            .map((item) => mapAssetBookRegisterFromApi(item, loadedReferences, userMap, empMap)),
        )
      })
      .catch((error) => {
        if (active) {
          setMessage(getApiErrorMessage(error, 'Unable to load Asset Book Register.'))
        }
      })
    return () => {
      active = false
    }
  }, [id, sessionBusinessUnitId, sessionGroupId])

  const handleChange = (event) => {
    const { name, type, value, checked } = event.target
    if (name === 'ALLOCATION_TYPE') {
      setValues((current) => ({
        ...current,
        ALLOCATION_TYPE: value,
        ALLOCATION_REF_ID: current.ALLOCATION_TYPE !== value ? '' : current.ALLOCATION_REF_ID,
      }))
      setErrors((current) => ({ ...current, ALLOCATION_TYPE: undefined, ALLOCATION_REF_ID: undefined }))
      return
    }
    if (name === 'ASSET_ITEM_ID') {
      const selectedItem = (references.itemOptions || []).find(
        (opt) => String(opt.value) === String(value),
      )
      const isSet =
        selectedItem?.isSetItem != null
          ? Number(selectedItem.isSetItem) === 1 ||
            String(selectedItem.isSetItem).trim() === '1' ||
            String(selectedItem.isSetItem).trim().toLowerCase() === 'yes'
          : selectedItem?.itemUnit === 'Set'
      const nextSpecs = (selectedItem?.specificationTemplates || []).map((row) => ({ ...row }))
      setValues((current) => ({
        ...current,
        ASSET_ITEM_ID: value,
        IS_SET_ITEM: isSet ? 1 : 0,
        ASSET_MAJOR_CATEGORY_ID: selectedItem?.assetMajorCategoryId || '',
        ASSET_MAJOR_CATEGORY_NAME: selectedItem?.assetMajorCategoryName || '',
        ASSET_OWNER_ID: selectedItem?.assetOwnerId || '',
        ASSET_OWNER_NAME: selectedItem?.assetOwnerName || '',
        DEPRICIATION_METHOD_ID:
          selectedItem?.depriMethodId ||
          selectedItem?.assetMajorCategoryId ||
          current.DEPRICIATION_METHOD_ID ||
          '',
        DEPRICIATION_METHOD_NAME:
          selectedItem?.depriMethodName ||
          current.DEPRICIATION_METHOD_NAME ||
          'Straight Line Method',
        DEPRICIATION_RATE: selectedItem?.depriPercentage
          ? `${selectedItem.depriPercentage}%`
          : current.DEPRICIATION_RATE || '',
        USEFUL_LIFE: current.USEFUL_LIFE || selectedItem?.depriLife || '',
        ITEM_SPECIFICATIONS: nextSpecs,
      }))
      setErrors((current) => {
        const cleaned = Object.fromEntries(
          Object.entries(current).filter(([k]) => !k.startsWith('ITEM_SPEC_')),
        )
        return {
          ...cleaned,
          ASSET_ITEM_ID: undefined,
          ASSET_MAJOR_CATEGORY_ID: undefined,
          ASSET_OWNER_ID: undefined,
        }
      })
      return
    }
    if (name === 'PURCHASE_MRR_ID') {
      const selectedMrr = (references.mrrOptions || []).find(
        (m) => String(m.value) === String(value),
      )
      const matchedSupplier = selectedMrr?.supplierId
        ? (references.supplierOptions || []).find(
            (s) => String(s.value) === String(selectedMrr.supplierId),
          )
        : null
      setValues((current) => ({
        ...current,
        PURCHASE_MRR_ID: value || '',
        MR_NO: selectedMrr ? selectedMrr.mrNo : '',
        PURCHASE_ORDER_ID: selectedMrr ? selectedMrr.purchaseOrderId : '',
        PURCHASE_ORDER_NO: selectedMrr ? selectedMrr.purchaseOrderNo : '',
        SUPPLIER_ID: selectedMrr ? selectedMrr.supplierId : '',
        SUPPLIER_NAME: matchedSupplier?.label || selectedMrr?.supplierName || '',
        RECEIVED_DATE: selectedMrr ? selectedMrr.mrDate : '',
      }))
      setErrors((current) => ({
        ...current,
        PURCHASE_MRR_ID: undefined,
        MR_NO: undefined,
        PURCHASE_ORDER_NO: undefined,
        SUPPLIER_ID: undefined,
        RECEIVED_DATE: undefined,
      }))
      return
    }
    setValues((current) => ({
      ...current,
      [name]: type === 'checkbox' ? (checked ? '1' : '0') : value,
    }))
    setErrors((current) => ({ ...current, [name]: undefined }))
  }

  const handleSpecChange = (rowIndex, field, nextValue) => {
    setValues((current) => {
      const list = Array.isArray(current.ITEM_SPECIFICATIONS)
        ? [...current.ITEM_SPECIFICATIONS]
        : []
      if (!list[rowIndex]) return current
      const nextRow = { ...list[rowIndex], [field]: nextValue }
      if (field === 'IS_WAR_GUAR_APPLICABLE' && nextValue !== 'Warranty' && nextValue !== 'Guarantee') {
        nextRow.WAR_GUAR_DETAILS = ''
        nextRow.WAR_GUAR_NO_OF_DAYS = ''
      }
      list[rowIndex] = nextRow
      return { ...current, ITEM_SPECIFICATIONS: list }
    })
    setErrors((current) => ({
      ...current,
      [`ITEM_SPEC_${rowIndex}`]: undefined,
      ...(field === 'IS_WAR_GUAR_APPLICABLE' || field === 'WAR_GUAR_NO_OF_DAYS'
        ? { [`ITEM_SPEC_DAYS_${rowIndex}`]: undefined }
        : {}),
    }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    const result = validateAssetBookRegister(values, existingRecords, id)
    setValues({ ...values, ...result.values })
    setErrors(result.errors)
    if (!result.isValid) {
      requestAnimationFrame(() => document.querySelector('[aria-invalid="true"]')?.focus())
      return
    }

    setSubmitting(true)
    setMessage('')
    try {
      await assetBookRegisterApi.update(
        id,
        mapAssetBookRegisterToApi(result.values, {
          bgId: sessionGroupId || values.BG_ID,
          buId: sessionBusinessUnitId || values.BU_ID,
        }),
      )
      navigate(listPath)
    } catch (error) {
      setMessage(
        applyApiFormErrors(error, setErrors, 'Unable to update Asset Book Register.', fieldMap),
      )
    } finally {
      setSubmitting(false)
    }
  }

  const handleReset = () => {
    setValues(originalValues)
    setErrors({})
    setMessage('')
    requestAnimationFrame(() => assetNoRef.current?.focus())
  }

  return (
    <FormPage
      title={'Asset Book Register Edit'}
      listTo={listPath}
      backTo={listPath}
      backLabel={'Back to List'}
      createTo={`${listPath}/create`}
      createLabel={'Create New'}
      tableName={ASSET_BOOK_REGISTER_TABLE}
      submitLabel={'Update'}
      hideActions
      onSubmit={handleSubmit}
      onReset={handleReset}
      message={message}
      submitting={submitting}
    >
      <AssetBookRegisterForm
        values={values}
        errors={errors}
        references={references}
        auditLog={auditLog}
        submitLabel={'Update'}
        submitting={submitting}
        assetNoRef={assetNoRef}
        onChange={handleChange}
        onSpecChange={handleSpecChange}
      />
    </FormPage>
  )
}

export default AssetBookRegisterEdit
