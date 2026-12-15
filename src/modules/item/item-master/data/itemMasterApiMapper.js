/**
 * @file Data mapper for Item Master between API and UI state.
 */

function resolveAuditActor(id, directDisplay, lookupMap) {
  const directStr = directDisplay ? String(directDisplay).trim() : ''
  if (directStr && directStr.includes(':')) {
    return directStr
  }
  if (id != null && id !== '') {
    const key = String(id)
    const lookedUp = lookupMap?.get?.(key)
    if (lookedUp) return String(lookedUp)
  }
  if (directStr) return directStr
  if (id != null && id !== '') return String(id)
  return '-'
}

function formatEmployeeAuditDisplay(code, name) {
  const cleanCode = String(code ?? '').trim()
  const cleanName = String(name ?? '').trim()
  if (cleanCode && cleanName) return `${cleanCode}: ${cleanName}`
  return cleanCode || cleanName || ''
}

export function mapItemMasterFromApi(
  item = {},
  userNames = new Map(),
  employeeNames = new Map(),
) {
  if (!item) return null

  const createdUserId =
    item.createdUserId ??
    item.createdByUserId ??
    item.CREATED_USER_ID ??
    ''
  const createdEmpId =
    item.createdEmpId ??
    item.createdEmployeeId ??
    item.CREATED_EMP_ID ??
    ''
  const updatedUserId =
    item.updatedUserId ??
    item.updatedByUserId ??
    item.UPDATED_USER_ID ??
    ''
  const updatedEmpId =
    item.updatedEmpId ??
    item.updatedEmployeeId ??
    item.UPDATED_EMP_ID ??
    ''

  const directCreatedEmpDisplay = formatEmployeeAuditDisplay(
    item.createdEmployeeCode ?? item.createdEmpCode ?? item.CREATED_EMPLOYEE_CODE,
    item.createdEmployeeName ?? item.createdEmpName ?? item.CREATED_EMPLOYEE_NAME,
  )
  const directUpdatedEmpDisplay = formatEmployeeAuditDisplay(
    item.updatedEmployeeCode ?? item.updatedEmpCode ?? item.UPDATED_EMPLOYEE_CODE,
    item.updatedEmployeeName ?? item.updatedEmpName ?? item.UPDATED_EMPLOYEE_NAME,
  )

  const createdUserName = resolveAuditActor(
    createdUserId,
    item.createdUserName ?? item.createdByUserName ?? item.CREATED_USER_NAME,
    userNames,
  )
  const createdEmpName = resolveAuditActor(
    createdEmpId,
    directCreatedEmpDisplay || item.createdEmpName,
    employeeNames,
  )
  const updatedUserName = resolveAuditActor(
    updatedUserId,
    item.updatedUserName ?? item.updatedByUserName ?? item.UPDATED_USER_NAME,
    userNames,
  )
  const updatedEmpName = resolveAuditActor(
    updatedEmpId,
    directUpdatedEmpDisplay || item.updatedEmpName,
    employeeNames,
  )

  const createdDatetime =
    item.createdDatetime ??
    item.createdDateTime ??
    item.createdAt ??
    item.CREATED_DATETIME ??
    ''
  const updatedDatetime =
    item.updatedDatetime ??
    item.updatedDateTime ??
    item.updatedAt ??
    item.UPDATED_DATETIME ??
    ''

  const createdApp = item.createdApp ?? item.createdFrom ?? item.CREATED_APP ?? '-'
  const updatedApp = item.updatedApp ?? item.updatedFrom ?? item.UPDATED_APP ?? '-'
  const statusStr = item.status !== undefined && item.status !== null ? String(item.status) : '1'

  return {
    ID: item.id != null ? String(item.id) : '',
    BG_ID: item.bgId != null ? String(item.bgId) : '',
    BU_ID: item.buId != null ? String(item.buId) : '',
    GROUP_NAME: item.groupName || item.businessGroupName || item.GROUP_NAME || '',
    BUSINESS_UNIT: item.businessUnitName || item.businessUnit || item.BUSINESS_UNIT || '',

    ITEM_NAME: item.itemName || '',
    UOM_ID: item.uomId != null ? String(item.uomId) : '',
    UOM_NAME: item.uomName || item.itemUnit || '',
    IS_ASSET_ITEM: String(item.isAssetItem ?? '0'),
    IS_SALES_ITEM: String(item.isSalesItem ?? '0'),
    SALES_RATE_TYPE: item.salesRateType || 'Item wise',
    IS_IMPORT_ITEM: String(item.isImportItem ?? '0'),
    IS_SET_ITEM: String(item.isSetItem ?? '0'),

    DEPRICIATION_METHOD_ID: item.depriciationMethodId != null ? String(item.depriciationMethodId) : '',
    DEPRICIATION_METHOD_NAME: item.depriciationMethodName || '',
    USEFUL_LIFE: item.usefulLife != null ? String(item.usefulLife) : '',
    DEPRECIATION_RATE: item.depreciationRate != null ? String(item.depreciationRate) : '',
    DEPRECIATION_FREQUENCY: item.depreciationFrequency || '',
    ASSET_NATURE: item.assetNature || '',
    ASSET_NO_PRE_FIX: item.assetNoPreFix || '',
    ASSET_OWNER_ID: item.assetOwnerId != null ? String(item.assetOwnerId) : '',
    ASSET_OWNER_NAME: item.assetOwnerName || '',

    HS_CODE: item.hsCode || '',
    VAT_RATE_PER: item.vatRatePer != null ? String(item.vatRatePer) : '',
    CUSTOM_DUTY_RATE_PER: item.customDutyRatePer != null ? String(item.customDutyRatePer) : '',
    SUPPLEMENTARY_DUTY_PER: item.supplementaryDutyPer != null ? String(item.supplementaryDutyPer) : '',
    REGULATORY_DUTY_PER: item.regulatoryDutyPer != null ? String(item.regulatoryDutyPer) : '',
    ADVANCE_TAX_PER: item.advanceTaxPer != null ? String(item.advanceTaxPer) : '',
    ADVANCE_INCOME_TAX_PER: item.advanceIncomeTaxPer != null ? String(item.advanceIncomeTaxPer) : '',

    OPENING_DATE: item.openingDate || '',
    ITEM_CODE: item.itemCode || item.item_code || '',
    OPENING_QTY: item.openingQty != null ? String(item.openingQty) : '',
    OPENING_STOCK_VALUE: item.openingStockValue != null ? String(item.openingStockValue) : '',
    MIN_STOCK_LEVEL: item.minStockLevel != null ? String(item.minStockLevel) : '',
    MAX_STOCK_LEVEL: item.maxStockLevel != null ? String(item.maxStockLevel) : '',
    REORDER_LEVEL: item.reorderLevel != null ? String(item.reorderLevel) : '',
    IS_BARCH_TRACKING: String(item.isBarchTracking ?? '0'),

    ITEM_CATEGORY_ID: item.itemCategoryId != null ? String(item.itemCategoryId) : '',
    ITEM_CATEGORY_NAME: item.itemCategoryName || '',
    ITEM_BRAND_ID: item.itemBrandId != null ? String(item.itemBrandId) : '',
    ITEM_BRAND_NAME: item.itemBrandName || '',
    ITEM_STORE_ID: item.itemStoreId != null ? String(item.itemStoreId) : '',
    ITEM_STORE_NAME: item.itemStoreName || '',
    ITEM_WAREHOUSE_ID: item.itemWarehouseId != null ? String(item.itemWarehouseId) : '',
    ITEM_WAREHOUSE_NAME: item.itemWarehouseName || '',

    ITEM_SPECIFICATIONS: Array.isArray(item.itemSpecifications)
      ? item.itemSpecifications.map((s, idx) => ({
          _key: `spec-${s.id || idx}-${Date.now()}`,
          ID: s.id != null ? String(s.id) : '',
          ITEM_MASTER_ID: s.itemMasterId != null ? String(s.itemMasterId) : '',
          ITEM_SPEC_ID: s.itemSpecId != null ? String(s.itemSpecId) : '',
          ITEM_SPEC_NAME: s.itemSpecName || '',
          IS_WAR_GUAR_APPLICABLE:
            String(s.isWarGuarApplicable || '').toLowerCase() === 'warranty'
              ? 'Warranty'
              : String(s.isWarGuarApplicable || '').toLowerCase() === 'guarantee'
                ? 'Guarantee'
                : 'None',
          WAR_GUAR_DETAILS: s.warGuarDetails || '',
          WAR_GUAR_NO_OF_DAYS: s.warGuarNoOfDays != null ? String(s.warGuarNoOfDays) : '',
          SORT_ORDER: s.sortOrder != null ? Number(s.sortOrder) : idx + 1,
          STATUS: s.status != null ? String(s.status) : '1',
        }))
      : [],

    ITEM_SETS: Array.isArray(item.itemSets)
      ? item.itemSets.map((s, idx) => ({
          _key: `set-${s.id || idx}-${Date.now()}`,
          ID: s.id != null ? String(s.id) : '',
          ITEM_MASTER_ID: s.itemMasterId != null ? String(s.itemMasterId) : '',
          ITEM_ID: s.itemId != null ? String(s.itemId) : '',
          ITEM_NAME: s.itemName || '',
          SORT_ORDER: s.sortOrder != null ? Number(s.sortOrder) : idx + 1,
          STATUS: s.status != null ? String(s.status) : '1',
        }))
      : [],

    ITEM_ATTRIBUTE_RATES: Array.isArray(item.itemAttributeRates)
      ? item.itemAttributeRates.map((a, idx) => ({
          _key: `attr-rate-${a.id || idx}-${Date.now()}`,
          ID: a.id != null ? String(a.id) : '',
          ITEM_ID: a.itemId != null ? String(a.itemId) : '',
          ATTRIBUTE_ID: a.attributeId != null ? String(a.attributeId) : '',
          ATTRIBUTE_NAME: a.attributeName || '',
          ATTRIBUTE_CODE: a.attributeCode || '',
          PRICE: a.price != null ? String(a.price) : '',
          OPENING_STOCK: a.openingStock != null ? String(a.openingStock) : '',
          OPENING_DATE: a.openingDate || '',
          STATUS: a.status != null ? String(a.status) : '1',
        }))
      : [],

    ITEM_SALES_RATES: Array.isArray(item.itemSalesRates)
      ? item.itemSalesRates.map((r, idx) => ({
          _key: `sales-rate-${r.id || idx}-${Date.now()}`,
          ID: r.id != null ? String(r.id) : '',
          ITEM_ID: r.itemId != null ? String(r.itemId) : '',
          FROM_DATE: r.fromDate || '',
          TO_DATE: r.toDate || '',
          RATE: r.rate != null ? String(r.rate) : '',
          STATUS: r.status != null ? String(r.status) : '1',
        }))
      : [],

    STATUS: statusStr,

    CREATED_USER_ID: createdUserId !== '' ? String(createdUserId) : '',
    CREATED_USER_NAME: createdUserName,
    CREATED_EMP_ID: createdEmpId !== '' ? String(createdEmpId) : '',
    CREATED_EMP_NAME: createdEmpName,
    CREATED_DATETIME: createdDatetime,
    CREATED_APP: createdApp,
    UPDATED_USER_ID: updatedUserId !== '' ? String(updatedUserId) : '',
    UPDATED_USER_NAME: updatedUserName,
    UPDATED_EMP_ID: updatedEmpId !== '' ? String(updatedEmpId) : '',
    UPDATED_EMP_NAME: updatedEmpName,
    UPDATED_DATETIME: updatedDatetime,
    UPDATED_APP: updatedApp,

    AUDIT_LOG: {
      CREATED_USER_ID: createdUserId !== '' ? String(createdUserId) : '',
      CREATED_USER_NAME: createdUserName,
      CREATED_EMP_ID: createdEmpId !== '' ? String(createdEmpId) : '',
      CREATED_EMP_NAME: createdEmpName,
      CREATED_DATETIME: createdDatetime,
      CREATED_APP: createdApp,
      UPDATED_USER_ID: updatedUserId !== '' ? String(updatedUserId) : '',
      UPDATED_USER_NAME: updatedUserName,
      UPDATED_EMP_ID: updatedEmpId !== '' ? String(updatedEmpId) : '',
      UPDATED_EMP_NAME: updatedEmpName,
      UPDATED_DATETIME: updatedDatetime,
      UPDATED_APP: updatedApp,
      STATUS: statusStr,
    },
    API_RECORD: item,
  }
}

