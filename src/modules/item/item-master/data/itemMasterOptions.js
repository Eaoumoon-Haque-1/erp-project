/**
 * @file Loads reference options for Item Master, including Item Specification options,
 * Depreciation Method lookups, Item Categories, and Item Stores.
 */
import { assetLookupValuesApi } from '../../../asset/asset-lookup-value/api/assetLookupValueApi'
import { departmentsApi } from '../../../hris/department/api/departmentApi'
import { departmentGroupsApi } from '../../../hris/department-group/api/departmentGroupApi'
import { itemBrandApi } from '../../item-brand/api/itemBrandApi'
import { itemCategoryApi } from '../../item-category/api/itemCategoryApi'
import { itemStoreApi } from '../../item-store/api/itemStoreApi'
import { itemWarehouseApi } from '../../item-warehouse/api/itemWarehouseApi'
import { itemAttributeApi } from '../../item-attribute/api/itemAttributeApi'
import { itemSpecificationApi } from '../../item-specification/api/itemSpecificationApi'

export const depreciationFrequencyOptions = [
  { value: 'Monthly', label: 'Monthly' },
  { value: 'Quarterly', label: 'Quarterly' },
  { value: 'Half-Yearly', label: 'Half-Yearly' },
  { value: 'Yearly', label: 'Yearly' },
]

export const assetNatureOptions = [
  { value: 'Tangible', label: 'Tangible' },
  { value: 'Intangible', label: 'Intangible' },
]

export async function loadDepreciationMethodOptions(businessUnitId) {
  try {
    const res = await assetLookupValuesApi.list({ typeId: 1 })
    const list = Array.isArray(res) ? res : res?.content || res?.data || []
    return list
      .filter((m) => String(m.status ?? '1') !== '0')
      .map((m) => ({
        value: String(m.id),
        label: m.value || m.name || String(m.id),
      }))
  } catch {
    return []
  }
}

export async function loadItemCategoryOptions(businessUnitId) {
  try {
    const res = await itemCategoryApi.list(businessUnitId ? { buId: businessUnitId } : {})
    const list = Array.isArray(res) ? res : res?.content || res?.data || []
    return list
      .filter((c) => String(c.status ?? '1') !== '0')
      .map((c) => ({
        value: String(c.id),
        label: c.categoryName || c.name || String(c.id),
      }))
  } catch {
    return []
  }
}

export async function loadItemBrandOptions(businessUnitId, businessGroupId) {
  try {
    const params = { status: 1 }
    if (businessUnitId) params.buId = businessUnitId
    if (businessGroupId) params.bgId = businessGroupId
    const res = await itemBrandApi.list(params)
    const list = Array.isArray(res) ? res : res?.content || res?.data || []
    return list
      .filter((b) => {
        const isActive = String(b.status ?? '1') === '1'
        const matchesBg = !businessGroupId || String(b.bgId) === String(businessGroupId)
        const matchesBu = !businessUnitId || String(b.buId) === String(businessUnitId)
        return isActive && matchesBg && matchesBu
      })
      .map((b) => ({
        value: String(b.id),
        label: b.brandName || b.name || String(b.id),
      }))
      .sort((a, b) => a.label.localeCompare(b.label))
  } catch {
    return []
  }
}

export async function loadItemStoreOptions(businessUnitId, businessGroupId) {
  try {
    const params = { status: 1 }
    if (businessUnitId) params.buId = businessUnitId
    if (businessGroupId) params.bgId = businessGroupId
    const res = await itemStoreApi.list(params)
    const list = Array.isArray(res) ? res : res?.content || res?.data || []
    return list
      .filter((s) => {
        const isActive = String(s.status ?? s.STATUS ?? '1') === '1'
        const matchBu = !businessUnitId || String(s.buId ?? s.bu_id ?? '') === String(businessUnitId)
        const matchBg = !businessGroupId || String(s.bgId ?? s.bg_id ?? '') === String(businessGroupId)
        return isActive && matchBu && matchBg
      })
      .map((s) => ({
        value: String(s.id),
        label: s.storeName || s.name || String(s.id),
        code: s.storeCode || '',
      }))
  } catch {
    return []
  }
}

export async function loadItemWarehouseOptions(businessUnitId, businessGroupId) {
  try {
    const params = { status: 1 }
    if (businessUnitId) params.buId = businessUnitId
    if (businessGroupId) params.bgId = businessGroupId
    const res = await itemWarehouseApi.list(params)
    const list = Array.isArray(res) ? res : res?.content || res?.data || []
    return list
      .filter((w) => {
        const isActive = String(w.status ?? w.STATUS ?? '1') === '1'
        const matchBu = !businessUnitId || String(w.buId ?? w.bu_id ?? '') === String(businessUnitId)
        const matchBg = !businessGroupId || String(w.bgId ?? w.bg_id ?? '') === String(businessGroupId)
        return isActive && matchBu && matchBg
      })
      .map((w) => {
        const rawStoreId = w.storeId ?? w.store_id ?? ''
        const storeIds = Array.isArray(rawStoreId)
          ? rawStoreId.map((x) => String(x).trim()).filter(Boolean)
          : String(rawStoreId)
              .split(',')
              .map((x) => x.trim())
              .filter(Boolean)
        return {
          value: String(w.id),
          label: w.warehouseName || w.name || String(w.id),
          code: w.warehouseCode || '',
          storeIds,
        }
      })
  } catch {
    return []
  }
}

