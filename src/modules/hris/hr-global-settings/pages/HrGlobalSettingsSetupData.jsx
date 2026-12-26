/**
 * @file Setup Data page for HRIS Global Settings (hr_global_settings) and HR Lookup Data (hr_lookup_type / hr_lookup_value).
 * Displays two stacked sections: Employee Setup Data and HR Lookup Data, each sharing identical checkbox,
 * styling, confirmation, Add New modal, and Add To DB sync behavior.
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import { getApiErrorMessage } from '../../../../api/errors'
import useAuth from '../../../../auth/useAuth'
import FormPage from '../../../../components/shared/FormPage'
import { confirmAction, showError, showSuccess } from '../../../../components/shared/actionAlerts'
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
import { hrGlobalSettingsApi } from '../api/hrGlobalSettingsApi'
import HrGlobalSettingsCategoryModal from '../components/HrGlobalSettingsCategoryModal'

const listPath = '/hris/employee-settings/hr-global-settings'

const EMPLOYEE_SETUP_BLOCKS = [
  {
    category: 'Employee Type',
    categoryCode: 'ET',
    items: [
      { number: 1, typeName: 'Permanent' },
      { number: 2, typeName: 'Probationary' },
      { number: 3, typeName: 'Contractual' },
      { number: 4, typeName: 'Temporary' },
      { number: 5, typeName: 'Intern' },
      { number: 6, typeName: 'Consultant' },
      { number: 7, typeName: 'Freelance' },
    ],
  },
  {
    category: 'Probation Status',
    categoryCode: 'PS',
    items: [
      { number: 1, typeName: 'Not Applicable' },
      { number: 2, typeName: 'Not Started' },
      { number: 3, typeName: 'In Progress' },
      { number: 4, typeName: 'Completed' },
      { number: 5, typeName: 'Confirmed' },
      { number: 6, typeName: 'Extended' },
      { number: 7, typeName: 'Failed' },
      { number: 8, typeName: 'Terminated' },
    ],
  },
  {
    category: 'Work Schedule',
    categoryCode: 'WS',
    items: [
      { number: 1, typeName: 'Full Time' },
      { number: 2, typeName: 'Part Time' },
      { number: 3, typeName: 'Day Shift' },
      { number: 4, typeName: 'Night Shift' },
      { number: 5, typeName: 'Rotational Shift' },
      { number: 6, typeName: 'Flexibe Shift' },
      { number: 7, typeName: 'Remote Work' },
      { number: 8, typeName: 'Hybrid Work' },
      { number: 9, typeName: 'Weekend Shift' },
      { number: 10, typeName: 'On Call' },
    ],
  },
  {
    category: 'Employment Status',
    categoryCode: 'ES',
    items: [
      { number: 1, typeName: 'Active' },
      { number: 2, typeName: 'Inactive' },
      { number: 3, typeName: 'Resigned' },
      { number: 4, typeName: 'Terminated' },
      { number: 5, typeName: 'Retired' },
      { number: 6, typeName: 'On Leave' },
      { number: 7, typeName: 'Suspended' },
    ],
  },
]

const HR_LOOKUP_BLOCKS = [
  {
    category: 'Country',
    categoryCode: 'CN',
    items: [
      { number: 1, typeName: 'Bangladesh' },
      { number: 2, typeName: 'India' },
      { number: 3, typeName: 'Pakistan' },
      { number: 4, typeName: 'Afghanistan' },
      { number: 5, typeName: 'Bhutan' },
      { number: 6, typeName: 'Maldives' },
      { number: 7, typeName: 'Nepal' },
      { number: 8, typeName: 'Sri Lanka' },
      { number: 9, typeName: 'China' },
      { number: 10, typeName: 'Japan' },
    ],
  },
  {
    category: 'Nationality',
    categoryCode: 'NN',
    items: [
      { number: 1, typeName: 'Bangladeshi' },
      { number: 2, typeName: 'Indian' },
      { number: 3, typeName: 'Pakistani' },
      { number: 4, typeName: 'Afghan' },
      { number: 5, typeName: 'Bhutanese' },
      { number: 6, typeName: 'Maldivian' },
      { number: 7, typeName: 'Nepali' },
      { number: 8, typeName: 'Sri Lankan' },
      { number: 9, typeName: 'Chinese' },
      { number: 10, typeName: 'Japanese' },
    ],
  },
  {
    category: 'Disability Type',
    categoryCode: 'DT',
    items: [
      { number: 1, typeName: 'Physical / Mobility Disabilities' },
      { number: 2, typeName: 'Vision Impairments' },
      { number: 3, typeName: 'Hearing Impairments' },
      { number: 4, typeName: 'Deaf-Blindness' },
      { number: 5, typeName: 'Speech and Language Disabilities' },
      { number: 6, typeName: 'Intellectual Disabilities' },
      { number: 7, typeName: 'Specific Learning Disabilities' },
      { number: 8, typeName: 'Mental Health / Psychosocial Conditions' },
      { number: 9, typeName: 'Chronic Neurological & Medical Conditions' },
      { number: 10, typeName: 'Multiple Disabilities' },
    ],
  },
]

const deptDesigMapItem = (number, deptName, desigName) => ({
  number,
  typeName: `${deptName}::${desigName}`,
  deptName,
  desigName,
})

const HRIS_CONFIGURE_BLOCKS = [
  {
    category: 'Department',
    categoryCode: 'hr_dept',
    entityField: 'departmentName',
    modalMode: 'hr-dept',
    items: [
      { number: 1, typeName: 'Human Resources (HR)', entityName: 'Human Resources', shortName: 'HR' },
      { number: 2, typeName: 'Information Technology (IT)', entityName: 'Information Technology', shortName: 'IT' },
      { number: 3, typeName: 'Finance (FIN)', entityName: 'Finance', shortName: 'FIN' },
      { number: 4, typeName: 'Accounting (ACCT)', entityName: 'Accounting', shortName: 'ACCT' },
      { number: 5, typeName: 'Marketing (MKT)', entityName: 'Marketing', shortName: 'MKT' },
      { number: 6, typeName: 'Legal / Compliance (LEGAL)', entityName: 'Legal / Compliance', shortName: 'LEGAL' },
      { number: 7, typeName: 'Procurement (PROC)', entityName: 'Procurement', shortName: 'PROC' },
      { number: 8, typeName: 'Customer Service (CS)', entityName: 'Customer Service', shortName: 'CS' },
      { number: 9, typeName: 'Quality Assurance (QA)', entityName: 'Quality Assurance', shortName: 'QA' },
      { number: 10, typeName: 'Logistics (LOG)', entityName: 'Logistics', shortName: 'LOG' },
    ],
  },
  {
    category: 'Designation',
    categoryCode: 'hr_desig',
    entityField: 'designationName',
    modalMode: 'hr-desig',
    items: [
      { number: 1, typeName: 'Chief Executive Officer (CEO)', entityName: 'Chief Executive Officer', shortName: 'CEO' },
      { number: 2, typeName: 'Chief Human Resources Officer (CHRO)', entityName: 'Chief Human Resources Officer', shortName: 'CHRO' },
      { number: 3, typeName: 'Chief Technology Officer (CTO)', entityName: 'Chief Technology Officer', shortName: 'CTO' },
      { number: 4, typeName: 'Chief Financial Officer (CFO)', entityName: 'Chief Financial Officer', shortName: 'CFO' },
      { number: 5, typeName: 'Managing Director (MD)', entityName: 'Managing Director', shortName: 'MD' },
      { number: 6, typeName: 'General Manager (GM)', entityName: 'General Manager', shortName: 'GM' },
      { number: 7, typeName: 'Manager (MG)', entityName: 'Manager', shortName: 'MG' },
      { number: 8, typeName: 'Software Engineer (SE)', entityName: 'Software Engineer', shortName: 'SE' },
      { number: 9, typeName: 'System Engineer (SYE)', entityName: 'System Engineer', shortName: 'SYE' },
      { number: 10, typeName: 'Executive (EX)', entityName: 'Executive', shortName: 'EX' },
    ],
  },
  {
    category: 'Designation under Department',
    categoryCode: 'hr_dept_desig_map',
    modalMode: 'hr-dept-desig-map',
    colSpanClass: 'lg:col-span-2',
    twoColumnHeaders: ['Department', 'Designation'],
    items: [
      deptDesigMapItem(1, 'Human Resources', 'Chief Human Resources Officer'),
      deptDesigMapItem(2, 'Human Resources', 'Manager'),
      deptDesigMapItem(3, 'Human Resources', 'Executive'),
      deptDesigMapItem(4, 'Information Technology', 'Chief Technology Officer'),
      deptDesigMapItem(5, 'Information Technology', 'Manager'),
      deptDesigMapItem(6, 'Information Technology', 'Software Engineer'),
      deptDesigMapItem(7, 'Information Technology', 'System Engineer'),
      deptDesigMapItem(8, 'Finance', 'Chief Financial Officer'),
      deptDesigMapItem(9, 'Finance', 'Manager'),
      deptDesigMapItem(10, 'Finance', 'Executive'),
      deptDesigMapItem(11, 'Accounting', 'Manager'),
      deptDesigMapItem(12, 'Accounting', 'Executive'),
      deptDesigMapItem(13, 'Marketing', 'General Manager'),
      deptDesigMapItem(14, 'Marketing', 'Manager'),
      deptDesigMapItem(15, 'Marketing', 'Executive'),
      deptDesigMapItem(16, 'Legal / Compliance', 'Manager'),
      deptDesigMapItem(17, 'Procurement', 'Manager'),
      deptDesigMapItem(18, 'Customer Service', 'Manager'),
      deptDesigMapItem(19, 'Quality Assurance', 'Manager'),
      deptDesigMapItem(20, 'Logistics', 'Manager'),
    ],
  },
]

const degreeMapItem = (number, levelName, degreeName) => ({
  number,
  typeName: `${levelName}::${degreeName}`,
  levelName,
  degreeName,
})

const EDUCATION_DEGREE_BLOCKS = [
  {
    category: 'Level of Education',
    categoryCode: 'hr_edu_level',
    entityField: 'eduLevelName',
    modalMode: 'hr-edu-level',
    items: [
      { number: 1, typeName: 'Secondary School Certificate', entityName: 'Secondary School Certificate' },
      { number: 2, typeName: 'Higher Secondary Certificate', entityName: 'Higher Secondary Certificate' },
      { number: 3, typeName: 'Undergraduate / Bachelor’s', entityName: 'Undergraduate / Bachelor’s' },
      { number: 4, typeName: 'Postgraduate / Master’s', entityName: 'Postgraduate / Master’s' },
      { number: 5, typeName: 'Research & Doctoral', entityName: 'Research & Doctoral' },
    ],
  },
  {
    category: 'Degree & Education Level Map',
    categoryCode: 'hr_edu_level_degree_map',
    modalMode: 'hr-edu-level-degree-map',
    colSpanClass: 'lg:col-span-2',
    twoColumnHeaders: ['Level of Education', 'Degree'],
    items: [
      degreeMapItem(1, 'Secondary School Certificate', 'SSC'),
      degreeMapItem(2, 'Secondary School Certificate', 'Dhakhil'),
      degreeMapItem(3, 'Secondary School Certificate', 'O-Level'),
      degreeMapItem(4, 'Higher Secondary Certificate', 'HSC'),
      degreeMapItem(5, 'Higher Secondary Certificate', 'Alim'),
      degreeMapItem(6, 'Higher Secondary Certificate', 'A-Level'),
      degreeMapItem(7, 'Undergraduate / Bachelor’s', 'BA'),
      degreeMapItem(8, 'Undergraduate / Bachelor’s', 'BSc'),
      degreeMapItem(9, 'Undergraduate / Bachelor’s', 'BBA'),
      degreeMapItem(10, 'Undergraduate / Bachelor’s', 'Fazil'),
      degreeMapItem(11, 'Postgraduate / Master’s', 'MA'),
      degreeMapItem(12, 'Postgraduate / Master’s', 'MSc'),
      degreeMapItem(13, 'Postgraduate / Master’s', 'MBA'),
      degreeMapItem(14, 'Postgraduate / Master’s', 'Kamil'),
      degreeMapItem(15, 'Research & Doctoral', 'MPhil'),
      degreeMapItem(16, 'Research & Doctoral', 'PhD'),
      degreeMapItem(17, 'Research & Doctoral', 'FCPS'),
    ],
  },
]

const LEAVE_SETTINGS_BLOCKS = [
  {
    category: 'Leave Type',
    categoryCode: 'hr_leave_type',
    entityField: 'leaveTypeName',
    modalMode: 'hr-leave-type',
    items: [
      { number: 1, typeName: 'Casual Leave (LTCL)', entityName: 'Casual Leave', leaveTypeCode: 'LTCL' },
      { number: 2, typeName: 'Sick / Medical Leave (LTSL)', entityName: 'Sick / Medical Leave', leaveTypeCode: 'LTSL' },
      { number: 3, typeName: 'Annual / Earned Leave (LTAL)', entityName: 'Annual / Earned Leave', leaveTypeCode: 'LTAL' },
      { number: 4, typeName: 'Marriage Leave (LTML)', entityName: 'Marriage Leave', leaveTypeCode: 'LTML' },
      { number: 5, typeName: 'Maternity Leave (LTMTL)', entityName: 'Maternity Leave', leaveTypeCode: 'LTMTL' },
      { number: 6, typeName: 'Paternity Leave (LTPTL)', entityName: 'Paternity Leave', leaveTypeCode: 'LTPTL' },
      { number: 7, typeName: 'Compensatory Leave (LTCML)', entityName: 'Compensatory Leave', leaveTypeCode: 'LTCML' },
    ],
  },
]

const ASSET_SETTINGS_BLOCKS = [
  {
    category: 'Depreciation Method',
    categoryCode: 'DM001',
    items: [
      { number: 1, typeName: 'Straight-Line Method' },
      {
        number: 2,
        typeName: 'Declining Balance / Double-Declining Balance',
        aliases: ['Declining Balance / Double-Declining Balance (DDB)'],
      },
      { number: 3, typeName: 'Units-of-Production Method' },
      {
        number: 4,
        typeName: "Sum-of-the-Years'-Digits",
        aliases: ["Sum-of-the-Years'-Digits (SYD)"],
      },
    ],
  },
]

const pTypePThroughMapItem = (number, paymentTypeName, paymentThroughName) => ({
  number,
  typeName: `${paymentTypeName}::${paymentThroughName}`,
  leftLabel: paymentTypeName,
  rightLabel: paymentThroughName,
  paymentTypeName,
  paymentThroughName,
})

const vTypePTypeMapItem = (number, voucherTypeName, paymentTypeName) => ({
  number,
  typeName: `${voucherTypeName}::${paymentTypeName}`,
  leftLabel: voucherTypeName,
  rightLabel: paymentTypeName,
  voucherTypeName,
  paymentTypeName,
})

const ACCOUNTS_SETTINGS_BLOCKS = [
  {
    category: 'Voucher Type',
    categoryCode: 'VT001',
    items: [
      { number: 1, typeName: 'Bank Payment Voucher', valueCode: 'BP' },
      { number: 2, typeName: 'Bank Receive Voucher', valueCode: 'BR' },
      { number: 3, typeName: 'Cash Payment Voucher', valueCode: 'CP' },
      { number: 4, typeName: 'Cash Receive Voucher', valueCode: 'CR' },
      { number: 5, typeName: 'Contra Voucher', valueCode: 'CV' },
      { number: 6, typeName: 'Journal Voucher', valueCode: 'JV' },
    ],
  },
  {
    category: 'Payment Type',
    categoryCode: 'PT001',
    items: [
      { number: 1, typeName: 'Cash', valueCode: 'PT001' },
      { number: 2, typeName: 'Cheque', valueCode: 'PT002' },
      { number: 3, typeName: 'Credit card master', valueCode: 'PT003' },
      { number: 4, typeName: 'Credit card VISA', valueCode: 'PT004' },
      { number: 5, typeName: 'DD', valueCode: 'PT005' },
    ],
  },
  {
    category: 'Payment Through',
    categoryCode: 'PTH001',
    items: [
      { number: 1, typeName: 'RTGS', valueCode: 'PTH001' },
      { number: 2, typeName: 'Cash', valueCode: 'PTH002' },
      { number: 3, typeName: 'A/C Payee', valueCode: 'PTH003' },
    ],
  },
  {
    category: 'Payment Terms',
    categoryCode: 'PTR001',
    items: [
      { number: 1, typeName: 'Cash in Advance', valueCode: '' },
      { number: 2, typeName: 'Cash on Delivery (COD)', valueCode: '' },
      { number: 3, typeName: 'Advance Payment', valueCode: '' },
      { number: 4, typeName: 'Partial Advance + Balance on Delivery', valueCode: '' },
      { number: 5, typeName: 'Credit', valueCode: '' },
      { number: 6, typeName: '50% Advance + 50% After Delivery', valueCode: '' },
    ],
  },
  {
    category: 'Voucher Type and Payment Type Map',
    categoryCode: 'afm_v_type_p_type_map',
    modalMode: 'afm-vtype-ptype-map',
    colSpanClass: 'lg:col-span-2',
    twoColumnHeaders: ['Voucher Type', 'Payment Type'],
    items: [
      vTypePTypeMapItem(1, 'Bank Payment Voucher', 'Cheque'),
      vTypePTypeMapItem(2, 'Bank Payment Voucher', 'Credit card master'),
      vTypePTypeMapItem(3, 'Bank Payment Voucher', 'Credit card VISA'),
      vTypePTypeMapItem(4, 'Bank Payment Voucher', 'DD'),
      vTypePTypeMapItem(5, 'Bank Receive Voucher', 'Cheque'),
      vTypePTypeMapItem(6, 'Bank Receive Voucher', 'Credit card master'),
      vTypePTypeMapItem(7, 'Bank Receive Voucher', 'Credit card VISA'),
      vTypePTypeMapItem(8, 'Bank Receive Voucher', 'DD'),
      vTypePTypeMapItem(9, 'Cash Payment Voucher', 'Cash'),
      vTypePTypeMapItem(10, 'Cash Receive Voucher', 'Cash'),
      vTypePTypeMapItem(11, 'Cash Receive Voucher', 'DD'),
    ],
  },
  {
    category: 'Payment Type and Payment Through Map',
    categoryCode: 'afm_p_type_p_through_map',
    modalMode: 'afm-ptype-pthrough-map',
    colSpanClass: 'lg:col-span-2',
    twoColumnHeaders: ['Payment Type', 'Payment Through'],
    items: [
      pTypePThroughMapItem(1, 'Cash', 'Cash'),
      pTypePThroughMapItem(2, 'Cash', 'RTGS'),
      pTypePThroughMapItem(3, 'Cash', 'A/C Payee'),
      pTypePThroughMapItem(4, 'Cheque', 'Cash'),
      pTypePThroughMapItem(5, 'Cheque', 'RTGS'),
      pTypePThroughMapItem(6, 'Cheque', 'A/C Payee'),
      pTypePThroughMapItem(7, 'Credit card master', 'RTGS'),
      pTypePThroughMapItem(8, 'Credit card VISA', 'RTGS'),
      pTypePThroughMapItem(9, 'DD', 'RTGS'),
      pTypePThroughMapItem(10, 'DD', 'A/C Payee'),
    ],
  },
  {
    category: 'User Location',
    categoryCode: 'afm_user_location',
    entityField: 'location',
    modalMode: 'afm-user-location',
    items: [
      { number: 1, typeName: 'Head Office (HO)', entityName: 'Head Office', shortName: 'HO' },
      { number: 2, typeName: 'Branch Office (BO)', entityName: 'Branch Office', shortName: 'BO' },
      { number: 3, typeName: 'Warehouse (WH)', entityName: 'Warehouse', shortName: 'WH' },
      { number: 4, typeName: 'Factory (FAC)', entityName: 'Factory', shortName: 'FAC' },
    ],
  },
]

function extractSelectedFromGlobalSettings(records = []) {
  const list = Array.isArray(records) ? records : records?.content || records?.data || []
  const result = {}

  EMPLOYEE_SETUP_BLOCKS.forEach((block) => {
    const catKey = block.category.toLowerCase()
    const managedKeys = new Set(block.items.map((item) => item.typeName.toLowerCase()))
    const presentKeys = new Set(
      list
        .filter((item) => String(item?.category ?? '').trim().toLowerCase() === catKey)
        .map((item) => String(item?.categoryValue ?? item?.category_value ?? '').trim().toLowerCase())
        .filter((key) => managedKeys.has(key)),
    )
    result[block.category] = block.items
      .map((item) => item.typeName)
      .filter((name) => presentKeys.has(name.toLowerCase()))
  })

  return result
}

function extractSelectedFromLookupTypes(records = [], blocks = HR_LOOKUP_BLOCKS) {
  const list = Array.isArray(records) ? records : records?.content || records?.data || []
  const result = {}

  blocks
    .filter((block) => !block.modalMode || block.modalMode === 'afm-lookup')
    .forEach((block) => {
      const targetType = list.find(
        (item) => String(item?.typeName ?? '').trim().toLowerCase() === block.category.toLowerCase(),
      )
      const lookupValues = Array.isArray(targetType?.lookupValues) ? targetType.lookupValues : []
      const dbKeys = new Set(
        lookupValues.map((val) => String(val?.value ?? '').trim().toLowerCase()).filter(Boolean),
      )
      result[block.category] = block.items
        .filter((item) => {
          const candidates = [item.typeName, ...(Array.isArray(item.aliases) ? item.aliases : [])]
          return candidates.some((name) => dbKeys.has(String(name).trim().toLowerCase()))
        })
        .map((item) => item.typeName)
    })

  return result
}

function extractSelectedFromPairMaps(
  mapRecords = [],
  block,
  { recordLeftKey, recordRightKey, itemLeftKey, itemRightKey },
) {
  if (!block) return []
  const list = Array.isArray(mapRecords) ? mapRecords : []
  const presentPairs = new Set(
    list
      .map((item) => {
        const left = String(item?.[recordLeftKey] ?? '').trim().toLowerCase()
        const right = String(item?.[recordRightKey] ?? '').trim().toLowerCase()
        return left && right ? `${left}::${right}` : ''
      })
      .filter(Boolean),
  )
  return block.items
    .filter((item) =>
      presentPairs.has(
        `${String(item?.[itemLeftKey] ?? '').toLowerCase()}::${String(item?.[itemRightKey] ?? '').toLowerCase()}`,
      ),
    )
    .map((item) => item.typeName)
}

function activeAfmLookupOptions(lookupTypes = [], typeName, typeCode) {
  const target = lookupTypes.find(
    (t) =>
      String(t?.typeName ?? '').trim().toLowerCase() === typeName.toLowerCase() ||
      String(t?.typeCode ?? '').trim().toUpperCase() === typeCode.toUpperCase(),
  )
  return (target?.lookupValues || [])
    .filter((item) => String(item?.status ?? 1) === '1')
    .map((item) => ({
      value: String(item.id),
      label: item.value ?? String(item.id),
    }))
}

function extractSelectedFromConfigureBlocks(
  recordsByCategory = {},
  blocks = HRIS_CONFIGURE_BLOCKS,
) {
  const result = {}

  blocks.forEach((block) => {
    const records = recordsByCategory[block.category]
    const list = Array.isArray(records) ? records : records?.content || records?.data || []
    if (block.category === 'Degree & Education Level Map') {
      const levels = Array.isArray(recordsByCategory['Level of Education'])
        ? recordsByCategory['Level of Education']
        : []
      const levelNameById = new Map(
        levels.map((lvl) => [String(lvl.id), String(lvl.eduLevelName ?? lvl.levelOfEdu ?? '').trim().toLowerCase()]),
      )
      const presentPairs = new Set(
        list.map((item) => {
          const lvlId = String(item?.hrEduLevelId ?? item?.levelOfEduId ?? '')
          const lvlName = levelNameById.get(lvlId) || ''
          const degName = String(item?.degreeName ?? '').trim().toLowerCase()
          return `${lvlName}::${degName}`
        }),
      )
      result[block.category] = block.items
        .filter((item) =>
          presentPairs.has(`${item.levelName.toLowerCase()}::${item.degreeName.toLowerCase()}`),
        )
        .map((item) => item.typeName)
      return
    }
    if (block.category === 'Designation under Department') {
      const departments = Array.isArray(recordsByCategory.Department)
        ? recordsByCategory.Department
        : []
      const designations = Array.isArray(recordsByCategory.Designation)
        ? recordsByCategory.Designation
        : []
      const deptNameById = new Map(
        departments.map((d) => [String(d.id), String(d.departmentName ?? '').trim().toLowerCase()]),
      )
      const desigNameById = new Map(
        designations.map((d) => [String(d.id), String(d.designationName ?? '').trim().toLowerCase()]),
      )
      const presentPairs = new Set(
        list.map((item) => {
          const dName =
            deptNameById.get(String(item?.deptId ?? '')) ||
            String(item?.departmentName ?? '').trim().toLowerCase()
          const gName =
            desigNameById.get(String(item?.desigId ?? '')) ||
            String(item?.designationName ?? '').trim().toLowerCase()
          return `${dName}::${gName}`
        }),
      )
      result[block.category] = block.items
        .filter((item) =>
          presentPairs.has(`${item.deptName.toLowerCase()}::${item.desigName.toLowerCase()}`),
        )
        .map((item) => item.typeName)
      return
    }
    const presentKeys = new Set(
      list.map((item) => String(item?.[block.entityField] ?? '').trim().toLowerCase()).filter(Boolean),
    )
    result[block.category] = block.items
      .filter((item) => presentKeys.has(item.entityName.toLowerCase()))
      .map((item) => item.typeName)
  })

  return result
}

function emptySelectionFor(blocks) {
  return Object.fromEntries(blocks.map((block) => [block.category, []]))
}

function SetupCategoryBlock({
  block,
  selectedNames = [],
  savedNames = [],
  hasDbData = false,
  isBusy = false,
  isSubmittingThis = false,
  onToggleBlock,
  onToggleItem,
  onOpenModal,
  onReset,
  onAddToDb,
}) {
  const selectedSet = new Set(selectedNames)
  const savedSet = new Set(savedNames)
  const hasChanges =
    selectedSet.size !== savedSet.size ||
    [...selectedSet].some((name) => !savedSet.has(name))
  const isBlockChecked = selectedNames.length > 0
  const headerThemeClass = hasDbData
    ? 'bg-gradient-to-r from-[#1a73e8] to-[#2684ff] shadow-[0_2px_10px_rgba(26,115,232,0.35)]'
    : 'bg-gradient-to-r from-[#dc2626] to-[#ef4444] shadow-[0_2px_10px_rgba(220,38,38,0.35)]'

  return (
    <div className={`rounded-md border border-gray-200 bg-white p-4 flex flex-col ${block.colSpanClass || ''}`}>
      {/* Category Header Checkbox + Add New Button */}
      <div
        className={`flex items-center justify-between gap-2 text-[15px] font-bold text-white px-3 py-2 mb-3 rounded-md border border-white/20 transition-colors ${headerThemeClass}`}
      >
        <div className={'flex items-center gap-2.5 min-w-0'}>
          <input
            type={'checkbox'}
            aria-label={`Select all ${block.category}`}
            className={`h-4 w-4 rounded border-white/80 bg-white cursor-pointer shrink-0 ${hasDbData ? 'accent-[#092d6e]' : 'accent-red-800'
              }`}
            checked={isBlockChecked}
            disabled={isBusy}
            onChange={(e) => onToggleBlock(block, e.target.checked)}
          />
          <span className={'select-text cursor-text truncate'}>{block.category}</span>
        </div>
        <button
          type={'button'}
          disabled={isBusy}
          onClick={() => onOpenModal(block)}
          className={`inline-flex items-center px-2.5 py-1 text-[11px] font-semibold rounded bg-white shadow-xs transition-colors cursor-pointer shrink-0 disabled:opacity-50 ${hasDbData ? 'text-[#1453b8] hover:bg-blue-50' : 'text-red-700 hover:bg-red-50'
            }`}
        >
          Add New
        </button>
      </div>

      {/* Optional Two-Column Subheaders + Numbered Category Items */}
      {Array.isArray(block.twoColumnHeaders) && block.twoColumnHeaders.length === 2 && (
        <div
          className={
            'grid grid-cols-12 gap-2 px-2.5 py-2 mb-1.5 bg-[#e8f0fe] border border-[#b6d0fb] rounded text-xs font-bold text-[#092d6e]'
          }
        >
          <div className={'col-span-8 pl-7'}>{block.twoColumnHeaders[0]}</div>
          <div className={'col-span-4 border-l border-[#b6d0fb] pl-2'}>{block.twoColumnHeaders[1]}</div>
        </div>
      )}
      <div
        className={
          Array.isArray(block.twoColumnHeaders) && block.twoColumnHeaders.length === 2
            ? 'divide-y divide-gray-300 border border-gray-200 rounded overflow-hidden mb-4'
            : 'space-y-1.5 mb-4'
        }
      >
        {block.items.map((item) => {
          const checked = selectedSet.has(item.typeName)
          const isSavedInDb = savedSet.has(item.typeName)
          const isSavedChecked = checked && isSavedInDb
          const leftLabel = item.leftLabel ?? item.levelName ?? item.deptName
          const rightLabel = item.rightLabel ?? item.degreeName ?? item.desigName
          const isTwoColumn = Boolean(leftLabel && rightLabel)

          return (
            <div
              key={item.typeName}
              className={[
                isTwoColumn
                  ? 'grid grid-cols-12 items-center gap-2 text-sm px-2.5 py-1.5 transition-colors'
                  : 'flex items-center gap-3 text-sm rounded px-2.5 py-1.5 transition-colors',
                isSavedInDb ? 'bg-gray-200' : 'hover:bg-gray-50',
                isSavedChecked ? 'font-bold text-green-700' : 'font-normal text-gray-800',
              ].join(' ')}
            >
              {isTwoColumn ? (
                <>
                  <div className={'col-span-8 flex items-center gap-3 min-w-0'}>
                    <input
                      type={'checkbox'}
                      aria-label={`${block.category}: ${leftLabel} - ${rightLabel}`}
                      className={'h-4 w-4 rounded border-gray-300 accent-[#0d6efd] cursor-pointer shrink-0'}
                      checked={checked}
                      disabled={isBusy}
                      onChange={() => onToggleItem(block, item.typeName)}
                    />
                    <span className={'select-text cursor-text'}>
                      {item.number}. {leftLabel}
                    </span>
                  </div>
                  <div className={'col-span-4 pl-2 select-text cursor-text'}>
                    {rightLabel}
                  </div>
                </>
              ) : (
                <>
                  <input
                    type={'checkbox'}
                    aria-label={`${block.category}: ${item.typeName}`}
                    className={'h-4 w-4 rounded border-gray-300 accent-[#0d6efd] cursor-pointer shrink-0'}
                    checked={checked}
                    disabled={isBusy}
                    onChange={() => onToggleItem(block, item.typeName)}
                  />
                  <span className={'select-text cursor-text'}>
                    {item.number}. {item.typeName}
                  </span>
                </>
              )}
            </div>
          )
        })}
      </div>

      {/* Per-Block Reset & Add To DB Actions (shown only after checkbox changes) */}
      {hasChanges && (
        <div className={'mt-auto pt-3 border-t border-gray-100 flex items-center gap-2'}>
          <button
            type={'button'}
            onClick={() => onReset(block.category)}
            disabled={isBusy}
            className={
              'px-3 py-1.5 text-xs font-medium text-gray-700 bg-white hover:bg-gray-50 border border-gray-300 rounded shadow-xs transition-colors cursor-pointer disabled:opacity-50'
            }
          >
            Reset
          </button>
          <button
            type={'button'}
            onClick={() => onAddToDb(block)}
            disabled={isBusy}
            className={
              'inline-flex items-center px-3.5 py-1.5 text-xs font-semibold rounded bg-[#1565c0] hover:bg-[#0e4d9c] text-white shadow-xs focus:outline-none disabled:opacity-50 transition-colors cursor-pointer'
            }
          >
            {isSubmittingThis ? 'Submitting...' : 'Add To DB'}
          </button>
        </div>
      )}
    </div>
  )
}

