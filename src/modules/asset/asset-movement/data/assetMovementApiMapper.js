/** @file Mapper between backend asset_movement DTO and frontend form models. */

function resolveRefLabel(allocType, refId, apiRefName, references = {}, empMap = new Map()) {
  if (apiRefName) return apiRefName
  const id = String(refId ?? '').trim()
  if (!id) return ''
  const type = String(allocType || '').trim().toLowerCase()
  if (type.includes('store')) {
    return references.storeOptions?.find((o) => String(o.value) === id)?.label || `Store #${id}`
  }
  if (type.includes('location')) {
    return references.locationOptions?.find((o) => String(o.value) === id)?.label || `Location #${id}`
  }
  if (type.includes('department')) {
    return references.departmentOptions?.find((o) => String(o.value) === id)?.label || `Department #${id}`
  }
  return (
    references.employeeOptions?.find((o) => String(o.value) === id)?.label ||
    empMap.get(id) ||
    `Employee #${id}`
  )
}

export function mapAssetMovementFromApi(
  apiData = {},
  references = {},
  userMap = new Map(),
  empMap = new Map(),
) {
  const assetBookId = apiData.assetBookId != null ? String(apiData.assetBookId) : ''
  const assetOpt = references.assetOptions?.find((o) => String(o.value) === assetBookId)
  const assetNo = apiData.assetNo || assetOpt?.assetNo || ''
  const assetItemName = apiData.assetItemName || assetOpt?.assetName || ''
  const assetDisplay =
    assetOpt?.label ||
    (assetNo && assetItemName
      ? `${assetNo}: ${assetItemName}`
      : assetNo || assetItemName || (assetBookId ? `Asset #${assetBookId}` : ''))

  const pAllocType = apiData.pAllocationType ?? apiData.pallocationType ?? ''
  const pAllocRefId =
    (apiData.pAllocationRefId ?? apiData.pallocationRefId) != null
      ? String(apiData.pAllocationRefId ?? apiData.pallocationRefId)
      : ''
  const pAllocRefName = resolveRefLabel(
    pAllocType,
    pAllocRefId,
    apiData.pAllocationRefName ?? apiData.pallocationRefName ?? '',
    references,
    empMap,
  )

  const mAllocType = apiData.mAllocationType ?? apiData.mallocationType ?? ''
  const mAllocRefId =
    (apiData.mAllocationRefId ?? apiData.mallocationRefId) != null
      ? String(apiData.mAllocationRefId ?? apiData.mallocationRefId)
      : ''
  const mAllocRefName = resolveRefLabel(
    mAllocType,
    mAllocRefId,
    apiData.mAllocationRefName ?? apiData.mallocationRefName ?? '',
    references,
    empMap,
  )

  const createdUserId = String(apiData.createdUserId ?? '')
  const createdEmpId = String(apiData.createdEmpId ?? '')
  const updatedUserId = String(apiData.updatedUserId ?? '')
  const updatedEmpId = String(apiData.updatedEmpId ?? '')

  return {
    ID: apiData.id != null ? String(apiData.id) : '',
    BG_ID: apiData.bgId != null ? String(apiData.bgId) : '',
    BU_ID: apiData.buId != null ? String(apiData.buId) : '',

    ASSET_BOOK_ID: assetBookId,
    ASSET_NO: assetNo,
    ASSET_ITEM_NAME: assetItemName,
    ASSET_DISPLAY: assetDisplay,
    MOVEMENT_TYPE: apiData.movementType || '',

    P_ALLOCATION_TYPE: pAllocType,
    P_ALLOCATION_REF_ID: pAllocRefId,
    P_ALLOCATION_REF_NAME: pAllocRefName,
    P_USAGE_STATUS: apiData.pUsageStatus ?? apiData.pusageStatus ?? '',
    P_ASSET_CONDITION: apiData.pAssetCondition ?? apiData.passetCondition ?? '',
    P_ASSET_STATUS: apiData.pAssetStatus ?? apiData.passetStatus ?? '',
    P_ALLOCATION_DATE: apiData.pAllocationDate ?? apiData.pallocationDate ?? '',

    M_ALLOCATION_TYPE: mAllocType || 'Employee Based',
    M_ALLOCATION_REF_ID: mAllocRefId,
    M_ALLOCATION_REF_NAME: mAllocRefName,
    M_USAGE_STATUS: apiData.mUsageStatus ?? apiData.musageStatus ?? 'In Use',
    M_ASSET_CONDITION: apiData.mAssetCondition ?? apiData.massetCondition ?? 'New',
    M_ASSET_STATUS: apiData.mAssetStatus ?? apiData.massetStatus ?? 'In Stock',
    M_ALLOCATION_DATE: apiData.mAllocationDate ?? apiData.mallocationDate ?? '',

    REMARKS: apiData.remarks || '',
    ASSET_MOVEMENT_APV_STATUS: apiData.assetMovementApvStatus || 'Draft',
    STATUS: apiData.status != null ? String(apiData.status) : '1',

    CREATED_USER_ID: createdUserId,
    CREATED_USER_NAME: userMap.get(createdUserId) || createdUserId,
    CREATED_EMP_ID: createdEmpId,
    CREATED_EMP_NAME: empMap.get(createdEmpId) || createdEmpId,
    CREATED_DATETIME: apiData.createdDatetime ?? '',
    CREATED_APP: apiData.createdApp ?? '',

    UPDATED_USER_ID: updatedUserId,
    UPDATED_USER_NAME: userMap.get(updatedUserId) || updatedUserId,
    UPDATED_EMP_ID: updatedEmpId,
    UPDATED_EMP_NAME: empMap.get(updatedEmpId) || updatedEmpId,
    UPDATED_DATETIME: apiData.updatedDatetime ?? '',
    UPDATED_APP: apiData.updatedApp ?? '',
  }
}