export async function loadAssetOwnerOptions(businessUnitId, businessGroupId) {
  try {
    const [deptGroupsRes, deptsRes] = await Promise.all([
      departmentGroupsApi.list().catch(() => []),
      businessGroupId
        ? departmentsApi.listByGroup(businessGroupId).catch(() => departmentsApi.list().catch(() => []))
        : departmentsApi.list().catch(() => []),
    ])

    const deptGroups = Array.isArray(deptGroupsRes)
      ? deptGroupsRes
      : deptGroupsRes?.content || deptGroupsRes?.data || []
    const depts = Array.isArray(deptsRes)
      ? deptsRes
      : deptsRes?.content || deptsRes?.data || []

    const deptNameMap = new Map(
      depts.map((d) => [
        String(d.id ?? d.ID ?? ''),
        d.departmentName || d.deptName || d.department_name || String(d.id ?? ''),
      ]),
    )

    const seenDeptIds = new Set()
    const options = []

    deptGroups.forEach((dg) => {
      const isActive = String(dg.status ?? dg.STATUS ?? '1') === '1'
      const dgBgId = String(dg.bgId ?? dg.bg_id ?? dg.BG_ID ?? '')
      const dgBuId = String(dg.buId ?? dg.bu_id ?? dg.BU_ID ?? '')
      const matchBg = !businessGroupId || dgBgId === String(businessGroupId)
      const matchBu = !businessUnitId || dgBuId === String(businessUnitId)
      const deptId = String(dg.deptId ?? dg.dept_id ?? dg.DEPT_ID ?? '').trim()

      if (isActive && matchBg && matchBu && deptId && !seenDeptIds.has(deptId)) {
        seenDeptIds.add(deptId)
        options.push({
          value: deptId,
          label:
            dg.departmentName ||
            dg.deptName ||
            deptNameMap.get(deptId) ||
            `Department #${deptId}`,
        })
      }
    })

    return options
  } catch {
    return []
  }
}

export async function loadItemSpecificationOptions(businessUnitId) {
  const buIdParam = businessUnitId ? Number(businessUnitId) : undefined

  let itemSpecsRes = []
  try {
    itemSpecsRes = await itemSpecificationApi.list(buIdParam ? { buId: buIdParam } : {})
  } catch {
    itemSpecsRes = []
  }

  // If no records returned for specific BU, fetch all specifications
  if (!itemSpecsRes || (Array.isArray(itemSpecsRes) && itemSpecsRes.length === 0 && buIdParam)) {
    try {
      itemSpecsRes = await itemSpecificationApi.list()
    } catch {
      itemSpecsRes = []
    }
  }

  const itemSpecsList = Array.isArray(itemSpecsRes)
    ? itemSpecsRes
    : itemSpecsRes?.content || itemSpecsRes?.data || []

  const optionsMap = new Map()

  itemSpecsList
    .filter((s) => String(s.status ?? '1') !== '0')
    .forEach((s) => {
      const specId = String(s.id)
      const label = s.specName || s.name || specId
      if (!optionsMap.has(specId)) {
        optionsMap.set(specId, {
          value: specId,
          label: label,
          sortOrder: s.sortOrder,
        })
      }
    })

  return Array.from(optionsMap.values())
}

export async function loadItemAttributeOptions(businessUnitId, businessGroupId) {
  try {
    const params = { status: 1 }
    if (businessUnitId) params.buId = businessUnitId
    if (businessGroupId) params.bgId = businessGroupId
    const res = await itemAttributeApi.list(params)
    const list = Array.isArray(res) ? res : res?.content || res?.data || []
    return list
      .filter((a) => {
        const isActive = String(a.status ?? a.STATUS ?? '1') === '1'
        const matchBu = !businessUnitId || String(a.buId ?? a.bu_id ?? '') === String(businessUnitId)
        const matchBg = !businessGroupId || String(a.bgId ?? a.bg_id ?? '') === String(businessGroupId)
        return isActive && matchBu && matchBg
      })
      .map((a) => ({
        value: String(a.id),
        label: a.attributeName || a.name || String(a.id),
        code: a.attributeCode || '',
      }))
  } catch {
    return []
  }
}
