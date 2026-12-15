/** @file Mapper between backend asset_book_register entity DTO and frontend form models. */
import { normalizeWarGuarApplicable } from '../../../procure-to-pay/purchase-order/data/purchaseOrderApiMapper'

export function mapAssetBookRegisterFromApi(
  apiData = {},
  references = {},
  userMap = new Map(),
  empMap = new Map(),
  groupMap = new Map(),
  unitMap = new Map(),
) {
  const itemOpt = references.itemOptions?.find(
    (o) => String(o.value) === String(apiData.assetItemId),
  )
  const itemMasterRecord = references.itemMasterByIdMap?.get(String(apiData.assetItemId))
  const catOpt = references.categoryOptions?.find(
    (o) => String(o.value) === String(apiData.assetMajorCategoryId),
  )
  const deptOpt = references.departmentOptions?.find(
    (o) => String(o.value) === String(apiData.assetOwnerId),
  )
  const empOpt = references.employeeOptions?.find(
    (o) => String(o.value) === String(apiData.allocationRefId),
  )
  const supplierOpt = references.supplierOptions?.find(
    (o) => String(o.value) === String(apiData.supplierId),
  )
  const warSupplierOpt = references.supplierOptions?.find(
    (o) => String(o.value) === String(apiData.warProviderSupplierId ?? apiData.war_provider_supplier_id),
  )
  const guarSupplierOpt = references.supplierOptions?.find(
    (o) => String(o.value) === String(apiData.guarProviderSupplierId ?? apiData.guar_provider_supplier_id),
  )

  const createdUserId = String(
    apiData.createdUserId ?? apiData.createdByUserId ?? apiData.created_user_id ?? apiData.CREATED_USER_ID ?? '',
  )
  const createdEmpId = String(
    apiData.createdEmpId ?? apiData.createdEmployeeId ?? apiData.created_emp_id ?? apiData.CREATED_EMP_ID ?? '',
  )
  const updatedUserId = String(
    apiData.updatedUserId ?? apiData.updatedByUserId ?? apiData.updated_user_id ?? apiData.UPDATED_USER_ID ?? '',
  )
  const updatedEmpId = String(
    apiData.updatedEmpId ?? apiData.updatedEmployeeId ?? apiData.updated_emp_id ?? apiData.UPDATED_EMP_ID ?? '',
  )

  const resolvedUnit = itemOpt?.itemUnit || apiData.assetUnit || ''
  const savedSpecs = Array.isArray(apiData.itemSpecifications) ? apiData.itemSpecifications : []
  const savedSpecMap = new Map()
  savedSpecs.forEach((s) => {
    const sItemName = String(s.itemName ?? s.ITEM_NAME ?? s.assetItemName ?? '').trim().toLowerCase()
    const sSpecName = String(s.specName ?? s.SPEC_NAME ?? s.itemSpecName ?? '').trim().toLowerCase()
    const sItemId = String(s.itemId ?? s.ITEM_ID ?? s.assetItemId ?? '').trim()
    const sSpecId = String(s.specId ?? s.SPEC_ID ?? '').trim()
    const sItemSpecId = String(s.itemSpecId ?? s.ITEM_SPEC_ID ?? '').trim()
    if (sItemName && sSpecName) {
      savedSpecMap.set(`${sItemName}::${sSpecName}`, s)
    }
    if (sItemId && sSpecId) {
      savedSpecMap.set(`id::${sItemId}::${sSpecId}`, s)
    }
    if (sItemId && sItemSpecId) {
      savedSpecMap.set(`lookup::${sItemId}::${sItemSpecId}`, s)
    }
  })

  let mappedSpecifications = []
  const templates = itemOpt?.specificationTemplates || []
  if (templates.length > 0) {
    mappedSpecifications = templates.map((tpl) => {
      const nameKey = `${tpl.ITEM_NAME.trim().toLowerCase()}::${tpl.SPEC_NAME.trim().toLowerCase()}`
      const idKey = tpl.ITEM_ID && tpl.SPEC_ID ? `id::${tpl.ITEM_ID}::${tpl.SPEC_ID}` : ''
      const lookupKey = tpl.ITEM_ID && tpl.ITEM_SPEC_ID ? `lookup::${tpl.ITEM_ID}::${tpl.ITEM_SPEC_ID}` : ''
      const saved =
        savedSpecMap.get(nameKey) ||
        (lookupKey ? savedSpecMap.get(lookupKey) : null) ||
        (idKey ? savedSpecMap.get(idKey) : null)
      return {
        ...tpl,
        ID: saved ? String(saved.id ?? saved.ID ?? '') : '',
        ITEM_SPEC_ID: tpl.ITEM_SPEC_ID || (saved ? String(saved.itemSpecId ?? saved.ITEM_SPEC_ID ?? '') : ''),
        SPEC_VALUE: saved
          ? String(saved.itemSpecValue ?? saved.specValue ?? saved.SPEC_VALUE ?? '')
          : '',
        IS_WAR_GUAR_APPLICABLE: normalizeWarGuarApplicable(
          saved
            ? (saved.isWarGuarApplicable ?? saved.IS_WAR_GUAR_APPLICABLE)
            : tpl.IS_WAR_GUAR_APPLICABLE,
        ),
        WAR_GUAR_DETAILS: saved
          ? String(saved.warGuarDetails ?? saved.WAR_GUAR_DETAILS ?? '')
          : String(tpl.WAR_GUAR_DETAILS ?? ''),
        WAR_GUAR_NO_OF_DAYS: saved
          ? (saved.warGuarNoOfDays ?? saved.WAR_GUAR_NO_OF_DAYS) != null
            ? String(saved.warGuarNoOfDays ?? saved.WAR_GUAR_NO_OF_DAYS)
            : ''
          : String(tpl.WAR_GUAR_NO_OF_DAYS ?? ''),
        IS_REQUIRED:
          saved && (saved.isRequired != null || saved.IS_REQUIRED != null)
            ? String(saved.isRequired ?? saved.IS_REQUIRED)
            : tpl.IS_REQUIRED ?? '1',
      }
    })
  } else if (savedSpecs.length > 0) {
    mappedSpecifications = savedSpecs.map((s, idx) => ({
      key: s.key || `saved-${idx}`,
      ID: String(s.id ?? s.ID ?? ''),
      ITEM_SET_ID: String(s.itemSetId ?? s.ITEM_SET_ID ?? ''),
      ITEM_ID: String(s.assetItemId ?? s.itemId ?? s.ITEM_ID ?? ''),
      ITEM_NAME: String(s.assetItemName ?? s.itemName ?? s.ITEM_NAME ?? ''),
      ITEM_SPEC_ID: String(s.itemSpecId ?? s.ITEM_SPEC_ID ?? ''),
      SPEC_ID: String(s.specId ?? s.SPEC_ID ?? ''),
      SPEC_NAME: String(s.itemSpecName ?? s.specName ?? s.SPEC_NAME ?? ''),
      SPEC_VALUE: String(s.itemSpecValue ?? s.specValue ?? s.SPEC_VALUE ?? ''),
      IS_WAR_GUAR_APPLICABLE: normalizeWarGuarApplicable(
        s.isWarGuarApplicable ?? s.IS_WAR_GUAR_APPLICABLE,
      ),
      WAR_GUAR_DETAILS: String(s.warGuarDetails ?? s.WAR_GUAR_DETAILS ?? ''),
      WAR_GUAR_NO_OF_DAYS:
        (s.warGuarNoOfDays ?? s.WAR_GUAR_NO_OF_DAYS) != null
          ? String(s.warGuarNoOfDays ?? s.WAR_GUAR_NO_OF_DAYS)
          : '',
      IS_REQUIRED:
        s.isRequired != null || s.IS_REQUIRED != null
          ? String(s.isRequired ?? s.IS_REQUIRED)
          : '1',
    }))
  }

  return {
    ID: apiData.id ? String(apiData.id) : '',
    BG_ID: apiData.bgId ? String(apiData.bgId) : '',
    BU_ID: apiData.buId ? String(apiData.buId) : '',

    ASSET_ITEM_ID: apiData.assetItemId ? String(apiData.assetItemId) : '',
    ASSET_ITEM_NAME:
      itemOpt?.label ||
      itemMasterRecord?.itemName ||
      itemMasterRecord?.item_name ||
      (apiData.assetItemId ? `Item #${apiData.assetItemId}` : ''),

    ASSET_NO: apiData.assetNo || '',
    ASSET_UNIT: resolvedUnit,
    IS_SET_ITEM:
      apiData.isSetItem != null
        ? Number(apiData.isSetItem)
        : itemOpt?.isSetItem != null
          ? Number(itemOpt.isSetItem)
          : itemMasterRecord?.isSetItem != null
            ? Number(itemMasterRecord.isSetItem)
            : 0,

    ASSET_MAJOR_CATEGORY_ID:
      itemOpt?.assetMajorCategoryId ||
      (apiData.assetMajorCategoryId ? String(apiData.assetMajorCategoryId) : ''),
    ASSET_MAJOR_CATEGORY_NAME:
      itemOpt?.assetMajorCategoryName ||
      catOpt?.label ||
      (apiData.assetMajorCategoryId ? `Category #${apiData.assetMajorCategoryId}` : ''),

    ASSET_OWNER_ID:
      itemOpt?.assetOwnerId || (apiData.assetOwnerId ? String(apiData.assetOwnerId) : ''),
    ASSET_OWNER_NAME:
      itemOpt?.assetOwnerName ||
      deptOpt?.label ||
      (apiData.assetOwnerId ? `Department #${apiData.assetOwnerId}` : ''),

    ALLOCATION_TYPE: apiData.allocationType || '',
    ALLOCATION_REF_ID: apiData.allocationRefId ? String(apiData.allocationRefId) : '',
    ALLOCATION_REF_NAME: (() => {
      const refId = String(apiData.allocationRefId ?? '')
      if (!refId) return ''
      const aType = String(apiData.allocationType || '').trim().toLowerCase()
      if (aType.includes('store')) {
        const store = references.storeOptions?.find((o) => String(o.value) === refId)
        return store?.label || references.storeMap?.get(refId) || `Store #${refId}`
      }
      if (aType.includes('location')) {
        const loc = references.locationOptions?.find((o) => String(o.value) === refId)
        return loc?.label || references.locationMap?.get(refId) || `Location #${refId}`
      }
      if (aType.includes('department')) {
        const dept = references.departmentOptions?.find((o) => String(o.value) === refId)
        return dept?.label || references.departmentNameMap?.get(refId) || `Department #${refId}`
      }
      const emp = references.employeeOptions?.find((o) => String(o.value) === refId)
      return emp?.label || empOpt?.label || empMap.get(refId) || `Employee #${refId}`
    })(),

    USAGE_STATUS: apiData.usageStatus || '',
    ASSET_CONDITION: apiData.assetCondition || '',
    ASSET_STATUS: apiData.assetStatus || '',
    ALLOCATION_DATE: apiData.allocationDate || '',

    PURCHASE_MRR_ID: apiData.purchaseMrrId != null ? String(apiData.purchaseMrrId) : '',
    SAVED_PURCHASE_MRR_ID: apiData.purchaseMrrId != null ? String(apiData.purchaseMrrId) : '',
    MR_NO: apiData.mrNo || '',
    PURCHASE_ORDER_ID: apiData.purchaseOrderId != null ? String(apiData.purchaseOrderId) : '',
    PURCHASE_ORDER_NO: apiData.purchaseOrderNo || '',
    SUPPLIER_ID: apiData.supplierId ? String(apiData.supplierId) : '',
    SUPPLIER_NAME:
      supplierOpt?.label || (apiData.supplierId ? `Supplier #${apiData.supplierId}` : ''),
    RECEIVED_DATE: apiData.receivedDate || '',

    // Warrant Information
    WAR_COVERAGE: apiData.warCoverage || apiData.war_coverage || 'No',
    WAR_PROVIDER_TYPE: apiData.warProviderType || apiData.war_provider_type || '',
    WAR_PROVIDER_SUPPLIER_ID:
      apiData.warProviderSupplierId != null
        ? String(apiData.warProviderSupplierId)
        : apiData.war_provider_supplier_id != null
          ? String(apiData.war_provider_supplier_id)
          : '',
    WAR_PROVIDER_SUPPLIER_NAME:
      warSupplierOpt?.label ||
      (apiData.warProviderSupplierId ? `Supplier #${apiData.warProviderSupplierId}` : ''),
    WAR_REF_NO: apiData.warRefNo || apiData.war_ref_no || '',
    WAR_TERMS: apiData.warTerms || apiData.war_terms || '',
    WAR_STATUS: apiData.warStatus || apiData.war_status || 'Active',

    // Guarantee Information
    GUAR_COVERAGE: apiData.guarCoverage || apiData.guar_coverage || 'No',
    GUAR_PROVIDER_TYPE: apiData.guarProviderType || apiData.guar_provider_type || '',
    GUAR_PROVIDER_SUPPLIER_ID:
      apiData.guarProviderSupplierId != null
        ? String(apiData.guarProviderSupplierId)
        : apiData.guar_provider_supplier_id != null
          ? String(apiData.guar_provider_supplier_id)
          : '',
    GUAR_PROVIDER_SUPPLIER_NAME:
      guarSupplierOpt?.label ||
      (apiData.guarProviderSupplierId ? `Supplier #${apiData.guarProviderSupplierId}` : ''),
    GUAR_REF_NO: apiData.guarRefNo || apiData.guar_ref_no || '',
    GUAR_TERMS: apiData.guarTerms || apiData.guar_terms || '',
    GUAR_STATUS: apiData.guarStatus || apiData.guar_status || 'Active',

    // Asset Accounting
    ASSET_VALUE:
      apiData.assetValue != null
        ? String(apiData.assetValue)
        : apiData.asset_value != null
          ? String(apiData.asset_value)
          : '',
    SALVAGE_VALUE:
      apiData.salvageValue != null
        ? String(apiData.salvageValue)
        : apiData.salvage_value != null
          ? String(apiData.salvage_value)
          : '0',
    DEPRICIATION_VALUE:
      apiData.depriciationValue != null
        ? String(apiData.depriciationValue)
        : apiData.depriciation_value != null
          ? String(apiData.depriciation_value)
          : '',
    DEPRICIATION_METHOD_ID:
      apiData.depriciationMethodId != null
        ? String(apiData.depriciationMethodId)
        : apiData.depriciation_method_id != null
          ? String(apiData.depriciation_method_id)
          : itemOpt?.depriMethodId || itemOpt?.assetMajorCategoryId || '',
    DEPRICIATION_METHOD_NAME:
      itemOpt?.depriMethodName ||
      references.categoryMap?.get(String(apiData.depriciationMethodId || apiData.assetMajorCategoryId || ''))?.depriMethodName ||
      'Straight Line Method',
    DEPRICIATION_RATE:
      itemOpt?.depriPercentage
        ? `${itemOpt.depriPercentage}%`
        : references.categoryMap?.get(String(apiData.depriciationMethodId || apiData.assetMajorCategoryId || ''))?.depriPercentage
          ? `${references.categoryMap.get(String(apiData.depriciationMethodId || apiData.assetMajorCategoryId)).depriPercentage}%`
          : '',
    DEPRICIATION_FREQUENCY:
      apiData.depriciationFrequency || apiData.depriciation_frequency || 'Monthly',
    USEFUL_LIFE:
      apiData.usefulLife != null
        ? String(apiData.usefulLife)
        : apiData.useful_life != null
          ? String(apiData.useful_life)
          : itemOpt?.depriLife || '',
    DEPRICIATION_START_DATE:
      apiData.depriciationStartDate || apiData.depriciation_start_date || '',
    DEPRICIATION_END_DATE:
      apiData.depriciationEndDate || apiData.depriciation_end_date || '',
    DEPRICIATION_STATUS: 'Not Started',
    ACCUMULATED_DEPRICIATION:
      apiData.accumulatedDepriciation != null
        ? String(apiData.accumulatedDepriciation)
        : apiData.accumulated_depriciation != null
          ? String(apiData.accumulated_depriciation)
          : '0.00',
    ASSET_BOOK_VALUE:
      apiData.assetBookValue != null
        ? String(apiData.assetBookValue)
        : apiData.asset_book_value != null
          ? String(apiData.asset_book_value)
          : (apiData.assetValue != null ? String(apiData.assetValue) : ''),
    ASSET_APPROVAL_STATUS:
      apiData.assetApprovalStatus || apiData.asset_approval_status || 'Draft',

    ITEM_SPECIFICATIONS: mappedSpecifications,

    ALLOCATION_HISTORY: (apiData.allocationHistory || apiData.allocation_history || [])
      .map((h, idx) => {
        const allocRefId = h.allocationRefId ?? h.allocation_ref_id ?? ''
        const fromDateStr = h.fromDate || h.from_date || ''
        const toDateStr = h.toDate || h.to_date || ''
        let computedDuration = h.duration || ''
        if (!toDateStr && fromDateStr) {
          const from = new Date(`${fromDateStr}T00:00:00`)
          if (!Number.isNaN(from.getTime())) {
            const now = new Date()
            const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
            const diffDays = Math.max(0, Math.floor((today - from) / (1000 * 60 * 60 * 24)))
            computedDuration = diffDays === 1 ? '1 Day' : `${diffDays} Days`
          }
        }
        return {
          key: h.id ? `alloc-${h.id}` : `alloc-idx-${idx}`,
          ID: h.id ? String(h.id) : '',
          ALLOCATION_TYPE: h.allocationType || h.allocation_type || '',
          ALLOCATION_REF_ID: allocRefId !== '' ? String(allocRefId) : '',
          REFERENCE_NAME:
            h.referenceName ||
            h.reference_name ||
            (allocRefId !== '' ? empMap.get(String(allocRefId)) : '') ||
            (allocRefId !== '' ? `Ref #${allocRefId}` : '-'),
          USAGES_STATUS: h.usagesStatus || h.usages_status || '',
          ASSET_CONDITION: h.assetCondition || h.asset_condition || '',
          FROM_DATE: fromDateStr,
          TO_DATE: toDateStr,
          DURATION: computedDuration,
          ASSET_STATUS: h.assetStatus || h.asset_status || '',
          STATUS: h.status != null ? String(h.status) : '1',
        }
      })
      .sort((a, b) => {
        const dateCmp = String(b.FROM_DATE || '').localeCompare(String(a.FROM_DATE || ''))
        if (dateCmp !== 0) return dateCmp
        return Number(b.ID || 0) - Number(a.ID || 0)
      }),

    REMARKS_HISTORY: (apiData.remarksHistory || apiData.remarks_history || []).map((r, idx) => ({
      key: r.id ? `rem-${r.id}` : `rem-idx-${idx}`,
      ID: r.id ? String(r.id) : '',
      REMARKS_DATE: r.remarksDate || r.remarks_date || '',
      REMARKS_IN_DETAILS: r.remarksInDetails || r.remarks_in_details || '',
      REMARKS_SOURCES: r.remarksSources || r.remarks_sources || '',
    })),

    GROUP_NAME: groupMap.get(String(apiData.bgId)) || '',
    BUSINESS_UNIT: unitMap.get(String(apiData.buId)) || '',

    STATUS: apiData.status != null ? String(apiData.status) : '1',

    // Audit Info
    CREATED_USER_ID: createdUserId,
    CREATED_USER_NAME:
      userMap.get(createdUserId) ||
      apiData.createdUserName ||
      apiData.CREATED_USER_NAME ||
      createdUserId,
    CREATED_EMP_ID: createdEmpId,
    CREATED_EMP_NAME:
      empMap.get(createdEmpId) ||
      apiData.createdEmpName ||
      apiData.CREATED_EMP_NAME ||
      createdEmpId,
    CREATED_DATETIME:
      apiData.createdDatetime ??
      apiData.createdDateTime ??
      apiData.created_datetime ??
      apiData.CREATED_DATETIME ??
      '',
    CREATED_APP: apiData.createdApp ?? apiData.created_app ?? apiData.CREATED_APP ?? '',

    UPDATED_USER_ID: updatedUserId,
    UPDATED_USER_NAME:
      userMap.get(updatedUserId) ||
      apiData.updatedUserName ||
      apiData.UPDATED_USER_NAME ||
      updatedUserId,
    UPDATED_EMP_ID: updatedEmpId,
    UPDATED_EMP_NAME:
      empMap.get(updatedEmpId) ||
      apiData.updatedEmpName ||
      apiData.UPDATED_EMP_NAME ||
      updatedEmpId,
    UPDATED_DATETIME:
      apiData.updatedDatetime ??
      apiData.updatedDateTime ??
      apiData.updated_datetime ??
      apiData.UPDATED_DATETIME ??
      '',
    UPDATED_APP: apiData.updatedApp ?? apiData.updated_app ?? apiData.UPDATED_APP ?? '',
  }
}

