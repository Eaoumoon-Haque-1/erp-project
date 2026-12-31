/**
 * @file Item Master Edit page.
 */
import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { getApiErrorMessage } from '../../../../api/errors'
import useAuth from '../../../../auth/useAuth'
import useMenuPermissions from '../../../../auth/useMenuPermissions'
import FormPage from '../../../../components/shared/FormPage'
import { showError, showSuccess } from '../../../../components/shared/actionAlerts'
import { itemUomsApi } from '../../item-uom/api/itemUomApi'
import { employeesApi } from '../../../hris/employee-information/api/employeeApi'
import { usersApi } from '../../../super-admin/user/api/userApi'
import { itemMasterApi } from '../api/itemMasterApi'
import ItemMasterForm from '../components/ItemMasterForm'
import { mapItemMasterFromApi, mapItemMasterToApi } from '../data/itemMasterApiMapper'
import {
  loadAssetOwnerOptions,
  loadDepreciationMethodOptions,
  loadItemAttributeOptions,
  loadItemBrandOptions,
  loadItemCategoryOptions,
  loadItemSpecificationOptions,
  loadItemStoreOptions,
  loadItemWarehouseOptions,
} from '../data/itemMasterOptions'
import {
  checkDuplicateItemName,
  initialItemMasterValues,
  validateItemMaster,
  createDefaultSpecificationRow,
  createDefaultAttributeRateRow,
  createDefaultSalesRateRow,
} from '../validation/itemMasterValidation'

const listPath = '/item/item-master'

