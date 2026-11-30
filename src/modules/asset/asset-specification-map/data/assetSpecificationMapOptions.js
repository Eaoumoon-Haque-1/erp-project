/** @file Loads active Asset Item and Specification options for ASSET_ITEM_SPEC. */
import { afmLookupData } from '../../../../config/afmLookupData'
import { assetItemsApi } from '../../asset-item-information/api/assetItemApi'
import { assetLookupTypesApi } from '../../asset-lookup-type/api/assetLookupTypeApi'
import { assetLookupValuesApi } from '../../asset-lookup-value/api/assetLookupValueApi'

export async function loadAssetSpecificationMapReferences(businessUnitId, businessGroupId) {
  const buIdParam = businessUnitId ? Number(businessUnitId) : undefined
  const targetCode = String(afmLookupData?.assetSpecification || 'AS001').trim().toUpperCase()

  const [rawItems, typesRes] = await Promise.all([
    assetItemsApi.list(buIdParam).catch(() => []),
    assetLookupTypesApi.list(buIdParam).catch(() => []),
  ])

  let types = Array.isArray(typesRes) ? typesRes : []
  let targetType = types.find(
    (t) => String(t.typeCode ?? t.code ?? '').trim().toUpperCase() === targetCode,
  )

  // If not found in current BU, try fetching all types without BU filter
  if (!targetType) {
    const globalTypes = await assetLookupTypesApi.list().catch(() => [])
    types = Array.isArray(globalTypes) ? globalTypes : []
    targetType = types.find(
      (t) => String(t.typeCode ?? t.code ?? '').trim().toUpperCase() === targetCode,
    )
  }

  const typeNameId = targetType?.id != null ? String(targetType.id) : null

  let rawValues = []
  if (typeNameId) {
    try {
      rawValues = await assetLookupValuesApi.list({
        businessUnitId,
        typeId: typeNameId,
      })
    } catch {
      rawValues = []
    }

    if (!rawValues || rawValues.length === 0) {
      try {
        rawValues = await assetLookupValuesApi.getByType(typeNameId)
      } catch {
        rawValues = []
      }
    }

    if (!rawValues || rawValues.length === 0) {
      rawValues = targetType.lookupValues || []
    }
  }

  const itemsList = Array.isArray(rawItems) ? rawItems : rawItems?.data || []

  // All active items for lookup/display mapping
  const allItems = itemsList.map((record) => ({
    ID: String(record.id ?? record.ID ?? ''),
    ITEM_NAME: record.itemName ?? record.item_name ?? '',
  }))

  // Filter for Asset Item Name dropdown:
  // - Item Unit is Piece
  // - Active (status = 1)
  // - Matching logged-in user bg_id and bu_id
  const assetItems = itemsList
    .filter((record) => {
      const isActive = String(record.status ?? record.STATUS ?? 1) === '1'
      const recordBgId = String(record.bgId ?? record.bg_id ?? record.BG_ID ?? '').trim()
      const recordBuId = String(record.buId ?? record.bu_id ?? record.BU_ID ?? '').trim()
      const matchesBg = businessGroupId ? recordBgId === String(businessGroupId).trim() : true
      const matchesBu = businessUnitId ? recordBuId === String(businessUnitId).trim() : true

      const rawPieceOrSet = String(
        record.itemPieceOrSet ?? record.item_piece_or_set ?? record.ITEM_PIECE_OR_SET ?? '',
      ).trim().toLowerCase()
      const rawSets =
        record.itemSets ?? record.assetItemSets ?? record.ITEM_SETS ?? record.ASSET_ITEM_SETS ?? []
      const hasChildSets =
        Array.isArray(rawSets) &&
        rawSets.some((s) => {
          const childId = String(s.itemId ?? s.ITEM_ID ?? '').trim()
          const isSetActive = String(s.status ?? s.STATUS ?? 1) === '1'
          return isSetActive && childId && childId !== String(record.id ?? record.ID ?? '')
        })
      const isPiece = rawPieceOrSet !== 'set' && !hasChildSets

      return isActive && matchesBg && matchesBu && isPiece
    })
    .map((record) => ({
      ID: String(record.id ?? record.ID ?? ''),
      ITEM_NAME: record.itemName ?? record.item_name ?? '',
    }))

  const specificationOptions = (rawValues || [])
    .filter((v) => {
      const vTypeId = String(v.typeId ?? v.typeNameId ?? v.TYPE_ID ?? '')
      const matchType = !vTypeId || !typeNameId || vTypeId === typeNameId
      const active = v.status === undefined || v.status === null || String(v.status) === '1'
      return matchType && active
    })
    .sort((a, b) => Number(a.sortOrder || 0) - Number(b.sortOrder || 0))
    .map((v) => {
      const val = v.value ?? v.meaning ?? v.valueCode ?? String(v.id)
      return {
        value: val,
        label: val,
      }
    })

  return { assetItems, allItems, specificationOptions }
}
