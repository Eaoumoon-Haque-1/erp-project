/** @file API-backed Asset Item references and dependent-field derivation. */
import { assetUomsApi, depriCategoriesApi, lookupValuesApi } from '../../../../api/assetReferences'
import { departmentsApi } from '../../../hris/department/api/departmentApi'
import { assetGroupsApi } from '../../asset-group/api/assetGroupApi'
import { mapAssetGroupFromApi } from '../../asset-group/data/assetGroupApiMapper'
import { assetItemsApi } from '../api/assetItemApi'

export function getAssetItemReferences({
  assetGroupRecords = [],
  categoryRecords = [],
  uomRecords = [],
  lookupValueRecords = [],
  departmentRecords = [],
  assetItemRecords = [],
  businessUnitId = '',
  businessGroupId = '',
} = {}) {
  const lookupNames = new Map(lookupValueRecords.map((record) => [
    String(record.id),
    record.value ?? record.lookupValue ?? record.valueName ?? record.name ?? '',
  ]))
  const departmentNames = new Map(departmentRecords.map((record) => [
    String(record.id),
    record.departmentName ?? '',
  ]))
  const assetGroups = assetGroupRecords
    .map((record) => mapAssetGroupFromApi(record, departmentNames))
    .filter((record) => {
      const active = record.STATUS === '1'
      const matchBu = businessUnitId ? String(record.BU_ID) === String(businessUnitId) : true
      const matchBg = businessGroupId ? String(record.BG_ID) === String(businessGroupId) : true
      return active && matchBu && matchBg
    })
  const depreciationCategories = categoryRecords
    .filter((record) => {
      const active = String(record.status ?? 1) === '1'
      const matchBu = businessUnitId ? String(record.buId ?? record.BU_ID ?? '') === String(businessUnitId) : true
      const matchBg = businessGroupId ? String(record.bgId ?? record.BG_ID ?? '') === String(businessGroupId) : true
      return active && matchBu && matchBg
    })
    .map((record) => ({
      ID: String(record.id ?? ''),
      BG_ID: String(record.bgId ?? record.BG_ID ?? ''),
      BU_ID: String(record.buId ?? record.BU_ID ?? ''),
      DEPRI_CATEGORY: record.depriCategory ?? '',
      DEPRI_METHOD: String(record.depriMethodId ?? ''),
      DEPRI_METHOD_NAME: lookupNames.get(String(record.depriMethodId)) || '',
      ASSET_TYPE: String(record.assetTypeId ?? ''),
      ASSET_TYPE_NAME: lookupNames.get(String(record.assetTypeId)) || '',
      DEPRI_LIFE: record.depriLife == null ? '' : String(record.depriLife),
      DEPRI_PERCENTAGE: record.depriPercentage == null ? '' : String(record.depriPercentage),
      ASSET_OWNER: String(record.assetOwnerId ?? ''),
      ASSET_OWNER_NAME: departmentNames.get(String(record.assetOwnerId)) || '',
      STATUS: String(record.status ?? 1),
    }))
  const uomOptions = uomRecords
    .filter((record) => String(record.status ?? 1) === '1')
    .sort((left, right) => Number(left.sortOrder || 0) - Number(right.sortOrder || 0))
    .map((record) => ({ value: String(record.id), label: record.unitName ?? '' }))

  const assetItemOptions = (assetItemRecords || [])
    .filter((record) => {
      const active = String(record.status ?? record.STATUS ?? 1) === '1'
      const matchBu = businessUnitId ? String(record.buId ?? record.BU_ID ?? '') === String(businessUnitId) : true
      const matchBg = businessGroupId ? String(record.bgId ?? record.BG_ID ?? '') === String(businessGroupId) : true
      return active && matchBu && matchBg
    })
    .map((record) => ({
      value: String(record.id ?? record.ID),
      label: record.itemName ?? record.ITEM_NAME ?? '',
    }))

  return { assetGroups, depreciationCategories, uomOptions, assetItemOptions }
}

export async function loadAssetItemReferences(businessUnitId, businessGroupId) {
  const [
    assetGroupRecords,
    categoryRecords,
    uomRecords,
    lookupValueRecords,
    departmentRecords,
    assetItemRecords,
  ] = await Promise.all([
    assetGroupsApi.list(businessUnitId),
    depriCategoriesApi.list(businessUnitId),
    assetUomsApi.list(businessUnitId),
    lookupValuesApi.list(businessUnitId),
    departmentsApi.listByGroup(businessGroupId),
    assetItemsApi.list(businessUnitId).catch(() => []),
  ])

  return getAssetItemReferences({
    assetGroupRecords,
    categoryRecords,
    uomRecords,
    lookupValueRecords,
    departmentRecords,
    assetItemRecords,
    businessUnitId,
    businessGroupId,
  })
}

export function deriveAssetItemFields(name, value, current, references) {
  const { assetGroups, depreciationCategories, uomOptions } = references

  if (name === 'ITEM_GROUP') {
    const group = assetGroups.find((record) => record.ID === value)
    const category = depreciationCategories.find(
      (record) => record.ID === current.ASSET_DEPRI_CATE_ID,
    )
    return {
      ITEM_GROUP: value,
      ITEM_GROUP_NAME: group?.ASSET_GROUP || '',
      ASSET_OWNER: category?.ASSET_OWNER_NAME || group?.ASSET_OWNER_NAME || '',
    }
  }

  if (name === 'ASSET_DEPRI_CATE_ID') {
    const category = depreciationCategories.find((record) => record.ID === value)
    const group = assetGroups.find((record) => record.ID === current.ITEM_GROUP)
    return {
      ASSET_DEPRI_CATE_ID: value,
      DEPRI_CATEGORY_NAME: category?.DEPRI_CATEGORY || '',
      CATEGORY_TYPE: category?.ASSET_TYPE_NAME || '',
      DEPRI_METHOD: category?.DEPRI_METHOD_NAME || '',
      DEPRI_LIFE: category?.DEPRI_LIFE || '',
      DEPRI_PERCENTAGE: category?.DEPRI_PERCENTAGE || '',
      ASSET_OWNER: category?.ASSET_OWNER_NAME || group?.ASSET_OWNER_NAME || '',
    }
  }

  if (name === 'UOM') {
    return {
      UOM: value,
      UOM_NAME: uomOptions.find((option) => option.value === value)?.label || '',
    }
  }

  return { [name]: value }
}
