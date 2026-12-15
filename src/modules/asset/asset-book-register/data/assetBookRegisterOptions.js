/** @file Reference loaders and dropdown options for Asset Book Register. */
import { assetGroupsApi } from '../../asset-group/api/assetGroupApi'
import { assetItemsApi } from '../../asset-item-information/api/assetItemApi'
import { itemMasterApi } from '../../../item/item-master/api/itemMasterApi'
import { itemMasterSetApi } from '../../../item/item-master/api/itemMasterSetApi'
import { itemSpecicationMapApi } from '../../../item/item-master/api/itemSpecicationMapApi'
import { itemSpecificationApi } from '../../../item/item-specification/api/itemSpecificationApi'
import { assetLookupValuesApi } from '../../asset-lookup-value/api/assetLookupValueApi'
import { assetSpecificationMapsApi } from '../../asset-specification-map/api/assetSpecificationMapApi'
import { depreciationCategoriesApi } from '../../depreciation-category/api/depreciationCategoryApi'
import { departmentsApi } from '../../../hris/department/api/departmentApi'
import { departmentGroupsApi } from '../../../hris/department-group/api/departmentGroupApi'
import { employeesApi } from '../../../hris/employee-information/api/employeeApi'
import { itemStoreApi } from '../../../item/item-store/api/itemStoreApi'
import { materialRcvApi } from '../../../procure-to-pay/material-received/api/materialRcvApi'
import { assetLocationsApi } from '../../../../api/assetLocation'
import { suppliersApi } from '../../../../api/supplier'
import { readAuthSession } from '../../../../api/authStorage'
import { normalizeWarGuarApplicable } from '../../../procure-to-pay/purchase-order/data/purchaseOrderApiMapper'
import {
  ALLOCATION_TYPE_OPTIONS,
  ASSET_CONDITION_OPTIONS,
  ASSET_STATUS_OPTIONS,
  GUARANTEE_PROVIDER_TYPE_OPTIONS,
  USAGE_STATUS_OPTIONS,
  WARRANTY_PROVIDER_TYPE_OPTIONS,
  WARRANTY_TERMS_OPTIONS,
} from '../../../../config/dropdownData'

export {
  ALLOCATION_TYPE_OPTIONS,
  ASSET_CONDITION_OPTIONS,
  ASSET_STATUS_OPTIONS,
  GUARANTEE_PROVIDER_TYPE_OPTIONS,
  USAGE_STATUS_OPTIONS,
  USAGE_STATUS_OPTIONS as USAGES_STATUS_OPTIONS,
  WARRANTY_PROVIDER_TYPE_OPTIONS,
  WARRANTY_TERMS_OPTIONS,
}

export const ASSET_UNIT_OPTIONS = [
  { value: 'Piece', label: 'Piece' },
  { value: 'Set', label: 'Set' },
]

export const WARRANTY_STATUS_OPTIONS = [
  { value: 'Active', label: 'Active' },
  { value: 'Expired', label: 'Expired' },
  { value: 'Claimed', label: 'Claimed' },
  { value: 'Void', label: 'Void' },
  { value: 'Under Repair', label: 'Under Repair' },
  { value: 'Not Applicable', label: 'Not Applicable' },
]

export const WARRANTY_COVERAGE_OPTIONS = [
  { value: 'Yes', label: 'Yes' },
  { value: 'No', label: 'No' },
]

export const DEPRECIATION_FREQUENCY_OPTIONS = [
  { value: 'Monthly', label: 'Monthly' },
  { value: 'Quarterly', label: 'Quarterly' },
  { value: 'Half Yearly', label: 'Half Yearly' },
  { value: 'Yearly', label: 'Yearly' },
]

