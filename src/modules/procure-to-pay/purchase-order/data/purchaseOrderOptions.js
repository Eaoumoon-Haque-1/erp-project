/**
 * @file Dropdown option loaders and static options for Purchase Order
 * (Stores, Purchase Requisitions, Suppliers, Items with Specifications, UOMs).
 */
import { supplierApi } from '../../../accounts/supplier/api/supplierApi'
import { itemMasterApi } from '../../../item/item-master/api/itemMasterApi'
import { normalizeWarGuarApplicable } from './purchaseOrderApiMapper'
import { itemMasterSetApi } from '../../../item/item-master/api/itemMasterSetApi'
import { itemSpecicationMapApi } from '../../../item/item-master/api/itemSpecicationMapApi'
import { itemSpecificationApi } from '../../../item/item-specification/api/itemSpecificationApi'
import { itemStoreApi } from '../../../item/item-store/api/itemStoreApi'
import { itemUomsApi } from '../../../item/item-uom/api/itemUomApi'
import { poTermsCondApi } from '../../purchase-order-terms-cond/api/poTermsCondApi'
import { purchaseReqApi } from '../../purchase-requisition/api/purchaseReqApi'

export const REFERENCE_TYPE_OPTIONS = [
  { value: 'Purchase Requisition', label: 'Purchase Requisition' },
  { value: 'L/C', label: 'L/C' },
  { value: 'Direct', label: 'Direct' },
]

export const PURCHASE_TYPE_OPTIONS = [
  { value: 'Local', label: 'Local' },
  { value: 'Foreign', label: 'Foreign' },
]

export const MODE_OF_PAYMENT_OPTIONS = [
  { value: 'Cheque', label: 'Cheque' },
  { value: 'Cash', label: 'Cash' },
  { value: 'Bank Transfer', label: 'Bank Transfer' },
]

export const CURRENCY_OPTIONS = [
  { value: 'BDT', label: 'BDT' },
  { value: 'USD', label: 'USD' },
  { value: 'EUR', label: 'EUR' },
  { value: 'GBP', label: 'GBP' },
  { value: 'JPY', label: 'JPY' },
  { value: 'CNY', label: 'CNY' },
  { value: 'INR', label: 'INR' },
]