export function mapAssetMovementToApi(formValues, context = {}) {
  return {
    id: formValues.ID ? Number(formValues.ID) : undefined,
    bgId: Number(context.bgId || formValues.BG_ID || 0),
    buId: Number(context.buId || formValues.BU_ID || 0),
    assetBookId: formValues.ASSET_BOOK_ID ? Number(formValues.ASSET_BOOK_ID) : null,
    movementType: (formValues.MOVEMENT_TYPE || '').trim() || null,

    pAllocationType: (formValues.P_ALLOCATION_TYPE || '').trim() || null,
    pAllocationRefId: formValues.P_ALLOCATION_REF_ID ? Number(formValues.P_ALLOCATION_REF_ID) : null,
    pUsageStatus: (formValues.P_USAGE_STATUS || '').trim() || null,
    pAssetCondition: (formValues.P_ASSET_CONDITION || '').trim() || null,
    pAssetStatus: (formValues.P_ASSET_STATUS || '').trim() || null,
    pAllocationDate: formValues.P_ALLOCATION_DATE || null,

    mAllocationType: (formValues.M_ALLOCATION_TYPE || '').trim() || null,
    mAllocationRefId: formValues.M_ALLOCATION_REF_ID ? Number(formValues.M_ALLOCATION_REF_ID) : null,
    mUsageStatus: (formValues.M_USAGE_STATUS || '').trim() || null,
    mAssetCondition: (formValues.M_ASSET_CONDITION || '').trim() || null,
    mAssetStatus: (formValues.M_ASSET_STATUS || '').trim() || null,
    mAllocationDate: formValues.M_ALLOCATION_DATE || null,

    remarks: (formValues.REMARKS || '').trim() || null,
    assetMovementApvStatus: (formValues.ASSET_MOVEMENT_APV_STATUS || '').trim() || 'Draft',
    status: formValues.STATUS != null ? Number(formValues.STATUS) : 1,
  }
}
