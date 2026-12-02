/** @file Reference loaders and dropdown options for Asset Movement. */
import { assetLocationsApi } from '../../../../api/assetLocation'
import { readAuthSession } from '../../../../api/authStorage'
import {
  ALLOCATION_TYPE_OPTIONS,
  ASSET_CONDITION_OPTIONS,
  ASSET_STATUS_OPTIONS,
  MOVEMENT_TYPE_OPTIONS,
  USAGE_STATUS_OPTIONS,
} from '../../../../config/dropdownData'
import { departmentsApi } from '../../../hris/department/api/departmentApi'
import { departmentGroupsApi } from '../../../hris/department-group/api/departmentGroupApi'
import { employeesApi } from '../../../hris/employee-information/api/employeeApi'
import { itemMasterApi } from '../../../item/item-master/api/itemMasterApi'
import { assetBookRegisterApi } from '../../asset-book-register/api/assetBookRegisterApi'
import { assetItemsApi } from '../../asset-item-information/api/assetItemApi'

export {
  ALLOCATION_TYPE_OPTIONS,
  ASSET_CONDITION_OPTIONS,
  ASSET_STATUS_OPTIONS,
  MOVEMENT_TYPE_OPTIONS,
  USAGE_STATUS_OPTIONS,
}

export async function loadAssetMovementReferences(buId, bgId) {
  const authSession = typeof window !== 'undefined' ? readAuthSession() : null
  const effectiveBuId = String(buId || authSession?.buId || authSession?.businessUnitId || '').trim()
  const effectiveBgId = String(bgId || authSession?.bgId || authSession?.businessGroupId || '').trim()

  const buIdParam = effectiveBuId ? Number(effectiveBuId) : undefined
  const bgIdParam = effectiveBgId ? Number(effectiveBgId) : undefined

  const [
    rawBookRegisters,
    rawItemMasters,
    rawAssetItems,
    employees,
    departments,
    departmentGroups,
    rawLocations,
  ] = await Promise.all([
    assetBookRegisterApi.list(buIdParam).catch(() => []),
    itemMasterApi.list().catch(() => []),
    assetItemsApi.list(buIdParam).catch(() => []),
    employeesApi.list(buIdParam).catch(() => []),
    departmentsApi
      .listByGroup(bgIdParam || effectiveBgId)
      .catch(() => departmentsApi.list(bgIdParam || effectiveBgId).catch(() => [])),
    departmentGroupsApi.list().catch(() => []),
    assetLocationsApi.list(buIdParam).catch(() => []),
  ])

  const itemNameMap = new Map()
  ;(Array.isArray(rawItemMasters) ? rawItemMasters : rawItemMasters?.data || []).forEach((item) => {
    const id = String(item.id ?? item.ID ?? '')
    const name = String(item.itemName ?? item.item_name ?? '').trim()
    if (id && name) itemNameMap.set(id, name)
  })
  ;(Array.isArray(rawAssetItems) ? rawAssetItems : rawAssetItems?.data || []).forEach((item) => {
    const id = String(item.id ?? item.ID ?? '')
    const name = String(item.itemName ?? item.item_name ?? '').trim()
    if (id && name && !itemNameMap.has(id)) itemNameMap.set(id, name)
  })

  const activeBookRegisters = (
    Array.isArray(rawBookRegisters) ? rawBookRegisters : rawBookRegisters?.data || []
  ).filter((r) => {
    const isActive = String(r.status ?? r.STATUS ?? 1) === '1'
    const recBgId = String(r.bgId ?? r.bg_id ?? r.BG_ID ?? '')
    const recBuId = String(r.buId ?? r.bu_id ?? r.BU_ID ?? '')
    const matchesBg = effectiveBgId && recBgId ? recBgId === effectiveBgId : true
    const matchesBu = effectiveBuId && recBuId ? recBuId === effectiveBuId : true
    return isActive && matchesBg && matchesBu
  })

  const assetOptions = activeBookRegisters.map((r) => {
    const id = String(r.id ?? r.ID ?? '')
    const assetNo = String(r.assetNo ?? r.asset_no ?? '').trim()
    const itemId = String(r.assetItemId ?? r.asset_item_id ?? '')
    const assetName = itemNameMap.get(itemId) || (itemId ? `Item #${itemId}` : '')
    const label = assetNo && assetName ? `${assetNo}: ${assetName}` : assetNo || assetName || `Asset #${id}`
    return {
      value: id,
      label,
      assetNo,
      assetName,
      raw: r,
    }
  })

  const employeeOptions = (employees || [])
    .filter((e) => String(e.status ?? 1) === '1')
    .map((e) => {
      const id = String(e.id ?? e.ID ?? '')
      const code = String(e.employeeCode || e.employee_code || '').trim()
      const name = String(e.employeeName || e.employee_name || '').trim()
      return {
        value: id,
        label: code && name ? `${code}: ${name}` : code || name || id,
      }
    })

  const departmentOptions = (departments || [])
    .filter((department) => {
      const activeDept = String(department.status ?? 1) === '1'
      const mappedToBu = (departmentGroups || []).some(
        (m) =>
          String(m.buId) === String(effectiveBuId) &&
          String(m.deptId) === String(department.id) &&
          String(m.status ?? 1) === '1',
      )
      return activeDept && (effectiveBuId && (departmentGroups || []).length > 0 ? mappedToBu : true)
    })
    .map((department) => ({
      value: String(department.id),
      label: department.departmentName || department.deptName || String(department.id),
    }))

  const locationOptions = (Array.isArray(rawLocations) ? rawLocations : rawLocations?.data || [])
    .filter((l) => String(l.status ?? 1) === '1')
    .map((l) => {
      const id = String(l.id ?? l.ID ?? '')
      const code = String(l.locationCode || l.location_code || '').trim()
      const name = String(l.locationName || l.location_name || '').trim()
      return {
        value: id,
        label: code && name ? `${code} - ${name}` : name || code || id,
      }
    })

  return {
    assetOptions,
    employeeOptions,
    departmentOptions,
    locationOptions,
    movementTypeOptions: MOVEMENT_TYPE_OPTIONS,
    allocationTypeOptions: ALLOCATION_TYPE_OPTIONS,
    usageStatusOptions: USAGE_STATUS_OPTIONS,
    conditionOptions: ASSET_CONDITION_OPTIONS,
    assetStatusOptions: ASSET_STATUS_OPTIONS,
  }
}
