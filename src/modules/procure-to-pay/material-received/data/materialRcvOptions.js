/**
 * @file Dropdown option loaders and static options for Material Received
 * (Employees, Stores, Purchase Orders, Suppliers).
 */
import { supplierApi } from '../../../accounts/supplier/api/supplierApi'
import { employeesApi } from '../../../hris/employee-information/api/employeeApi'
import { itemStoreApi } from '../../../item/item-store/api/itemStoreApi'
import { purchaseOrderApi } from '../../purchase-order/api/purchaseOrderApi'

export const MR_REFERENCE_TYPE_OPTIONS = [
  { value: 'Purchase Order', label: 'Purchase Order' },
  { value: 'L/C', label: 'L/C' },
  { value: 'Direct', label: 'Direct' },
]

function formatDateDdMmYyyy(val) {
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

export async function loadMaterialRcvOptions(buId, bgId) {
  const buIdParam = buId ? Number(buId) : undefined
  const bgIdParam = bgId ? Number(bgId) : undefined

  const scopedParams = { status: 1 }
  if (buIdParam) scopedParams.buId = buIdParam
  if (bgIdParam) scopedParams.bgId = bgIdParam

  const [rawEmployees, rawStores, rawPurchaseOrders, rawSuppliers] = await Promise.all([
    employeesApi.list(buIdParam).catch(() => []),
    itemStoreApi.list(scopedParams).catch(() => []),
    purchaseOrderApi.list(scopedParams).catch(() => []),
    supplierApi.list(scopedParams).catch(() => []),
  ])

  const empList = Array.isArray(rawEmployees) ? rawEmployees : rawEmployees?.content || rawEmployees?.data || []
  const employeeOptions = empList
    .filter((e) => {
      const isActive = String(e.status ?? e.STATUS ?? '1') === '1'
      const empBuId = String(e.buId ?? e.bu_id ?? '').trim()
      const empBgId = String(e.bgId ?? e.bg_id ?? '').trim()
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
      const isActive = String(s.status ?? s.STATUS ?? '') === '1'
      const sBuId = String(s.buId ?? s.bu_id ?? '').trim()
      const sBgId = String(s.bgId ?? s.bg_id ?? '').trim()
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

  const poList = Array.isArray(rawPurchaseOrders)
    ? rawPurchaseOrders
    : rawPurchaseOrders?.content || rawPurchaseOrders?.data || []
  const purchaseOrderOptions = poList
    .filter((po) => {
      const isActive = String(po.status ?? po.STATUS ?? '') === '1'
      const isApproved =
        String(po.poApprovalStatus ?? po.po_approval_status ?? '').trim().toLowerCase() === 'approved'
      const poBuId = String(po.buId ?? po.bu_id ?? '').trim()
      const poBgId = String(po.bgId ?? po.bg_id ?? '').trim()
      const matchBu = !buIdParam || poBuId === String(buIdParam)
      const matchBg = !bgIdParam || poBgId === String(bgIdParam)
      return isActive && isApproved && matchBu && matchBg
    })
    .map((po) => {
      const id = String(po.id ?? po.ID ?? '')
      const poNo = String(po.poNo ?? po.po_no ?? '').trim()
      const poDate = formatDateDdMmYyyy(po.poDate ?? po.po_date)
      const label = poNo ? (poDate ? `${poNo} (${poDate})` : poNo) : id
      const items = Array.isArray(po.items) ? po.items : []
      const hasRemainingItems = items.some((it) => {
        const poQty = Number(it?.qty) || 0
        const remaining =
          it?.remainingQty != null
            ? Number(it.remainingQty)
            : Math.max(0, poQty - (Number(it?.receivedQty) || 0))
        return remaining > 0
      })
      return {
        value: id,
        label,
        poNo,
        itemStoreId: po.itemStoreId != null ? String(po.itemStoreId) : '',
        itemStoreName: po.itemStoreName || '',
        supplierId: po.supplierId != null ? String(po.supplierId) : '',
        supplierName: po.supplierName || '',
        supplierAddress: po.supplierAddress || '',
        currency: po.currency || '',
        items,
        hasRemainingItems,
      }
    })
    .sort((a, b) => Number(b.value) - Number(a.value))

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
      return { value: id, label, supplierName: label, address }
    })
    .sort((a, b) => a.label.localeCompare(b.label))

  return { employeeOptions, storeOptions, purchaseOrderOptions, supplierOptions }
}
