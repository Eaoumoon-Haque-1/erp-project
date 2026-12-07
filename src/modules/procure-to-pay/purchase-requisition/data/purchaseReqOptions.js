/**
 * @file Dropdown option loaders for Purchase Requisition (Employees, Stores, Items with Specifications, UOMs).
 */
import { employeesApi } from '../../../hris/employee-information/api/employeeApi'
import { itemMasterApi } from '../../../item/item-master/api/itemMasterApi'
import { itemMasterSetApi } from '../../../item/item-master/api/itemMasterSetApi'
import { itemSpecicationMapApi } from '../../../item/item-master/api/itemSpecicationMapApi'
import { itemSpecificationApi } from '../../../item/item-specification/api/itemSpecificationApi'
import { itemStoreApi } from '../../../item/item-store/api/itemStoreApi'
import { itemUomsApi } from '../../../item/item-uom/api/itemUomApi'

export const PRIORITY_OPTIONS = [
  { value: 'Urgent', label: 'Urgent' },
  { value: 'High', label: 'High' },
  { value: 'Medium', label: 'Medium' },
  { value: 'Low', label: 'Low' },
]

export async function loadPurchaseReqOptions(buId, bgId) {
  const buIdParam = buId ? Number(buId) : undefined
  const bgIdParam = bgId ? Number(bgId) : undefined

  const scopedParams = { status: 1 }
  if (buIdParam) scopedParams.buId = buIdParam
  if (bgIdParam) scopedParams.bgId = bgIdParam

  const [
    rawEmployees,
    rawStores,
    rawItemMasters,
    rawItemMasterSets,
    rawItemSpecMaps,
    rawItemSpecifications,
    rawUoms,
  ] = await Promise.all([
    employeesApi.list(buIdParam).catch(() => []),
    itemStoreApi.list(scopedParams).catch(() => []),
    itemMasterApi.list(scopedParams).catch(() => []),
    itemMasterSetApi.list().catch(() => []),
    itemSpecicationMapApi.list().catch(() => []),
    itemSpecificationApi.list().catch(() => []),
    itemUomsApi.list(buIdParam).catch(() => []),
  ])

  const empList = Array.isArray(rawEmployees) ? rawEmployees : rawEmployees?.content || rawEmployees?.data || []
  const employeeOptions = empList
    .filter((e) => {
      const isActive = String(e.status ?? e.STATUS ?? '1') === '1'
      const empBuId = String(e.buId ?? e.bu_id ?? '')
      const empBgId = String(e.bgId ?? e.bg_id ?? '')
      const matchBu = !buIdParam || !empBuId || empBuId === String(buIdParam)
      const matchBg = !bgIdParam || !empBgId || empBgId === String(bgIdParam)
      return isActive && matchBu && matchBg
    })
    .map((e) => {
      const id = String(e.id ?? e.ID ?? '')
      const code = String(e.employeeCode ?? e.employee_code ?? '').trim()
      const name = String(e.employeeName ?? e.employee_name ?? '').trim()
      const label = code && name ? `${code}: ${name}` : name || code || id
      return { value: id, label }
    })
    .sort((a, b) => a.label.localeCompare(b.label))

  const storeList = Array.isArray(rawStores) ? rawStores : rawStores?.content || rawStores?.data || []
  const storeOptions = storeList
    .filter((s) => {
      const isActive = String(s.status ?? s.STATUS ?? '1') === '1'
      const sBuId = String(s.buId ?? s.bu_id ?? '')
      const sBgId = String(s.bgId ?? s.bg_id ?? '')
      const matchBu = !buIdParam || !sBuId || sBuId === String(buIdParam)
      const matchBg = !bgIdParam || !sBgId || sBgId === String(bgIdParam)
      return isActive && matchBu && matchBg
    })
    .map((s) => {
      const id = String(s.id ?? s.ID ?? '')
      const name = String(s.storeName ?? s.store_name ?? '').trim()
      const code = String(s.storeCode ?? s.store_code ?? '').trim()
      const label = name ? (code ? `${name} (${code})` : name) : code || id
      return { value: id, label }
    })
    .sort((a, b) => a.label.localeCompare(b.label))

  const uomList = Array.isArray(rawUoms) ? rawUoms : rawUoms?.content || rawUoms?.data || []
  const uomNameById = new Map()
  const uomOptions = uomList
    .filter((u) => String(u.status ?? u.STATUS ?? '1') === '1')
    .map((u) => {
      const id = String(u.id ?? u.ID ?? '')
      const label = String(u.unitName ?? u.unit_name ?? u.name ?? id).trim()
      if (id) uomNameById.set(id, label)
      return { value: id, label }
    })
    .sort((a, b) => a.label.localeCompare(b.label))

  const specList = Array.isArray(rawItemSpecifications)
    ? rawItemSpecifications
    : rawItemSpecifications?.content || rawItemSpecifications?.data || []
  const specNameById = new Map(
    specList.map((s) => [String(s.id ?? s.ID ?? ''), String(s.specName ?? s.spec_name ?? '').trim()]),
  )

  const specMapsList = Array.isArray(rawItemSpecMaps)
    ? rawItemSpecMaps
    : rawItemSpecMaps?.content || rawItemSpecMaps?.data || []
  const specsByItemMasterId = new Map()
  specMapsList
    .filter((m) => String(m.status ?? m.STATUS ?? '1') === '1')
    .sort((a, b) => Number(a.sortOrder ?? 0) - Number(b.sortOrder ?? 0))
    .forEach((m) => {
      const imId = String(m.itemMasterId ?? m.item_master_id ?? '')
      if (!imId) return
      if (!specsByItemMasterId.has(imId)) specsByItemMasterId.set(imId, [])
      specsByItemMasterId.get(imId).push(m)
    })

  const setsList = Array.isArray(rawItemMasterSets)
    ? rawItemMasterSets
    : rawItemMasterSets?.content || rawItemMasterSets?.data || []
  const setsByParentId = new Map()
  setsList
    .filter((s) => String(s.status ?? s.STATUS ?? '1') === '1')
    .sort((a, b) => Number(a.sortOrder ?? 0) - Number(b.sortOrder ?? 0))
    .forEach((s) => {
      const parentId = String(s.itemMasterId ?? s.item_master_id ?? '')
      if (!parentId) return
      if (!setsByParentId.has(parentId)) setsByParentId.set(parentId, [])
      setsByParentId.get(parentId).push(s)
    })

  const masterList = Array.isArray(rawItemMasters)
    ? rawItemMasters
    : rawItemMasters?.content || rawItemMasters?.data || []
  const masterById = new Map(masterList.map((m) => [String(m.id ?? m.ID ?? ''), m]))

  const buildSpecTemplates = (itemMaster) => {
    const id = String(itemMaster.id ?? itemMaster.ID ?? '')
    const name = String(itemMaster.itemName ?? itemMaster.item_name ?? '').trim()
    const isSet =
      Number(itemMaster.isSetItem ?? itemMaster.is_set_item ?? 0) === 1 ||
      String(itemMaster.isSetItem ?? '').toLowerCase() === 'yes'

    const templates = []
    if (isSet) {
      const childSets = [
        ...(Array.isArray(itemMaster.itemSets) ? itemMaster.itemSets : []),
        ...(setsByParentId.get(id) || []),
      ]
      const seenChildren = new Set()
      childSets.forEach((setRow) => {
        const childId = String(setRow.itemId ?? setRow.item_id ?? '').trim()
        if (!childId || childId === id || seenChildren.has(childId)) return
        seenChildren.add(childId)
        const childMaster = masterById.get(childId)
        const childName = String(
          childMaster?.itemName ?? childMaster?.item_name ?? setRow.itemName ?? `Item #${childId}`,
        ).trim()
        const childSpecs = [
          ...(Array.isArray(childMaster?.itemSpecifications) ? childMaster.itemSpecifications : []),
          ...(specsByItemMasterId.get(childId) || []),
        ]
        const seenSpecs = new Set()
        childSpecs.forEach((sp) => {
          const specId = String(sp.itemSpecId ?? sp.item_spec_id ?? '').trim()
          if (!specId || seenSpecs.has(specId)) return
          seenSpecs.add(specId)
          const specName =
            String(sp.itemSpecName ?? sp.specName ?? '').trim() || specNameById.get(specId) || `Spec #${specId}`
          templates.push({
            SL_NO: templates.length + 1,
            ITEM_ID: childId,
            ITEM_NAME: childName,
            ITEM_SPEC_ID: specId,
            ITEM_SPEC_NAME: specName,
            ITEM_SPEC_VALUE: '',
            IS_REQUIRED: '1',
            STATUS: '1',
          })
        })
      })
    } else {
      const ownSpecs = [
        ...(Array.isArray(itemMaster.itemSpecifications) ? itemMaster.itemSpecifications : []),
        ...(specsByItemMasterId.get(id) || []),
      ]
      const seenSpecs = new Set()
      ownSpecs.forEach((sp) => {
        const specId = String(sp.itemSpecId ?? sp.item_spec_id ?? '').trim()
        if (!specId || seenSpecs.has(specId)) return
        seenSpecs.add(specId)
        const specName =
          String(sp.itemSpecName ?? sp.specName ?? '').trim() || specNameById.get(specId) || `Spec #${specId}`
        templates.push({
          SL_NO: templates.length + 1,
          ITEM_ID: id,
          ITEM_NAME: name,
          ITEM_SPEC_ID: specId,
          ITEM_SPEC_NAME: specName,
          ITEM_SPEC_VALUE: '',
          STATUS: '1',
        })
      })
    }
    return templates
  }

  const parseStoreIds = (raw) => {
    if (raw == null) return []
    if (Array.isArray(raw)) {
      return raw.map((v) => String(v ?? '').trim()).filter(Boolean)
    }
    return String(raw)
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
  }

  const itemOptions = masterList
    .filter((m) => {
      const isActive = String(m.status ?? m.STATUS ?? '') === '1'
      const mBuId = String(m.buId ?? m.bu_id ?? '').trim()
      const mBgId = String(m.bgId ?? m.bg_id ?? '').trim()
      const matchBu = !buIdParam || mBuId === String(buIdParam)
      const matchBg = !bgIdParam || mBgId === String(bgIdParam)
      return isActive && matchBu && matchBg
    })
    .map((m) => {
      const id = String(m.id ?? m.ID ?? '')
      const name = String(m.itemName ?? m.item_name ?? '').trim()
      const code = String(m.itemCode ?? m.item_code ?? '').trim()
      const label = name ? (code ? `${name} (${code})` : name) : code || id
      const uomId = m.uomId != null ? String(m.uomId) : ''
      const uomName = String(m.uomName ?? '').trim() || (uomId ? uomNameById.get(uomId) || '' : '')
      const itemStoreIds = parseStoreIds(m.itemStoreId ?? m.item_store_id)
      return {
        value: id,
        label,
        itemName: name || label,
        uomId,
        uomName,
        itemStoreIds,
        specificationTemplates: buildSpecTemplates(m),
      }
    })
    .sort((a, b) => a.label.localeCompare(b.label))

  return { employeeOptions, storeOptions, itemOptions, uomOptions }
}
