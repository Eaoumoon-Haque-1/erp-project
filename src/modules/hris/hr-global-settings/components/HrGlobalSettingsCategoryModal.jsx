/**
 * @file Popup modal for managing Category Values (add, edit, drag-reorder, remove unused)
 * directly from the HRIS Global Settings Setup Data page.
 */
import { useEffect, useMemo, useState } from 'react'
import { getApiErrorMessage } from '../../../../api/errors'
import { showError, showSuccess } from '../../../../components/shared/actionAlerts'
import SearchableMultiSelect from '../../../../components/shared/SearchableMultiSelect'
import SearchableSelect from '../../../../components/shared/SearchableSelect'
import { departmentsApi } from '../../department/api/departmentApi'
import { designationDepartmentMappingsApi } from '../../designation-department-mapping/api/designationDepartmentMappingApi'
import { designationsApi } from '../../designation/api/designationApi'
import { hrLookupTypesApi } from '../../hr-lookup-type/api/hrLookupTypeApi'
import { hrEduLevelsApi } from '../../hr-edu-level/api/hrEduLevelApi'
import { hrEduLevelDegreeMapsApi } from '../../hr-edu-level-degree-map/api/hrEduLevelDegreeMapApi'
import { leaveTypesApi } from '../../leave-type/api/leaveTypeApi'
import { assetLookupTypesApi } from '../../../asset/asset-lookup-type/api/assetLookupTypeApi'
import { afmLookupApi } from '../../../accounts/afm-lookup/api/afmLookupApi'
import { paymentTypeMappingApi } from '../../../accounts/payment-type-mapping/api/paymentTypeMappingApi'
import { userLocationApi } from '../../../accounts/user-location/api/userLocationApi'
import { voucherTypeMappingApi } from '../../../accounts/voucher-type-mapping/api/voucherTypeMappingApi'
import { itemAttributeApi } from '../../../item/item-attribute/api/itemAttributeApi'
import { itemBrandApi } from '../../../item/item-brand/api/itemBrandApi'
import { itemCategoryApi } from '../../../item/item-category/api/itemCategoryApi'
import { itemSpecificationApi } from '../../../item/item-specification/api/itemSpecificationApi'
import { itemStoreApi } from '../../../item/item-store/api/itemStoreApi'
import { itemStoreEmployeeMapApi } from '../../../item/item-store/api/itemStoreEmployeeMapApi'
import { itemUomsApi } from '../../../item/item-uom/api/itemUomApi'
import { itemWarehouseApi } from '../../../item/item-warehouse/api/itemWarehouseApi'
import { itemWarehouseEmployeeMapApi } from '../../../item/item-warehouse/api/itemWarehouseEmployeeMapApi'
import { hrGlobalSettingsApi } from '../api/hrGlobalSettingsApi'