function ItemMasterEdit() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { session } = useAuth()
  const { canCreate, canView, canList } = useMenuPermissions(listPath)
  const sessionGroupId = String(session?.bgId ?? session?.businessGroupId ?? '').trim()
  const sessionBuId = String(session?.buId ?? session?.businessUnitId ?? '').trim()

  const [values, setValues] = useState(initialItemMasterValues)
  const [auditLog, setAuditLog] = useState(null)
  const [originalRecord, setOriginalRecord] = useState(null)
  const [loading, setLoading] = useState(true)
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [uomOptions, setUomOptions] = useState([])
  const [specOptions, setSpecOptions] = useState([])
  const [itemOptions, setItemOptions] = useState([])
  const [existingItems, setExistingItems] = useState([])
  const [deprMethodOptions, setDeprMethodOptions] = useState([])
  const [assetOwnerOptions, setAssetOwnerOptions] = useState([])
  const [categoryOptions, setCategoryOptions] = useState([])
  const [brandOptions, setBrandOptions] = useState([])
  const [storeOptions, setStoreOptions] = useState([])
  const [warehouseOptions, setWarehouseOptions] = useState([])
  const [attributeOptions, setAttributeOptions] = useState([])
  const mapsRef = useRef({ userMap: new Map(), empMap: new Map() })

  useEffect(() => {
    let active = true

    const effectiveBgId = sessionGroupId || undefined
    const effectiveBuId = sessionBuId || undefined
    const itemFilterParams = {}
    if (effectiveBgId) itemFilterParams.bgId = effectiveBgId
    if (effectiveBuId) itemFilterParams.buId = effectiveBuId

    Promise.all([
      itemMasterApi.get(id),
      usersApi.list().catch(() => []),
      employeesApi.list().catch(() => []),
      itemUomsApi.list(sessionBuId).catch(() => []),
      loadItemSpecificationOptions(sessionBuId).catch(() => []),
      itemMasterApi.list(itemFilterParams).catch(() => []),
      loadDepreciationMethodOptions(sessionBuId).catch(() => []),
      loadAssetOwnerOptions(sessionBuId, sessionGroupId).catch(() => []),
      loadItemCategoryOptions(sessionBuId).catch(() => []),
      loadItemBrandOptions(sessionBuId, sessionGroupId).catch(() => []),
      loadItemStoreOptions(sessionBuId, sessionGroupId).catch(() => []),
      loadItemWarehouseOptions(sessionBuId, sessionGroupId).catch(() => []),
      loadItemAttributeOptions(sessionBuId, sessionGroupId).catch(() => []),
    ])
      .then(([record, users, employees, uoms, specs, items, deprMethods, assetOwners, categories, brands, stores, warehouses, attributes]) => {
        if (!active) return
        const userList = Array.isArray(users) ? users : users?.content || users?.data || []
        const userMap = new Map(
          userList.map((u) => {
            const uId = String(u.id ?? u.ID ?? '')
            const userName = u.userName ?? u.user_name ?? u.USER_NAME ?? uId
            return [uId, userName]
          }),
        )
        const empList = Array.isArray(employees) ? employees : employees?.content || employees?.data || []
        const empMap = new Map(
          empList.map((e) => {
            const eId = String(e.id ?? e.ID ?? '')
            const code = String(
              e.employeeCode ?? e.employee_code ?? e.EMPLOYEE_CODE ?? '',
            ).trim()
            const name = String(
              e.employeeName ?? e.employee_name ?? e.EMPLOYEE_NAME ?? '',
            ).trim()
            const display =
              code && name ? `${code}: ${name}` : code || name || eId
            return [eId, display]
          }),
        )

        const uomList = Array.isArray(uoms) ? uoms : uoms?.content || uoms?.data || []
        const uomOpts = uomList
          .filter((u) => String(u.status ?? '1') !== '0')
          .map((u) => ({
            value: String(u.id),
            label: u.unitName || u.name || String(u.id),
          }))
        setUomOptions(uomOpts)
        setSpecOptions(Array.isArray(specs) ? specs : [])
        setDeprMethodOptions(Array.isArray(deprMethods) ? deprMethods : [])
        setAssetOwnerOptions(Array.isArray(assetOwners) ? assetOwners : [])
        setCategoryOptions(Array.isArray(categories) ? categories : [])
        setBrandOptions(Array.isArray(brands) ? brands : [])
        setStoreOptions(Array.isArray(stores) ? stores : [])
        setWarehouseOptions(Array.isArray(warehouses) ? warehouses : [])
        setAttributeOptions(Array.isArray(attributes) ? attributes : [])

        const targetBgId = sessionGroupId || record?.bgId || effectiveBgId
        const targetBuId = sessionBuId || record?.buId || effectiveBuId
        const itemList = Array.isArray(items) ? items : items?.content || items?.data || []
        const scopedItems = itemList.filter((item) => {
          const matchesBg = !targetBgId || String(item.bgId) === String(targetBgId)
          const matchesBu = !targetBuId || String(item.buId) === String(targetBuId)
          return matchesBg && matchesBu
        })
        setExistingItems(scopedItems)
        const itemOpts = scopedItems
          .filter((item) => {
            const isActive = String(item.status ?? '1') === '1'
            const isNotSet = String(item.isSetItem ?? '0') === '0'
            return isActive && isNotSet
          })
          .map((item) => ({
            value: String(item.id),
            label: item.itemName || item.name || String(item.id),
          }))
        setItemOptions(itemOpts)

        mapsRef.current = { userMap, empMap }
        setOriginalRecord(record)
        const mapped = mapItemMasterFromApi(record, userMap, empMap)
        const mappedSpecs =
          Array.isArray(mapped.ITEM_SPECIFICATIONS) && mapped.ITEM_SPECIFICATIONS.length > 0
            ? mapped.ITEM_SPECIFICATIONS
            : [createDefaultSpecificationRow(0)]
        const mappedAttrRates =
          Array.isArray(mapped.ITEM_ATTRIBUTE_RATES) && mapped.ITEM_ATTRIBUTE_RATES.length > 0
            ? mapped.ITEM_ATTRIBUTE_RATES
            : [createDefaultAttributeRateRow(0)]
        const mappedSalesRates =
          Array.isArray(mapped.ITEM_SALES_RATES) && mapped.ITEM_SALES_RATES.length > 0
            ? mapped.ITEM_SALES_RATES
            : [createDefaultSalesRateRow(0)]
        setValues({
          ...mapped,
          BG_ID: mapped.BG_ID || sessionGroupId || '1',
          BU_ID: mapped.BU_ID || sessionBuId || '1',
          ITEM_SPECIFICATIONS: mappedSpecs,
          ITEM_ATTRIBUTE_RATES: mappedAttrRates,
          ITEM_SALES_RATES: mappedSalesRates,
        })
        setAuditLog(mapped.AUDIT_LOG)
        setLoading(false)
      })
      .catch((err) => {
        if (active) {
          showError(getApiErrorMessage(err, 'Unable to load item master.'))
          setLoading(false)
        }
      })

    return () => {
      active = false
    }
  }, [id, sessionGroupId, sessionBuId])

  const handleChange = (field, value) => {
    setValues((prev) => {
      const next = { ...prev, [field]: value }
      if (field === 'IS_ASSET_ITEM' && String(value) !== '1') {
        next.DEPRICIATION_METHOD_ID = ''
        next.DEPRICIATION_METHOD_NAME = ''
        next.USEFUL_LIFE = ''
        next.DEPRECIATION_RATE = ''
        next.DEPRECIATION_FREQUENCY = ''
        next.ASSET_NATURE = ''
      }
      if (field === 'IS_SALES_ITEM') {
        if (String(value) !== '1') {
          next.SALES_RATE_TYPE = 'Item wise'
        } else if (!prev.SALES_RATE_TYPE) {
          next.SALES_RATE_TYPE = 'Item wise'
        }
      }
      if (field === 'IS_IMPORT_ITEM' && String(value) !== '1') {
        next.HS_CODE = ''
        next.VAT_RATE_PER = ''
        next.CUSTOM_DUTY_RATE_PER = ''
        next.SUPPLEMENTARY_DUTY_PER = ''
        next.REGULATORY_DUTY_PER = ''
        next.ADVANCE_TAX_PER = ''
        next.ADVANCE_INCOME_TAX_PER = ''
      }
      if (field === 'IS_SET_ITEM') {
        const isSet = String(value) === '1' || String(value).toLowerCase() === 'yes'
        if (isSet && (!prev.ITEM_SETS || prev.ITEM_SETS.length === 0)) {
          next.ITEM_SETS = [
            {
              _key: `new-set-${Date.now()}`,
              ID: '',
              ITEM_ID: '',
              ITEM_NAME: '',
              SORT_ORDER: 1,
              STATUS: '1',
            },
          ]
        }
      }
      return next
    })
    if (field === 'ITEM_NAME') {
      const dupError = checkDuplicateItemName({
        itemName: value,
        existingItems,
        bgId: values.BG_ID || originalRecord?.bgId || sessionGroupId || '1',
        buId: values.BU_ID || originalRecord?.buId || sessionBuId || '1',
        excludeId: id,
      })
      setErrors((prev) => {
        const copy = { ...prev }
        if (dupError) {
          copy.ITEM_NAME = dupError
        } else {
          delete copy.ITEM_NAME
        }
        return copy
      })
    } else if (errors[field]) {
      setErrors((prev) => {
        const copy = { ...prev }
        delete copy[field]
        return copy
      })
    }
  }

  const handleSpecChange = (index, field, value) => {
    setValues((prev) => {
      const list = [...(prev.ITEM_SPECIFICATIONS || [])]
      if (!list[index]) return prev
      const nextRow = { ...list[index], [field]: value }
      if (field === 'IS_WAR_GUAR_APPLICABLE' && value !== 'Warranty' && value !== 'Guarantee') {
        nextRow.WAR_GUAR_DETAILS = ''
        nextRow.WAR_GUAR_NO_OF_DAYS = ''
      }
      list[index] = nextRow
      return { ...prev, ITEM_SPECIFICATIONS: list }
    })
  }

  const handleAddSpecification = () => {
    setValues((prev) => ({
      ...prev,
      ITEM_SPECIFICATIONS: [
        ...(prev.ITEM_SPECIFICATIONS || []),
        {
          ...createDefaultSpecificationRow((prev.ITEM_SPECIFICATIONS || []).length),
          _key: `new-spec-${Date.now()}-${Math.random()}`,
        },
      ],
    }))
  }

  const handleRemoveSpecification = (index) => {
    setValues((prev) => {
      const list = (prev.ITEM_SPECIFICATIONS || []).filter((_, i) => i !== index)
      return {
        ...prev,
        ITEM_SPECIFICATIONS: list.length > 0 ? list : [createDefaultSpecificationRow(0)],
      }
    })
  }

  const handleReorderSpecification = (fromIndex, toIndex) => {
    setValues((prev) => {
      const list = [...(prev.ITEM_SPECIFICATIONS || [])]
      const [moved] = list.splice(fromIndex, 1)
      list.splice(toIndex, 0, moved)
      const reordered = list.map((item, idx) => ({
        ...item,
        SORT_ORDER: idx + 1,
      }))
      return { ...prev, ITEM_SPECIFICATIONS: reordered }
    })
  }

  const handleSpecificationCreated = (newRecord) => {
    if (!newRecord) return

    const newOpt = {
      value: String(newRecord.id),
      label: newRecord.specName || newRecord.name || String(newRecord.id),
      sortOrder: newRecord.sortOrder,
    }

    // Instantly add to specOptions state so all dropdowns have this option
    setSpecOptions((prev) => {
      const filtered = prev.filter((o) => String(o.value) !== String(newOpt.value))
      return [...filtered, newOpt]
    })

    // Also re-sync in background from server
    const effectiveBuId = sessionBuId || values.BU_ID || undefined
    loadItemSpecificationOptions(effectiveBuId)
      .then((opts) => {
        if (Array.isArray(opts) && opts.length > 0) {
          setSpecOptions(opts)
        }
      })
      .catch(() => {})

    // Instantly show in Item Specification drop down field without refreshing the form:
    // If there's an existing empty row, select it there. Otherwise, add a new row with this spec selected.
    setValues((prev) => {
      const list = [...(prev.ITEM_SPECIFICATIONS || [])]
      const emptyIndex = list.findIndex((r) => !r.ITEM_SPEC_ID)
      if (emptyIndex !== -1) {
        list[emptyIndex] = {
          ...list[emptyIndex],
          ITEM_SPEC_ID: String(newRecord.id),
          ITEM_SPEC_NAME: newRecord.specName || '',
          SPEC_NAME: newRecord.specName || '',
        }
        return { ...prev, ITEM_SPECIFICATIONS: list }
      }
      return {
        ...prev,
        ITEM_SPECIFICATIONS: [
          ...list,
          {
            ...createDefaultSpecificationRow(list.length),
            _key: `new-spec-${Date.now()}-${Math.random()}`,
            ITEM_SPEC_ID: String(newRecord.id),
            ITEM_SPEC_NAME: newRecord.specName || '',
            SPEC_NAME: newRecord.specName || '',
          },
        ],
      }
    })
  }

  const handleSetRowChange = (index, field, value) => {
    setValues((prev) => {
      const list = [...(prev.ITEM_SETS || [])]
      if (!list[index]) return prev
      list[index] = { ...list[index], [field]: value }
      return { ...prev, ITEM_SETS: list }
    })
  }

  const handleAddSetRow = () => {
    setValues((prev) => {
      const currentList = prev.ITEM_SETS || []
      return {
        ...prev,
        ITEM_SETS: [
          ...currentList,
          {
            _key: `new-set-${Date.now()}-${Math.random()}`,
            ID: '',
            ITEM_ID: '',
            ITEM_NAME: '',
            SORT_ORDER: currentList.length + 1,
            STATUS: '1',
          },
        ],
      }
    })
  }

  const handleRemoveSetRow = (index) => {
    setValues((prev) => {
      const list = (prev.ITEM_SETS || []).filter((_, i) => i !== index)
      const reordered = list.map((item, idx) => ({
        ...item,
        SORT_ORDER: idx + 1,
      }))
      return { ...prev, ITEM_SETS: reordered }
    })
  }

  const handleReorderSetRows = (fromIndex, toIndex) => {
    setValues((prev) => {
      const list = [...(prev.ITEM_SETS || [])]
      const [moved] = list.splice(fromIndex, 1)
      list.splice(toIndex, 0, moved)
      const reordered = list.map((item, idx) => ({
        ...item,
        SORT_ORDER: idx + 1,
      }))
      return { ...prev, ITEM_SETS: reordered }
    })
  }

  const handleAttributeRateChange = (index, field, value) => {
    setValues((prev) => {
      const list =
        Array.isArray(prev.ITEM_ATTRIBUTE_RATES) && prev.ITEM_ATTRIBUTE_RATES.length > 0
          ? [...prev.ITEM_ATTRIBUTE_RATES]
          : [createDefaultAttributeRateRow(0)]
      if (!list[index]) {
        list[index] = createDefaultAttributeRateRow(index)
      }
      list[index] = { ...list[index], [field]: value }
      return { ...prev, ITEM_ATTRIBUTE_RATES: list }
    })
    if (errors[`ATTR_RATE_${index}`]) {
      setErrors((prev) => {
        const copy = { ...prev }
        delete copy[`ATTR_RATE_${index}`]
        return copy
      })
    }
  }

  const handleAddAttributeRate = () => {
    setValues((prev) => ({
      ...prev,
      ITEM_ATTRIBUTE_RATES: [
        ...(prev.ITEM_ATTRIBUTE_RATES || []),
        createDefaultAttributeRateRow((prev.ITEM_ATTRIBUTE_RATES || []).length),
      ],
    }))
  }

  const handleRemoveAttributeRate = (index) => {
    setValues((prev) => {
      const list = (prev.ITEM_ATTRIBUTE_RATES || []).filter((_, i) => i !== index)
      return {
        ...prev,
        ITEM_ATTRIBUTE_RATES: list.length > 0 ? list : [createDefaultAttributeRateRow(0)],
      }
    })
  }

  const handleReorderAttributeRates = (fromIndex, toIndex) => {
    setValues((prev) => {
      const list = [...(prev.ITEM_ATTRIBUTE_RATES || [])]
      const [moved] = list.splice(fromIndex, 1)
      list.splice(toIndex, 0, moved)
      return { ...prev, ITEM_ATTRIBUTE_RATES: list }
    })
  }

  const handleSalesRateChange = (index, field, value) => {
    setValues((prev) => {
      const list =
        Array.isArray(prev.ITEM_SALES_RATES) && prev.ITEM_SALES_RATES.length > 0
          ? [...prev.ITEM_SALES_RATES]
          : [createDefaultSalesRateRow(0)]
      if (!list[index]) {
        list[index] = createDefaultSalesRateRow(index)
      }
      const updatedRow = { ...list[index], [field]: value }
      list[index] = updatedRow

      const errKey = `SALES_RATE_DATE_${index}`
      if (field === 'FROM_DATE' || field === 'TO_DATE') {
        const fromDate = String(updatedRow.FROM_DATE || '').trim()
        const toDate = String(updatedRow.TO_DATE || '').trim()
        setErrors((currErrs) => {
          const nextErrs = { ...currErrs }
          if (fromDate && toDate && fromDate > toDate) {
            nextErrs[errKey] = 'From Date cannot be greater than To Date'
          } else {
            delete nextErrs[errKey]
          }
          return nextErrs
        })
      }

      return { ...prev, ITEM_SALES_RATES: list }
    })
  }

  const handleAddSalesRate = () => {
    setValues((prev) => ({
      ...prev,
      ITEM_SALES_RATES: [
        ...(prev.ITEM_SALES_RATES || []),
        createDefaultSalesRateRow((prev.ITEM_SALES_RATES || []).length),
      ],
    }))
  }

  const handleRemoveSalesRate = (index) => {
    setValues((prev) => {
      const list = (prev.ITEM_SALES_RATES || []).filter((_, i) => i !== index)
      return {
        ...prev,
        ITEM_SALES_RATES: list.length > 0 ? list : [createDefaultSalesRateRow(0)],
      }
    })
  }

  const handleReorderSalesRates = (fromIndex, toIndex) => {
    setValues((prev) => {
      const list = [...(prev.ITEM_SALES_RATES || [])]
      const [moved] = list.splice(fromIndex, 1)
      list.splice(toIndex, 0, moved)
      return { ...prev, ITEM_SALES_RATES: list }
    })
  }

  const handleValidate = () => {
    const validation = validateItemMaster(values, {
      existingItems,
      bgId: values.BG_ID || originalRecord?.bgId || sessionGroupId || '1',
      buId: values.BU_ID || originalRecord?.buId || sessionBuId || '1',
      excludeId: id,
    })
    if (!validation.isValid) {
      setErrors(validation.errors)
      return false
    }
    setErrors({})
    return true
  }

  const handleSubmit = async (e) => {
    e?.preventDefault?.()
    if (!handleValidate()) return

    const effectiveBgId = values.BG_ID || originalRecord?.bgId || sessionGroupId || '1'
    const effectiveBuId = values.BU_ID || originalRecord?.buId || sessionBuId || '1'

    setSubmitting(true)
    try {
      const payload = mapItemMasterToApi(
        {
          ...values,
          BG_ID: effectiveBgId,
          BU_ID: effectiveBuId,
        },
        originalRecord,
      )
      await itemMasterApi.update(id, payload)
      showSuccess('Item master updated successfully.')
      if (canList) {
        navigate(listPath)
      } else if (canView) {
        navigate(`${listPath}/${id}/view`)
      }
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Unable to update item master.')
      if (msg && msg.toLowerCase().includes('item name')) {
        setErrors((prev) => ({ ...prev, ITEM_NAME: msg }))
      } else if (msg && (msg.toLowerCase().includes('asset no (prefix)') || msg.toLowerCase().includes('asset no (pre fix)'))) {
        setErrors((prev) => ({ ...prev, ASSET_NO_PRE_FIX: msg }))
      }
      showError(msg)
    } finally {
      setSubmitting(false)
    }
  }

  const handleReset = () => {
    if (originalRecord) {
      const mapped = mapItemMasterFromApi(
        originalRecord,
        mapsRef.current.userMap,
        mapsRef.current.empMap,
      )
      const specs =
        Array.isArray(mapped.ITEM_SPECIFICATIONS) && mapped.ITEM_SPECIFICATIONS.length > 0
          ? mapped.ITEM_SPECIFICATIONS
          : [createDefaultSpecificationRow(0)]
      const attrRates =
        Array.isArray(mapped.ITEM_ATTRIBUTE_RATES) && mapped.ITEM_ATTRIBUTE_RATES.length > 0
          ? mapped.ITEM_ATTRIBUTE_RATES
          : [createDefaultAttributeRateRow(0)]
      const salesRates =
        Array.isArray(mapped.ITEM_SALES_RATES) && mapped.ITEM_SALES_RATES.length > 0
          ? mapped.ITEM_SALES_RATES
          : [createDefaultSalesRateRow(0)]
      setValues({
        ...mapped,
        BG_ID: mapped.BG_ID || sessionGroupId || '1',
        BU_ID: mapped.BU_ID || sessionBuId || '1',
        ITEM_SPECIFICATIONS: specs,
        ITEM_ATTRIBUTE_RATES: attrRates,
        ITEM_SALES_RATES: salesRates,
      })
      setAuditLog(mapped.AUDIT_LOG)
    }
    setErrors({})
  }

  if (loading) {
    return (
      <FormPage
        title={'Edit Item Master'}
        backTo={canList ? listPath : undefined}
        backLabel={'Back to List'}
        hideCreate={!canCreate}
        hideActions={true}
      >
        <div className={'p-8 text-center text-gray-500'}>Loading item master details...</div>
      </FormPage>
    )
  }

  return (
    <FormPage
      title={'Edit Item Master'}
      subtitle={`Editing item: ${values.ITEM_NAME || id}`}
      backTo={canList ? listPath : undefined}
      backLabel={'Back to List'}
      createTo={canCreate ? `${listPath}/create` : undefined}
      hideCreate={!canCreate}
      hideActions={true}
    >
      <ItemMasterForm
        values={values}
        errors={errors}
        uomOptions={uomOptions}
        specOptions={specOptions}
        itemOptions={itemOptions}
        deprMethodOptions={deprMethodOptions}
        assetOwnerOptions={assetOwnerOptions}
        categoryOptions={categoryOptions}
        brandOptions={brandOptions}
        storeOptions={storeOptions}
        warehouseOptions={warehouseOptions}
        attributeOptions={attributeOptions}
        auditLog={auditLog}
        submitting={submitting}
        readOnly={false}
        isEdit={true}
        onChange={handleChange}
        onSpecChange={handleSpecChange}
        onAddSpecification={handleAddSpecification}
        onRemoveSpecification={handleRemoveSpecification}
        onReorderSpecification={handleReorderSpecification}
        onSpecificationCreated={handleSpecificationCreated}
        onSetRowChange={handleSetRowChange}
        onAddSetRow={handleAddSetRow}
        onRemoveSetRow={handleRemoveSetRow}
        onReorderSetRows={handleReorderSetRows}
        onAttributeRateChange={handleAttributeRateChange}
        onAddAttributeRate={handleAddAttributeRate}
        onRemoveAttributeRate={handleRemoveAttributeRate}
        onReorderAttributeRates={handleReorderAttributeRates}
        onSalesRateChange={handleSalesRateChange}
        onAddSalesRate={handleAddSalesRate}
        onRemoveSalesRate={handleRemoveSalesRate}
        onReorderSalesRates={handleReorderSalesRates}
        onSubmit={handleSubmit}
        onReset={handleReset}
        onCancel={canList ? () => navigate(listPath) : undefined}
      />
    </FormPage>
  )
}

export default ItemMasterEdit