export async function loadAssetBookRegisterReferences(buId, bgId) {
  const authSession = typeof window !== 'undefined' ? readAuthSession() : null
  const effectiveBuId = buId || authSession?.buId || authSession?.businessUnitId || ''
  const effectiveBgId = bgId || authSession?.bgId || authSession?.businessGroupId || ''

  const buIdParam = effectiveBuId ? Number(effectiveBuId) : undefined
  const bgIdParam = effectiveBgId ? Number(effectiveBgId) : undefined

  const itemMasterParams = {}
  if (buIdParam) itemMasterParams.buId = buIdParam
  if (bgIdParam) itemMasterParams.bgId = bgIdParam
  itemMasterParams.status = 1

  const [
    rawItemMasters,
    allItemMastersFallback,
    rawItemMasterSets,
    rawItemSpecMaps,
    rawItemSpecifications,
    rawItems,
    rawCategories,
    rawAssetGroups,
    rawSpecs,
    rawLookupValues,
    departments,
    departmentGroups,
    employees,
    rawLocations,
    rawStores,
    rawSuppliers,
    rawMaterialRcvs,
  ] = await Promise.all([
    itemMasterApi.list(itemMasterParams).catch(() => []),
    itemMasterApi.list().catch(() => []),
    itemMasterSetApi.list().catch(() => []),
    itemSpecicationMapApi.list().catch(() => []),
    itemSpecificationApi.list().catch(() => []),
    assetItemsApi.list(buIdParam).catch(() => []),
    depreciationCategoriesApi.list(buIdParam).catch(() => []),
    assetGroupsApi.list(buIdParam).catch(() => []),
    assetSpecificationMapsApi.list({ businessUnitId: buIdParam }).catch(() => []),
    assetLookupValuesApi.list().catch(() => []),
    departmentsApi.listByGroup(bgIdParam || bgId).catch(() => departmentsApi.list(bgIdParam || bgId).catch(() => [])),
    departmentGroupsApi.list().catch(() => []),
    employeesApi.list(buIdParam).catch(() => []),
    assetLocationsApi.list(buIdParam).catch(() => []),
    itemStoreApi
      .list(buIdParam ? { buId: buIdParam, status: 1 } : { status: 1 })
      .catch(() => []),
    suppliersApi.list(buIdParam).catch(() => []),
    materialRcvApi.list(itemMasterParams).catch(() => []),
  ])

  const lookupValuesList = Array.isArray(rawLookupValues)
    ? rawLookupValues
    : rawLookupValues?.data || []
  const specLookupValueMap = new Map()
  const lookupNameByIdMap = new Map()
  lookupValuesList.forEach((lv) => {
    const val = String(lv.value ?? lv.meaning ?? '').trim()
    const id = lv.id ?? lv.ID
    if (id != null && val) {
      lookupNameByIdMap.set(String(id), val)
    }
    const valLower = val.toLowerCase()
    const matchesBu = buIdParam ? String(lv.buId ?? lv.bu_id ?? '') === String(buIdParam) : true
    if (valLower && id != null) {
      if (matchesBu || !specLookupValueMap.has(valLower)) {
        specLookupValueMap.set(valLower, String(id))
      }
    }
  })

  const departmentNameMap = new Map(
    (departments || []).map((department) => [
      String(department.id ?? department.ID ?? ''),
      department.departmentName || department.deptName || String(department.id ?? ''),
    ]),
  )

  const categoryList = Array.isArray(rawCategories) ? rawCategories : rawCategories?.data || []
  const categoryMap = new Map(
    categoryList.map((c) => {
      const id = String(c.id ?? c.ID ?? '')
      const name = c.depriCategory || c.depri_category || id
      const assetOwnerId = c.assetOwnerId ?? c.asset_owner_id ?? c.ASSET_OWNER_ID ?? ''
      const depriMethodId = String(c.depriMethodId ?? c.depri_method_id ?? '')
      const depriMethodName =
        lookupNameByIdMap.get(depriMethodId) ||
        (depriMethodId ? `Method #${depriMethodId}` : 'Straight Line Method')
      const depriPercentage = c.depriPercentage ?? c.depri_percentage ?? ''
      const depriLife = c.depriLife ?? c.depri_life ?? ''
      return [
        id,
        {
          id,
          name,
          assetOwnerId: assetOwnerId ? String(assetOwnerId) : '',
          depriMethodId,
          depriMethodName,
          depriPercentage: depriPercentage !== '' ? String(depriPercentage) : '',
          depriLife: depriLife !== '' ? String(depriLife) : '',
        },
      ]
    }),
  )

  const groupList = Array.isArray(rawAssetGroups) ? rawAssetGroups : rawAssetGroups?.data || []
  const assetGroupMap = new Map(
    groupList.map((g) => {
      const id = String(g.id ?? g.ID ?? '')
      const assetOwnerId = g.assetOwnerId ?? g.asset_owner_id ?? g.ASSET_OWNER_ID ?? ''
      return [id, { id, assetOwnerId: assetOwnerId ? String(assetOwnerId) : '' }]
    }),
  )

  // 1. Process ItemMaster list (from item_master table)
  const scopedMasters = Array.isArray(rawItemMasters)
    ? rawItemMasters
    : rawItemMasters?.data || []
  const allMasters = Array.isArray(allItemMastersFallback)
    ? allItemMastersFallback
    : allItemMastersFallback?.data || []
  const itemMastersList = scopedMasters.length > 0 ? scopedMasters : allMasters

  const activeRawItemMasters = itemMastersList.filter((r) => {
    const isActive = String(r.status ?? r.STATUS ?? 1) === '1'
    const rawAssetFlag = String(
      r.isAssetItem ?? r.is_asset_item ?? r.IS_ASSET_ITEM ?? '',
    )
      .trim()
      .toLowerCase()
    const isAssetItem =
      rawAssetFlag === '1' || rawAssetFlag === 'yes' || rawAssetFlag === 'true'
    const itemBgId = String(r.bgId ?? r.bg_id ?? r.BG_ID ?? '')
    const itemBuId = String(r.buId ?? r.bu_id ?? r.BU_ID ?? '')
    const matchesBg = effectiveBgId ? itemBgId === String(effectiveBgId) : true
    const matchesBu = effectiveBuId ? itemBuId === String(effectiveBuId) : true
    return isActive && isAssetItem && matchesBg && matchesBu
  })

  // Index all item masters (including fallback) so child items are always resolvable
  const itemMasterByIdMap = new Map()
  ;[...allMasters, ...itemMastersList].forEach((item) => {
    const id = String(item.id ?? item.ID ?? '')
    if (id && !itemMasterByIdMap.has(id)) {
      itemMasterByIdMap.set(id, item)
    }
  })

  // 2. Process ItemMasterSet list (from item_master_set table)
  const masterSetsList = Array.isArray(rawItemMasterSets)
    ? rawItemMasterSets
    : rawItemMasterSets?.data || []
  const itemMasterSetsByParentIdMap = new Map()
  masterSetsList
    .filter((s) => String(s.status ?? 1) === '1')
    .sort((a, b) => Number(a.sortOrder ?? 0) - Number(b.sortOrder ?? 0))
    .forEach((s) => {
      const parentId = String(s.itemMasterId ?? s.item_master_id ?? '')
      if (!parentId) return
      if (!itemMasterSetsByParentIdMap.has(parentId)) {
        itemMasterSetsByParentIdMap.set(parentId, [])
      }
      itemMasterSetsByParentIdMap.get(parentId).push(s)
    })

  // 3. Process ItemSpecicationMap list (from item_specication_map table)
  const itemSpecMapsList = Array.isArray(rawItemSpecMaps)
    ? rawItemSpecMaps
    : rawItemSpecMaps?.data || []
  const specsByItemMasterIdMap = new Map()
  itemSpecMapsList
    .filter((sm) => String(sm.status ?? 1) === '1')
    .sort((a, b) => Number(a.sortOrder ?? 0) - Number(b.sortOrder ?? 0))
    .forEach((sm) => {
      const imId = String(sm.itemMasterId ?? sm.item_master_id ?? '')
      if (!imId) return
      if (!specsByItemMasterIdMap.has(imId)) {
        specsByItemMasterIdMap.set(imId, [])
      }
      specsByItemMasterIdMap.get(imId).push(sm)
    })

  // 4. Item specification name lookup (from item_specification table)
  const specListFromDb = Array.isArray(rawItemSpecifications)
    ? rawItemSpecifications
    : rawItemSpecifications?.data || []
  const itemSpecNameByIdMap = new Map(
    specListFromDb.map((s) => [String(s.id ?? s.ID ?? ''), s.specName || s.spec_name || '']),
  )
  const itemSpecIdByNameMap = new Map()
  specListFromDb.forEach((s) => {
    const sId = String(s.id ?? s.ID ?? '')
    const sName = String(s.specName || s.spec_name || '').trim().toLowerCase()
    if (sId && sName && !itemSpecIdByNameMap.has(sName)) {
      itemSpecIdByNameMap.set(sName, sId)
    }
  })

  const activeRawItems = (Array.isArray(rawItems) ? rawItems : rawItems?.data || []).filter((r) => {
    const isActive = String(r.status ?? r.STATUS ?? 1) === '1'
    const itemBgId = String(r.bgId ?? r.bg_id ?? r.BG_ID ?? '')
    const itemBuId = String(r.buId ?? r.bu_id ?? r.BU_ID ?? '')
    const matchesBg = effectiveBgId ? itemBgId === String(effectiveBgId) : true
    const matchesBu = effectiveBuId ? itemBuId === String(effectiveBuId) : true
    return isActive && matchesBg && matchesBu
  })

  const itemByIdMap = new Map(
    activeRawItems.map((item) => [String(item.id ?? item.ID ?? ''), item]),
  )
  const itemIdByNameMap = new Map()
  activeRawItems.forEach((r) => {
    const id = String(r.id ?? r.ID ?? '')
    const name = String(r.itemName || r.item_name || '').trim().toLowerCase()
    if (name && id && !itemIdByNameMap.has(name)) {
      itemIdByNameMap.set(name, id)
    }
  })

  const specList = Array.isArray(rawSpecs) ? rawSpecs : rawSpecs?.data || []
  const specsByItemIdMap = new Map()
  specList
    .filter((s) => {
      const isActive = String(s.status ?? s.STATUS ?? 1) === '1'
      const specBgId = String(s.bgId ?? s.bg_id ?? s.BG_ID ?? '')
      const specBuId = String(s.buId ?? s.bu_id ?? s.BU_ID ?? '')
      const matchesBg = effectiveBgId && specBgId ? specBgId === String(effectiveBgId) : true
      const matchesBu = effectiveBuId && specBuId ? specBuId === String(effectiveBuId) : true
      return isActive && matchesBg && matchesBu
    })
    .sort((a, b) => Number(a.sortOrder ?? a.SORT_ORDER ?? 0) - Number(b.sortOrder ?? b.SORT_ORDER ?? 0))
    .forEach((s) => {
      const itemNameId = String(s.itemNameId ?? s.item_name_id ?? s.ITEM_NAME_ID ?? '')
      const specName = String(s.specName ?? s.spec_name ?? s.SPEC_NAME ?? '').trim()
      if (!itemNameId || !specName) return
      if (!specsByItemIdMap.has(itemNameId)) {
        specsByItemIdMap.set(itemNameId, [])
      }
      specsByItemIdMap.get(itemNameId).push({
        specId: s.id != null ? String(s.id) : '',
        specName,
        sortOrder: Number(s.sortOrder ?? s.SORT_ORDER ?? 0),
      })
    })

  // Dropdown options derived from item_master table
  const itemMasterOptions = activeRawItemMasters.map((r) => {
    const id = String(r.id ?? r.ID ?? '')
    const name = String(r.itemName || r.item_name || '').trim()
    const itemCode = String(r.itemCode || r.item_code || '').trim()
    const displayLabel = name ? (itemCode ? `${name} (${itemCode})` : name) : itemCode || id
    const isSet =
      String(r.isSetItem ?? r.is_set_item ?? '').toLowerCase() === '1' ||
      String(r.isSetItem ?? r.is_set_item ?? '').toLowerCase() === 'yes' ||
      Number(r.isSetItem ?? r.is_set_item) === 1
    const itemUnit = isSet ? 'Set' : (r.uomName || 'Piece')

    const depriciationMethodId = String(r.depriciationMethodId ?? r.depriciation_method_id ?? '')
    const itemCategoryId = String(r.itemCategoryId ?? r.item_category_id ?? '')
    const category = categoryMap.get(itemCategoryId) || categoryMap.get(depriciationMethodId)

    const assetMajorCategoryId = itemCategoryId || category?.id || depriciationMethodId || ''
    const assetMajorCategoryName = r.itemCategoryName || category?.name || ''
    const assetOwnerId =
      (r.assetOwnerId ?? r.asset_owner_id) != null && String(r.assetOwnerId ?? r.asset_owner_id) !== ''
        ? String(r.assetOwnerId ?? r.asset_owner_id)
        : ''
    const assetOwnerName = assetOwnerId
      ? r.assetOwnerName || departmentNameMap.get(assetOwnerId) || ''
      : ''

    const depriMethodId = depriciationMethodId || category?.depriMethodId || (category ? category.id : '')
    const depriMethodName =
      r.depriciationMethodName ||
      category?.depriMethodName ||
      (depriMethodId ? lookupNameByIdMap.get(depriMethodId) : '') ||
      'Straight Line Method'
    const depriPercentage =
      r.depreciationRate != null && r.depreciationRate !== ''
        ? String(r.depreciationRate)
        : (category?.depriPercentage || '')
    const depriLife =
      r.usefulLife != null && r.usefulLife !== ''
        ? String(r.usefulLife)
        : (category?.depriLife ? String(Number(category.depriLife) * 12) : '')

    // 1. Search in ItemMasterSet itemMasterId column by selected ItemMaster id
    const setsFromTable = itemMasterSetsByParentIdMap.get(id) || []
    const setsFromEmbed = Array.isArray(r.itemSets) ? r.itemSets : []

    const childSetMap = new Map()
    ;[...setsFromEmbed, ...setsFromTable].forEach((setRow) => {
      const childId = String(setRow.itemId ?? setRow.item_id ?? setRow.ITEM_ID ?? '').trim()
      const isActive = String(setRow.status ?? setRow.STATUS ?? 1) === '1'
      if (isActive && childId && childId !== id && !childSetMap.has(childId)) {
        childSetMap.set(childId, setRow)
      }
    })

    const activeChildSets = Array.from(childSetMap.values()).sort(
      (a, b) =>
        Number(a.sortOrder ?? a.SORT_ORDER ?? 0) -
        Number(b.sortOrder ?? b.SORT_ORDER ?? 0),
    )

    // 2. By that search if itemId is found then that itemId will be shown in Asset Item Specification Block list.
    // 3. By searching found itemId search in item_specication_map for finding Item Specifications. If not found then Item Specifications will not be shown.
    const specificationTemplates = []

    if (isSet && activeChildSets.length > 0) {
      activeChildSets.forEach((setRow, setIdx) => {
        const childItemId = String(setRow.itemId ?? setRow.item_id ?? setRow.ITEM_ID ?? '').trim()
        if (!childItemId) return

        // In "Asset Item Specification" Block Item Name will come from table: item_master
        const childItemMaster = itemMasterByIdMap.get(childItemId)
        const childItemName =
          childItemMaster?.itemName ||
          childItemMaster?.item_name ||
          String(setRow.itemName ?? setRow.item_name ?? setRow.ITEM_NAME ?? '').trim() ||
          `Item #${childItemId}`

        // By searching found itemId search in item_specication_map for finding Item Specifications
        const specsFromTable = specsByItemMasterIdMap.get(childItemId) || []
        const specsFromEmbed = Array.isArray(childItemMaster?.itemSpecifications)
          ? childItemMaster.itemSpecifications
          : []

        const specMap = new Map()
        ;[...specsFromEmbed, ...specsFromTable].forEach((sm) => {
          const specId = String(sm.itemSpecId ?? sm.item_spec_id ?? '').trim()
          const isActive = String(sm.status ?? sm.STATUS ?? 1) === '1'
          if (isActive && specId && !specMap.has(specId)) {
            specMap.set(specId, sm)
          }
        })

        const childSpecs = Array.from(specMap.values()).sort((a, b) => {
          const orderA = Number(a.sortOrder ?? a.SORT_ORDER ?? 0)
          const orderB = Number(b.sortOrder ?? b.SORT_ORDER ?? 0)
          if (orderA !== orderB) return orderA - orderB
          return (
            Number(a.itemSpecId ?? a.item_spec_id ?? 0) -
            Number(b.itemSpecId ?? b.item_spec_id ?? 0)
          )
        })

        // If found in item_specication_map, show each specification row.
        // If not found then Item Specifications will not be shown.
        if (childSpecs.length > 0) {
          childSpecs.forEach((spec, specIdx) => {
            const specId = String(spec.itemSpecId ?? spec.item_spec_id ?? '').trim()
            const specName =
              spec.itemSpecName ||
              spec.item_spec_name ||
              itemSpecNameByIdMap.get(specId) ||
              lookupNameByIdMap.get(specId) ||
              (specId ? `Spec #${specId}` : '')

            const warGuarType = normalizeWarGuarApplicable(
              spec.isWarGuarApplicable ?? spec.is_war_guar_applicable,
            )
            const isWarGuarApplicable = warGuarType === 'Warranty' || warGuarType === 'Guarantee'
            const rawDays = spec.warGuarNoOfDays ?? spec.war_guar_no_of_days
            specificationTemplates.push({
              key: `${setRow.id ?? setIdx}::${spec.id ?? specIdx}::${childItemId}::${specId}`,
              ITEM_SET_ID: setRow.id != null ? String(setRow.id) : '',
              ITEM_ID: childItemId,
              ITEM_NAME: childItemName,
              SPEC_ID: specId,
              SPEC_NAME: specName,
              ITEM_SPEC_ID: specId,
              SPEC_VALUE: '',
              IS_WAR_GUAR_APPLICABLE: warGuarType,
              WAR_GUAR_DETAILS: isWarGuarApplicable
                ? String(spec.warGuarDetails ?? spec.war_guar_details ?? '')
                : '',
              WAR_GUAR_NO_OF_DAYS:
                isWarGuarApplicable && rawDays != null && String(rawDays) !== ''
                  ? String(rawDays)
                  : '',
              IS_REQUIRED: '1',
            })
          })
        }
      })
    } else if (!isSet) {
      // When is_set_item = 0: load specifications for this item directly from
      // item_specication_map (matched with item_specification) and/or asset_item_spec.
      const seenSpecNames = new Set()

      const directSpecsFromTable = specsByItemMasterIdMap.get(id) || []
      const directSpecsFromEmbed = Array.isArray(r.itemSpecifications) ? r.itemSpecifications : []
      const directSpecMap = new Map()
      ;[...directSpecsFromEmbed, ...directSpecsFromTable].forEach((sm) => {
        const specId = String(sm.itemSpecId ?? sm.item_spec_id ?? '').trim()
        const isActive = String(sm.status ?? sm.STATUS ?? 1) === '1'
        if (isActive && specId && !directSpecMap.has(specId)) {
          directSpecMap.set(specId, sm)
        }
      })

      Array.from(directSpecMap.values())
        .sort((a, b) => {
          const orderA = Number(a.sortOrder ?? a.SORT_ORDER ?? 0)
          const orderB = Number(b.sortOrder ?? b.SORT_ORDER ?? 0)
          if (orderA !== orderB) return orderA - orderB
          return (
            Number(a.itemSpecId ?? a.item_spec_id ?? 0) -
            Number(b.itemSpecId ?? b.item_spec_id ?? 0)
          )
        })
        .forEach((spec, specIdx) => {
          const specId = String(spec.itemSpecId ?? spec.item_spec_id ?? '').trim()
          const specName =
            spec.itemSpecName ||
            spec.item_spec_name ||
            itemSpecNameByIdMap.get(specId) ||
            lookupNameByIdMap.get(specId) ||
            (specId ? `Spec #${specId}` : '')
          if (!specName) return
          const normName = specName.trim().toLowerCase()
          if (seenSpecNames.has(normName)) return
          seenSpecNames.add(normName)

          const warGuarType = normalizeWarGuarApplicable(
            spec.isWarGuarApplicable ?? spec.is_war_guar_applicable,
          )
          const isWarGuarApplicable = warGuarType === 'Warranty' || warGuarType === 'Guarantee'
          const rawDays = spec.warGuarNoOfDays ?? spec.war_guar_no_of_days
          specificationTemplates.push({
            key: `direct-map::${spec.id ?? specIdx}::${id}::${specId}`,
            ITEM_SET_ID: '',
            ITEM_ID: id,
            ITEM_NAME: name,
            SPEC_ID: specId,
            SPEC_NAME: specName,
            ITEM_SPEC_ID: specId,
            SPEC_VALUE: '',
            IS_WAR_GUAR_APPLICABLE: warGuarType,
            WAR_GUAR_DETAILS: isWarGuarApplicable
              ? String(spec.warGuarDetails ?? spec.war_guar_details ?? '')
              : '',
            WAR_GUAR_NO_OF_DAYS:
              isWarGuarApplicable && rawDays != null && String(rawDays) !== ''
                ? String(rawDays)
                : '',
            IS_REQUIRED: '1',
          })
        })

      // Also check asset_item_spec by item_master.id or matching asset_item name
      const matchedLegacyItemId = itemIdByNameMap.get(String(name || '').trim().toLowerCase())
      const assetItemSpecsForId = specsByItemIdMap.get(id) || []
      const assetItemSpecsForName =
        matchedLegacyItemId && matchedLegacyItemId !== id
          ? specsByItemIdMap.get(matchedLegacyItemId) || []
          : []
      ;[...assetItemSpecsForId, ...assetItemSpecsForName].forEach((spec, specIdx) => {
        const specName = String(spec.specName || '').trim()
        if (!specName) return
        const normName = specName.toLowerCase()
        if (seenSpecNames.has(normName)) return
        seenSpecNames.add(normName)

        const resolvedSpecId =
          itemSpecIdByNameMap.get(normName) ||
          specLookupValueMap.get(normName) ||
          spec.specId ||
          ''

        specificationTemplates.push({
          key: `asset-item-spec::${spec.specId || specIdx}::${id}::${normName}`,
          ITEM_SET_ID: '',
          ITEM_ID: id,
          ITEM_NAME: name,
          SPEC_ID: spec.specId || resolvedSpecId,
          SPEC_NAME: specName,
          ITEM_SPEC_ID: resolvedSpecId,
          SPEC_VALUE: '',
          IS_WAR_GUAR_APPLICABLE: 'None',
          WAR_GUAR_DETAILS: '',
          WAR_GUAR_NO_OF_DAYS: '',
          IS_REQUIRED: '1',
        })
      })
    }

    return {
      value: id,
      label: displayLabel,
      itemCode,
      isSetItem: isSet ? 1 : 0,
      itemUnit,
      assetMajorCategoryId,
      assetMajorCategoryName,
      assetOwnerId,
      assetOwnerName,
      depriMethodId,
      depriMethodName,
      depriPercentage,
      depriLife,
      specificationTemplates,
      raw: r,
    }
  })

  // Legacy fallback options (for backward compatibility when item_master records do not exist)
  const legacyItemOptions = activeRawItems.map((r) => {
    const id = String(r.id ?? r.ID ?? '')
    const code = r.itemCode || r.item_code || ''
    const name = r.itemName || r.item_name || ''
    const rawPieceOrSet = String(
      r.itemPieceOrSet ?? r.item_piece_or_set ?? r.ITEM_PIECE_OR_SET ?? '',
    ).trim()
    const rawSets = r.itemSets ?? r.assetItemSets ?? r.ITEM_SETS ?? r.ASSET_ITEM_SETS ?? []

    const activeChildSets = (Array.isArray(rawSets) ? rawSets : [])
      .filter((setRow) => {
        const isActive = String(setRow.status ?? setRow.STATUS ?? 1) === '1'
        const childId = String(setRow.itemId ?? setRow.ITEM_ID ?? '').trim()
        return isActive && childId && childId !== id
      })
      .sort(
        (a, b) =>
          Number(a.sortOrder ?? a.SORT_ORDER ?? 0) -
          Number(b.sortOrder ?? b.SORT_ORDER ?? 0),
      )

    const isSet =
      rawPieceOrSet.toLowerCase() === 'set' || activeChildSets.length > 0
    const itemUnit = isSet ? 'Set' : 'Piece'

    const assetMajorCategoryId = String(
      r.assetDepriCatId ?? r.asset_depri_cat_id ?? r.ASSET_DEPRI_CATE_ID ?? '',
    )
    const category = categoryMap.get(assetMajorCategoryId)
    const assetMajorCategoryName =
      r.depriCategoryName || category?.name || ''
    const itemGroupId = String(r.itemGroupId ?? r.item_group_id ?? '')
    const assetGroup = assetGroupMap.get(itemGroupId)
    const assetOwnerId = category?.assetOwnerId || assetGroup?.assetOwnerId || ''
    const assetOwnerName =
      r.assetOwnerName || (assetOwnerId ? departmentNameMap.get(assetOwnerId) || '' : '')

    const specificationTemplates = []

    if (activeChildSets.length > 0) {
      activeChildSets.forEach((setRow, setIdx) => {
        const childItemId = String(setRow.itemId ?? setRow.ITEM_ID ?? '').trim()
        if (!childItemId) return

        const childItem = itemByIdMap.get(childItemId)
        const childItemName =
          childItem?.itemName ||
          childItem?.item_name ||
          String(setRow.itemName ?? setRow.ITEM_NAME ?? '').trim() ||
          `Item #${childItemId}`

        const matchedSpecs = specsByItemIdMap.get(childItemId) || []
        matchedSpecs.forEach((spec, specIdx) => {
          const specNameLower = spec.specName.trim().toLowerCase()
          const itemSpecId = specLookupValueMap.get(specNameLower) || ''
          specificationTemplates.push({
            key: `${setRow.id ?? setIdx}::${spec.specId || specIdx}::${childItemId}::${spec.specName}`,
            ITEM_SET_ID: setRow.id != null ? String(setRow.id) : '',
            ITEM_ID: childItemId,
            ITEM_NAME: childItemName,
            SPEC_ID: spec.specId,
            SPEC_NAME: spec.specName,
            ITEM_SPEC_ID: itemSpecId,
            SPEC_VALUE: '',
            IS_WAR_GUAR_APPLICABLE: 'None',
            WAR_GUAR_DETAILS: '',
            WAR_GUAR_NO_OF_DAYS: '',
            IS_REQUIRED: '1',
          })
        })
      })
    }

    return {
      value: id,
      label: code ? `${code} - ${name}` : name || id,
      isSetItem: isSet ? 1 : 0,
      itemUnit,
      assetMajorCategoryId,
      assetMajorCategoryName,
      assetOwnerId,
      assetOwnerName,
      depriMethodId: category?.depriMethodId || (category ? category.id : ''),
      depriMethodName: category?.depriMethodName || '',
      depriPercentage: category?.depriPercentage || '',
      depriLife: category?.depriLife ? String(Number(category.depriLife) * 12) : '',
      specificationTemplates,
      raw: r,
    }
  })

  // Asset Item dropdown strictly uses active asset items from item_master (bg_id & bu_id scoped)
  const itemOptions = itemMasterOptions

  const categoryOptions = categoryList
    .filter((r) => String(r.status ?? 1) === '1')
    .map((r) => {
      const id = String(r.id ?? r.ID ?? '')
      const name = r.depriCategory || r.depri_category || id
      return {
        value: id,
        label: name,
        raw: r,
      }
    })

  const validDeptIdsInBu = new Set()
  const deptGroupList = Array.isArray(departmentGroups) ? departmentGroups : departmentGroups?.data || []
  deptGroupList.forEach((dg) => {
    const isActive = String(dg.status ?? dg.STATUS ?? 1) === '1'
    const dgBuId = String(dg.buId ?? dg.bu_id ?? dg.BU_ID ?? '')
    const dgBgId = String(dg.bgId ?? dg.bg_id ?? dg.BG_ID ?? '')
    const matchBu = effectiveBuId ? dgBuId === String(effectiveBuId) : true
    const matchBg = effectiveBgId ? dgBgId === String(effectiveBgId) : true
    if (isActive && matchBu && matchBg) {
      const dId = String(dg.deptId ?? dg.dept_id ?? dg.DEPT_ID ?? '').trim()
      if (dId) validDeptIdsInBu.add(dId)
    }
  })

  const rawDeptList = Array.isArray(departments) ? departments : departments?.data || []
  const departmentOptions = rawDeptList
    .filter((department) => {
      const isActive = String(department.status ?? department.STATUS ?? 1) === '1'
      const deptBgId = String(department.bgId ?? department.bg_id ?? department.BG_ID ?? '')
      const matchBg = effectiveBgId ? deptBgId === String(effectiveBgId) : true
      const id = String(department.id ?? department.ID ?? '')
      const matchBu = effectiveBuId && validDeptIdsInBu.size > 0 ? validDeptIdsInBu.has(id) : true
      return isActive && matchBg && matchBu
    })
    .map((department) => {
      const id = String(department.id ?? department.ID ?? '')
      const name = department.departmentName || department.deptName || department.department_name || id
      return {
        value: id,
        label: name,
        name,
      }
    })

  const empList = Array.isArray(employees) ? employees : employees?.data || []
  const employeeOptions = empList
    .filter((e) => {
      const isActive = String(e.status ?? e.STATUS ?? 1) === '1'
      const empBuId = String(e.buId ?? e.bu_id ?? e.BU_ID ?? '')
      const empBgId = String(e.bgId ?? e.bg_id ?? e.BG_ID ?? '')
      const matchBu = effectiveBuId ? empBuId === String(effectiveBuId) : true
      const matchBg = effectiveBgId ? empBgId === String(effectiveBgId) : true
      return isActive && matchBu && matchBg
    })
    .map((e) => {
      const id = String(e.id ?? e.ID ?? '')
      const code = (e.employeeCode || e.employee_code || e.EMPLOYEE_CODE || '').trim()
      const name = (e.employeeName || e.employee_name || e.EMPLOYEE_NAME || '').trim()
      const display = code && name ? `${code}: ${name}` : code || name || id
      return {
        value: id,
        label: display,
        code,
        name,
      }
    })

  const locList = Array.isArray(rawLocations) ? rawLocations : rawLocations?.data || []
  const locationOptions = locList
    .filter((loc) => {
      const isActive = String(loc.status ?? loc.STATUS ?? 1) === '1'
      const locBuId = String(loc.buId ?? loc.bu_id ?? loc.BU_ID ?? '')
      const locBgId = String(loc.bgId ?? loc.bg_id ?? loc.BG_ID ?? '')
      const matchBu = effectiveBuId ? locBuId === String(effectiveBuId) : true
      const matchBg = effectiveBgId ? locBgId === String(effectiveBgId) : true
      return isActive && matchBu && matchBg
    })
    .map((loc) => {
      const id = String(loc.id ?? loc.ID ?? '')
      const code = (loc.locationCode || loc.location_code || loc.LOCATION_CODE || '').trim()
      const name = (loc.locationName || loc.location_name || loc.LOCATION_NAME || '').trim()
      const display = code && name ? `${code} - ${name}` : name || code || id
      return {
        value: id,
        label: display,
        code,
        name,
      }
    })

  const storeOptions = (Array.isArray(rawStores) ? rawStores : rawStores?.data || [])
    .filter((s) => {
      const isActive = String(s.status ?? s.STATUS ?? 1) === '1'
      const storeBuId = String(s.buId ?? s.bu_id ?? s.BU_ID ?? '')
      const storeBgId = String(s.bgId ?? s.bg_id ?? s.BG_ID ?? '')
      const matchBu = effectiveBuId ? storeBuId === String(effectiveBuId) : true
      const matchBg = effectiveBgId ? storeBgId === String(effectiveBgId) : true
      return isActive && matchBu && matchBg
    })
    .map((s) => {
      const id = String(s.id ?? s.ID ?? '')
      const code = String(s.storeCode || s.store_code || s.STORE_CODE || '').trim()
      const name = String(s.storeName || s.store_name || s.STORE_NAME || '').trim()
      const display = code && name ? `${code} - ${name}` : name || code || id
      return {
        value: id,
        label: display,
        code,
        name,
      }
    })

  const supplierOptions = (Array.isArray(rawSuppliers) ? rawSuppliers : rawSuppliers?.data || [])
    .filter((s) => String(s.status ?? 1) === '1')
    .map((s) => {
      const id = String(s.id ?? s.ID ?? '')
      const code = (s.supplierCode || s.supplier_code || '').trim()
      const name = (s.supplierName || s.supplier_name || '').trim()
      return {
        value: id,
        label: code && name ? `${code} - ${name}` : name || code || id,
      }
    })

  const mrrOptions = (Array.isArray(rawMaterialRcvs) ? rawMaterialRcvs : rawMaterialRcvs?.data || [])
    .filter((m) => {
      const isActive = String(m.status ?? m.STATUS ?? '') === '1'
      const mBgId = String(m.bgId ?? m.bg_id ?? '')
      const mBuId = String(m.buId ?? m.bu_id ?? '')
      const matchesBg = effectiveBgId && mBgId ? mBgId === String(effectiveBgId) : true
      const matchesBu = effectiveBuId && mBuId ? mBuId === String(effectiveBuId) : true
      return isActive && matchesBg && matchesBu
    })
    .map((m) => {
      const id = String(m.id ?? m.ID ?? '')
      const mrNo = String(m.mrNo ?? m.mr_no ?? '').trim()
      const mrDate = String(m.mrDate ?? m.mr_date ?? '').slice(0, 10)
      return {
        value: id,
        label: mrNo || id,
        mrNo,
        mrDate,
        purchaseOrderId: m.purchaseOrderId != null ? String(m.purchaseOrderId) : '',
        purchaseOrderNo: String(m.poNo ?? m.po_no ?? '').trim(),
        supplierId: m.supplierId != null ? String(m.supplierId) : '',
        supplierName: String(m.supplierName ?? m.supplier_name ?? '').trim(),
      }
    })
    .sort((a, b) => Number(b.value) - Number(a.value))

  return {
    itemOptions,
    categoryOptions,
    departmentOptions,
    employeeOptions,
    locationOptions,
    storeOptions,
    supplierOptions,
    mrrOptions,
    unitOptions: ASSET_UNIT_OPTIONS,
    allocationTypeOptions: ALLOCATION_TYPE_OPTIONS,
    usageStatusOptions: USAGE_STATUS_OPTIONS,
    conditionOptions: ASSET_CONDITION_OPTIONS,
    assetStatusOptions: ASSET_STATUS_OPTIONS,
    warrantyProviderTypeOptions: WARRANTY_PROVIDER_TYPE_OPTIONS,
    guaranteeProviderTypeOptions: GUARANTEE_PROVIDER_TYPE_OPTIONS,
    warrantyStatusOptions: WARRANTY_STATUS_OPTIONS,
    warrantyTermsOptions: WARRANTY_TERMS_OPTIONS,
    warrantyCoverageOptions: WARRANTY_COVERAGE_OPTIONS,
    depreciationFrequencyOptions: DEPRECIATION_FREQUENCY_OPTIONS,
    categoryMap,
    lookupNameByIdMap,
    itemMasterByIdMap,
    departmentNameMap,
    locationMap: new Map(locationOptions.map((o) => [o.value, o.label])),
    storeMap: new Map(storeOptions.map((o) => [o.value, o.label])),
    employeeMap: new Map(employeeOptions.map((o) => [o.value, o.label])),
  }
}