function HrGlobalSettingsSetupData() {
  const { session } = useAuth()
  const sessionBgId = String(session?.bgId ?? session?.businessGroupId ?? '').trim()
  const sessionBuId = String(session?.buId ?? session?.businessUnitId ?? '').trim()

  const [allGlobalRecords, setAllGlobalRecords] = useState([])
  const [selectedGlobalByCat, setSelectedGlobalByCat] = useState(() => emptySelectionFor(EMPLOYEE_SETUP_BLOCKS))
  const [savedGlobalByCat, setSavedGlobalByCat] = useState(() => emptySelectionFor(EMPLOYEE_SETUP_BLOCKS))

  const [allLookupTypes, setAllLookupTypes] = useState([])
  const [selectedLookupByCat, setSelectedLookupByCat] = useState(() => emptySelectionFor(HR_LOOKUP_BLOCKS))
  const [savedLookupByCat, setSavedLookupByCat] = useState(() => emptySelectionFor(HR_LOOKUP_BLOCKS))

  const [allConfigureRecords, setAllConfigureRecords] = useState({
    Department: [],
    Designation: [],
    'Designation under Department': [],
  })
  const [selectedConfigureByCat, setSelectedConfigureByCat] = useState(() =>
    emptySelectionFor(HRIS_CONFIGURE_BLOCKS),
  )
  const [savedConfigureByCat, setSavedConfigureByCat] = useState(() =>
    emptySelectionFor(HRIS_CONFIGURE_BLOCKS),
  )

  const [allEducationRecords, setAllEducationRecords] = useState({
    'Level of Education': [],
    'Degree & Education Level Map': [],
  })
  const [selectedEduByCat, setSelectedEduByCat] = useState(() =>
    emptySelectionFor(EDUCATION_DEGREE_BLOCKS),
  )
  const [savedEduByCat, setSavedEduByCat] = useState(() =>
    emptySelectionFor(EDUCATION_DEGREE_BLOCKS),
  )

  const [allLeaveRecords, setAllLeaveRecords] = useState({
    'Leave Type': [],
  })
  const [selectedLeaveByCat, setSelectedLeaveByCat] = useState(() =>
    emptySelectionFor(LEAVE_SETTINGS_BLOCKS),
  )
  const [savedLeaveByCat, setSavedLeaveByCat] = useState(() =>
    emptySelectionFor(LEAVE_SETTINGS_BLOCKS),
  )

  const [allAssetLookupTypes, setAllAssetLookupTypes] = useState([])
  const [selectedAssetByCat, setSelectedAssetByCat] = useState(() =>
    emptySelectionFor(ASSET_SETTINGS_BLOCKS),
  )
  const [savedAssetByCat, setSavedAssetByCat] = useState(() =>
    emptySelectionFor(ASSET_SETTINGS_BLOCKS),
  )

  const [allAfmLookupTypes, setAllAfmLookupTypes] = useState([])
  const [allPTypePThroughMaps, setAllPTypePThroughMaps] = useState([])
  const [allVTypePTypeMaps, setAllVTypePTypeMaps] = useState([])
  const [allUserLocations, setAllUserLocations] = useState([])
  const [selectedAfmByCat, setSelectedAfmByCat] = useState(() =>
    emptySelectionFor(ACCOUNTS_SETTINGS_BLOCKS),
  )
  const [savedAfmByCat, setSavedAfmByCat] = useState(() =>
    emptySelectionFor(ACCOUNTS_SETTINGS_BLOCKS),
  )

  const [loading, setLoading] = useState(true)
  const [submittingKey, setSubmittingKey] = useState(null)
  const [modalState, setModalState] = useState(null)
  const [openSections, setOpenSections] = useState({
    employeeSetup: true,
    hrLookup: true,
    hrisConfigure: true,
    educationDegree: true,
    leaveSettings: true,
    assetSettings: true,
    accountsSettings: true,
  })

  const loadScopedRecords = useCallback(async () => {
    const effectiveBgId = sessionBgId || '1'
    const effectiveBuId = sessionBuId || '1'

    const [
      globalRecords,
      lookupRecords,
      departmentRecords,
      designationRecords,
      deptDesigMapRecords,
      eduLevelRecords,
      eduDegreeMapRecords,
      leaveTypeRecords,
      assetLookupRecords,
      afmLookupRecords,
      pTypePThroughMapRecords,
      vTypePTypeMapRecords,
      userLocationRecords,
    ] = await Promise.all([
      hrGlobalSettingsApi.list({ bgId: effectiveBgId, buId: effectiveBuId }),
      hrLookupTypesApi.list({ bgId: effectiveBgId, buId: effectiveBuId }),
      departmentsApi.list({ bgId: effectiveBgId, buId: effectiveBuId }),
      designationsApi.list({ bgId: effectiveBgId, buId: effectiveBuId }),
      designationDepartmentMappingsApi.list({ bgId: effectiveBgId, buId: effectiveBuId }),
      hrEduLevelsApi.list(),
      hrEduLevelDegreeMapsApi.list(),
      leaveTypesApi.list({ bgId: effectiveBgId, buId: effectiveBuId }),
      assetLookupTypesApi.list({ bgId: effectiveBgId, buId: effectiveBuId }),
      afmLookupApi.list({ bgId: effectiveBgId, buId: effectiveBuId }),
      paymentTypeMappingApi.list({ bgId: effectiveBgId, buId: effectiveBuId }),
      voucherTypeMappingApi.list({ bgId: effectiveBgId, buId: effectiveBuId }),
      userLocationApi.list({ bgId: effectiveBgId, buId: effectiveBuId }),
    ])

    const scopedGlobal = (Array.isArray(globalRecords) ? globalRecords : []).filter(
      (item) =>
        String(item?.bgId ?? '') === effectiveBgId &&
        String(item?.buId ?? '') === effectiveBuId,
    )
    const scopedLookup = (Array.isArray(lookupRecords) ? lookupRecords : []).filter(
      (item) =>
        String(item?.buId ?? '') === effectiveBuId &&
        (!sessionBgId || String(item?.bgId ?? '') === effectiveBgId),
    )
    const scopeByBuAndBg = (records) =>
      (Array.isArray(records) ? records : []).filter(
        (item) =>
          String(item?.buId ?? '') === effectiveBuId &&
          (!sessionBgId || String(item?.bgId ?? '') === effectiveBgId),
      )
    const scopedAssetLookups = scopeByBuAndBg(assetLookupRecords)
    const scopedAfmLookups = scopeByBuAndBg(afmLookupRecords)
    const scopedPTypePThroughMaps = scopeByBuAndBg(pTypePThroughMapRecords)
    const scopedVTypePTypeMaps = scopeByBuAndBg(vTypePTypeMapRecords)
    const scopedUserLocations = scopeByBuAndBg(userLocationRecords)

    const scopedDepartments = scopeByBuAndBg(departmentRecords)
    const scopedDesignations = scopeByBuAndBg(designationRecords)
    const scopedDeptDesigMaps = scopeByBuAndBg(deptDesigMapRecords)
    const configureByCategory = {
      Department: scopedDepartments,
      Designation: scopedDesignations,
      'Designation under Department': scopedDeptDesigMaps,
    }
    const educationByCategory = {
      'Level of Education': Array.isArray(eduLevelRecords) ? eduLevelRecords : [],
      'Degree & Education Level Map': Array.isArray(eduDegreeMapRecords) ? eduDegreeMapRecords : [],
    }
    const leaveByCategory = {
      'Leave Type': scopeByBuAndBg(leaveTypeRecords),
    }

    const globalSelection = extractSelectedFromGlobalSettings(scopedGlobal)
    const lookupSelection = extractSelectedFromLookupTypes(scopedLookup)
    const configureSelection = extractSelectedFromConfigureBlocks(
      configureByCategory,
      HRIS_CONFIGURE_BLOCKS,
    )
    const educationSelection = extractSelectedFromConfigureBlocks(
      educationByCategory,
      EDUCATION_DEGREE_BLOCKS,
    )
    const leaveSelection = extractSelectedFromConfigureBlocks(
      leaveByCategory,
      LEAVE_SETTINGS_BLOCKS,
    )
    const assetSelection = extractSelectedFromLookupTypes(
      scopedAssetLookups,
      ASSET_SETTINGS_BLOCKS,
    )
    const pTypeMapBlock = ACCOUNTS_SETTINGS_BLOCKS.find(
      (b) => b.modalMode === 'afm-ptype-pthrough-map',
    )
    const vTypeMapBlock = ACCOUNTS_SETTINGS_BLOCKS.find(
      (b) => b.modalMode === 'afm-vtype-ptype-map',
    )
    const userLocationBlock = ACCOUNTS_SETTINGS_BLOCKS.find(
      (b) => b.modalMode === 'afm-user-location',
    )
    const afmSelection = {
      ...extractSelectedFromLookupTypes(scopedAfmLookups, ACCOUNTS_SETTINGS_BLOCKS),
      ...(pTypeMapBlock
        ? {
            [pTypeMapBlock.category]: extractSelectedFromPairMaps(
              scopedPTypePThroughMaps,
              pTypeMapBlock,
              {
                recordLeftKey: 'paymentTypeValue',
                recordRightKey: 'paymentThroughValue',
                itemLeftKey: 'paymentTypeName',
                itemRightKey: 'paymentThroughName',
              },
            ),
          }
        : {}),
      ...(vTypeMapBlock
        ? {
            [vTypeMapBlock.category]: extractSelectedFromPairMaps(
              scopedVTypePTypeMaps,
              vTypeMapBlock,
              {
                recordLeftKey: 'voucherTypeValue',
                recordRightKey: 'paymentTypeValue',
                itemLeftKey: 'voucherTypeName',
                itemRightKey: 'paymentTypeName',
              },
            ),
          }
        : {}),
      ...(userLocationBlock
        ? extractSelectedFromConfigureBlocks(
            { [userLocationBlock.category]: scopedUserLocations },
            [userLocationBlock],
          )
        : {}),
    }

    setAllGlobalRecords(scopedGlobal)
    setSelectedGlobalByCat(globalSelection)
    setSavedGlobalByCat(globalSelection)

    setAllLookupTypes(scopedLookup)
    setSelectedLookupByCat(lookupSelection)
    setSavedLookupByCat(lookupSelection)

    setAllConfigureRecords(configureByCategory)
    setSelectedConfigureByCat(configureSelection)
    setSavedConfigureByCat(configureSelection)

    setAllEducationRecords(educationByCategory)
    setSelectedEduByCat(educationSelection)
    setSavedEduByCat(educationSelection)

    setAllLeaveRecords(leaveByCategory)
    setSelectedLeaveByCat(leaveSelection)
    setSavedLeaveByCat(leaveSelection)

    setAllAssetLookupTypes(scopedAssetLookups)
    setSelectedAssetByCat(assetSelection)
    setSavedAssetByCat(assetSelection)

    setAllAfmLookupTypes(scopedAfmLookups)
    setAllPTypePThroughMaps(scopedPTypePThroughMaps)
    setAllVTypePTypeMaps(scopedVTypePTypeMaps)
    setAllUserLocations(scopedUserLocations)
    setSelectedAfmByCat(afmSelection)
    setSavedAfmByCat(afmSelection)
  }, [sessionBgId, sessionBuId])

  useEffect(() => {
    let active = true
    setLoading(true)

    loadScopedRecords()
      .catch((err) => {
        if (!active) return
        showError(getApiErrorMessage(err, 'Unable to load existing setup data.'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [loadScopedRecords])

  const toggleBlock = (setter) => (block, checked) => {
    const allNames = block.items.map((item) => item.typeName)
    setter((prev) => ({
      ...prev,
      [block.category]: checked ? allNames : [],
    }))
  }

  const toggleItem = (setter) => (block, typeName) => {
    const orderedNames = block.items.map((item) => item.typeName)
    setter((prev) => {
      const current = prev[block.category] || []
      const next = current.includes(typeName)
        ? current.filter((name) => name !== typeName)
        : orderedNames.filter((name) => name === typeName || current.includes(name))
      return {
        ...prev,
        [block.category]: next,
      }
    })
  }

  const handleResetGlobal = (category) => {
    setSelectedGlobalByCat((prev) => ({ ...prev, [category]: savedGlobalByCat[category] || [] }))
  }

  const handleResetLookup = (category) => {
    setSelectedLookupByCat((prev) => ({ ...prev, [category]: savedLookupByCat[category] || [] }))
  }

  const handleResetConfigure = (category) => {
    setSelectedConfigureByCat((prev) => ({
      ...prev,
      [category]: savedConfigureByCat[category] || [],
    }))
  }

  const handleResetEdu = (category) => {
    setSelectedEduByCat((prev) => ({
      ...prev,
      [category]: savedEduByCat[category] || [],
    }))
  }

  const handleResetLeave = (category) => {
    setSelectedLeaveByCat((prev) => ({
      ...prev,
      [category]: savedLeaveByCat[category] || [],
    }))
  }

  const handleResetAsset = (category) => {
    setSelectedAssetByCat((prev) => ({
      ...prev,
      [category]: savedAssetByCat[category] || [],
    }))
  }

  const handleResetAfm = (category) => {
    setSelectedAfmByCat((prev) => ({
      ...prev,
      [category]: savedAfmByCat[category] || [],
    }))
  }

  const submitSync = async ({ keyPrefix, block, selectedMap, savedMap, syncFn }) => {
    if (submittingKey) return
    const selectedNames = selectedMap[block.category] || []
    const savedNames = savedMap[block.category] || []
    if (selectedNames.length === 0 && savedNames.length === 0) {
      showError(`Please select at least one ${block.category} item.`)
      return
    }

    const confirmed = await confirmAction({
      title: `Save ${block.category} Data?`,
      text: `This will insert newly checked ${block.category} items and delete unchecked ${block.category} setup items from the database.`,
    })
    if (!confirmed) return

    const effectiveBgId = Number(sessionBgId || '1')
    const effectiveBuId = Number(sessionBuId || '1')

    setSubmittingKey(`${keyPrefix}:${block.category}`)
    try {
      const response = await syncFn({
        bgId: effectiveBgId,
        buId: effectiveBuId,
        selectedNames,
        managedNames: block.items.map((item) => item.typeName),
      })

      await loadScopedRecords()

      const insertedCount = response?.createdCount ?? 0
      const deletedCount = response?.deletedCount ?? 0
      const updatedCount = response?.updatedCount ?? 0
      const summaryParts = [
        `${insertedCount} data inserted`,
        `${deletedCount} data deleted`,
      ]
      if (updatedCount > 0) {
        summaryParts.push(`${updatedCount} data updated`)
      }
      await showSuccess(`${summaryParts.join(', ')}.`)
    } catch (err) {
      showError(getApiErrorMessage(err, `Failed to save ${block.category} data.`))
    } finally {
      setSubmittingKey(null)
    }
  }

  const handleAddGlobalToDb = (block) =>
    submitSync({
      keyPrefix: 'global',
      block,
      selectedMap: selectedGlobalByCat,
      savedMap: savedGlobalByCat,
      syncFn: ({ bgId, buId, selectedNames, managedNames }) =>
        hrGlobalSettingsApi.syncSetupData({
          bgId,
          buId,
          category: block.category,
          selectedCategoryValues: selectedNames,
          managedCategoryValues: managedNames,
        }),
    })

  const handleAddLookupToDb = (block) =>
    submitSync({
      keyPrefix: 'lookup',
      block,
      selectedMap: selectedLookupByCat,
      savedMap: savedLookupByCat,
      syncFn: ({ bgId, buId, selectedNames, managedNames }) =>
        hrLookupTypesApi.syncSetupData({
          bgId,
          buId,
          typeName: block.category,
          typeCode: block.categoryCode,
          selectedValues: selectedNames,
          managedValues: managedNames,
        }),
    })

  const handleAddConfigureToDb = (block) =>
    submitSync({
      keyPrefix: 'configure',
      block,
      selectedMap: selectedConfigureByCat,
      savedMap: savedConfigureByCat,
      syncFn: ({ bgId, buId, selectedNames }) => {
        if (block.category === 'Designation under Department') {
          const selectedItems = block.items
            .filter((item) => selectedNames.includes(item.typeName))
            .map((item) => ({
              departmentName: item.deptName,
              designationName: item.desigName,
            }))
          return designationDepartmentMappingsApi.syncSetupData({
            bgId,
            buId,
            selectedItems,
            managedItems: block.items.map((item) => ({
              departmentName: item.deptName,
              designationName: item.desigName,
            })),
          })
        }
        const selectedItems = block.items
          .filter((item) => selectedNames.includes(item.typeName))
          .map((item) => ({
            [block.entityField]: item.entityName,
            shortName: item.shortName,
          }))
        if (block.category === 'Designation') {
          return designationsApi.syncSetupData({
            bgId,
            buId,
            selectedItems,
            managedDesignationNames: block.items.map((item) => item.entityName),
          })
        }
        return departmentsApi.syncSetupData({
          bgId,
          buId,
          selectedItems,
          managedDepartmentNames: block.items.map((item) => item.entityName),
        })
      },
    })

  const handleAddEduToDb = (block) =>
    submitSync({
      keyPrefix: 'edu',
      block,
      selectedMap: selectedEduByCat,
      savedMap: savedEduByCat,
      syncFn: ({ selectedNames }) => {
        if (block.category === 'Degree & Education Level Map') {
          const selectedItems = block.items
            .filter((item) => selectedNames.includes(item.typeName))
            .map((item) => ({
              eduLevelName: item.levelName,
              degreeName: item.degreeName,
            }))
          return hrEduLevelDegreeMapsApi.syncSetupData({
            selectedItems,
            managedItems: block.items.map((item) => ({
              eduLevelName: item.levelName,
              degreeName: item.degreeName,
            })),
          })
        }
        return hrEduLevelsApi.syncSetupData({
          selectedValues: selectedNames,
          managedValues: block.items.map((item) => item.entityName),
        })
      },
    })

  const handleAddLeaveToDb = (block) =>
    submitSync({
      keyPrefix: 'leave',
      block,
      selectedMap: selectedLeaveByCat,
      savedMap: savedLeaveByCat,
      syncFn: ({ bgId, buId, selectedNames }) => {
        const selectedItems = block.items
          .filter((item) => selectedNames.includes(item.typeName))
          .map((item) => ({
            leaveTypeName: item.entityName,
            leaveTypeCode: item.leaveTypeCode,
          }))
        return leaveTypesApi.syncSetupData({
          bgId,
          buId,
          selectedItems,
          managedLeaveTypeNames: block.items.map((item) => item.entityName),
        })
      },
    })

  const handleAddAssetToDb = (block) =>
    submitSync({
      keyPrefix: 'asset',
      block,
      selectedMap: selectedAssetByCat,
      savedMap: savedAssetByCat,
      syncFn: ({ bgId, buId, selectedNames, managedNames }) =>
        assetLookupTypesApi.syncSetupData({
          bgId,
          buId,
          typeName: block.category,
          typeCode: block.categoryCode,
          selectedValues: selectedNames,
          managedValues: managedNames,
        }),
    })

  const handleAddAfmToDb = (block) =>
    submitSync({
      keyPrefix: 'afm',
      block,
      selectedMap: selectedAfmByCat,
      savedMap: savedAfmByCat,
      syncFn: ({ bgId, buId, selectedNames, managedNames }) => {
        if (block.modalMode === 'afm-ptype-pthrough-map') {
          const selectedItems = block.items
            .filter((item) => selectedNames.includes(item.typeName))
            .map((item) => ({
              paymentTypeName: item.paymentTypeName,
              paymentThroughName: item.paymentThroughName,
            }))
          return paymentTypeMappingApi.syncSetupData({
            bgId,
            buId,
            selectedItems,
            managedItems: block.items.map((item) => ({
              paymentTypeName: item.paymentTypeName,
              paymentThroughName: item.paymentThroughName,
            })),
          })
        }
        if (block.modalMode === 'afm-vtype-ptype-map') {
          const selectedItems = block.items
            .filter((item) => selectedNames.includes(item.typeName))
            .map((item) => ({
              voucherTypeName: item.voucherTypeName,
              paymentTypeName: item.paymentTypeName,
            }))
          return voucherTypeMappingApi.syncSetupData({
            bgId,
            buId,
            selectedItems,
            managedItems: block.items.map((item) => ({
              voucherTypeName: item.voucherTypeName,
              paymentTypeName: item.paymentTypeName,
            })),
          })
        }
        if (block.modalMode === 'afm-user-location') {
          const selectedItems = block.items
            .filter((item) => selectedNames.includes(item.typeName))
            .map((item) => ({
              location: item.entityName,
              shortName: item.shortName,
            }))
          return userLocationApi.syncSetupData({
            bgId,
            buId,
            selectedItems,
            managedLocations: block.items.map((item) => item.entityName),
          })
        }
        return afmLookupApi.syncSetupData({
          bgId,
          buId,
          typeName: block.category,
          typeCode: block.categoryCode,
          selectedValues: selectedNames,
          selectedItems: block.items
            .filter((item) => selectedNames.includes(item.typeName))
            .map((item) => ({
              value: item.typeName,
              valueCode: item.valueCode,
            })),
          managedValues: managedNames,
        })
      },
    })

  const modalDbRecords = useMemo(() => {
    if (!modalState?.block) return []
    const catKey = modalState.block.category.toLowerCase()
    if (modalState.mode === 'afm-user-location') {
      return allUserLocations
    }
    if (modalState.mode === 'afm-vtype-ptype-map') {
      return allVTypePTypeMaps
    }
    if (modalState.mode === 'afm-ptype-pthrough-map') {
      return allPTypePThroughMaps
    }
    if (modalState.mode === 'afm-lookup') {
      const targetType = allAfmLookupTypes.find(
        (item) => String(item?.typeName ?? '').trim().toLowerCase() === catKey,
      )
      return Array.isArray(targetType?.lookupValues) ? targetType.lookupValues : []
    }
    if (modalState.mode === 'asset-lookup') {
      const targetType = allAssetLookupTypes.find(
        (item) => String(item?.typeName ?? '').trim().toLowerCase() === catKey,
      )
      return Array.isArray(targetType?.lookupValues) ? targetType.lookupValues : []
    }
    if (modalState.mode === 'hr-leave-type') {
      return allLeaveRecords[modalState.block.category] || []
    }
    if (modalState.mode === 'hr-edu-level' || modalState.mode === 'hr-edu-level-degree-map') {
      return allEducationRecords[modalState.block.category] || []
    }
    if (
      modalState.mode === 'hr-dept' ||
      modalState.mode === 'hr-desig' ||
      modalState.mode === 'hr-dept-desig-map'
    ) {
      return allConfigureRecords[modalState.block.category] || []
    }
    if (modalState.mode === 'hr-lookup') {
      const targetType = allLookupTypes.find(
        (item) => String(item?.typeName ?? '').trim().toLowerCase() === catKey,
      )
      return Array.isArray(targetType?.lookupValues) ? targetType.lookupValues : []
    }
    return allGlobalRecords.filter(
      (item) => String(item?.category ?? '').trim().toLowerCase() === catKey,
    )
  }, [modalState, allGlobalRecords, allLookupTypes, allConfigureRecords, allEducationRecords, allLeaveRecords, allAssetLookupTypes, allAfmLookupTypes, allPTypePThroughMaps, allVTypePTypeMaps, allUserLocations])

  const modalCheckedNames = useMemo(() => {
    if (!modalState?.block) return []
    if (
      modalState.mode === 'afm-lookup' ||
      modalState.mode === 'afm-ptype-pthrough-map' ||
      modalState.mode === 'afm-vtype-ptype-map' ||
      modalState.mode === 'afm-user-location'
    ) {
      return selectedAfmByCat[modalState.block.category] || []
    }
    if (modalState.mode === 'asset-lookup') {
      return selectedAssetByCat[modalState.block.category] || []
    }
    if (modalState.mode === 'hr-leave-type') {
      return selectedLeaveByCat[modalState.block.category] || []
    }
    if (modalState.mode === 'hr-edu-level' || modalState.mode === 'hr-edu-level-degree-map') {
      return selectedEduByCat[modalState.block.category] || []
    }
    if (
      modalState.mode === 'hr-dept' ||
      modalState.mode === 'hr-desig' ||
      modalState.mode === 'hr-dept-desig-map'
    ) {
      return selectedConfigureByCat[modalState.block.category] || []
    }
    return modalState.mode === 'hr-lookup'
      ? selectedLookupByCat[modalState.block.category] || []
      : selectedGlobalByCat[modalState.block.category] || []
  }, [modalState, selectedGlobalByCat, selectedLookupByCat, selectedConfigureByCat, selectedEduByCat, selectedLeaveByCat, selectedAssetByCat, selectedAfmByCat])

  const modalParentOptions = useMemo(() => {
    if (modalState?.mode === 'hr-edu-level-degree-map') {
      return (allEducationRecords['Level of Education'] || [])
        .filter((item) => String(item?.status ?? 1) === '1')
        .map((item) => ({
          value: String(item.id),
          label: item.eduLevelName ?? item.levelOfEdu ?? String(item.id),
        }))
    }
    if (modalState?.mode === 'hr-dept-desig-map') {
      return (allConfigureRecords.Department || [])
        .filter((item) => String(item?.status ?? 1) === '1')
        .map((item) => ({
          value: String(item.id),
          label: item.departmentName ?? String(item.id),
        }))
    }
    if (modalState?.mode === 'afm-ptype-pthrough-map') {
      return activeAfmLookupOptions(allAfmLookupTypes, 'Payment Type', 'PT001')
    }
    if (modalState?.mode === 'afm-vtype-ptype-map') {
      return activeAfmLookupOptions(allAfmLookupTypes, 'Voucher Type', 'VT001')
    }
    return []
  }, [modalState, allEducationRecords, allConfigureRecords, allAfmLookupTypes])

  const modalChildOptions = useMemo(() => {
    if (modalState?.mode === 'afm-ptype-pthrough-map') {
      return activeAfmLookupOptions(allAfmLookupTypes, 'Payment Through', 'PTH001')
    }
    if (modalState?.mode === 'afm-vtype-ptype-map') {
      return activeAfmLookupOptions(allAfmLookupTypes, 'Payment Type', 'PT001')
    }
    if (modalState?.mode !== 'hr-dept-desig-map') return []
    return (allConfigureRecords.Designation || [])
      .filter((item) => String(item?.status ?? 1) === '1')
      .map((item) => ({
        value: String(item.id),
        label: item.designationName ?? String(item.id),
      }))
  }, [modalState, allConfigureRecords, allAfmLookupTypes])

  const isBusy = Boolean(submittingKey)
  const allSectionsOpen =
    openSections.employeeSetup &&
    openSections.hrLookup &&
    openSections.hrisConfigure &&
    openSections.educationDegree &&
    openSections.leaveSettings &&
    openSections.assetSettings &&
    openSections.accountsSettings
  const allSectionsClosed =
    !openSections.employeeSetup &&
    !openSections.hrLookup &&
    !openSections.hrisConfigure &&
    !openSections.educationDegree &&
    !openSections.leaveSettings &&
    !openSections.assetSettings &&
    !openSections.accountsSettings

  const toggleSection = (key) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  const handleOpenAll = () => {
    setOpenSections({
      employeeSetup: true,
      hrLookup: true,
      hrisConfigure: true,
      educationDegree: true,
      leaveSettings: true,
      assetSettings: true,
      accountsSettings: true,
    })
  }

  const handleCloseAll = () => {
    setOpenSections({
      employeeSetup: false,
      hrLookup: false,
      hrisConfigure: false,
      educationDegree: false,
      leaveSettings: false,
      assetSettings: false,
      accountsSettings: false,
    })
  }

  const sections = [
    {
      key: 'employeeSetup',
      title: 'Global Settings Data',
      loadingText: 'Loading setup data...',
      blocks: EMPLOYEE_SETUP_BLOCKS,
      renderBlock: (block) => {
        const savedNames = savedGlobalByCat[block.category] || []
        const hasDbData =
          savedNames.length > 0 ||
          allGlobalRecords.some(
            (item) => String(item?.category ?? '').trim().toLowerCase() === block.category.toLowerCase(),
          )

        return (
          <SetupCategoryBlock
            key={block.category}
            block={block}
            selectedNames={selectedGlobalByCat[block.category] || []}
            savedNames={savedNames}
            hasDbData={hasDbData}
            isBusy={isBusy}
            isSubmittingThis={submittingKey === `global:${block.category}`}
            onToggleBlock={toggleBlock(setSelectedGlobalByCat)}
            onToggleItem={toggleItem(setSelectedGlobalByCat)}
            onOpenModal={(target) => setModalState({ mode: 'global-settings', block: target })}
            onReset={handleResetGlobal}
            onAddToDb={handleAddGlobalToDb}
          />
        )
      },
    },
    {
      key: 'hrLookup',
      title: 'HR Lookup Data',
      loadingText: 'Loading lookup data...',
      blocks: HR_LOOKUP_BLOCKS,
      renderBlock: (block) => {
        const savedNames = savedLookupByCat[block.category] || []
        const targetLookupType = allLookupTypes.find(
          (item) => String(item?.typeName ?? '').trim().toLowerCase() === block.category.toLowerCase(),
        )
        const hasDbData =
          savedNames.length > 0 ||
          (Array.isArray(targetLookupType?.lookupValues) && targetLookupType.lookupValues.length > 0)

        return (
          <SetupCategoryBlock
            key={block.category}
            block={block}
            selectedNames={selectedLookupByCat[block.category] || []}
            savedNames={savedNames}
            hasDbData={hasDbData}
            isBusy={isBusy}
            isSubmittingThis={submittingKey === `lookup:${block.category}`}
            onToggleBlock={toggleBlock(setSelectedLookupByCat)}
            onToggleItem={toggleItem(setSelectedLookupByCat)}
            onOpenModal={(target) => setModalState({ mode: 'hr-lookup', block: target })}
            onReset={handleResetLookup}
            onAddToDb={handleAddLookupToDb}
          />
        )
      },
    },
    {
      key: 'hrisConfigure',
      title: 'HRIS Configure Data',
      loadingText: 'Loading configure data...',
      blocks: HRIS_CONFIGURE_BLOCKS,
      renderBlock: (block) => {
        const savedNames = savedConfigureByCat[block.category] || []
        const categoryRecords = allConfigureRecords[block.category] || []
        const hasDbData = savedNames.length > 0 || categoryRecords.length > 0

        return (
          <SetupCategoryBlock
            key={block.category}
            block={block}
            selectedNames={selectedConfigureByCat[block.category] || []}
            savedNames={savedNames}
            hasDbData={hasDbData}
            isBusy={isBusy}
            isSubmittingThis={submittingKey === `configure:${block.category}`}
            onToggleBlock={toggleBlock(setSelectedConfigureByCat)}
            onToggleItem={toggleItem(setSelectedConfigureByCat)}
            onOpenModal={(target) => setModalState({ mode: target.modalMode, block: target })}
            onReset={handleResetConfigure}
            onAddToDb={handleAddConfigureToDb}
          />
        )
      },
    },
    {
      key: 'educationDegree',
      title: 'Education and Degree',
      loadingText: 'Loading education data...',
      blocks: EDUCATION_DEGREE_BLOCKS,
      renderBlock: (block) => {
        const savedNames = savedEduByCat[block.category] || []
        const categoryRecords = allEducationRecords[block.category] || []
        const hasDbData = savedNames.length > 0 || categoryRecords.length > 0

        return (
          <SetupCategoryBlock
            key={block.category}
            block={block}
            selectedNames={selectedEduByCat[block.category] || []}
            savedNames={savedNames}
            hasDbData={hasDbData}
            isBusy={isBusy}
            isSubmittingThis={submittingKey === `edu:${block.category}`}
            onToggleBlock={toggleBlock(setSelectedEduByCat)}
            onToggleItem={toggleItem(setSelectedEduByCat)}
            onOpenModal={(target) => setModalState({ mode: target.modalMode, block: target })}
            onReset={handleResetEdu}
            onAddToDb={handleAddEduToDb}
          />
        )
      },
    },
    {
      key: 'leaveSettings',
      title: 'Leave Settings',
      loadingText: 'Loading leave settings...',
      blocks: LEAVE_SETTINGS_BLOCKS,
      renderBlock: (block) => {
        const savedNames = savedLeaveByCat[block.category] || []
        const categoryRecords = allLeaveRecords[block.category] || []
        const hasDbData = savedNames.length > 0 || categoryRecords.length > 0

        return (
          <SetupCategoryBlock
            key={block.category}
            block={block}
            selectedNames={selectedLeaveByCat[block.category] || []}
            savedNames={savedNames}
            hasDbData={hasDbData}
            isBusy={isBusy}
            isSubmittingThis={submittingKey === `leave:${block.category}`}
            onToggleBlock={toggleBlock(setSelectedLeaveByCat)}
            onToggleItem={toggleItem(setSelectedLeaveByCat)}
            onOpenModal={(target) => setModalState({ mode: target.modalMode, block: target })}
            onReset={handleResetLeave}
            onAddToDb={handleAddLeaveToDb}
          />
        )
      },
    },
    {
      key: 'assetSettings',
      title: 'Asset Settings',
      loadingText: 'Loading asset settings...',
      blocks: ASSET_SETTINGS_BLOCKS,
      renderBlock: (block) => {
        const savedNames = savedAssetByCat[block.category] || []
        const targetAssetType = allAssetLookupTypes.find(
          (item) => String(item?.typeName ?? '').trim().toLowerCase() === block.category.toLowerCase(),
        )
        const hasDbData =
          savedNames.length > 0 ||
          (Array.isArray(targetAssetType?.lookupValues) && targetAssetType.lookupValues.length > 0)

        return (
          <SetupCategoryBlock
            key={block.category}
            block={block}
            selectedNames={selectedAssetByCat[block.category] || []}
            savedNames={savedNames}
            hasDbData={hasDbData}
            isBusy={isBusy}
            isSubmittingThis={submittingKey === `asset:${block.category}`}
            onToggleBlock={toggleBlock(setSelectedAssetByCat)}
            onToggleItem={toggleItem(setSelectedAssetByCat)}
            onOpenModal={(target) => setModalState({ mode: 'asset-lookup', block: target })}
            onReset={handleResetAsset}
            onAddToDb={handleAddAssetToDb}
          />
        )
      },
    },
    {
      key: 'accountsSettings',
      title: 'Accounts Settings',
      loadingText: 'Loading accounts settings...',
      blocks: ACCOUNTS_SETTINGS_BLOCKS,
      renderBlock: (block) => {
        const savedNames = savedAfmByCat[block.category] || []
        let hasDbData = savedNames.length > 0
        if (!hasDbData) {
          if (block.modalMode === 'afm-ptype-pthrough-map') {
            hasDbData = allPTypePThroughMaps.length > 0
          } else if (block.modalMode === 'afm-vtype-ptype-map') {
            hasDbData = allVTypePTypeMaps.length > 0
          } else if (block.modalMode === 'afm-user-location') {
            hasDbData = allUserLocations.length > 0
          } else {
            const targetAfmType = allAfmLookupTypes.find(
              (item) => String(item?.typeName ?? '').trim().toLowerCase() === block.category.toLowerCase(),
            )
            hasDbData = Array.isArray(targetAfmType?.lookupValues) && targetAfmType.lookupValues.length > 0
          }
        }

        return (
          <SetupCategoryBlock
            key={block.category}
            block={block}
            selectedNames={selectedAfmByCat[block.category] || []}
            savedNames={savedNames}
            hasDbData={hasDbData}
            isBusy={isBusy}
            isSubmittingThis={submittingKey === `afm:${block.category}`}
            onToggleBlock={toggleBlock(setSelectedAfmByCat)}
            onToggleItem={toggleItem(setSelectedAfmByCat)}
            onOpenModal={(target) =>
              setModalState({ mode: target.modalMode || 'afm-lookup', block: target })
            }
            onReset={handleResetAfm}
            onAddToDb={handleAddAfmToDb}
          />
        )
      },
    },
  ]

  return (
    <>
      <FormPage
        title={'Global Settings Data'}
        backTo={listPath}
        backLabel={'Back to List'}
        hideCreate={true}
        hideActions={true}
      >
        <div className={'space-y-4'}>
          <div className={'flex items-center justify-end gap-2'}>
            <button
              type={'button'}
              onClick={handleOpenAll}
              disabled={allSectionsOpen}
              className={
                'inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded border border-[#1a73e8] bg-white text-[#1a73e8] hover:bg-blue-50 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed'
              }
            >
              Open All
            </button>
            <button
              type={'button'}
              onClick={handleCloseAll}
              disabled={allSectionsClosed}
              className={
                'inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed'
              }
            >
              Close All
            </button>
          </div>

          {sections.map((section) => {
            const isOpen = openSections[section.key]
            const tooltipText = isOpen ? 'Click here to close' : 'Click here to open'
            return (
              <section
                key={section.key}
                className={'w-full bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden'}
              >
                <div
                  role={'button'}
                  tabIndex={0}
                  aria-expanded={isOpen}
                  aria-label={`${section.title} - ${tooltipText}`}
                  onClick={() => {
                    if (window.getSelection()?.toString()) return
                    toggleSection(section.key)
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      toggleSection(section.key)
                    }
                  }}
                  className={
                    'group relative w-full px-5 py-2.5 bg-gradient-to-r from-[#092d6e] to-[#1a73e8] hover:brightness-110 text-white text-sm font-bold flex items-center justify-between transition cursor-pointer'
                  }
                >
                  <span className={'select-text cursor-text'}>{section.title}</span>
                  <div className={'flex items-center gap-2 shrink-0'}>
                    <span
                      role={'tooltip'}
                      className={
                        'pointer-events-none opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-150 bg-slate-900/90 text-white text-[11px] font-medium px-2.5 py-0.5 rounded shadow-sm whitespace-nowrap'
                      }
                    >
                      {tooltipText}
                    </span>
                    <button
                      type={'button'}
                      tabIndex={-1}
                      title={tooltipText}
                      aria-label={tooltipText}
                      onClick={(e) => {
                        e.stopPropagation()
                        toggleSection(section.key)
                      }}
                      className={'p-0.5 rounded hover:bg-white/15 cursor-pointer'}
                    >
                      <svg
                        className={`w-4 h-4 shrink-0 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''
                          }`}
                        viewBox={'0 0 20 20'}
                        fill={'currentColor'}
                        aria-hidden={'true'}
                      >
                        <path
                          fillRule={'evenodd'}
                          d={
                            'M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z'
                          }
                          clipRule={'evenodd'}
                        />
                      </svg>
                    </button>
                  </div>
                </div>

                {isOpen && (
                  <div className={'p-5'}>
                    {loading ? (
                      <div className={'py-8 text-center text-sm text-gray-500'}>
                        {section.loadingText}
                      </div>
                    ) : (
                      <div className={'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 items-stretch'}>
                        {section.blocks.map(section.renderBlock)}
                      </div>
                    )}
                  </div>
                )}
              </section>
            )
          })}
        </div>
      </FormPage>

      <HrGlobalSettingsCategoryModal
        open={Boolean(modalState?.block)}
        mode={modalState?.mode || 'global-settings'}
        block={modalState?.block || null}
        dbRecords={modalDbRecords}
        checkedNames={modalCheckedNames}
        parentOptions={modalParentOptions}
        childOptions={modalChildOptions}
        bgId={sessionBgId || '1'}
        buId={sessionBuId || '1'}
        onClose={() => setModalState(null)}
        onSaved={loadScopedRecords}
      />
    </>
  )
}

export default HrGlobalSettingsSetupData
