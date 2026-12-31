/**
 * @file Item Master Create page.
 */
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getApiErrorMessage } from '../../../../api/errors'
import useAuth from '../../../../auth/useAuth'
import useMenuPermissions from '../../../../auth/useMenuPermissions'
import FormPage from '../../../../components/shared/FormPage'
import { showError, showSuccess } from '../../../../components/shared/actionAlerts'
import { itemUomsApi } from '../../item-uom/api/itemUomApi'
import { itemMasterApi } from '../api/itemMasterApi'
import ItemMasterForm from '../components/ItemMasterForm'
import { mapItemMasterToApi } from '../data/itemMasterApiMapper'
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

function ItemMasterCreate() {
  const navigate = useNavigate()
  const { session } = useAuth()
  const { canList } = useMenuPermissions(listPath)
  const sessionGroupId = String(session?.bgId ?? session?.businessGroupId ?? '').trim()
  const sessionBuId = String(session?.buId ?? session?.businessUnitId ?? '').trim()
  const sessionGroupName = session?.groupName || session?.businessGroupName || ''
  const sessionBuName = session?.businessUnitName || session?.buName || ''

  const [values, setValues] = useState(() => ({
    ...initialItemMasterValues,
    BG_ID: sessionGroupId || '1',
    BU_ID: sessionBuId || '1',
    GROUP_NAME: sessionGroupName,
    BUSINESS_UNIT: sessionBuName,
  }))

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

  // Ensure BG_ID and BU_ID are populated whenever session updates
  useEffect(() => {
    if (sessionGroupId || sessionBuId) {
      setValues((prev) => ({
        ...prev,
        BG_ID: prev.BG_ID || sessionGroupId || '1',
        BU_ID: prev.BU_ID || sessionBuId || '1',
        GROUP_NAME: prev.GROUP_NAME || sessionGroupName,
        BUSINESS_UNIT: prev.BUSINESS_UNIT || sessionBuName,
      }))
    }
  }, [sessionGroupId, sessionBuId, sessionGroupName, sessionBuName])

  // Load UOM options from item_uom
  useEffect(() => {
    let active = true
    const effectiveBuId = sessionBuId || values.BU_ID || undefined
    itemUomsApi
      .list(effectiveBuId)
      .then((data) => {
        if (!active) return
        const list = Array.isArray(data) ? data : data?.content || data?.data || []
        const options = list
          .filter((u) => String(u.status ?? '1') !== '0')
          .map((u) => ({
            value: String(u.id),
            label: u.unitName || u.name || String(u.id),
          }))
        setUomOptions(options)
      })
      .catch(() => {})

    return () => {
      active = false
    }
  }, [sessionBuId, values.BU_ID])

  // Load specification options from asset_lookup_value & item_specification
  useEffect(() => {
    let active = true
    const effectiveBuId = sessionBuId || values.BU_ID || undefined
    loadItemSpecificationOptions(effectiveBuId)
      .then((opts) => {
        if (active) setSpecOptions(opts)
      })
      .catch(() => {})

    return () => {
      active = false
    }
  }, [sessionBuId, values.BU_ID])

  // Load active Item Attribute options (bg_id, bu_id wise)
  useEffect(() => {
    let active = true
    const effectiveBuId = sessionBuId || values.BU_ID || undefined
    const effectiveBgId = sessionGroupId || values.BG_ID || undefined
    loadItemAttributeOptions(effectiveBuId, effectiveBgId)
      .then((opts) => {
        if (active) setAttributeOptions(opts)
      })
      .catch(() => {})

    return () => {
      active = false
    }
  }, [sessionBuId, sessionGroupId, values.BU_ID, values.BG_ID])

  // Load lookup options for Depreciation Method, Item Category, Item Store, and Item Warehouse
  useEffect(() => {
    let active = true
    const effectiveBuId = sessionBuId || values.BU_ID || undefined
    const effectiveBgId = sessionGroupId || values.BG_ID || undefined

    Promise.all([
      loadDepreciationMethodOptions(effectiveBuId),
      loadAssetOwnerOptions(effectiveBuId, effectiveBgId),
      loadItemCategoryOptions(effectiveBuId),
      loadItemBrandOptions(effectiveBuId, effectiveBgId),
      loadItemStoreOptions(effectiveBuId, effectiveBgId),
      loadItemWarehouseOptions(effectiveBuId, effectiveBgId),
    ])
      .then(([deprOpts, ownerOpts, catOpts, brandOpts, storeOpts, warehouseOpts]) => {
        if (!active) return
        setDeprMethodOptions(deprOpts)
        setAssetOwnerOptions(ownerOpts)
        setCategoryOptions(catOpts)
        setBrandOptions(brandOpts)
        setStoreOptions(storeOpts)
        setWarehouseOptions(warehouseOpts)
      })
      .catch(() => {})

    return () => {
      active = false
    }
  }, [sessionBuId, sessionGroupId, values.BU_ID, values.BG_ID])

  // Load item master records for Item Set dropdown & instant duplicate Item Name validation (bg_id, bu_id wise)
  useEffect(() => {
    let active = true
    const effectiveBgId = sessionGroupId || values.BG_ID || undefined
    const effectiveBuId = sessionBuId || values.BU_ID || undefined

    const params = {}
    if (effectiveBgId) params.bgId = effectiveBgId
    if (effectiveBuId) params.buId = effectiveBuId

    itemMasterApi
      .list(params)
      .then((data) => {
        if (!active) return
        const list = Array.isArray(data) ? data : data?.content || data?.data || []
        const scopedList = list.filter((item) => {
          const matchesBg = !effectiveBgId || String(item.bgId) === String(effectiveBgId)
          const matchesBu = !effectiveBuId || String(item.buId) === String(effectiveBuId)
          return matchesBg && matchesBu
        })
        setExistingItems(scopedList)

        const options = scopedList
          .filter((item) => {
            const isActive = String(item.status ?? '1') === '1'
            const isNotSet = String(item.isSetItem ?? '0') === '0'
            return isActive && isNotSet
          })
          .map((item) => ({
            value: String(item.id),
            label: item.itemName || item.name || String(item.id),
          }))
        setItemOptions(options)
      })
      .catch(() => {})

    return () => {
      active = false
    }
  }, [sessionGroupId, sessionBuId, values.BG_ID, values.BU_ID])

  // Re-check Item Name immediately if scoped items or bg_id/bu_id finish updating while user already typed a value
  useEffect(() => {
    if (!String(values.ITEM_NAME || '').trim()) return
    const effectiveBgId = values.BG_ID || sessionGroupId || '1'
    const effectiveBuId = values.BU_ID || sessionBuId || '1'
    const dupMsg = checkDuplicateItemName({
      itemName: values.ITEM_NAME,
      existingItems,
      bgId: effectiveBgId,
      buId: effectiveBuId,
    })
    setErrors((prev) => {
      if (dupMsg) {
        if (prev.ITEM_NAME === dupMsg) return prev
        return { ...prev, ITEM_NAME: dupMsg }
      }
      if (!prev.ITEM_NAME || !prev.ITEM_NAME.includes('already exists')) return prev
      const copy = { ...prev }
      delete copy.ITEM_NAME
      return copy
    })
  }, [existingItems, values.ITEM_NAME, values.BG_ID, values.BU_ID, sessionGroupId, sessionBuId])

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
        bgId: values.BG_ID || sessionGroupId || '1',
        buId: values.BU_ID || sessionBuId || '1',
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
      bgId: values.BG_ID || sessionGroupId || '1',
      buId: values.BU_ID || sessionBuId || '1',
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

    const effectiveBgId = values.BG_ID || sessionGroupId || '1'
    const effectiveBuId = values.BU_ID || sessionBuId || '1'

    setSubmitting(true)
    try {
      const payload = mapItemMasterToApi({
        ...values,
        BG_ID: effectiveBgId,
        BU_ID: effectiveBuId,
      })
      await itemMasterApi.create(payload)
      showSuccess('Item master created successfully.')
      if (canList) {
        navigate(listPath)
      } else {
        handleReset()
      }
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Unable to create item master.')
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
    setValues({
      ...initialItemMasterValues,
      BG_ID: sessionGroupId || '1',
      BU_ID: sessionBuId || '1',
      GROUP_NAME: sessionGroupName,
      BUSINESS_UNIT: sessionBuName,
      UOM_ID: '',
      ITEM_SETS: [],
      ITEM_SPECIFICATIONS: [createDefaultSpecificationRow(0)],
      ITEM_ATTRIBUTE_RATES: [createDefaultAttributeRateRow(0)],
      ITEM_SALES_RATES: [createDefaultSalesRateRow(0)],
    })
    setErrors({})
  }

  return (
    <FormPage
      title={'Create Item Master'}
      subtitle={'Define a new item master with units and attributes'}
      backTo={canList ? listPath : undefined}
      backLabel={'Back to List'}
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
        submitting={submitting}
        readOnly={false}
        isEdit={false}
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

export default ItemMasterCreate