export function mapAssetBookRegisterToApi(formValues, context = {}) {
  return {
    id: formValues.ID ? Number(formValues.ID) : undefined,
    bgId: Number(context.bgId || formValues.BG_ID || 0),
    buId: Number(context.buId || formValues.BU_ID || 0),

    assetItemId: formValues.ASSET_ITEM_ID ? Number(formValues.ASSET_ITEM_ID) : null,
    assetNo: (formValues.ASSET_NO || '').trim() || null,
    isSetItem: Number(formValues.IS_SET_ITEM) === 1 ? 1 : 0,
    assetMajorCategoryId: formValues.ASSET_MAJOR_CATEGORY_ID
      ? Number(formValues.ASSET_MAJOR_CATEGORY_ID)
      : null,
    assetOwnerId: formValues.ASSET_OWNER_ID ? Number(formValues.ASSET_OWNER_ID) : null,

    allocationType: (formValues.ALLOCATION_TYPE || '').trim() || null,
    allocationRefId: formValues.ALLOCATION_REF_ID
      ? Number(formValues.ALLOCATION_REF_ID)
      : null,
    usageStatus: (formValues.USAGE_STATUS || '').trim() || null,
    assetCondition: (formValues.ASSET_CONDITION || '').trim() || null,
    assetStatus: (formValues.ASSET_STATUS || '').trim() || null,
    allocationDate: formValues.ALLOCATION_DATE || null,

    purchaseMrrId: formValues.PURCHASE_MRR_ID ? Number(formValues.PURCHASE_MRR_ID) : null,
    purchaseOrderId: formValues.PURCHASE_ORDER_ID ? Number(formValues.PURCHASE_ORDER_ID) : null,
    purchaseOrderNo: (formValues.PURCHASE_ORDER_NO || '').trim() || null,
    supplierId: formValues.SUPPLIER_ID ? Number(formValues.SUPPLIER_ID) : null,
    receivedDate: formValues.RECEIVED_DATE || null,

    // Warrant Information
    warCoverage: (formValues.WAR_COVERAGE || '').trim() || null,
    warProviderType: (formValues.WAR_PROVIDER_TYPE || '').trim() || null,
    warProviderSupplierId: formValues.WAR_PROVIDER_SUPPLIER_ID
      ? Number(formValues.WAR_PROVIDER_SUPPLIER_ID)
      : null,
    warRefNo: (formValues.WAR_REF_NO || '').trim() || null,
    warTerms: (formValues.WAR_TERMS || '').trim() || null,
    warStatus: (formValues.WAR_STATUS || '').trim() || null,

    // Guarantee Information
    guarCoverage: (formValues.GUAR_COVERAGE || '').trim() || null,
    guarProviderType: (formValues.GUAR_PROVIDER_TYPE || '').trim() || null,
    guarProviderSupplierId: formValues.GUAR_PROVIDER_SUPPLIER_ID
      ? Number(formValues.GUAR_PROVIDER_SUPPLIER_ID)
      : null,
    guarRefNo: (formValues.GUAR_REF_NO || '').trim() || null,
    guarTerms: (formValues.GUAR_TERMS || '').trim() || null,
    guarStatus: (formValues.GUAR_STATUS || '').trim() || null,

    // Asset Accounting
    assetValue:
      formValues.ASSET_VALUE !== '' && formValues.ASSET_VALUE != null
        ? Number(formValues.ASSET_VALUE)
        : null,
    salvageValue:
      formValues.SALVAGE_VALUE !== '' && formValues.SALVAGE_VALUE != null
        ? Number(formValues.SALVAGE_VALUE)
        : null,
    depriciationValue:
      formValues.DEPRICIATION_VALUE !== '' && formValues.DEPRICIATION_VALUE != null
        ? Number(formValues.DEPRICIATION_VALUE)
        : null,
    depriciationMethodId: formValues.DEPRICIATION_METHOD_ID
      ? Number(formValues.DEPRICIATION_METHOD_ID)
      : formValues.ASSET_MAJOR_CATEGORY_ID
        ? Number(formValues.ASSET_MAJOR_CATEGORY_ID)
        : null,
    depriciationFrequency: (formValues.DEPRICIATION_FREQUENCY || '').trim() || null,
    usefulLife:
      formValues.USEFUL_LIFE !== '' && formValues.USEFUL_LIFE != null
        ? Number(formValues.USEFUL_LIFE)
        : null,
    depriciationStartDate: formValues.DEPRICIATION_START_DATE || null,
    depriciationEndDate: formValues.DEPRICIATION_END_DATE || null,
    accumulatedDepriciation:
      formValues.ACCUMULATED_DEPRICIATION !== '' && formValues.ACCUMULATED_DEPRICIATION != null
        ? Number(formValues.ACCUMULATED_DEPRICIATION)
        : null,
    assetBookValue:
      formValues.ASSET_BOOK_VALUE !== '' && formValues.ASSET_BOOK_VALUE != null
        ? Number(formValues.ASSET_BOOK_VALUE)
        : null,
    assetApprovalStatus: (formValues.ASSET_APPROVAL_STATUS || '').trim() || 'Draft',

    itemSpecifications:
      Array.isArray(formValues.ITEM_SPECIFICATIONS) && formValues.ITEM_SPECIFICATIONS.length > 0
        ? formValues.ITEM_SPECIFICATIONS.map((row, idx) => {
            const rawItemId = row.ITEM_ID ?? row.assetItemId ?? row.itemId
            const parsedItemId = Number(rawItemId)
            const assetItemId = Number.isFinite(parsedItemId) && parsedItemId > 0 ? parsedItemId : null

            const rawSpecId = row.ITEM_SPEC_ID ?? row.itemSpecId
            const parsedSpecId = Number(rawSpecId)
            const itemSpecId = Number.isFinite(parsedSpecId) && parsedSpecId > 0 ? parsedSpecId : null
            const warGuarType = normalizeWarGuarApplicable(
              row.IS_WAR_GUAR_APPLICABLE ?? row.isWarGuarApplicable,
            )
            const isApplicable = warGuarType === 'Warranty' || warGuarType === 'Guarantee'
            const rawDays = row.WAR_GUAR_NO_OF_DAYS ?? row.warGuarNoOfDays
            const parsedDays =
              isApplicable && rawDays !== '' && rawDays != null && !Number.isNaN(Number(rawDays))
                ? Number(rawDays)
                : null

            return {
              id: row.ID ? Number(row.ID) : null,
              assetBookId: formValues.ID ? Number(formValues.ID) : null,
              slNo: idx + 1,
              assetItemId,
              assetItemName: row.ITEM_NAME || row.assetItemName || row.itemName || '',
              itemSpecId,
              itemSpecName: row.SPEC_NAME || row.itemSpecName || row.specName || '',
              itemSpecValue: String(row.SPEC_VALUE ?? row.itemSpecValue ?? row.specValue ?? '').trim(),
              isRequired: String(row.IS_REQUIRED ?? row.isRequired ?? '1') === '1' ? 1 : 0,
              isWarGuarApplicable: warGuarType,
              warGuarDetails: isApplicable
                ? String(row.WAR_GUAR_DETAILS ?? row.warGuarDetails ?? '').trim() || null
                : null,
              warGuarNoOfDays: parsedDays,

              // Keep legacy aliases for any existing UI consumers:
              key: row.key || '',
              itemSetId: row.ITEM_SET_ID || row.itemSetId || '',
              itemName: row.ITEM_NAME || row.assetItemName || row.itemName || '',
              specId: row.SPEC_ID || row.specId || '',
              specName: row.SPEC_NAME || row.itemSpecName || row.specName || '',
              specValue: String(row.SPEC_VALUE ?? row.itemSpecValue ?? row.specValue ?? '').trim(),
            }
          })
        : [],

    status: formValues.STATUS != null ? Number(formValues.STATUS) : 1,
  }
}
