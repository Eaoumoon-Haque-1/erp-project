/**
 * @file Option loaders for Purchase CS (reuses Purchase Order reference loader
 * while computing remaining PR line item quantities against existing Purchase CS rows).
 */
import {
  CURRENCY_OPTIONS,
  loadPurchaseOrderOptions,
  MODE_OF_PAYMENT_OPTIONS,
  PURCHASE_TYPE_OPTIONS,
  REFERENCE_TYPE_OPTIONS,
} from '../../purchase-order/data/purchaseOrderOptions'
import { purchaseCsApi } from '../api/purchaseCsApi'

export {
  CURRENCY_OPTIONS,
  MODE_OF_PAYMENT_OPTIONS,
  PURCHASE_TYPE_OPTIONS,
  REFERENCE_TYPE_OPTIONS,
}

export async function loadPurchaseCsOptions(buId, bgId) {
  const buIdParam = buId ? Number(buId) : undefined
  const bgIdParam = bgId ? Number(bgId) : undefined
  const scopedParams = {}
  if (buIdParam) scopedParams.buId = buIdParam
  if (bgIdParam) scopedParams.bgId = bgIdParam

  const [poOpts, existingCsList] = await Promise.all([
    loadPurchaseOrderOptions(buId, bgId),
    purchaseCsApi.list(scopedParams).catch(() => []),
  ])

  const csUsedByPrDtlsId = new Map()
  ;(Array.isArray(existingCsList) ? existingCsList : []).forEach((cs) => {
    ;(Array.isArray(cs?.items) ? cs.items : []).forEach((it) => {
      if (it?.status != null && Number(it.status) !== 1) return
      const prDtlsId = it?.purchaseReqDtlsId != null ? String(it.purchaseReqDtlsId) : ''
      if (!prDtlsId) return
      const usedQty = Number(it?.qty) || 0
      csUsedByPrDtlsId.set(prDtlsId, (csUsedByPrDtlsId.get(prDtlsId) || 0) + usedQty)
    })
  })

  const purchaseReqOptions = (poOpts.purchaseReqOptions || []).map((pr) => {
    const updatedItems = (Array.isArray(pr.items) ? pr.items : []).map((it) => {
      const prDtlsId = it?.id != null ? String(it.id) : ''
      const reqQty = Number(it?.qty) || 0
      const csUsed = csUsedByPrDtlsId.get(prDtlsId) || 0
      const csRemaining = Math.max(0, Number((reqQty - csUsed).toFixed(4)))
      return {
        ...it,
        orderedQty: csUsed,
        remainingQty: csRemaining,
      }
    })
    const hasRemainingItems = updatedItems.some((it) => Number(it.remainingQty) > 0)
    return {
      ...pr,
      items: updatedItems,
      hasRemainingItems,
    }
  })

  return {
    storeOptions: poOpts.storeOptions || [],
    purchaseReqOptions,
    supplierOptions: poOpts.supplierOptions || [],
    itemOptions: poOpts.itemOptions || [],
    uomOptions: poOpts.uomOptions || [],
  }
}