const MODAL_MODE_CONFIG = {
  'global-settings': {
    masterLabel: 'Category',
    masterCodeLabel: 'Category Code',
    sectionLabel: 'Category Values',
    valueLabel: 'Category Value',
    valueCodeLabel: 'Category Value Code',
    valueMaxLength: 150,
    codeMaxLength: 50,
    codeMinLength: 0,
    codePlaceholder: 'e.g. CODE',
  },
  'hr-lookup': {
    masterLabel: 'Lookup Type',
    masterCodeLabel: 'Lookup Type Code',
    sectionLabel: 'Lookup Values',
    valueLabel: 'Lookup Value',
    valueCodeLabel: 'Lookup Value Code',
    valueMaxLength: 150,
    codeMaxLength: 50,
    codeMinLength: 0,
    codePlaceholder: 'e.g. CODE',
  },
  'hr-dept': {
    masterLabel: 'Configure Section',
    masterCodeLabel: 'Target Table',
    sectionLabel: 'Departments',
    valueLabel: 'Department Name',
    valueCodeLabel: 'Short Name',
    valueMaxLength: 150,
    codeMaxLength: 100,
    codeMinLength: 2,
    codePlaceholder: 'e.g. HR',
    duplicateShortCheck: true,
    hideMasterSection: true,
    hideModalTitle: true,
    masterValue: 'HRIS Settings',
  },
  'hr-desig': {
    masterLabel: 'Configure Section',
    masterCodeLabel: 'Target Table',
    sectionLabel: 'Designations',
    valueLabel: 'Designation Name',
    valueCodeLabel: 'Short Name',
    valueMaxLength: 150,
    codeMaxLength: 100,
    codeMinLength: 2,
    codePlaceholder: 'e.g. CEO',
    duplicateShortCheck: true,
    hideMasterSection: true,
    hideModalTitle: true,
    masterValue: 'HRIS Settings',
  },
  'hr-edu-level': {
    masterLabel: 'Section',
    masterCodeLabel: 'Target Table',
    sectionLabel: 'Levels of Education',
    valueLabel: 'Level of Education',
    valueCodeLabel: 'Short Name',
    valueMaxLength: 50,
    codeMaxLength: 100,
    codeMinLength: 2,
    codePlaceholder: 'e.g. BSc',
    duplicateShortCheck: true,
    hideMasterSection: true,
    hideModalTitle: true,
    masterValue: 'HRIS Settings',
  },
  'hr-edu-level-degree-map': {
    masterLabel: 'Section',
    masterCodeLabel: 'Target Table',
    sectionLabel: 'Degree & Education Level Maps',
    parentLabel: 'Level of Education',
    valueLabel: 'Degree',
    parentIdField: 'hrEduLevelId',
    childIdField: 'degreeName',
    parentItemKey: 'levelName',
    childItemKey: 'degreeName',
    isPairMap: true,
    searchableParent: true,
    multiSelectChild: true,
    creatableChild: true,
    uniqueChildGlobally: true,
    valueMaxLength: 50,
    hideMasterSection: true,
    hideModalTitle: true,
    masterValue: 'HRIS Settings',
  },
  'hr-dept-desig-map': {
    masterLabel: 'Configure Section',
    masterCodeLabel: 'Target Table',
    sectionLabel: 'Designation under Department',
    parentLabel: 'Department',
    valueLabel: 'Designation',
    parentIdField: 'deptId',
    childIdField: 'desigId',
    parentItemKey: 'deptName',
    childItemKey: 'desigName',
    isPairMap: true,
    searchableParent: true,
    multiSelectChild: true,
    hideMasterSection: true,
    hideModalTitle: true,
    masterValue: 'HRIS Settings',
  },
  'hr-leave-type': {
    masterLabel: 'Section',
    masterCodeLabel: 'Target Table',
    sectionLabel: 'Leave Types',
    valueLabel: 'Leave Type Name',
    readonlyFixedCodeLabel: 'Leave Type Code',
    valueCodeLabel: 'Short Name',
    valueMaxLength: 50,
    codeMaxLength: 100,
    codeMinLength: 2,
    codePlaceholder: 'e.g. CL',
    duplicateShortCheck: true,
    hideMasterSection: true,
    hideModalTitle: true,
    masterValue: 'HRIS Settings',
  },
  'asset-lookup': {
    masterLabel: 'Asset Lookup Type',
    masterCodeLabel: 'Type Code',
    sectionLabel: 'Lookup Values',
    valueLabel: 'Lookup Value',
    valueCodeLabel: 'Value Code',
    valueMaxLength: 150,
    codeMaxLength: 50,
    codeMinLength: 0,
    codePlaceholder: 'e.g. SLM',
  },
  'afm-lookup': {
    masterLabel: 'Accounts Lookup Type',
    masterCodeLabel: 'Type Code',
    sectionLabel: 'Lookup Values',
    valueLabel: 'Lookup Value',
    valueCodeLabel: 'Value Code',
    valueMaxLength: 150,
    codeMaxLength: 50,
    codeMinLength: 0,
    codePlaceholder: 'e.g. BP',
  },
  'afm-ptype-pthrough-map': {
    masterLabel: 'Accounts Section',
    masterCodeLabel: 'Target Table',
    sectionLabel: 'Payment Type and Payment Through Map',
    parentLabel: 'Payment Type',
    valueLabel: 'Payment Through',
    parentIdField: 'paymentTypeId',
    childIdField: 'paymentThroughId',
    parentItemKey: 'paymentTypeName',
    childItemKey: 'paymentThroughName',
    isPairMap: true,
    searchableParent: true,
    multiSelectChild: true,
    hideMasterSection: true,
    hideModalTitle: true,
    masterValue: 'Accounts Settings',
  },
  'afm-vtype-ptype-map': {
    masterLabel: 'Accounts Section',
    masterCodeLabel: 'Target Table',
    sectionLabel: 'Voucher Type and Payment Type Map',
    parentLabel: 'Voucher Type',
    valueLabel: 'Payment Type',
    parentIdField: 'voucherTypeId',
    childIdField: 'paymentTypeId',
    parentItemKey: 'voucherTypeName',
    childItemKey: 'paymentTypeName',
    isPairMap: true,
    searchableParent: true,
    multiSelectChild: true,
    hideMasterSection: true,
    hideModalTitle: true,
    masterValue: 'Accounts Settings',
  },
  'afm-user-location': {
    masterLabel: 'Accounts Section',
    masterCodeLabel: 'Target Table',
    sectionLabel: 'User Locations',
    valueLabel: 'Location',
    valueCodeLabel: 'Short Name',
    valueMaxLength: 150,
    codeMaxLength: 50,
    codeMinLength: 0,
    codePlaceholder: 'e.g. HO',
    duplicateShortCheck: true,
    hideMasterSection: true,
    hideModalTitle: true,
    masterValue: 'Accounts Settings',
  },
  'item-specification': {
    masterLabel: 'Item Section',
    masterCodeLabel: 'Target Table',
    sectionLabel: 'Item Specifications',
    valueLabel: 'Specification Name',
    valueMaxLength: 150,
    hideValueCode: true,
    hideMasterSection: true,
    hideModalTitle: true,
    masterValue: 'Item Settings',
  },
  'item-attribute': {
    masterLabel: 'Item Section',
    masterCodeLabel: 'Target Table',
    sectionLabel: 'Item Attributes',
    valueLabel: 'Attribute Name',
    valueCodeLabel: 'Attribute Code',
    valueMinLength: 1,
    valueMaxLength: 150,
    codeMaxLength: 50,
    codeMinLength: 0,
    codePlaceholder: 'Auto (e.g. ATTR-00001)',
    duplicateShortCheck: true,
    hideMasterSection: true,
    hideModalTitle: true,
    masterValue: 'Item Settings',
  },
  'item-category': {
    masterLabel: 'Item Section',
    masterCodeLabel: 'Target Table',
    sectionLabel: 'Item Categories',
    valueLabel: 'Category Name',
    valueCodeLabel: 'Category Code',
    valueMinLength: 2,
    valueMaxLength: 150,
    codeMaxLength: 50,
    codeMinLength: 0,
    codePlaceholder: 'Auto (e.g. CAT-00001)',
    duplicateShortCheck: true,
    hideMasterSection: true,
    hideModalTitle: true,
    masterValue: 'Item Settings',
  },
  'item-uom': {
    masterLabel: 'Item Section',
    masterCodeLabel: 'Target Table',
    sectionLabel: 'Unit of measurement (UOM)',
    valueLabel: 'Unit Name',
    valueMinLength: 2,
    valueMaxLength: 50,
    hideValueCode: true,
    hideMasterSection: true,
    hideModalTitle: true,
    masterValue: 'Item Settings',
  },
  'item-brand': {
    masterLabel: 'Item Section',
    masterCodeLabel: 'Target Table',
    sectionLabel: 'Item Brands',
    valueLabel: 'Brand Name',
    valueCodeLabel: 'Brand Code',
    valueMinLength: 2,
    valueMaxLength: 150,
    codeMaxLength: 50,
    codeMinLength: 0,
    codePlaceholder: 'Auto (e.g. BRD-00001)',
    duplicateShortCheck: true,
    hideMasterSection: true,
    hideModalTitle: true,
    masterValue: 'Item Settings',
  },
  'item-store': {
    masterLabel: 'Item Section',
    masterCodeLabel: 'Target Table',
    sectionLabel: 'Item Stores',
    valueLabel: 'Store Name',
    valueCodeLabel: 'Store Code',
    valueMinLength: 2,
    valueMaxLength: 150,
    codeMaxLength: 50,
    codeMinLength: 0,
    codePlaceholder: 'Auto (e.g. STR-00001)',
    duplicateShortCheck: true,
    hideMasterSection: true,
    hideModalTitle: true,
    masterValue: 'Item Settings',
  },
  'item-warehouse': {
    masterLabel: 'Item Section',
    masterCodeLabel: 'Target Table',
    sectionLabel: 'Item Warehouses',
    valueLabel: 'Warehouse Name',
    valueCodeLabel: 'Warehouse Code',
    valueMinLength: 2,
    valueMaxLength: 150,
    codeMaxLength: 50,
    codeMinLength: 0,
    codePlaceholder: 'Auto (e.g. WH-00001)',
    duplicateShortCheck: true,
    hideMasterSection: true,
    hideModalTitle: true,
    masterValue: 'Item Settings',
  },
  'item-store-empl-map': {
    masterLabel: 'Item Section',
    masterCodeLabel: 'Target Table',
    sectionLabel: 'Assign Employee to Store',
    parentLabel: 'Store',
    valueLabel: 'Employee',
    parentIdField: 'storeId',
    childIdField: 'employeeId',
    parentItemKey: 'storeName',
    childItemKey: 'employeeName',
    isPairMap: true,
    searchableParent: true,
    multiSelectChild: true,
    hideMasterSection: true,
    hideModalTitle: true,
    masterValue: 'Item Settings',
  },
  'item-warehouse-empl-map': {
    masterLabel: 'Item Section',
    masterCodeLabel: 'Target Table',
    sectionLabel: 'Assign Employee To Warehouse',
    parentLabel: 'Warehouse',
    valueLabel: 'Employee',
    parentIdField: 'warehouseId',
    childIdField: 'employeeId',
    parentItemKey: 'warehouseName',
    childItemKey: 'employeeName',
    isPairMap: true,
    searchableParent: true,
    multiSelectChild: true,
    hideMasterSection: true,
    hideModalTitle: true,
    masterValue: 'Item Settings',
  },
}

let modalRowSeq = 1
function nextModalRowKey() {
  modalRowSeq += 1
  return `cat-val-row-${Date.now()}-${modalRowSeq}`
}

function createEmptyModalRow(sortOrder = 1) {
  return {
    _key: nextModalRowKey(),
    ID: '',
    HR_EDU_LEVEL_ID: '',
    DESIG_ID: '',
    CATEGORY_VALUE: '',
    FIXED_CODE: '',
    CATEGORY_VALUE_CODE: '',
    SORT_ORDER: String(sortOrder),
    STATUS: '1',
    IN_USE: false,
  }
}

function expandMultiChildPairRows(pairRows, existingRecords, parentField, childField) {
  const existingIdByPair = new Map(
    (Array.isArray(existingRecords) ? existingRecords : [])
      .filter((r) => r?.[parentField] != null && r?.[childField] != null && r?.id != null)
      .map((r) => [`${r[parentField]}::${r[childField]}`, Number(r.id)]),
  )
  return pairRows.flatMap((row) => {
    const parentId = Number(row.HR_EDU_LEVEL_ID)
    const statusVal = Number(row.STATUS ?? '1')
    return String(row.DESIG_ID || '')
      .split(',')
      .map((v) => v.trim())
      .filter(Boolean)
      .map((childId) => ({
        id: existingIdByPair.get(`${parentId}::${childId}`) ?? null,
        [parentField]: parentId,
        [childField]: Number(childId),
        status: statusVal,
      }))
  })
}