export function mapItemMasterToApi(values, original = null) {
  const toNum = (val) => (val !== '' && val != null && !Number.isNaN(Number(val)) ? Number(val) : null)
  const toIntFlag = (val) => (String(val) === '1' || String(val).toLowerCase() === 'yes' ? 1 : 0)

  const isAsset = toIntFlag(values.IS_ASSET_ITEM)
  const isSales = toIntFlag(values.IS_SALES_ITEM)
  const isImport = toIntFlag(values.IS_IMPORT_ITEM)
  const isSet = toIntFlag(values.IS_SET_ITEM)
  const cleanStoreIds = String(values.ITEM_STORE_ID || '').trim() || null
  const cleanWarehouseIds = cleanStoreIds ? String(values.ITEM_WAREHOUSE_ID || '').trim() || null : null

  return {
    bgId: toNum(values.BG_ID || original?.bgId) || 1,
    buId: toNum(values.BU_ID || original?.buId) || 1,
    itemName: (values.ITEM_NAME || '').trim(),
    uomId: toNum(values.UOM_ID),
    isAssetItem: isAsset,
    isSalesItem: isSales,
    salesRateType: isSales === 1 ? (values.SALES_RATE_TYPE || 'Item wise') : null,
    isImportItem: isImport,
    isSetItem: toIntFlag(values.IS_SET_ITEM),

    depriciationMethodId: isAsset === 1 ? toNum(values.DEPRICIATION_METHOD_ID) : null,
    usefulLife: isAsset === 1 ? toNum(values.USEFUL_LIFE) : null,
    depreciationRate: isAsset === 1 ? toNum(values.DEPRECIATION_RATE) : null,
    depreciationFrequency: isAsset === 1 ? values.DEPRECIATION_FREQUENCY || null : null,
    assetNature: isAsset === 1 ? values.ASSET_NATURE || null : null,
    assetNoPreFix: isAsset === 1 ? String(values.ASSET_NO_PRE_FIX || '') || null : null,
    assetOwnerId: isAsset === 1 ? toNum(values.ASSET_OWNER_ID) : null,

    hsCode: isImport === 1 ? values.HS_CODE || null : null,
    vatRatePer: isImport === 1 ? toNum(values.VAT_RATE_PER) : null,
    customDutyRatePer: isImport === 1 ? toNum(values.CUSTOM_DUTY_RATE_PER) : null,
    supplementaryDutyPer: isImport === 1 ? toNum(values.SUPPLEMENTARY_DUTY_PER) : null,
    regulatoryDutyPer: isImport === 1 ? toNum(values.REGULATORY_DUTY_PER) : null,
    advanceTaxPer: isImport === 1 ? toNum(values.ADVANCE_TAX_PER) : null,
    advanceIncomeTaxPer: isImport === 1 ? toNum(values.ADVANCE_INCOME_TAX_PER) : null,

    openingDate: values.OPENING_DATE || null,
    itemCode: (values.ITEM_CODE || '').trim() || null,
    openingQty: toNum(values.OPENING_QTY),
    openingStockValue: toNum(values.OPENING_STOCK_VALUE),
    minStockLevel: toNum(values.MIN_STOCK_LEVEL),
    maxStockLevel: toNum(values.MAX_STOCK_LEVEL),
    reorderLevel: toNum(values.REORDER_LEVEL),
    isBarchTracking: toIntFlag(values.IS_BARCH_TRACKING),

    itemCategoryId: toNum(values.ITEM_CATEGORY_ID),
    itemBrandId: toNum(values.ITEM_BRAND_ID),
    itemStoreId: cleanStoreIds,
    itemWarehouseId: cleanWarehouseIds,

    itemSpecifications:
      isSet === 1
        ? []
        : Array.isArray(values.ITEM_SPECIFICATIONS)
          ? values.ITEM_SPECIFICATIONS
              .filter((s) => s && s.ITEM_SPEC_ID)
              .map((s, idx) => {
                const warGuarType =
                  isAsset !== 1
                    ? 'None'
                    : String(s.IS_WAR_GUAR_APPLICABLE || '').toLowerCase() === 'warranty'
                      ? 'Warranty'
                      : String(s.IS_WAR_GUAR_APPLICABLE || '').toLowerCase() === 'guarantee'
                        ? 'Guarantee'
                        : 'None'
                const isApplicable =
                  isAsset === 1 && (warGuarType === 'Warranty' || warGuarType === 'Guarantee')
                return {
                  id: toNum(s.ID),
                  itemSpecId: toNum(s.ITEM_SPEC_ID),
                  isWarGuarApplicable: warGuarType,
                  warGuarDetails:
                    isApplicable ? String(s.WAR_GUAR_DETAILS || '').trim() || null : null,
                  warGuarNoOfDays:
                    isApplicable && s.WAR_GUAR_NO_OF_DAYS !== '' && s.WAR_GUAR_NO_OF_DAYS != null
                      ? toNum(s.WAR_GUAR_NO_OF_DAYS)
                      : null,
                  sortOrder: s.SORT_ORDER != null ? Number(s.SORT_ORDER) : idx + 1,
                  status: s.STATUS !== undefined && s.STATUS !== null ? Number(s.STATUS) : 1,
                }
              })
          : [],

    itemSets:
      toIntFlag(values.IS_SET_ITEM) === 1 && Array.isArray(values.ITEM_SETS)
        ? values.ITEM_SETS
            .filter((s) => s && s.ITEM_ID)
            .map((s, idx) => ({
              id: toNum(s.ID),
              itemId: toNum(s.ITEM_ID),
              sortOrder: s.SORT_ORDER != null ? Number(s.SORT_ORDER) : idx + 1,
              status: s.STATUS !== undefined && s.STATUS !== null ? Number(s.STATUS) : 1,
            }))
        : [],

    itemAttributeRates:
      isSales === 1 &&
      String(values.SALES_RATE_TYPE || '').trim().toLowerCase() === 'attribute wise' &&
      Array.isArray(values.ITEM_ATTRIBUTE_RATES)
        ? values.ITEM_ATTRIBUTE_RATES
            .filter((a) => a && a.ATTRIBUTE_ID)
            .map((a) => ({
              id: toNum(a.ID),
              attributeId: toNum(a.ATTRIBUTE_ID),
              price: toNum(a.PRICE),
              openingStock: toNum(a.OPENING_STOCK),
              openingDate: a.OPENING_DATE || null,
              status: a.STATUS !== undefined && a.STATUS !== null ? Number(a.STATUS) : 1,
            }))
        : [],

    itemSalesRates:
      isSales === 1 &&
      String(values.SALES_RATE_TYPE || 'Item wise').trim().toLowerCase() !== 'attribute wise' &&
      Array.isArray(values.ITEM_SALES_RATES)
        ? values.ITEM_SALES_RATES
            .filter((r) => r && (r.FROM_DATE || r.TO_DATE || (r.RATE !== '' && r.RATE != null)))
            .map((r) => ({
              id: toNum(r.ID),
              fromDate: r.FROM_DATE || null,
              toDate: r.TO_DATE || null,
              rate: toNum(r.RATE),
              status: r.STATUS !== undefined && r.STATUS !== null ? Number(r.STATUS) : 1,
            }))
        : [],

    status: values.STATUS !== undefined && values.STATUS !== null ? Number(values.STATUS) : 1,
  }
}
