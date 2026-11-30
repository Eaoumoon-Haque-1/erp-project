/**
 * @file Loads reference options for Item Master, including Item Specification options,
 * Depreciation Method lookups, Item Categories, and Item Stores.
 */
import { assetLookupValuesApi } from '../../../asset/asset-lookup-value/api/assetLookupValueApi'
import { itemCategoryApi } from '../../../inventory/item-category/api/itemCategoryApi'
import { itemStoreApi } from '../../../inventory/item-store/api/itemStoreApi'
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

export async function loadItemStoreOptions(businessUnitId) {
  try {
    const res = await itemStoreApi.list(businessUnitId ? { buId: businessUnitId } : {})
    const list = Array.isArray(res) ? res : res?.content || res?.data || []
    return list
      .filter((s) => String(s.status ?? '1') !== '0')
      .map((s) => ({
        value: String(s.id),
        label: s.storeName || s.name || String(s.id),
      }))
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
      const label = s.specName || s.name || (s.specCode ? `${s.specCode}` : specId)
      if (!optionsMap.has(specId)) {
        optionsMap.set(specId, {
          value: specId,
          label: label,
          specCode: s.specCode || '',
          sortOrder: s.sortOrder,
        })
      }
    })

  return Array.from(optionsMap.values())
}