function buildInitialRows(
  dbRecords = [],
  checkedNames = [],
  blockItems = [],
  parentOptions = [],
  childOptions = [],
  modeCfg = {},
) {
  const {
    isPairMap = false,
    multiSelectChild = false,
    creatableChild = false,
    parentIdField = 'deptId',
    childIdField = 'desigId',
    parentItemKey = 'deptName',
    childItemKey = 'desigName',
  } = modeCfg
  const sortedDb = [...dbRecords].sort((a, b) => {
    const sa = Number(a?.sortOrder ?? 0)
    const sb = Number(b?.sortOrder ?? 0)
    if (sa !== sb) return sa - sb
    return Number(a?.id ?? 0) - Number(b?.id ?? 0)
  })

  const parentIdByLabel = new Map(
    (Array.isArray(parentOptions) ? parentOptions : []).map((opt) => [
      String(opt.label ?? '').trim().toLowerCase(),
      String(opt.value ?? ''),
    ]),
  )
  const childIdByLabel = new Map(
    (Array.isArray(childOptions) ? childOptions : []).map((opt) => [
      String(opt.label ?? '').trim().toLowerCase(),
      String(opt.value ?? ''),
    ]),
  )

  const fixedCodeByEntityName = new Map(
    (Array.isArray(blockItems) ? blockItems : [])
      .filter((item) => item?.leaveTypeCode)
      .map((item) => [
        String(item.entityName ?? item.typeName ?? '').trim().toLowerCase(),
        String(item.leaveTypeCode).trim(),
      ]),
  )

  const rows =
    isPairMap && multiSelectChild
      ? (() => {
          const grouped = new Map()
          sortedDb.forEach((rec) => {
            const rawPId = rec?.[parentIdField] ?? rec?.hrEduLevelId ?? rec?.levelOfEduId
            const pId = rawPId != null ? String(rawPId) : ''
            const cId = rec?.[childIdField] != null ? String(rec[childIdField]).trim() : ''
            if (!pId && !cId) return
            if (!grouped.has(pId)) {
              grouped.set(pId, {
                parentId: pId,
                childIds: [],
                statuses: [],
                inUse: false,
              })
            }
            const entry = grouped.get(pId)
            if (cId && !entry.childIds.includes(cId)) entry.childIds.push(cId)
            entry.statuses.push(String(rec?.status ?? 1))
            if (rec?.inUse) entry.inUse = true
          })
          return Array.from(grouped.values()).map((entry, idx) => ({
            _key: nextModalRowKey(),
            ID: entry.parentId,
            HR_EDU_LEVEL_ID: entry.parentId,
            DESIG_ID: entry.childIds.join(','),
            CATEGORY_VALUE: '',
            FIXED_CODE: '',
            CATEGORY_VALUE_CODE: '',
            SORT_ORDER: String(idx + 1),
            STATUS: entry.statuses.includes('1') ? '1' : entry.statuses[0] || '1',
            IN_USE: entry.inUse,
          }))
        })()
      : sortedDb.map((rec, idx) => {
          const valueText = String(
            rec.categoryValue ??
              rec.value ??
              rec.location ??
              rec.specName ??
              rec.attributeName ??
              rec.categoryName ??
              rec.unitName ??
              rec.brandName ??
              rec.storeName ??
              rec.warehouseName ??
              rec.departmentName ??
              rec.designationName ??
              rec.eduLevelName ??
              rec.levelOfEdu ??
              rec.degreeName ??
              rec.leaveTypeName ??
              '',
          )
          const fixedCode =
            String(rec.leaveTypeCode ?? '').trim() ||
            fixedCodeByEntityName.get(valueText.trim().toLowerCase()) ||
            ''
          const rawParentId =
            rec.hrEduLevelId ?? rec.levelOfEduId ?? (isPairMap ? rec[parentIdField] : rec.deptId)
          const rawChildId = isPairMap ? rec[childIdField] : rec.desigId
          return {
            _key: nextModalRowKey(),
            ID: rec.id != null ? String(rec.id) : '',
            HR_EDU_LEVEL_ID: rawParentId != null ? String(rawParentId) : '',
            DESIG_ID: rawChildId != null ? String(rawChildId) : '',
            CATEGORY_VALUE: valueText,
            FIXED_CODE: fixedCode,
            CATEGORY_VALUE_CODE: String(
              rec.categoryValueCode ?? rec.valueCode ?? rec.shortName ?? rec.attributeCode ?? rec.categoryCode ?? rec.brandCode ?? rec.storeCode ?? rec.warehouseCode ?? '',
            ),
            SORT_ORDER: rec.sortOrder != null ? String(Math.floor(Number(rec.sortOrder)) || idx + 1) : String(idx + 1),
            STATUS: rec.status != null ? String(rec.status) : '1',
            IN_USE: Boolean(rec.inUse),
          }
        })

  const itemByTypeName = new Map(
    (Array.isArray(blockItems) ? blockItems : []).map((item) => [item.typeName, item]),
  )
  const presentKeys = new Set(rows.map((r) => r.CATEGORY_VALUE.trim().toLowerCase()))
  const presentPairs = new Set()
  rows.forEach((r) => {
    if (!r.HR_EDU_LEVEL_ID || !r.DESIG_ID) return
    String(r.DESIG_ID)
      .split(',')
      .map((v) => v.trim())
      .filter(Boolean)
      .forEach((cid) => presentPairs.add(`${r.HR_EDU_LEVEL_ID}::${cid.toLowerCase()}`))
  })
  let maxOrder = rows.reduce((max, r) => Math.max(max, Number(r.SORT_ORDER) || 0), 0)

  checkedNames.forEach((name) => {
    const meta = itemByTypeName.get(name)
    if (isPairMap) {
      const parentName = meta?.[parentItemKey]
      const childName = meta?.[childItemKey]
      const resolvedParentId = parentName
        ? parentIdByLabel.get(String(parentName).trim().toLowerCase()) || ''
        : ''
      const resolvedChildId = childName
        ? childIdByLabel.get(String(childName).trim().toLowerCase()) ||
          (creatableChild ? String(childName).trim() : '')
        : ''
      if (!resolvedParentId && !resolvedChildId) return
      const pairKey = `${resolvedParentId}::${resolvedChildId.toLowerCase()}`
      if (resolvedParentId && resolvedChildId && presentPairs.has(pairKey)) return
      if (resolvedParentId && resolvedChildId) presentPairs.add(pairKey)
      if (multiSelectChild && resolvedParentId) {
        const existingParentRow = rows.find((r) => r.HR_EDU_LEVEL_ID === resolvedParentId)
        if (existingParentRow) {
          if (resolvedChildId) {
            const currentIds = String(existingParentRow.DESIG_ID || '')
              .split(',')
              .map((v) => v.trim())
              .filter(Boolean)
            if (!currentIds.includes(resolvedChildId)) {
              existingParentRow.DESIG_ID = [...currentIds, resolvedChildId].join(',')
            }
          }
          return
        }
      }
      maxOrder += 1
      rows.push({
        _key: nextModalRowKey(),
        ID: '',
        HR_EDU_LEVEL_ID: resolvedParentId,
        DESIG_ID: resolvedChildId,
        CATEGORY_VALUE: '',
        CATEGORY_VALUE_CODE: '',
        SORT_ORDER: String(maxOrder),
        STATUS: '1',
        IN_USE: false,
      })
      return
    }
    const clean = String(
      meta?.degreeName ??
        meta?.entityName ??
        meta?.departmentName ??
        meta?.designationName ??
        meta?.leaveTypeName ??
        name ??
        '',
    ).trim()
    const fixedCode = String(meta?.leaveTypeCode ?? '').trim()
    const cleanCode = String(meta?.valueCode ?? meta?.shortName ?? '').trim()
    const resolvedParentId = meta?.levelName
      ? parentIdByLabel.get(String(meta.levelName).trim().toLowerCase()) || ''
      : ''
    if (!clean) return
    const aliasKeys = [
      clean.toLowerCase(),
      ...(Array.isArray(meta?.aliases) ? meta.aliases.map((a) => String(a).trim().toLowerCase()) : []),
    ]
    if (!aliasKeys.some((key) => presentKeys.has(key))) {
      presentKeys.add(clean.toLowerCase())
      maxOrder += 1
      rows.push({
        _key: nextModalRowKey(),
        ID: '',
        HR_EDU_LEVEL_ID: resolvedParentId,
        DESIG_ID: '',
        CATEGORY_VALUE: clean,
        FIXED_CODE: fixedCode,
        CATEGORY_VALUE_CODE: cleanCode,
        SORT_ORDER: String(maxOrder),
        STATUS: '1',
        IN_USE: false,
      })
    }
  })

  if (rows.length === 0) {
    rows.push(createEmptyModalRow(1))
  }

  return rows
}