export async function loadPurchaseOrderOptions(buId, bgId) {
  const buIdParam = buId ? Number(buId) : undefined
  const bgIdParam = bgId ? Number(bgId) : undefined

  const scopedParams = { status: 1 }
  if (buIdParam) scopedParams.buId = buIdParam
  if (bgIdParam) scopedParams.bgId = bgIdParam

  const [
    rawStores,
    rawPurchaseReqs,
    rawSuppliers,
    rawItemMasters,
    rawItemMasterSets,
    rawItemSpecMaps,
    rawItemSpecifications,
    rawUoms,
    rawTermsConds,
  ] = await Promise.all([
    itemStoreApi.list(scopedParams).catch(() => []),
    purchaseReqApi.list(scopedParams).catch(() => []),
    supplierApi.list(scopedParams).catch(() => []),
    itemMasterApi.list(scopedParams).catch(() => []),
    itemMasterSetApi.list().catch(() => []),
    itemSpecicationMapApi.list().catch(() => []),
    itemSpecificationApi.list().catch(() => []),
    itemUomsApi.list(buIdParam).catch(() => []),
    poTermsCondApi.list(scopedParams).catch(() => []),
  ])

  const prList = Array.isArray(rawPurchaseReqs)
    ? rawPurchaseReqs
    : rawPurchaseReqs?.content || rawPurchaseReqs?.data || []
  const formatDateDdMmYyyy = (val) => {
    if (!val) return ''
    if (Array.isArray(val) && val.length >= 3) {
      const dd = String(val[2]).padStart(2, '0')
      const mm = String(val[1]).padStart(2, '0')
      const yyyy = String(val[0]).padStart(4, '0')
      return `${dd}-${mm}-${yyyy}`
    }
    const str = String(val).trim()
    const m = str.match(/^(\d{4})-(\d{2})-(\d{2})/)
    if (m) return `${m[3]}-${m[2]}-${m[1]}`
    return str
  }

  const purchaseReqOptions = prList
    .filter((p) => {
      const isActive = String(p.status ?? p.STATUS ?? '') === '1'
      const isApproved =
        String(p.prApprovalStatus ?? p.pr_approval_status ?? '').trim().toLowerCase() === 'approved'
      const pBuId = String(p.buId ?? p.bu_id ?? '').trim()
      const pBgId = String(p.bgId ?? p.bg_id ?? '').trim()
      const matchBu = !buIdParam || pBuId === String(buIdParam)
      const matchBg = !bgIdParam || pBgId === String(bgIdParam)
      return isActive && isApproved && matchBu && matchBg
    })
    .map((p) => {
      const id = String(p.id ?? p.ID ?? '')
      const prNo = String(p.prNo ?? p.pr_no ?? '').trim()
      const prDate = formatDateDdMmYyyy(p.prDate ?? p.pr_date)
      const label = prNo ? (prDate ? `${prNo} (${prDate})` : prNo) : id
      const itemStoreId = p.itemStoreId != null ? String(p.itemStoreId) : ''
      const items = Array.isArray(p.items) ? p.items : []
      const hasRemainingItems = items.some((it) => {
        const reqQty = Number(it?.qty) || 0
        const remaining =
          it?.remainingQty != null
            ? Number(it.remainingQty)
            : Math.max(0, reqQty - (Number(it?.orderedQty) || 0))
        return remaining > 0
      })
      return { value: id, label, prNo, itemStoreId, items, hasRemainingItems }
    })
    .sort((a, b) => Number(b.value) - Number(a.value))

  const approvedPrStoreIds = new Set(
    purchaseReqOptions.map((p) => String(p.itemStoreId || '').trim()).filter(Boolean),
  )

  const storeList = Array.isArray(rawStores) ? rawStores : rawStores?.content || rawStores?.data || []
  const storeOptions = storeList
    .filter((s) => {
      const id = String(s.id ?? s.ID ?? '').trim()
      const isActive = String(s.status ?? s.STATUS ?? '') === '1'
      const sBuId = String(s.buId ?? s.bu_id ?? '').trim()
      const sBgId = String(s.bgId ?? s.bg_id ?? '').trim()
      const matchBu = !buIdParam || sBuId === String(buIdParam)
      const matchBg = !bgIdParam || sBgId === String(bgIdParam)
      const hasApprovedPr = approvedPrStoreIds.has(id)
      return isActive && matchBu && matchBg && hasApprovedPr
    })
    .map((s) => {
      const id = String(s.id ?? s.ID ?? '')
      const name = String(s.storeName ?? s.store_name ?? '').trim()
      const code = String(s.storeCode ?? s.store_code ?? '').trim()
      const label = name ? (code ? `${name} (${code})` : name) : code || id
      return { value: id, label }
    })
    .sort((a, b) => a.label.localeCompare(b.label))

  const supplierList = Array.isArray(rawSuppliers)
    ? rawSuppliers
    : rawSuppliers?.content || rawSuppliers?.data || []
  const supplierOptions = supplierList
    .filter((s) => {
      const isActive = String(s.status ?? s.STATUS ?? '') === '1'
      const sBuId = String(s.buId ?? s.bu_id ?? '').trim()
      const sBgId = String(s.bgId ?? s.bg_id ?? '').trim()
      const matchBu = !buIdParam || !sBuId || sBuId === String(buIdParam)
      const matchBg = !bgIdParam || !sBgId || sBgId === String(bgIdParam)
      return isActive && matchBu && matchBg
    })
    .map((s) => {
      const id = String(s.id ?? s.ID ?? '')
      const name = String(s.supplierName ?? s.supplier_name ?? '').trim()
      const code = String(s.supplierCode ?? s.supplier_code ?? '').trim()
      const label = name ? (code ? `${name} (${code})` : name) : code || id
      const address = String(s.address ?? '').trim()
      return { value: id, label, supplierName: name || label, address }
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
          const warGuarType = normalizeWarGuarApplicable(
            sp.isWarGuarApplicable ?? sp.is_war_guar_applicable,
          )
          const isApplicable = warGuarType === 'Warranty' || warGuarType === 'Guarantee'
          templates.push({
            SL_NO: templates.length + 1,
            ITEM_ID: childId,
            ITEM_NAME: childName,
            ITEM_SPEC_ID: specId,
            ITEM_SPEC_NAME: specName,
            ITEM_SPEC_VALUE: '',
            IS_WAR_GUAR_APPLICABLE: warGuarType,
            WAR_GUAR_DETAILS: isApplicable ? String(sp.warGuarDetails ?? sp.war_guar_details ?? '') : '',
            WAR_GUAR_NO_OF_DAYS:
              isApplicable && (sp.warGuarNoOfDays ?? sp.war_guar_no_of_days) != null
                ? String(sp.warGuarNoOfDays ?? sp.war_guar_no_of_days)
                : '',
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
        const warGuarType = normalizeWarGuarApplicable(
          sp.isWarGuarApplicable ?? sp.is_war_guar_applicable,
        )
        const isApplicable = warGuarType === 'Warranty' || warGuarType === 'Guarantee'
        templates.push({
          SL_NO: templates.length + 1,
          ITEM_ID: id,
          ITEM_NAME: name,
          ITEM_SPEC_ID: specId,
          ITEM_SPEC_NAME: specName,
          ITEM_SPEC_VALUE: '',
          IS_WAR_GUAR_APPLICABLE: warGuarType,
          WAR_GUAR_DETAILS: isApplicable ? String(sp.warGuarDetails ?? sp.war_guar_details ?? '') : '',
          WAR_GUAR_NO_OF_DAYS:
            isApplicable && (sp.warGuarNoOfDays ?? sp.war_guar_no_of_days) != null
              ? String(sp.warGuarNoOfDays ?? sp.war_guar_no_of_days)
              : '',
          IS_REQUIRED: '1',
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
      const isAssetItem =
        Number(m.isAssetItem ?? m.is_asset_item ?? 0) === 1 ||
        String(m.isAssetItem ?? '').toLowerCase() === 'yes'
      return {
        value: id,
        label,
        itemName: name || label,
        uomId,
        uomName,
        itemStoreIds,
        isAssetItem,
        specificationTemplates: buildSpecTemplates(m),
      }
    })
    .sort((a, b) => a.label.localeCompare(b.label))

  const termsList = Array.isArray(rawTermsConds)
    ? rawTermsConds
    : rawTermsConds?.content || rawTermsConds?.data || []
  const termsCondOptions = termsList
    .filter((t) => {
      const isActive = String(t.status ?? t.STATUS ?? '') === '1'
      const tBuId = String(t.buId ?? t.bu_id ?? '').trim()
      const tBgId = String(t.bgId ?? t.bg_id ?? '').trim()
      const matchBu = !buIdParam || tBuId === String(buIdParam)
      const matchBg = !bgIdParam || tBgId === String(bgIdParam)
      return isActive && matchBu && matchBg
    })
    .sort((a, b) => Number(a.sortOrder ?? a.sort_order ?? 0) - Number(b.sortOrder ?? b.sort_order ?? 0))
    .map((t) => {
      const code = String(t.termConditionCode ?? t.term_condition_code ?? '').trim()
      const termCondition = String(t.termCondition ?? t.term_condition ?? '').trim()
      return {
        value: code,
        label: code,
        code,
        termCondition,
        id: String(t.id ?? t.ID ?? ''),
      }
    })
    .filter((o) => Boolean(o.code))

  return { storeOptions, purchaseReqOptions, supplierOptions, itemOptions, uomOptions, termsCondOptions }
}