function tableInputClass(hasError, extra = '') {
  return [
    'w-full h-8 px-2.5 text-xs bg-white border rounded text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-1 transition-colors',
    hasError
      ? 'border-rose-500 bg-rose-50/20 focus:ring-rose-500 focus:border-rose-500'
      : 'border-gray-300 focus:ring-[#1453b8] focus:border-[#1453b8]',
    extra,
  ]
    .filter(Boolean)
    .join(' ')
}

function HrGlobalSettingsCategoryModal({
  open,
  block,
  mode = 'global-settings',
  dbRecords = [],
  checkedNames = [],
  parentOptions = [],
  childOptions = [],
  bgId,
  buId,
  onClose,
  onSaved,
}) {
  const modeCfg = MODAL_MODE_CONFIG[mode] || MODAL_MODE_CONFIG['global-settings']
  const {
    masterLabel,
    masterCodeLabel,
    sectionLabel,
    valueLabel,
    readonlyFixedCodeLabel,
    valueCodeLabel,
    parentLabel,
    isPairMap = false,
    searchableParent = false,
    multiSelectChild = false,
    creatableChild = false,
    uniqueChildGlobally = false,
    hideValueCode = false,
    hideMasterSection = false,
    hideModalTitle = false,
    valueMinLength = 2,
    valueMaxLength,
    codeMaxLength,
    codeMinLength,
    codePlaceholder,
  } = modeCfg
  const hasParentSelect = Boolean(parentLabel)
  const [rows, setRows] = useState([])
  const [snapshot, setSnapshot] = useState([])
  const [showRequiredErrors, setShowRequiredErrors] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [dragHandleIndex, setDragHandleIndex] = useState(null)
  const [draggedIndex, setDraggedIndex] = useState(null)
  const [dragOverIndex, setDragOverIndex] = useState(null)

  useEffect(() => {
    if (!open || !block) return
    const initial = buildInitialRows(
      dbRecords,
      checkedNames,
      block.items,
      parentOptions,
      childOptions,
      modeCfg,
    )
    setRows(initial)
    setSnapshot(initial.map((r) => ({ ...r })))
    setShowRequiredErrors(false)
    setDraggedIndex(null)
    setDragOverIndex(null)
    setDragHandleIndex(null)
  }, [open, block, dbRecords, checkedNames, parentOptions, childOptions, modeCfg])

  const rowErrors = useMemo(() => {
    const firstSeen = new Map()
    const firstSeenCode = new Map()
    const firstSeenPair = new Map()
    const errs = {}

    rows.forEach((row, index) => {
      const err = {}
      const parentVal = String(row.HR_EDU_LEVEL_ID || '').trim()
      if (hasParentSelect && showRequiredErrors && !parentVal) {
        err.HR_EDU_LEVEL_ID = `${parentLabel} is required`
      }
      if (isPairMap) {
        if (multiSelectChild) {
          const childIds = String(row.DESIG_ID || '')
            .split(',')
            .map((v) => v.trim())
            .filter(Boolean)
          if (showRequiredErrors && childIds.length === 0) {
            err.DESIG_ID = `${valueLabel} is required`
          } else if (creatableChild && valueMaxLength && childIds.some((cid) => cid.length > valueMaxLength)) {
            const tooLong = childIds.find((cid) => cid.length > valueMaxLength)
            err.DESIG_ID = `'${tooLong}' cannot exceed ${valueMaxLength} characters`
          } else if ((parentVal || uniqueChildGlobally) && childIds.length > 0) {
            const dupChild = childIds.find((cid) => {
              const normChild = cid.toLowerCase()
              const pairKey = uniqueChildGlobally ? normChild : `${parentVal}::${normChild}`
              if (firstSeenPair.has(pairKey)) return true
              firstSeenPair.set(pairKey, index)
              return false
            })
            if (dupChild !== undefined) {
              const dupKey = uniqueChildGlobally
                ? dupChild.toLowerCase()
                : `${parentVal}::${dupChild.toLowerCase()}`
              const dupRowIdx = firstSeenPair.get(dupKey)
              err.DESIG_ID = uniqueChildGlobally
                ? `Duplicate ${valueLabel} '${dupChild}' (already in row #${dupRowIdx + 1})`
                : `Duplicate mapping (already in row #${dupRowIdx + 1})`
            }
          }
        } else {
          const childVal = String(row.DESIG_ID || '').trim()
          if (showRequiredErrors && !childVal) {
            err.DESIG_ID = `${valueLabel} is required`
          } else if (parentVal && childVal) {
            const pairKey = `${parentVal}::${childVal}`
            if (firstSeenPair.has(pairKey)) {
              err.DESIG_ID = `Duplicate mapping (already in row #${firstSeenPair.get(pairKey) + 1})`
            } else {
              firstSeenPair.set(pairKey, index)
            }
          }
        }
        if (Object.keys(err).length > 0) {
          errs[row._key] = err
        }
        return
      }
      const trimmedName = String(row.CATEGORY_VALUE || '').trim()
      const lowerName = trimmedName.toLowerCase()

      if (!trimmedName) {
        if (showRequiredErrors) {
          err.CATEGORY_VALUE = `${valueLabel} is required`
        }
      } else if (trimmedName.length < valueMinLength) {
        err.CATEGORY_VALUE = `Must be at least ${valueMinLength} character${valueMinLength > 1 ? 's' : ''}`
      } else if (trimmedName.length > valueMaxLength) {
        err.CATEGORY_VALUE = `Cannot exceed ${valueMaxLength} characters`
      } else if (firstSeen.has(lowerName)) {
        err.CATEGORY_VALUE = `Duplicate value (already in row #${firstSeen.get(lowerName) + 1})`
      } else {
        firstSeen.set(lowerName, index)
      }

      const trimmedCode = hideValueCode ? '' : String(row.CATEGORY_VALUE_CODE || '').trim()
      if (!hideValueCode && trimmedCode) {
        if (codeMinLength > 0 && trimmedCode.length < codeMinLength) {
          err.CATEGORY_VALUE_CODE = `Must be at least ${codeMinLength} characters`
        } else if (trimmedCode.length > codeMaxLength) {
          err.CATEGORY_VALUE_CODE = `Cannot exceed ${codeMaxLength} characters`
        } else if (modeCfg.duplicateShortCheck) {
          const lowerCode = trimmedCode.toLowerCase()
          if (firstSeenCode.has(lowerCode)) {
            err.CATEGORY_VALUE_CODE = `Duplicate ${valueCodeLabel} (already in row #${firstSeenCode.get(lowerCode) + 1})`
          } else {
            firstSeenCode.set(lowerCode, index)
          }
        }
      }

      if (Object.keys(err).length > 0) {
        errs[row._key] = err
      }
    })

    return errs
  }, [rows, showRequiredErrors, hasParentSelect, isPairMap, multiSelectChild, creatableChild, uniqueChildGlobally, hideValueCode, parentLabel, valueLabel, valueCodeLabel, valueMinLength, valueMaxLength, codeMinLength, codeMaxLength, modeCfg.duplicateShortCheck])

  const effectiveChildOptions = useMemo(() => {
    if (!creatableChild) return childOptions
    const seen = new Set(
      (Array.isArray(childOptions) ? childOptions : []).map((o) =>
        String(o.value ?? '').trim().toLowerCase(),
      ),
    )
    const extra = []
    rows.forEach((r) => {
      String(r.DESIG_ID || '')
        .split(',')
        .map((v) => v.trim())
        .filter(Boolean)
        .forEach((val) => {
          const key = val.toLowerCase()
          if (seen.has(key)) return
          seen.add(key)
          extra.push({ value: val, label: val })
        })
    })
    return extra.length > 0 ? [...childOptions, ...extra] : childOptions
  }, [childOptions, creatableChild, rows])

  if (!open || !block) return null

  const hasAnyError = Object.keys(rowErrors).length > 0

  const handleRowChange = (key, field, value) => {
    setRows((prev) => prev.map((row) => (row._key === key ? { ...row, [field]: value } : row)))
  }

  const handleAddRow = () => {
    setRows((prev) => {
      const nextSort =
        prev.reduce((max, r) => Math.max(max, Number(r.SORT_ORDER) || 0), 0) + 1
      return [...prev, createEmptyModalRow(nextSort)]
    })
  }

  const handleRemoveRow = (targetRow) => {
    if (submitting || (targetRow.ID && targetRow.IN_USE)) return
    setRows((prev) =>
      prev
        .filter((row) => row._key !== targetRow._key)
        .map((row, idx) => ({ ...row, SORT_ORDER: String(idx + 1) })),
    )
  }

  const handleDrop = (targetIndex) => {
    if (draggedIndex === null || draggedIndex === targetIndex) {
      setDraggedIndex(null)
      setDragOverIndex(null)
      setDragHandleIndex(null)
      return
    }
    setRows((prev) => {
      const next = [...prev]
      const [moved] = next.splice(draggedIndex, 1)
      next.splice(targetIndex, 0, moved)
      return next.map((row, idx) => ({
        ...row,
        SORT_ORDER: String(idx + 1),
      }))
    })
    setDraggedIndex(null)
    setDragOverIndex(null)
    setDragHandleIndex(null)
  }

  const handleReset = () => {
    setRows(snapshot.map((r) => ({ ...r })))
    setShowRequiredErrors(false)
    setDraggedIndex(null)
    setDragOverIndex(null)
    setDragHandleIndex(null)
  }

  const handleSubmit = async (e) => {
    e?.preventDefault?.()
    setShowRequiredErrors(true)

    const hasBlankName = !isPairMap && rows.some((row) => !String(row.CATEGORY_VALUE || '').trim())
    const hasMissingParent =
      hasParentSelect && rows.some((row) => !String(row.HR_EDU_LEVEL_ID || '').trim())
    const hasMissingChild =
      isPairMap && rows.some((row) => !String(row.DESIG_ID || '').trim())
    if (hasBlankName || hasMissingParent || hasMissingChild || hasAnyError) {
      showError('Please fix the highlighted errors before updating.')
      return
    }

    setSubmitting(true)
    try {
      const numericBgId = Number(bgId || '1')
      const numericBuId = Number(buId || '1')
      const buildLookupValuesPayload = () => ({
        bgId: numericBgId,
        buId: numericBuId,
        typeName: block.category,
        typeCode: block.categoryCode,
        rows: rows.map((row, idx) => ({
          id: row.ID ? Number(row.ID) : null,
          value: String(row.CATEGORY_VALUE).trim(),
          valueCode: String(row.CATEGORY_VALUE_CODE || '').trim() || null,
          sortOrder: idx + 1,
          status: Number(row.STATUS ?? '1'),
        })),
      })
      const syncHandlers = {
        'hr-dept': () =>
          departmentsApi.syncBatch({
            bgId: numericBgId,
            buId: numericBuId,
            rows: rows.map((row, idx) => ({
              id: row.ID ? Number(row.ID) : null,
              departmentName: String(row.CATEGORY_VALUE).trim(),
              shortName: String(row.CATEGORY_VALUE_CODE || '').trim() || null,
              sortOrder: idx + 1,
              status: Number(row.STATUS ?? '1'),
            })),
          }),
        'hr-desig': () =>
          designationsApi.syncBatch({
            bgId: numericBgId,
            buId: numericBuId,
            rows: rows.map((row, idx) => ({
              id: row.ID ? Number(row.ID) : null,
              designationName: String(row.CATEGORY_VALUE).trim(),
              shortName: String(row.CATEGORY_VALUE_CODE || '').trim() || null,
              sortOrder: idx + 1,
              status: Number(row.STATUS ?? '1'),
            })),
          }),
        'hr-edu-level': () =>
          hrEduLevelsApi.syncBatch({
            rows: rows.map((row, idx) => ({
              id: row.ID ? Number(row.ID) : null,
              eduLevelName: String(row.CATEGORY_VALUE).trim(),
              shortName: String(row.CATEGORY_VALUE_CODE || '').trim() || null,
              sortOrder: idx + 1,
              status: Number(row.STATUS ?? '1'),
            })),
          }),
        'hr-edu-level-degree-map': () => {
          const existingByPair = new Map()
          const existingByName = new Map()
          ;(Array.isArray(dbRecords) ? dbRecords : []).forEach((r) => {
            const lvl = r?.hrEduLevelId ?? r?.levelOfEduId
            const degKey = String(r?.degreeName ?? '').trim().toLowerCase()
            if (!degKey) return
            if (lvl != null) existingByPair.set(`${lvl}::${degKey}`, r)
            existingByName.set(degKey, r)
          })
          const expandedRows = rows
            .flatMap((row) => {
              const hrEduLevelId = Number(row.HR_EDU_LEVEL_ID)
              const statusVal = Number(row.STATUS ?? '1')
              return String(row.DESIG_ID || '')
                .split(',')
                .map((v) => v.trim())
                .filter(Boolean)
                .map((degreeName) => {
                  const matched =
                    existingByPair.get(`${hrEduLevelId}::${degreeName.toLowerCase()}`) ||
                    existingByName.get(degreeName.toLowerCase())
                  return {
                    id: matched?.id != null ? Number(matched.id) : null,
                    hrEduLevelId,
                    degreeName,
                    shortName: matched?.shortName ? String(matched.shortName).trim() : null,
                    status: statusVal,
                  }
                })
            })
            .map((item, idx) => ({
              ...item,
              sortOrder: idx + 1,
            }))
          return hrEduLevelDegreeMapsApi.syncBatch({ rows: expandedRows })
        },
        'hr-dept-desig-map': () =>
          designationDepartmentMappingsApi.syncBatch({
            bgId: numericBgId,
            buId: numericBuId,
            rows: expandMultiChildPairRows(rows, dbRecords, 'deptId', 'desigId'),
          }),
        'hr-leave-type': () =>
          leaveTypesApi.syncBatch({
            bgId: numericBgId,
            buId: numericBuId,
            rows: rows.map((row, idx) => ({
              id: row.ID ? Number(row.ID) : null,
              leaveTypeName: String(row.CATEGORY_VALUE).trim(),
              leaveTypeCode: String(row.FIXED_CODE || '').trim() || null,
              shortName: String(row.CATEGORY_VALUE_CODE || '').trim() || null,
              sortOrder: idx + 1,
              status: Number(row.STATUS ?? '1'),
            })),
          }),
        'hr-lookup': () => hrLookupTypesApi.syncLookupValues(buildLookupValuesPayload()),
        'asset-lookup': () => assetLookupTypesApi.syncLookupValues(buildLookupValuesPayload()),
        'afm-lookup': () => afmLookupApi.syncLookupValues(buildLookupValuesPayload()),
        'afm-ptype-pthrough-map': () =>
          paymentTypeMappingApi.syncBatch({
            bgId: numericBgId,
            buId: numericBuId,
            rows: expandMultiChildPairRows(rows, dbRecords, 'paymentTypeId', 'paymentThroughId'),
          }),
        'afm-vtype-ptype-map': () =>
          voucherTypeMappingApi.syncBatch({
            bgId: numericBgId,
            buId: numericBuId,
            rows: expandMultiChildPairRows(rows, dbRecords, 'voucherTypeId', 'paymentTypeId'),
          }),
        'afm-user-location': () =>
          userLocationApi.syncBatch({
            bgId: numericBgId,
            buId: numericBuId,
            rows: rows.map((row) => ({
              id: row.ID ? Number(row.ID) : null,
              location: String(row.CATEGORY_VALUE).trim(),
              shortName: String(row.CATEGORY_VALUE_CODE || '').trim() || null,
              status: Number(row.STATUS ?? '1'),
            })),
          }),
        'item-specification': () =>
          itemSpecificationApi.syncBatch({
            bgId: numericBgId,
            buId: numericBuId,
            rows: rows.map((row, idx) => ({
              id: row.ID ? Number(row.ID) : null,
              specName: String(row.CATEGORY_VALUE).trim(),
              sortOrder: idx + 1,
              status: Number(row.STATUS ?? '1'),
            })),
          }),
        'item-attribute': () =>
          itemAttributeApi.syncBatch({
            bgId: numericBgId,
            buId: numericBuId,
            rows: rows.map((row) => ({
              id: row.ID ? Number(row.ID) : null,
              attributeName: String(row.CATEGORY_VALUE).trim(),
              attributeCode: String(row.CATEGORY_VALUE_CODE || '').trim() || null,
              status: Number(row.STATUS ?? '1'),
            })),
          }),
        'item-category': () =>
          itemCategoryApi.syncBatch({
            bgId: numericBgId,
            buId: numericBuId,
            rows: rows.map((row) => ({
              id: row.ID ? Number(row.ID) : null,
              categoryName: String(row.CATEGORY_VALUE).trim(),
              categoryCode: String(row.CATEGORY_VALUE_CODE || '').trim() || null,
              status: Number(row.STATUS ?? '1'),
            })),
          }),
        'item-uom': () =>
          itemUomsApi.syncBatch({
            bgId: numericBgId,
            buId: numericBuId,
            rows: rows.map((row, idx) => ({
              id: row.ID ? Number(row.ID) : null,
              unitName: String(row.CATEGORY_VALUE).trim(),
              sortOrder: idx + 1,
              status: Number(row.STATUS ?? '1'),
            })),
          }),
        'item-brand': () =>
          itemBrandApi.syncBatch({
            bgId: numericBgId,
            buId: numericBuId,
            rows: rows.map((row) => ({
              id: row.ID ? Number(row.ID) : null,
              brandName: String(row.CATEGORY_VALUE).trim(),
              brandCode: String(row.CATEGORY_VALUE_CODE || '').trim() || null,
              status: Number(row.STATUS ?? '1'),
            })),
          }),
        'item-store': () =>
          itemStoreApi.syncBatch({
            bgId: numericBgId,
            buId: numericBuId,
            rows: rows.map((row) => ({
              id: row.ID ? Number(row.ID) : null,
              storeName: String(row.CATEGORY_VALUE).trim(),
              storeCode: String(row.CATEGORY_VALUE_CODE || '').trim() || null,
              status: Number(row.STATUS ?? '1'),
            })),
          }),
        'item-warehouse': () =>
          itemWarehouseApi.syncBatch({
            bgId: numericBgId,
            buId: numericBuId,
            rows: rows.map((row) => ({
              id: row.ID ? Number(row.ID) : null,
              warehouseName: String(row.CATEGORY_VALUE).trim(),
              warehouseCode: String(row.CATEGORY_VALUE_CODE || '').trim() || null,
              status: Number(row.STATUS ?? '1'),
            })),
          }),
        'item-store-empl-map': () =>
          itemStoreEmployeeMapApi.syncBatch({
            bgId: numericBgId,
            buId: numericBuId,
            rows: expandMultiChildPairRows(rows, dbRecords, 'storeId', 'employeeId'),
          }),
        'item-warehouse-empl-map': () =>
          itemWarehouseEmployeeMapApi.syncBatch({
            bgId: numericBgId,
            buId: numericBuId,
            rows: expandMultiChildPairRows(rows, dbRecords, 'warehouseId', 'employeeId'),
          }),
        'global-settings': () =>
          hrGlobalSettingsApi.syncCategoryValues({
            bgId: numericBgId,
            buId: numericBuId,
            category: block.category,
            categoryCode: block.categoryCode,
            rows: rows.map((row, idx) => ({
              id: row.ID ? Number(row.ID) : null,
              categoryValue: String(row.CATEGORY_VALUE).trim(),
              categoryValueCode: String(row.CATEGORY_VALUE_CODE || '').trim() || null,
              sortOrder: idx + 1,
              status: Number(row.STATUS ?? '1'),
            })),
          }),
      }
      const updatedRecords = await (syncHandlers[mode] || syncHandlers['global-settings'])()
      await onSaved?.(block.category, updatedRecords)
      onClose?.()
      await showSuccess(`${block.category} values saved successfully.`)
    } catch (err) {
      showError(getApiErrorMessage(err, `Failed to save ${block.category} values.`))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div
      className={'fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4'}
      role={'dialog'}
      aria-modal={'true'}
      aria-labelledby={'hr-global-settings-category-modal-title'}
    >
      <div
        className={
          'w-full max-w-5xl max-h-[92vh] flex flex-col rounded-lg border border-gray-200 bg-[#f8fafc] shadow-2xl overflow-hidden'
        }
      >
        {/* Modal Header */}
        <div
          className={`flex items-center ${hideModalTitle ? 'justify-end px-4 py-2' : 'justify-between px-5 py-3'
            } bg-white border-b border-gray-200`}
        >
            {!hideModalTitle && (
              <div className={'flex items-center gap-2'}>
                <div className={'w-1.5 h-4 bg-[#1453b8] rounded-full'} />
                <h2
                  id={'hr-global-settings-category-modal-title'}
                  className={'text-sm font-bold text-gray-800'}
                >
                  {block.category} Values
                </h2>
              </div>
            )}
            <button
              type={'button'}
              onClick={onClose}
              disabled={submitting}
              aria-label={'Close modal'}
              className={
                'inline-flex items-center justify-center h-7 w-7 rounded text-gray-500 hover:text-gray-800 hover:bg-gray-100 transition-colors cursor-pointer disabled:opacity-50'
              }
            >
              ✕
            </button>
          </div>

          {/* Scrollable Modal Body */}
          <div className={'flex-1 overflow-y-auto p-4 space-y-4'}>
            {/* SECTION 1: CATEGORY MASTER (READONLY) */}
            {!hideMasterSection && (
              <div className={'bg-white p-4 rounded border border-gray-200 shadow-xs'}>
                <div
                  className={`grid grid-cols-1 ${masterCodeLabel === 'Target Table' ? 'sm:grid-cols-2' : 'sm:grid-cols-3'
                    } gap-4 items-end`}
                >
                  <div>
                    <label className={'block text-xs font-semibold text-gray-700 mb-1'}>
                      {masterLabel} <span className={'text-rose-500'}>*</span>
                    </label>
                    <input
                      type={'text'}
                      value={modeCfg.masterValue || block.category}
                      readOnly
                      tabIndex={-1}
                      className={
                        'w-full h-9 px-3 text-xs font-semibold text-gray-800 bg-gray-100 border border-gray-300 rounded cursor-not-allowed focus:outline-none'
                      }
                    />
                  </div>

                  {masterCodeLabel !== 'Target Table' && (
                    <div>
                      <label className={'block text-xs font-semibold text-gray-700 mb-1'}>
                        {masterCodeLabel}
                      </label>
                      <input
                        type={'text'}
                        value={block.categoryCode}
                        readOnly
                        tabIndex={-1}
                        className={
                          'w-full h-9 px-3 text-xs font-semibold text-gray-800 bg-gray-100 border border-gray-300 rounded cursor-not-allowed focus:outline-none'
                        }
                      />
                    </div>
                  )}

                  <div>
                    <label className={'block text-xs font-semibold text-gray-700 mb-1'}>
                      Is Active? <span className={'text-rose-500'}>*</span>
                    </label>
                    <div className={'flex items-center h-9'}>
                      <label className={'erp-switch-field !h-auto !w-auto !text-xs gap-2 flex items-center opacity-80 cursor-not-allowed'}>
                        <input
                          className={'erp-switch-control pointer-events-none'}
                          type={'checkbox'}
                          role={'switch'}
                          checked={true}
                          disabled
                          readOnly
                        />
                        <span className={'text-xs font-medium text-gray-700 select-none'}>
                          Active
                        </span>
                      </label>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* SECTION 2: CATEGORY VALUES TABLE */}
            <div className={'bg-white p-4 rounded border border-gray-200 shadow-xs'}>
              <div className={'flex items-center justify-between pb-2 mb-3 border-b border-gray-100'}>
                <div className={'flex items-center gap-2'}>
                  <div className={'w-1.5 h-4 bg-[#1453b8] rounded-full'} />
                  <h3
                    id={hideModalTitle ? 'hr-global-settings-category-modal-title' : undefined}
                    className={'text-sm font-semibold text-gray-800 tracking-tight'}
                  >
                    {sectionLabel}
                  </h3>
                  <span className={'ml-1 px-2 py-0.5 text-[11px] font-medium bg-blue-50 text-[#1453b8] border border-blue-200 rounded'}>
                    {rows.length} {rows.length === 1 ? 'Value' : 'Values'}
                  </span>
                </div>
                <span className={'text-[11px] text-gray-400'}>
                  Drag rows using ≡ to reorder
                </span>
              </div>

              <div className={'overflow-x-auto rounded border border-gray-200'}>
                <table className={'w-full text-xs text-left border-collapse'}>
                  <thead className={'bg-[#1453b8] text-white font-semibold select-none'}>
                    <tr>
                      <th className={'w-16 px-2 py-2 text-center border-r border-[#1046a0]'}>#</th>
                      {hasParentSelect && (
                        <th className={'min-w-[190px] px-2.5 py-2 border-r border-[#1046a0]'}>
                          {parentLabel} <span className={'text-amber-300 font-bold'}>*</span>
                        </th>
                      )}
                      <th className={'min-w-[200px] px-2.5 py-2 border-r border-[#1046a0]'}>
                        {valueLabel} <span className={'text-amber-300 font-bold'}>*</span>
                      </th>
                      {readonlyFixedCodeLabel && (
                        <th className={'min-w-[140px] px-2.5 py-2 border-r border-[#1046a0]'}>
                          {readonlyFixedCodeLabel}
                        </th>
                      )}
                      {!isPairMap && !hideValueCode && (
                        <th className={'min-w-[160px] px-2.5 py-2 border-r border-[#1046a0]'}>
                          {valueCodeLabel}
                        </th>
                      )}
                      <th className={'w-28 px-2 py-2 text-center border-r border-[#1046a0]'}>
                        Is Active?
                      </th>
                      <th className={'w-28 px-2 py-2 text-center'}>Action</th>
                    </tr>
                  </thead>
                  <tbody className={'divide-y divide-gray-200 bg-white'}>
                    {rows.length === 0 ? (
                      <tr>
                        <td colSpan={4 + (hasParentSelect ? 1 : 0) + (readonlyFixedCodeLabel ? 1 : 0) + (!isPairMap && !hideValueCode ? 1 : 0)} className={'px-3 py-6 text-center text-gray-500 bg-gray-50/50'}>
                          <p className={'text-xs font-medium text-gray-600'}>No {valueLabel} added yet.</p>
                          <p className={'text-[11px] text-gray-400 mt-0.5'}>
                            Click &quot;+ Add More&quot; below to add values.
                          </p>
                        </td>
                      </tr>
                    ) : (
                      rows.map((row, index) => {
                        const err = rowErrors[row._key] || {}
                        const inUse = Boolean(row.ID && row.IN_USE)
                        const isDragging = draggedIndex === index
                        const isDragTarget = dragOverIndex === index && draggedIndex !== index

                        return (
                          <tr
                            key={row._key}
                            draggable={dragHandleIndex === index && !submitting}
                            onDragStart={(e) => {
                              setDraggedIndex(index)
                              e.dataTransfer.effectAllowed = 'move'
                            }}
                            onDragOver={(e) => {
                              e.preventDefault()
                              e.dataTransfer.dropEffect = 'move'
                              if (dragOverIndex !== index) setDragOverIndex(index)
                            }}
                            onDragLeave={() => {
                              if (dragOverIndex === index) setDragOverIndex(null)
                            }}
                            onDrop={(e) => {
                              e.preventDefault()
                              handleDrop(index)
                            }}
                            onDragEnd={() => {
                              setDraggedIndex(null)
                              setDragOverIndex(null)
                              setDragHandleIndex(null)
                            }}
                            className={[
                              'transition-colors',
                              index % 2 === 1 ? 'bg-gray-50/40' : 'bg-white',
                              isDragging ? 'opacity-45 bg-blue-50/40' : '',
                              isDragTarget ? 'bg-blue-50 border-t-2 border-[#1453b8]' : '',
                            ].join(' ')}
                          >
                            <td className={'px-2 py-1.5 text-center text-gray-500 font-mono text-xs border-r border-gray-100'}>
                              <div className={'inline-flex items-center justify-center gap-1.5'}>
                                <span
                                  onMouseDown={() => setDragHandleIndex(index)}
                                  onMouseUp={() => setDragHandleIndex(null)}
                                  title={'Drag to reorder'}
                                  className={'text-gray-400 hover:text-[#1453b8] cursor-grab active:cursor-grabbing select-none text-sm leading-none'}
                                >
                                  ≡
                                </span>
                                <span>{index + 1}</span>
                              </div>
                            </td>

                            {hasParentSelect && (
                              <td className={'px-1.5 py-1.5 border-r border-gray-100 align-top'}>
                                {searchableParent ? (
                                  <SearchableSelect
                                    value={row.HR_EDU_LEVEL_ID}
                                    options={parentOptions}
                                    placeholder={`--Select ${parentLabel}--`}
                                    hidePlaceholderOption={true}
                                    hideOptionCode={true}
                                    error={Boolean(err.HR_EDU_LEVEL_ID)}
                                    onChange={(val) =>
                                      handleRowChange(row._key, 'HR_EDU_LEVEL_ID', String(val ?? ''))
                                    }
                                    inputClassName={'!h-8'}
                                  />
                                ) : (
                                  <select
                                    value={row.HR_EDU_LEVEL_ID}
                                    onChange={(e) =>
                                      handleRowChange(row._key, 'HR_EDU_LEVEL_ID', e.target.value)
                                    }
                                    className={tableInputClass(Boolean(err.HR_EDU_LEVEL_ID))}
                                  >
                                    <option value={''}>--Select {parentLabel}--</option>
                                    {parentOptions.map((opt) => (
                                      <option key={opt.value} value={opt.value}>
                                        {opt.label}
                                      </option>
                                    ))}
                                  </select>
                                )}
                                {err.HR_EDU_LEVEL_ID && (
                                  <p className={'text-[11px] text-rose-600 mt-1 font-medium'}>
                                    {err.HR_EDU_LEVEL_ID}
                                  </p>
                                )}
                              </td>
                            )}

                            <td className={'px-1.5 py-1.5 border-r border-gray-100 align-top'}>
                              {isPairMap ? (
                                <>
                                  {multiSelectChild ? (
                                    <SearchableMultiSelect
                                      value={row.DESIG_ID}
                                      options={effectiveChildOptions}
                                      placeholder={`--Select ${valueLabel}--`}
                                      searchPlaceholder={
                                        creatableChild
                                          ? `Type to filter or add ${valueLabel.toLowerCase()}...`
                                          : `Type to filter ${valueLabel.toLowerCase()}s...`
                                      }
                                      emptyText={`No ${valueLabel.toLowerCase()}s found`}
                                      creatable={creatableChild}
                                      error={Boolean(err.DESIG_ID)}
                                      onChange={(val) =>
                                        handleRowChange(row._key, 'DESIG_ID', val)
                                      }
                                    />
                                  ) : (
                                    <select
                                      value={row.DESIG_ID}
                                      onChange={(e) =>
                                        handleRowChange(row._key, 'DESIG_ID', e.target.value)
                                      }
                                      className={tableInputClass(Boolean(err.DESIG_ID))}
                                    >
                                      <option value={''}>--Select {valueLabel}--</option>
                                      {childOptions.map((opt) => (
                                        <option key={opt.value} value={opt.value}>
                                          {opt.label}
                                        </option>
                                      ))}
                                    </select>
                                  )}
                                  {err.DESIG_ID && (
                                    <p className={'text-[11px] text-rose-600 mt-1 font-medium'}>
                                      {err.DESIG_ID}
                                    </p>
                                  )}
                                </>
                              ) : (
                                <>
                                  <input
                                    type={'text'}
                                    maxLength={valueMaxLength}
                                    value={row.CATEGORY_VALUE}
                                    placeholder={`e.g. ${block.category} Value`}
                                    onChange={(e) => handleRowChange(row._key, 'CATEGORY_VALUE', e.target.value)}
                                    className={tableInputClass(Boolean(err.CATEGORY_VALUE))}
                                  />
                                  {err.CATEGORY_VALUE && (
                                    <p className={'text-[11px] text-rose-600 mt-1 font-medium'}>
                                      {err.CATEGORY_VALUE}
                                    </p>
                                  )}
                                </>
                              )}
                            </td>

                            {readonlyFixedCodeLabel && (
                              <td className={'px-1.5 py-1.5 border-r border-gray-100 align-top'}>
                                <input
                                  type={'text'}
                                  value={row.FIXED_CODE || ''}
                                  placeholder={'-'}
                                  readOnly
                                  tabIndex={-1}
                                  className={
                                    'w-full h-8 px-2.5 text-xs font-semibold text-gray-700 bg-gray-100 border border-gray-300 rounded cursor-not-allowed focus:outline-none'
                                  }
                                />
                              </td>
                            )}

                            {!isPairMap && !hideValueCode && (
                              <td className={'px-1.5 py-1.5 border-r border-gray-100 align-top'}>
                                <input
                                  type={'text'}
                                  maxLength={codeMaxLength}
                                  value={row.CATEGORY_VALUE_CODE}
                                  placeholder={codePlaceholder}
                                  onChange={(e) => handleRowChange(row._key, 'CATEGORY_VALUE_CODE', e.target.value)}
                                  className={tableInputClass(Boolean(err.CATEGORY_VALUE_CODE))}
                                />
                                {err.CATEGORY_VALUE_CODE && (
                                  <p className={'text-[11px] text-rose-600 mt-1 font-medium'}>
                                    {err.CATEGORY_VALUE_CODE}
                                  </p>
                                )}
                              </td>
                            )}

                            <td className={'px-1.5 py-1.5 text-center border-r border-gray-100'}>
                              <div className={'flex items-center justify-center'}>
                                <label className={'erp-switch-field justify-center cursor-pointer !h-auto !w-auto !text-xs gap-2'}>
                                  <input
                                    className={'erp-switch-control'}
                                    type={'checkbox'}
                                    role={'switch'}
                                    checked={String(row.STATUS ?? '1') === '1'}
                                    onChange={(e) =>
                                      handleRowChange(row._key, 'STATUS', e.target.checked ? '1' : '0')
                                    }
                                  />
                                  <span className={'text-xs font-medium text-gray-700 select-none'}>
                                    {String(row.STATUS ?? '1') === '1' ? 'Active' : 'Inactive'}
                                  </span>
                                </label>
                              </div>
                            </td>

                            <td className={'px-1.5 py-1.5 text-center'}>
                              <button
                                type={'button'}
                                disabled={submitting || inUse}
                                title={
                                  inUse
                                    ? 'Cannot delete: this value is already used elsewhere'
                                    : 'Remove row'
                                }
                                onClick={() => handleRemoveRow(row)}
                                className={[
                                  'inline-flex items-center justify-center gap-1 h-7 px-2.5 rounded text-white font-medium text-xs transition-colors shadow-xs',
                                  inUse
                                    ? 'bg-gray-400 cursor-not-allowed opacity-80'
                                    : 'bg-rose-500 hover:bg-rose-600 cursor-pointer',
                                ].join(' ')}
                              >
                                <span className={'text-xs leading-none font-bold'}>
                                  {inUse ? '🔒' : '✕'}
                                </span>
                                <span>{inUse ? 'In Use' : 'Remove'}</span>
                              </button>
                            </td>
                          </tr>
                        )
                      })
                    )}
                  </tbody>
                </table>
              </div>

              <div className={'mt-3 flex flex-wrap items-center justify-between gap-2'}>
                <button
                  type={'button'}
                  onClick={handleAddRow}
                  disabled={submitting}
                  className={
                    'inline-flex items-center gap-1 h-8 px-3 bg-[#1453b8] hover:bg-[#1046a0] text-white rounded text-xs font-semibold cursor-pointer transition-colors shadow-xs disabled:opacity-50'
                  }
                >
                  <span className={'text-sm font-bold leading-none'}>+</span> Add More
                </button>
                <span className={'text-[11px] text-gray-400'}>
                  Click &quot;✕ Remove&quot; to delete any unused row.
                </span>
              </div>
            </div>

            {/* Modal Footer Buttons */}
            <div className={'flex items-center justify-end gap-2 pt-1'}>
              <button
                type={'button'}
                onClick={handleReset}
                disabled={submitting}
                className={
                  'px-4 py-1.5 text-xs font-medium text-gray-700 bg-white hover:bg-gray-50 border border-gray-300 rounded shadow-xs transition-colors cursor-pointer disabled:opacity-50'
                }
              >
                Reset
              </button>
              <button
                type={'button'}
                onClick={handleSubmit}
                disabled={submitting}
                className={
                  'inline-flex items-center px-5 py-1.5 text-xs font-semibold rounded bg-[#1453b8] hover:bg-[#1046a0] text-white shadow-xs focus:outline-none disabled:opacity-50 cursor-pointer transition-colors'
                }
              >
                {submitting ? 'Updating...' : 'Update'}
              </button>
            </div>
          </div>
        </div>
      </div>
      )
}

      export default HrGlobalSettingsCategoryModal
