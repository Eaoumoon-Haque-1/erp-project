/**
 * @file Setup Data page for HRIS Global Settings (hr_global_settings) and HR Lookup Data (hr_lookup_type / hr_lookup_value).
 * Displays two stacked sections: Employee Setup Data and HR Lookup Data, each sharing identical checkbox,
 * styling, confirmation, Add New modal, and Add To DB sync behavior.
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import { getApiErrorMessage } from '../../../../api/errors'
import useAuth from '../../../../auth/useAuth'
import FormPage from '../../../../components/shared/FormPage'
import SearchableSelect from '../../../../components/shared/SearchableSelect'
import { confirmAction, showError, showSuccess } from '../../../../components/shared/actionAlerts'
import { departmentsApi } from '../../department/api/departmentApi'
import { designationDepartmentMappingsApi } from '../../designation-department-mapping/api/designationDepartmentMappingApi'
import { designationsApi } from '../../designation/api/designationApi'
import { employeesApi } from '../../employee-information/api/employeeApi'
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
import HrGlobalSettingsCategoryModal from '../components/HrGlobalSettingsCategoryModal'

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
  {
    category: 'Event Type',
    categoryCode: 'AET',
    items: [
      { number: 1, typeName: 'International Mother Language Day' },
      { number: 2, typeName: 'Independence Day' },
      { number: 3, typeName: 'Victory Day' },
      { number: 4, typeName: 'Eid-ul-Fitr' },
      { number: 5, typeName: 'Eid-ul-Azha' },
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
    paginated: true,
    defaultPageSize: 10,
    pageSizeOptions: [5, 10, 25, 50, 100],
    twoColumnHeaders: ['Department', 'Designation'],
    searchableColumns: true,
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
    paginated: true,
    defaultPageSize: 10,
    pageSizeOptions: [5, 10, 25, 50, 100],
    twoColumnHeaders: ['Level of Education', 'Degree'],
    searchableColumns: true,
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
    paginated: true,
    defaultPageSize: 10,
    pageSizeOptions: [5, 10, 25, 50, 100],
    twoColumnHeaders: ['Voucher Type', 'Payment Type'],
    searchableColumns: true,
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
    paginated: true,
    defaultPageSize: 10,
    pageSizeOptions: [5, 10, 25, 50, 100],
    twoColumnHeaders: ['Payment Type', 'Payment Through'],
    searchableColumns: true,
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

const ITEM_SETTINGS_BLOCKS = [
  {
    category: 'Item Specification',
    categoryCode: 'item_specification',
    entityField: 'specName',
    modalMode: 'item-specification',
    items: [
      { number: 1, typeName: 'Processor (CPU)', entityName: 'Processor (CPU)' },
      {
        number: 2,
        typeName: 'Memory (RAM)',
        entityName: 'Memory (RAM)',
        aliases: ['Memory (RAM'],
      },
      { number: 3, typeName: 'Storage: Drive type', entityName: 'Storage: Drive type' },
      { number: 4, typeName: 'Graphics (GPU)', entityName: 'Graphics (GPU)' },
      { number: 5, typeName: 'Display', entityName: 'Display' },
      { number: 6, typeName: 'Battery & Power', entityName: 'Battery & Power' },
      { number: 7, typeName: 'Operating System', entityName: 'Operating System' },
      { number: 8, typeName: 'Make & Model', entityName: 'Make & Model' },
      { number: 9, typeName: 'Serial Number', entityName: 'Serial Number' },
      { number: 10, typeName: 'Connectivity & I/O', entityName: 'Connectivity & I/O' },
    ],
  },
  {
    category: 'Item Attributes',
    categoryCode: 'item_attribute',
    entityField: 'attributeName',
    modalMode: 'item-attribute',
    items: [
      { number: 1, typeName: 'XS', entityName: 'XS' },
      { number: 2, typeName: 'S', entityName: 'S' },
      { number: 3, typeName: 'M', entityName: 'M' },
      { number: 4, typeName: 'L', entityName: 'L' },
      { number: 5, typeName: 'XL', entityName: 'XL' },
      { number: 6, typeName: 'XXL', entityName: 'XXL' },
      { number: 7, typeName: 'Slim', entityName: 'Slim' },
      { number: 8, typeName: 'Regular', entityName: 'Regular' },
      { number: 9, typeName: 'Relaxed', entityName: 'Relaxed' },
      { number: 10, typeName: 'Oversized', entityName: 'Oversized' },
    ],
  },
  {
    category: 'Item Category',
    categoryCode: 'item_category',
    entityField: 'categoryName',
    modalMode: 'item-category',
    items: [
      { number: 1, typeName: 'IT & Computing Hardware', entityName: 'IT & Computing Hardware' },
      { number: 2, typeName: 'Home, Furniture & Appliances', entityName: 'Home, Furniture & Appliances' },
      { number: 3, typeName: 'Sports, Fitness & Outdoors', entityName: 'Sports, Fitness & Outdoors' },
      { number: 4, typeName: 'Office, Stationery & Media', entityName: 'Office, Stationery & Media' },
      { number: 5, typeName: 'Filing, Binding & Desk Accessories', entityName: 'Filing, Binding & Desk Accessories' },
      { number: 6, typeName: 'Pantry & Breakroom', entityName: 'Pantry & Breakroom' },
      { number: 7, typeName: 'Cleaning, Janitorial & Washroom', entityName: 'Cleaning, Janitorial & Washroom' },
      { number: 8, typeName: 'Electrical, Lighting & Facility Fixtures', entityName: 'Electrical, Lighting & Facility Fixtures' },
      { number: 9, typeName: 'Safety & Security', entityName: 'Safety & Security' },
      { number: 10, typeName: 'Software & Subscriptions', entityName: 'Software & Subscriptions' },
    ],
  },
  {
    category: 'Unit of measurement (UOM)',
    categoryCode: 'item_uom',
    entityField: 'unitName',
    modalMode: 'item-uom',
    items: [
      { number: 1, typeName: 'Piece', entityName: 'Piece' },
      { number: 2, typeName: 'Pair', entityName: 'Pair' },
      { number: 3, typeName: 'Set', entityName: 'Set' },
      { number: 4, typeName: 'Pack / Packet', entityName: 'Pack / Packet' },
      { number: 5, typeName: 'Box', entityName: 'Box' },
      { number: 6, typeName: 'Ream', entityName: 'Ream' },
      { number: 7, typeName: 'Gram', entityName: 'Gram' },
      { number: 8, typeName: 'Litre', entityName: 'Litre' },
      { number: 9, typeName: 'Gigabyte', entityName: 'Gigabyte' },
      { number: 10, typeName: 'Carton / Case', entityName: 'Carton / Case' },
    ],
  },
  {
    category: 'Item Brand',
    categoryCode: 'item_brand',
    entityField: 'brandName',
    modalMode: 'item-brand',
    items: [
      { number: 1, typeName: 'Dell', entityName: 'Dell' },
      { number: 2, typeName: 'Lenovo', entityName: 'Lenovo' },
      { number: 3, typeName: 'HP', entityName: 'HP' },
      { number: 4, typeName: 'Apple', entityName: 'Apple' },
      { number: 5, typeName: 'ASUS', entityName: 'ASUS' },
      { number: 6, typeName: 'Samsung', entityName: 'Samsung' },
      { number: 7, typeName: 'Logitech', entityName: 'Logitech' },
      { number: 8, typeName: 'Cisco', entityName: 'Cisco' },
      { number: 9, typeName: 'MikroTik', entityName: 'MikroTik' },
      { number: 10, typeName: 'Canon', entityName: 'Canon' },
    ],
  },
  {
    category: 'Item Store',
    categoryCode: 'item_store',
    entityField: 'storeName',
    modalMode: 'item-store',
    items: [
      { number: 1, typeName: 'Stationery & Paper Supplies', entityName: 'Stationery & Paper Supplies' },
      { number: 2, typeName: 'IT & Electronics', entityName: 'IT & Electronics' },
      { number: 3, typeName: 'Furniture & Fixtures', entityName: 'Furniture & Fixtures' },
      { number: 4, typeName: 'Pantry, Cleaning & Facilities', entityName: 'Pantry, Cleaning & Facilities' },
      { number: 5, typeName: 'Safety, ID & Events', entityName: 'Safety, ID & Events' },
    ],
  },
  {
    category: 'Item Warehouse',
    categoryCode: 'item_warehouse',
    entityField: 'warehouseName',
    modalMode: 'item-warehouse',
    items: [
      { number: 1, typeName: 'Stocked Items (Consumables & Spares)', entityName: 'Stocked Items (Consumables & Spares)' },
      { number: 2, typeName: 'Fixed Assets & Buffer Stock', entityName: 'Fixed Assets & Buffer Stock' },
      { number: 3, typeName: 'Warehouse Equipment (Store Room Setup)', entityName: 'Warehouse Equipment (Store Room Setup)' },
    ],
  },
  {
    category: 'Assign Employee to Store',
    categoryCode: 'item_store_empl_map',
    modalMode: 'item-store-empl-map',
    colSpanClass: 'lg:col-span-2',
    twoColumnHeaders: ['Store', 'Employee'],
    searchableColumns: true,
    paginated: true,
    defaultPageSize: 10,
    pageSizeOptions: [5, 10, 25, 50, 100],
    items: [],
  },
  {
    category: 'Assign Employee To Warehouse',
    categoryCode: 'item_warehs_empl_map',
    modalMode: 'item-warehouse-empl-map',
    colSpanClass: 'lg:col-span-2',
    twoColumnHeaders: ['Warehouse', 'Employee'],
    searchableColumns: true,
    paginated: true,
    defaultPageSize: 10,
    pageSizeOptions: [5, 10, 25, 50, 100],
    items: [],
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

function mergeExtraPairItems(baseItems = [], dbPairs = [], makeItem) {
  const items = Array.isArray(baseItems) ? [...baseItems] : []
  const existingKeys = new Set(
    items.map((item) => String(item.typeName ?? '').trim().toLowerCase()),
  )
  dbPairs.forEach(({ leftLabel, rightLabel }) => {
    const cleanLeft = String(leftLabel ?? '').trim()
    const cleanRight = String(rightLabel ?? '').trim()
    if (!cleanLeft || !cleanRight) return
    const key = `${cleanLeft}::${cleanRight}`.toLowerCase()
    if (existingKeys.has(key)) return
    existingKeys.add(key)
    items.push(makeItem(items.length + 1, cleanLeft, cleanRight))
  })
  return items
}

function resolveAfmPairs(mapRecords = [], recordLeftKey, recordRightKey) {
  return (Array.isArray(mapRecords) ? mapRecords : [])
    .map((item) => ({
      leftLabel: String(item?.[recordLeftKey] ?? '').trim(),
      rightLabel: String(item?.[recordRightKey] ?? '').trim(),
    }))
    .filter((pair) => pair.leftLabel && pair.rightLabel)
}

function resolveEduDegreePairs(mapRecords = [], levels = []) {
  const levelNameById = new Map(
    (Array.isArray(levels) ? levels : []).map((lvl) => [
      String(lvl.id),
      String(lvl.eduLevelName ?? lvl.levelOfEdu ?? '').trim(),
    ]),
  )
  return (Array.isArray(mapRecords) ? mapRecords : [])
    .map((item) => ({
      leftLabel:
        levelNameById.get(String(item?.hrEduLevelId ?? item?.levelOfEduId ?? '')) ||
        String(item?.eduLevelName ?? '').trim(),
      rightLabel: String(item?.degreeName ?? '').trim(),
    }))
    .filter((pair) => pair.leftLabel && pair.rightLabel)
}

function resolveDeptDesigPairs(mapRecords = [], departments = [], designations = []) {
  const deptNameById = new Map(
    (Array.isArray(departments) ? departments : []).map((d) => [
      String(d.id),
      String(d.departmentName ?? '').trim(),
    ]),
  )
  const desigNameById = new Map(
    (Array.isArray(designations) ? designations : []).map((d) => [
      String(d.id),
      String(d.designationName ?? '').trim(),
    ]),
  )
  return (Array.isArray(mapRecords) ? mapRecords : [])
    .map((item) => ({
      leftLabel:
        deptNameById.get(String(item?.deptId ?? '')) ||
        String(item?.departmentName ?? '').trim(),
      rightLabel:
        desigNameById.get(String(item?.desigId ?? '')) ||
        String(item?.designationName ?? '').trim(),
    }))
    .filter((pair) => pair.leftLabel && pair.rightLabel)
}

function extractSelectedFromPairMaps(
  mapRecords = [],
  block,
  { recordLeftKey, recordRightKey, itemLeftKey, itemRightKey, makeItem },
) {
  if (!block) return []
  const dbPairs = resolveAfmPairs(mapRecords, recordLeftKey, recordRightKey)
  const presentPairs = new Set(
    dbPairs.map((pair) => `${pair.leftLabel.toLowerCase()}::${pair.rightLabel.toLowerCase()}`),
  )
  const allItems = makeItem ? mergeExtraPairItems(block.items, dbPairs, makeItem) : block.items
  return allItems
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
      const dbPairs = resolveEduDegreePairs(list, levels)
      const presentPairs = new Set(
        dbPairs.map((pair) => `${pair.leftLabel.toLowerCase()}::${pair.rightLabel.toLowerCase()}`),
      )
      const allItems = mergeExtraPairItems(block.items, dbPairs, degreeMapItem)
      result[block.category] = allItems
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
      const dbPairs = resolveDeptDesigPairs(list, departments, designations)
      const presentPairs = new Set(
        dbPairs.map((pair) => `${pair.leftLabel.toLowerCase()}::${pair.rightLabel.toLowerCase()}`),
      )
      const allItems = mergeExtraPairItems(block.items, dbPairs, deptDesigMapItem)
      result[block.category] = allItems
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
      .filter((item) => {
        const candidates = [item.entityName, ...(Array.isArray(item.aliases) ? item.aliases : [])]
        return candidates.some((name) => presentKeys.has(String(name).trim().toLowerCase()))
      })
      .map((item) => item.typeName)
  })

  return result
}

const PAIR_MAP_MODES = new Set([
  'hr-dept-desig-map',
  'afm-vtype-ptype-map',
  'afm-ptype-pthrough-map',
  'hr-edu-level-degree-map',
  'item-store-empl-map',
  'item-warehouse-empl-map',
])

function hasBlockListPendingChanges(blocks = [], selectedMap = {}, savedMap = {}) {
  return blocks.some((block) => {
    const selectedNames = selectedMap[block.category] || []
    const savedNames = savedMap[block.category] || []
    const selectedSet = new Set(selectedNames)
    const savedSet = new Set(savedNames)
    return (
      selectedSet.size !== savedSet.size ||
      [...selectedSet].some((name) => !savedSet.has(name))
    )
  })
}

function emptySelectionFor(blocks) {
  return Object.fromEntries(blocks.map((block) => [block.category, []]))
}

function getVisiblePageNumbers(currentPage, totalPages) {
  if (totalPages <= 5) {
    return Array.from({ length: totalPages }, (_, idx) => idx + 1)
  }
  const pages = new Set([1, totalPages, currentPage - 1, currentPage, currentPage + 1])
  return Array.from(pages)
    .filter((page) => page >= 1 && page <= totalPages)
    .sort((a, b) => a - b)
    .reduce((acc, page) => {
      if (acc.length > 0 && page - acc[acc.length - 1] > 1) {
        acc.push('...')
      }
      acc.push(page)
      return acc
    }, [])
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
  const isPaginated = Boolean(block.paginated)
  const hasColumnSearch = Boolean(
    block.searchableColumns &&
      Array.isArray(block.twoColumnHeaders) &&
      block.twoColumnHeaders.length === 2,
  )
  const pageSizeOptions = block.pageSizeOptions || [5, 10, 25, 50, 100]
  const [pageSize, setPageSize] = useState(block.defaultPageSize || 10)
  const [currentPage, setCurrentPage] = useState(1)
  const [leftFilter, setLeftFilter] = useState('')
  const [rightFilter, setRightFilter] = useState('')

  const getLeftEntry = (item) => {
    const label = String(item.leftLabel ?? item.levelName ?? item.deptName ?? '').trim()
    const value = String(item.storeId ?? item.warehouseId ?? label).trim()
    return { value, label }
  }
  const getRightEntry = (item) => {
    const label = String(item.rightLabel ?? item.degreeName ?? item.desigName ?? '').trim()
    const value = String(item.employeeId ?? label).trim()
    return { value, label }
  }

  const leftFilterOptions = useMemo(() => {
    if (!hasColumnSearch) return []
    const map = new Map()
    block.items.forEach((item) => {
      const { value, label } = getLeftEntry(item)
      if (value && label && !map.has(value)) {
        map.set(value, { value, label })
      }
    })
    return [...map.values()].sort((a, b) => a.label.localeCompare(b.label))
  }, [block.items, hasColumnSearch])

  const rightFilterOptions = useMemo(() => {
    if (!hasColumnSearch) return []
    const map = new Map()
    block.items.forEach((item) => {
      const { value, label } = getRightEntry(item)
      if (value && label && !map.has(value)) {
        map.set(value, { value, label })
      }
    })
    return [...map.values()].sort((a, b) => a.label.localeCompare(b.label))
  }, [block.items, hasColumnSearch])

  useEffect(() => {
    if (leftFilter && !leftFilterOptions.some((opt) => opt.value === leftFilter)) {
      setLeftFilter('')
    }
  }, [leftFilter, leftFilterOptions])

  useEffect(() => {
    if (rightFilter && !rightFilterOptions.some((opt) => opt.value === rightFilter)) {
      setRightFilter('')
    }
  }, [rightFilter, rightFilterOptions])

  const filteredItems = useMemo(() => {
    if (!hasColumnSearch || (!leftFilter && !rightFilter)) {
      return block.items
    }
    return block.items.filter((item) => {
      const leftVal = getLeftEntry(item).value
      const rightVal = getRightEntry(item).value
      if (leftFilter && leftVal !== leftFilter) return false
      if (rightFilter && rightVal !== rightFilter) return false
      return true
    })
  }, [block.items, hasColumnSearch, leftFilter, rightFilter])

  const totalItems = filteredItems.length
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize))
  const safePage = Math.min(currentPage, totalPages)

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages)
    }
  }, [currentPage, totalPages])

  const startIndex = (safePage - 1) * pageSize
  const visibleItems = isPaginated
    ? filteredItems.slice(startIndex, startIndex + pageSize)
    : filteredItems
  const pageNumbers = isPaginated ? getVisiblePageNumbers(safePage, totalPages) : []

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

      {/* Optional Column Search Dropdowns (above two-column headers) */}
      {hasColumnSearch && (
        <div className={'grid grid-cols-12 gap-2 mb-2'}>
          <div className={'col-span-8'}>
            <SearchableSelect
              aria-label={`Search by ${block.twoColumnHeaders[0]}`}
              value={leftFilter}
              options={leftFilterOptions}
              placeholder={`--Search by ${block.twoColumnHeaders[0]}--`}
              hidePlaceholderOption={true}
              allowClear={true}
              onChange={(val) => {
                setLeftFilter(val || '')
                setCurrentPage(1)
              }}
              inputClassName={'!h-8 !text-xs'}
            />
          </div>
          <div className={'col-span-4'}>
            <SearchableSelect
              aria-label={`Search by ${block.twoColumnHeaders[1]}`}
              value={rightFilter}
              options={rightFilterOptions}
              placeholder={`--Search by ${block.twoColumnHeaders[1]}--`}
              hidePlaceholderOption={true}
              hideOptionCode={true}
              allowClear={true}
              onChange={(val) => {
                setRightFilter(val || '')
                setCurrentPage(1)
              }}
              inputClassName={'!h-8 !text-xs'}
            />
          </div>
        </div>
      )}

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
        {visibleItems.map((item) => {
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
        {block.items.length === 0 ? (
          <div className={'px-3 py-4 text-center text-xs text-gray-500 bg-gray-50'}>
            No data added yet. Click &quot;Add New&quot; to add {block.category}.
          </div>
        ) : (
          filteredItems.length === 0 && (
            <div className={'px-3 py-4 text-center text-xs text-gray-500 bg-gray-50'}>
              No matching records found.
            </div>
          )
        )}
      </div>

      {/* Pagination Controls (for paginated blocks) */}
      {isPaginated && totalItems > 0 && (
        <div
          className={
            'mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-gray-600'
          }
        >
          <div className={'flex items-center gap-2'}>
            <span>Show</span>
            <select
              aria-label={`${block.category} entries per page`}
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value))
                setCurrentPage(1)
              }}
              className={
                'h-7 px-2 rounded border border-gray-300 bg-white text-xs text-gray-800 focus:outline-none focus:ring-1 focus:ring-[#1565c0] focus:border-[#1565c0]'
              }
            >
              {pageSizeOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
            <span>
              entries | Showing {startIndex + 1} to {Math.min(startIndex + pageSize, totalItems)} of{' '}
              {totalItems}
            </span>
          </div>

          <div className={'flex items-center gap-1'}>
            <button
              type={'button'}
              disabled={safePage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className={
                'px-2.5 py-1 rounded border border-gray-300 bg-white text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer'
              }
            >
              Prev
            </button>
            {pageNumbers.map((item, idx) =>
              item === '...' ? (
                <span key={`dots-${idx}`} className={'px-1.5 text-gray-400 select-none'}>
                  ...
                </span>
              ) : (
                <button
                  key={item}
                  type={'button'}
                  onClick={() => setCurrentPage(item)}
                  className={[
                    'min-w-[28px] px-2 py-1 rounded border text-xs font-semibold transition-colors cursor-pointer',
                    safePage === item
                      ? 'bg-[#1565c0] border-[#1565c0] text-white'
                      : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50',
                  ].join(' ')}
                >
                  {item}
                </button>
              ),
            )}
            <button
              type={'button'}
              disabled={safePage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className={
                'px-2.5 py-1 rounded border border-gray-300 bg-white text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer'
              }
            >
              Next
            </button>
          </div>
        </div>
      )}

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

  const [allItemRecords, setAllItemRecords] = useState({
    'Item Specification': [],
    'Item Attributes': [],
    'Item Category': [],
    'Unit of measurement (UOM)': [],
    'Item Brand': [],
    'Item Store': [],
    'Item Warehouse': [],
    'Assign Employee to Store': [],
    'Assign Employee To Warehouse': [],
  })
  const [allStoreEmployeeMaps, setAllStoreEmployeeMaps] = useState([])
  const [allWarehouseEmployeeMaps, setAllWarehouseEmployeeMaps] = useState([])
  const [allEmployees, setAllEmployees] = useState([])
  const [selectedItemByCat, setSelectedItemByCat] = useState(() =>
    emptySelectionFor(ITEM_SETTINGS_BLOCKS),
  )
  const [savedItemByCat, setSavedItemByCat] = useState(() =>
    emptySelectionFor(ITEM_SETTINGS_BLOCKS),
  )

  const [loading, setLoading] = useState(true)
  const [submittingKey, setSubmittingKey] = useState(null)
  const [modalState, setModalState] = useState(null)
  const [openSections, setOpenSections] = useState({
    hrisSettings: true,
    assetSettings: true,
    accountsSettings: true,
    itemSettings: true,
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
      itemSpecificationRecords,
      itemAttributeRecords,
      itemCategoryRecords,
      itemUomRecords,
      itemBrandRecords,
      itemStoreRecords,
      itemWarehouseRecords,
      storeEmployeeMapRecords,
      warehouseEmployeeMapRecords,
      employeeRecords,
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
      itemSpecificationApi.list({ bgId: effectiveBgId, buId: effectiveBuId }),
      itemAttributeApi.list({ bgId: effectiveBgId, buId: effectiveBuId }),
      itemCategoryApi.list({ bgId: effectiveBgId, buId: effectiveBuId }),
      itemUomsApi.list({ bgId: effectiveBgId, buId: effectiveBuId }),
      itemBrandApi.list({ bgId: effectiveBgId, buId: effectiveBuId }),
      itemStoreApi.list({ bgId: effectiveBgId, buId: effectiveBuId }),
      itemWarehouseApi.list({ bgId: effectiveBgId, buId: effectiveBuId }),
      itemStoreEmployeeMapApi.list({ bgId: effectiveBgId, buId: effectiveBuId }),
      itemWarehouseEmployeeMapApi.list({ bgId: effectiveBgId, buId: effectiveBuId }),
      employeesApi.list({ bgId: effectiveBgId, buId: effectiveBuId }),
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
    const scopedStoreEmployeeMaps = scopeByBuAndBg(storeEmployeeMapRecords)
    const scopedWarehouseEmployeeMaps = scopeByBuAndBg(warehouseEmployeeMapRecords)
    const scopedEmployees = scopeByBuAndBg(employeeRecords)
    const itemByCategory = {
      'Item Specification': scopeByBuAndBg(itemSpecificationRecords),
      'Item Attributes': scopeByBuAndBg(itemAttributeRecords),
      'Item Category': scopeByBuAndBg(itemCategoryRecords),
      'Unit of measurement (UOM)': scopeByBuAndBg(itemUomRecords),
      'Item Brand': scopeByBuAndBg(itemBrandRecords),
      'Item Store': scopeByBuAndBg(itemStoreRecords),
      'Item Warehouse': scopeByBuAndBg(itemWarehouseRecords),
      'Assign Employee to Store': scopedStoreEmployeeMaps,
      'Assign Employee To Warehouse': scopedWarehouseEmployeeMaps,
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
    const itemSelection = {
      ...extractSelectedFromConfigureBlocks(
        itemByCategory,
        ITEM_SETTINGS_BLOCKS,
      ),
      'Assign Employee to Store': scopedStoreEmployeeMaps.map(
        (m) => `${m.storeId}::${m.employeeId}`,
      ),
      'Assign Employee To Warehouse': scopedWarehouseEmployeeMaps.map(
        (m) => `${m.warehouseId}::${m.employeeId}`,
      ),
    }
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
              makeItem: pTypePThroughMapItem,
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
              makeItem: vTypePTypeMapItem,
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

    setAllItemRecords(itemByCategory)
    setAllStoreEmployeeMaps(scopedStoreEmployeeMaps)
    setAllWarehouseEmployeeMaps(scopedWarehouseEmployeeMaps)
    setAllEmployees(scopedEmployees)
    setSelectedItemByCat(itemSelection)
    setSavedItemByCat(itemSelection)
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

  const handleResetItem = (category) => {
    setSelectedItemByCat((prev) => ({
      ...prev,
      [category]: savedItemByCat[category] || [],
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

  const executeGlobalBlockSync = (block, { bgId, buId, selectedNames, managedNames }) =>
    hrGlobalSettingsApi.syncSetupData({
      bgId,
      buId,
      category: block.category,
      selectedCategoryValues: selectedNames,
      managedCategoryValues: managedNames,
    })

  const executeLookupBlockSync = (block, { bgId, buId, selectedNames, managedNames }) =>
    hrLookupTypesApi.syncSetupData({
      bgId,
      buId,
      typeName: block.category,
      typeCode: block.categoryCode,
      selectedValues: selectedNames,
      managedValues: managedNames,
    })

  const executeConfigureBlockSync = (block, { bgId, buId, selectedNames }) => {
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
  }

  const executeEduBlockSync = (block, { selectedNames }) => {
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
  }

  const executeLeaveBlockSync = (block, { bgId, buId, selectedNames }) => {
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
  }

  const executeAssetBlockSync = (block, { bgId, buId, selectedNames, managedNames }) =>
    assetLookupTypesApi.syncSetupData({
      bgId,
      buId,
      typeName: block.category,
      typeCode: block.categoryCode,
      selectedValues: selectedNames,
      managedValues: managedNames,
    })

  const executeAfmBlockSync = (block, { bgId, buId, selectedNames, managedNames }) => {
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
  }

  const buildEffectiveConfigureBlock = useCallback(
    (block) =>
      block.modalMode === 'hr-dept-desig-map'
        ? {
            ...block,
            items: mergeExtraPairItems(
              block.items,
              resolveDeptDesigPairs(
                allConfigureRecords['Designation under Department'],
                allConfigureRecords.Department,
                allConfigureRecords.Designation,
              ),
              deptDesigMapItem,
            ),
          }
        : block,
    [allConfigureRecords],
  )

  const buildEffectiveEduBlock = useCallback(
    (block) =>
      block.modalMode === 'hr-edu-level-degree-map'
        ? {
            ...block,
            items: mergeExtraPairItems(
              block.items,
              resolveEduDegreePairs(
                allEducationRecords['Degree & Education Level Map'],
                allEducationRecords['Level of Education'],
              ),
              degreeMapItem,
            ),
          }
        : block,
    [allEducationRecords],
  )

  const buildEffectiveAfmBlock = useCallback(
    (block) => {
      if (block.modalMode === 'afm-vtype-ptype-map') {
        return {
          ...block,
          items: mergeExtraPairItems(
            block.items,
            resolveAfmPairs(allVTypePTypeMaps, 'voucherTypeValue', 'paymentTypeValue'),
            vTypePTypeMapItem,
          ),
        }
      }
      if (block.modalMode === 'afm-ptype-pthrough-map') {
        return {
          ...block,
          items: mergeExtraPairItems(
            block.items,
            resolveAfmPairs(allPTypePThroughMaps, 'paymentTypeValue', 'paymentThroughValue'),
            pTypePThroughMapItem,
          ),
        }
      }
      return block
    },
    [allVTypePTypeMaps, allPTypePThroughMaps],
  )

  const handleAddGlobalToDb = (block) =>
    submitSync({
      keyPrefix: 'global',
      block,
      selectedMap: selectedGlobalByCat,
      savedMap: savedGlobalByCat,
      syncFn: (params) => executeGlobalBlockSync(block, params),
    })

  const handleAddLookupToDb = (block) =>
    submitSync({
      keyPrefix: 'lookup',
      block,
      selectedMap: selectedLookupByCat,
      savedMap: savedLookupByCat,
      syncFn: (params) => executeLookupBlockSync(block, params),
    })

  const handleAddConfigureToDb = (block) =>
    submitSync({
      keyPrefix: 'configure',
      block,
      selectedMap: selectedConfigureByCat,
      savedMap: savedConfigureByCat,
      syncFn: (params) => executeConfigureBlockSync(block, params),
    })

  const handleAddEduToDb = (block) =>
    submitSync({
      keyPrefix: 'edu',
      block,
      selectedMap: selectedEduByCat,
      savedMap: savedEduByCat,
      syncFn: (params) => executeEduBlockSync(block, params),
    })

  const handleAddLeaveToDb = (block) =>
    submitSync({
      keyPrefix: 'leave',
      block,
      selectedMap: selectedLeaveByCat,
      savedMap: savedLeaveByCat,
      syncFn: (params) => executeLeaveBlockSync(block, params),
    })

  const handleAddAssetToDb = (block) =>
    submitSync({
      keyPrefix: 'asset',
      block,
      selectedMap: selectedAssetByCat,
      savedMap: savedAssetByCat,
      syncFn: (params) => executeAssetBlockSync(block, params),
    })

  const handleAddAfmToDb = (block) =>
    submitSync({
      keyPrefix: 'afm',
      block,
      selectedMap: selectedAfmByCat,
      savedMap: savedAfmByCat,
      syncFn: (params) => executeAfmBlockSync(block, params),
    })

  const buildEffectiveItemBlock = useCallback(
    (block) => {
      if (block.modalMode === 'item-store-empl-map') {
        return {
          ...block,
          items: allStoreEmployeeMaps.map((m, idx) => ({
            number: idx + 1,
            typeName: `${m.storeId}::${m.employeeId}`,
            storeId: m.storeId,
            employeeId: m.employeeId,
            leftLabel: m.storeName || `Store #${m.storeId}`,
            rightLabel:
              m.employeeDisplay || m.employeeName || `Employee #${m.employeeId}`,
          })),
        }
      }
      if (block.modalMode === 'item-warehouse-empl-map') {
        return {
          ...block,
          items: allWarehouseEmployeeMaps.map((m, idx) => ({
            number: idx + 1,
            typeName: `${m.warehouseId}::${m.employeeId}`,
            warehouseId: m.warehouseId,
            employeeId: m.employeeId,
            leftLabel: m.warehouseName || `Warehouse #${m.warehouseId}`,
            rightLabel:
              m.employeeDisplay || m.employeeName || `Employee #${m.employeeId}`,
          })),
        }
      }
      return block
    },
    [allStoreEmployeeMaps, allWarehouseEmployeeMaps],
  )

  const executeItemBlockSync = (block, { bgId, buId, selectedNames }) => {
    if (block.modalMode === 'item-store-empl-map') {
      const selectedItems = block.items
        .filter((item) => selectedNames.includes(item.typeName))
        .map((item) => ({
          storeId: Number(item.storeId),
          employeeId: Number(item.employeeId),
        }))
      const managedItems = block.items.map((item) => ({
        storeId: Number(item.storeId),
        employeeId: Number(item.employeeId),
      }))
      return itemStoreEmployeeMapApi.syncSetupData({
        bgId,
        buId,
        selectedItems,
        managedItems,
      })
    }
    if (block.modalMode === 'item-warehouse-empl-map') {
      const selectedItems = block.items
        .filter((item) => selectedNames.includes(item.typeName))
        .map((item) => ({
          warehouseId: Number(item.warehouseId),
          employeeId: Number(item.employeeId),
        }))
      const managedItems = block.items.map((item) => ({
        warehouseId: Number(item.warehouseId),
        employeeId: Number(item.employeeId),
      }))
      return itemWarehouseEmployeeMapApi.syncSetupData({
        bgId,
        buId,
        selectedItems,
        managedItems,
      })
    }
    const simpleSyncApiByMode = {
      'item-attribute': itemAttributeApi,
      'item-category': itemCategoryApi,
      'item-uom': itemUomsApi,
      'item-brand': itemBrandApi,
      'item-store': itemStoreApi,
      'item-warehouse': itemWarehouseApi,
      'item-specification': itemSpecificationApi,
    }
    const api = simpleSyncApiByMode[block.modalMode] || itemSpecificationApi
    const selectedValues = block.items
      .filter((item) => selectedNames.includes(item.typeName))
      .map((item) => item.entityName)
    const managedValues = block.items.flatMap((item) => [
      item.entityName,
      ...(Array.isArray(item.aliases) ? item.aliases : []),
    ])
    return api.syncSetupData({
      bgId,
      buId,
      selectedValues,
      managedValues,
    })
  }

  const handleAddItemToDb = (block) =>
    submitSync({
      keyPrefix: 'item',
      block,
      selectedMap: selectedItemByCat,
      savedMap: savedItemByCat,
      syncFn: ({ bgId, buId, selectedNames }) =>
        executeItemBlockSync(block, { bgId, buId, selectedNames }),
    })

  const pendingChangesBySection = useMemo(
    () => ({
      hrisSettings:
        hasBlockListPendingChanges(EMPLOYEE_SETUP_BLOCKS, selectedGlobalByCat, savedGlobalByCat) ||
        hasBlockListPendingChanges(HR_LOOKUP_BLOCKS, selectedLookupByCat, savedLookupByCat) ||
        hasBlockListPendingChanges(HRIS_CONFIGURE_BLOCKS, selectedConfigureByCat, savedConfigureByCat) ||
        hasBlockListPendingChanges(EDUCATION_DEGREE_BLOCKS, selectedEduByCat, savedEduByCat) ||
        hasBlockListPendingChanges(LEAVE_SETTINGS_BLOCKS, selectedLeaveByCat, savedLeaveByCat),
      assetSettings: hasBlockListPendingChanges(
        ASSET_SETTINGS_BLOCKS,
        selectedAssetByCat,
        savedAssetByCat,
      ),
      accountsSettings: hasBlockListPendingChanges(
        ACCOUNTS_SETTINGS_BLOCKS,
        selectedAfmByCat,
        savedAfmByCat,
      ),
      itemSettings: hasBlockListPendingChanges(
        ITEM_SETTINGS_BLOCKS,
        selectedItemByCat,
        savedItemByCat,
      ),
    }),
    [
      selectedGlobalByCat,
      savedGlobalByCat,
      selectedLookupByCat,
      savedLookupByCat,
      selectedConfigureByCat,
      savedConfigureByCat,
      selectedEduByCat,
      savedEduByCat,
      selectedLeaveByCat,
      savedLeaveByCat,
      selectedAssetByCat,
      savedAssetByCat,
      selectedAfmByCat,
      savedAfmByCat,
      selectedItemByCat,
      savedItemByCat,
    ],
  )

  const handleSaveAllSectionData = async ({
    keyPrefix,
    sectionTitle,
    saveButtonLabel,
    groups,
    blocks,
    resolveBlock,
    selectedMap,
    savedMap,
    syncFn,
  }) => {
    if (submittingKey) return
    const effectiveGroups =
      Array.isArray(groups) && groups.length > 0
        ? groups
        : [{ blocks, resolveBlock, selectedMap, savedMap, syncFn }]
    const changedEntries = []

    effectiveGroups.forEach((group) => {
      const effectiveBlocks = (group.blocks || []).map((b) =>
        group.resolveBlock ? group.resolveBlock(b) : b,
      )
      effectiveBlocks.forEach((blk) => {
        const selectedNames = group.selectedMap[blk.category] || []
        const savedNames = group.savedMap[blk.category] || []
        const selectedSet = new Set(selectedNames)
        const savedSet = new Set(savedNames)
        const hasChanges =
          selectedSet.size !== savedSet.size ||
          [...selectedSet].some((name) => !savedSet.has(name))
        if (hasChanges) {
          const hasAdditions = selectedNames.some((name) => !savedSet.has(name))
          const isPureMapRemoval = PAIR_MAP_MODES.has(blk.modalMode) && !hasAdditions
          changedEntries.push({
            blk,
            selectedNames,
            isPureMapRemoval,
            isMapAddition: PAIR_MAP_MODES.has(blk.modalMode) && hasAdditions,
            groupSyncFn: group.syncFn,
          })
        }
      })
    })

    if (changedEntries.length === 0) return

    // Run pure mapping removals before master deletes, and master creations before mapping additions.
    const orderedEntries = [
      ...changedEntries.filter((entry) => entry.isPureMapRemoval),
      ...changedEntries.filter((entry) => !entry.isPureMapRemoval && !entry.isMapAddition),
      ...changedEntries.filter((entry) => entry.isMapAddition),
    ]

    const confirmed = await confirmAction({
      title: `${saveButtonLabel}?`,
      text: `This will collectively save newly checked items and remove unchecked setup items across ${orderedEntries.length} ${sectionTitle} block(s): ${orderedEntries.map((e) => e.blk.category).join(', ')}.`,
    })
    if (!confirmed) return

    const effectiveBgId = Number(sessionBgId || '1')
    const effectiveBuId = Number(sessionBuId || '1')

    setSubmittingKey(`${keyPrefix}:__ALL__`)
    try {
      let insertedCount = 0
      let deletedCount = 0
      let updatedCount = 0
      const failedMessages = []

      for (const { blk, selectedNames, groupSyncFn } of orderedEntries) {
        try {
          const res = await groupSyncFn(blk, {
            bgId: effectiveBgId,
            buId: effectiveBuId,
            selectedNames,
            managedNames: blk.items.map((item) => item.typeName),
          })
          insertedCount += res?.createdCount ?? 0
          deletedCount += res?.deletedCount ?? 0
          updatedCount += res?.updatedCount ?? 0
        } catch (err) {
          failedMessages.push(
            `${blk.category}: ${getApiErrorMessage(err, 'Failed to save data.')}`,
          )
        }
      }

      await loadScopedRecords()

      if (failedMessages.length > 0) {
        showError(failedMessages.join(' | '))
        return
      }

      const summaryParts = [
        `${insertedCount} data inserted`,
        `${deletedCount} data deleted`,
      ]
      if (updatedCount > 0) {
        summaryParts.push(`${updatedCount} data updated`)
      }
      await showSuccess(`${summaryParts.join(', ')}.`)
    } catch (err) {
      showError(getApiErrorMessage(err, `Failed to save ${sectionTitle} data.`))
    } finally {
      setSubmittingKey(null)
    }
  }

  const modalDbRecords = useMemo(() => {
    if (!modalState?.block) return []
    const catKey = modalState.block.category.toLowerCase()
    if (
      modalState.mode === 'item-specification' ||
      modalState.mode === 'item-attribute' ||
      modalState.mode === 'item-category' ||
      modalState.mode === 'item-uom' ||
      modalState.mode === 'item-brand' ||
      modalState.mode === 'item-store' ||
      modalState.mode === 'item-warehouse'
    ) {
      return allItemRecords[modalState.block.category] || []
    }
    if (modalState.mode === 'item-store-empl-map') {
      return allStoreEmployeeMaps
    }
    if (modalState.mode === 'item-warehouse-empl-map') {
      return allWarehouseEmployeeMaps
    }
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
  }, [modalState, allGlobalRecords, allLookupTypes, allConfigureRecords, allEducationRecords, allLeaveRecords, allAssetLookupTypes, allAfmLookupTypes, allPTypePThroughMaps, allVTypePTypeMaps, allUserLocations, allItemRecords, allStoreEmployeeMaps, allWarehouseEmployeeMaps])

  const modalCheckedNames = useMemo(() => {
    if (!modalState?.block) return []
    if (
      modalState.mode === 'item-specification' ||
      modalState.mode === 'item-attribute' ||
      modalState.mode === 'item-category' ||
      modalState.mode === 'item-uom' ||
      modalState.mode === 'item-brand' ||
      modalState.mode === 'item-store' ||
      modalState.mode === 'item-warehouse' ||
      modalState.mode === 'item-store-empl-map' ||
      modalState.mode === 'item-warehouse-empl-map'
    ) {
      return selectedItemByCat[modalState.block.category] || []
    }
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
  }, [modalState, selectedGlobalByCat, selectedLookupByCat, selectedConfigureByCat, selectedEduByCat, selectedLeaveByCat, selectedAssetByCat, selectedAfmByCat, selectedItemByCat])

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
    if (modalState?.mode === 'item-store-empl-map') {
      return (allItemRecords['Item Store'] || [])
        .filter((item) => String(item?.status ?? 1) === '1')
        .map((item) => ({
          value: String(item.id),
          label: item.storeName ?? String(item.id),
        }))
    }
    if (modalState?.mode === 'item-warehouse-empl-map') {
      return (allItemRecords['Item Warehouse'] || [])
        .filter((item) => String(item?.status ?? 1) === '1')
        .map((item) => ({
          value: String(item.id),
          label: item.warehouseName ?? String(item.id),
        }))
    }
    return []
  }, [modalState, allEducationRecords, allConfigureRecords, allAfmLookupTypes, allItemRecords])

  const modalChildOptions = useMemo(() => {
    if (modalState?.mode === 'afm-ptype-pthrough-map') {
      return activeAfmLookupOptions(allAfmLookupTypes, 'Payment Through', 'PTH001')
    }
    if (modalState?.mode === 'afm-vtype-ptype-map') {
      return activeAfmLookupOptions(allAfmLookupTypes, 'Payment Type', 'PT001')
    }
    if (
      modalState?.mode === 'item-store-empl-map' ||
      modalState?.mode === 'item-warehouse-empl-map'
    ) {
      return (allEmployees || [])
        .filter((item) => String(item?.status ?? 1) === '1')
        .map((item) => {
          const code = String(item?.employeeCode ?? '').trim()
          const name = String(item?.employeeName ?? '').trim()
          return {
            value: String(item.id),
            label: code && name ? `${name} (${code})` : name || code || String(item.id),
          }
        })
    }
    if (modalState?.mode === 'hr-edu-level-degree-map') {
      const presetDegrees = (
        EDUCATION_DEGREE_BLOCKS.find((b) => b.modalMode === 'hr-edu-level-degree-map')?.items || []
      ).map((item) => item.degreeName)
      const dbDegrees = (allEducationRecords['Degree & Education Level Map'] || []).map(
        (item) => item.degreeName,
      )
      const seen = new Set()
      return [...presetDegrees, ...dbDegrees]
        .map((name) => String(name ?? '').trim())
        .filter((name) => {
          if (!name) return false
          const key = name.toLowerCase()
          if (seen.has(key)) return false
          seen.add(key)
          return true
        })
        .map((name) => ({ value: name, label: name }))
    }
    if (modalState?.mode !== 'hr-dept-desig-map') return []
    return (allConfigureRecords.Designation || [])
      .filter((item) => String(item?.status ?? 1) === '1')
      .map((item) => ({
        value: String(item.id),
        label: item.designationName ?? String(item.id),
      }))
  }, [modalState, allEducationRecords, allConfigureRecords, allAfmLookupTypes, allEmployees])

  const isBusy = Boolean(submittingKey)
  const allSectionsClosed =
    !openSections.hrisSettings &&
    !openSections.assetSettings &&
    !openSections.accountsSettings &&
    !openSections.itemSettings

  const toggleSection = (key) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  const handleOpenAll = () => {
    setOpenSections({
      hrisSettings: true,
      assetSettings: true,
      accountsSettings: true,
      itemSettings: true,
    })
  }

  const handleCloseAll = () => {
    setOpenSections({
      hrisSettings: false,
      assetSettings: false,
      accountsSettings: false,
      itemSettings: false,
    })
  }

  const renderSectionSaveBar = (
    { keyPrefix, sectionKey, sectionTitle, saveButtonLabel, groups, blocks, resolveBlock, selectedMap, savedMap, syncFn },
    containerClass,
  ) =>
    pendingChangesBySection[sectionKey] ? (
      <div className={`${containerClass} flex items-center justify-end gap-2`}>
        <button
          type={'button'}
          disabled={isBusy}
          onClick={() =>
            handleSaveAllSectionData({
              keyPrefix,
              sectionTitle,
              saveButtonLabel,
              groups,
              blocks,
              resolveBlock,
              selectedMap,
              savedMap,
              syncFn,
            })
          }
          className={
            'inline-flex items-center px-4 py-2 text-xs font-semibold rounded bg-[#1565c0] hover:bg-[#0e4d9c] text-white shadow-xs transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed'
          }
        >
          {submittingKey === `${keyPrefix}:__ALL__`
            ? `Saving ${sectionTitle}...`
            : saveButtonLabel}
        </button>
      </div>
    ) : null

  const createSectionSaveActions = (saveConfig) => ({
    topAction: renderSectionSaveBar(saveConfig, 'mb-4 pb-3 border-b border-gray-200'),
    footerAction: renderSectionSaveBar(saveConfig, 'mt-5 pt-4 border-t border-gray-200'),
  })

  const hrisSettingsGroups = [
    {
      blocks: EMPLOYEE_SETUP_BLOCKS,
      selectedMap: selectedGlobalByCat,
      savedMap: savedGlobalByCat,
      syncFn: executeGlobalBlockSync,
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
            isSubmittingThis={
              submittingKey === `global:${block.category}` || submittingKey === 'hris:__ALL__'
            }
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
      blocks: HR_LOOKUP_BLOCKS,
      selectedMap: selectedLookupByCat,
      savedMap: savedLookupByCat,
      syncFn: executeLookupBlockSync,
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
            isSubmittingThis={
              submittingKey === `lookup:${block.category}` || submittingKey === 'hris:__ALL__'
            }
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
      blocks: HRIS_CONFIGURE_BLOCKS,
      resolveBlock: buildEffectiveConfigureBlock,
      selectedMap: selectedConfigureByCat,
      savedMap: savedConfigureByCat,
      syncFn: executeConfigureBlockSync,
      renderBlock: (block) => {
        const effectiveBlock = buildEffectiveConfigureBlock(block)
        const savedNames = savedConfigureByCat[effectiveBlock.category] || []
        const categoryRecords = allConfigureRecords[effectiveBlock.category] || []
        const hasDbData = savedNames.length > 0 || categoryRecords.length > 0

        return (
          <SetupCategoryBlock
            key={effectiveBlock.category}
            block={effectiveBlock}
            selectedNames={selectedConfigureByCat[effectiveBlock.category] || []}
            savedNames={savedNames}
            hasDbData={hasDbData}
            isBusy={isBusy}
            isSubmittingThis={
              submittingKey === `configure:${effectiveBlock.category}` ||
              submittingKey === 'hris:__ALL__'
            }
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
      blocks: EDUCATION_DEGREE_BLOCKS,
      resolveBlock: buildEffectiveEduBlock,
      selectedMap: selectedEduByCat,
      savedMap: savedEduByCat,
      syncFn: executeEduBlockSync,
      renderBlock: (block) => {
        const effectiveBlock = buildEffectiveEduBlock(block)
        const savedNames = savedEduByCat[effectiveBlock.category] || []
        const categoryRecords = allEducationRecords[effectiveBlock.category] || []
        const hasDbData = savedNames.length > 0 || categoryRecords.length > 0

        return (
          <SetupCategoryBlock
            key={effectiveBlock.category}
            block={effectiveBlock}
            selectedNames={selectedEduByCat[effectiveBlock.category] || []}
            savedNames={savedNames}
            hasDbData={hasDbData}
            isBusy={isBusy}
            isSubmittingThis={
              submittingKey === `edu:${effectiveBlock.category}` || submittingKey === 'hris:__ALL__'
            }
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
      blocks: LEAVE_SETTINGS_BLOCKS,
      selectedMap: selectedLeaveByCat,
      savedMap: savedLeaveByCat,
      syncFn: executeLeaveBlockSync,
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
            isSubmittingThis={
              submittingKey === `leave:${block.category}` || submittingKey === 'hris:__ALL__'
            }
            onToggleBlock={toggleBlock(setSelectedLeaveByCat)}
            onToggleItem={toggleItem(setSelectedLeaveByCat)}
            onOpenModal={(target) => setModalState({ mode: target.modalMode, block: target })}
            onReset={handleResetLeave}
            onAddToDb={handleAddLeaveToDb}
          />
        )
      },
    },
  ]

  const hrisRenderersByCategory = Object.fromEntries(
    hrisSettingsGroups.flatMap((group) =>
      group.blocks.map((block) => [block.category, group.renderBlock]),
    ),
  )

  const hrisAllBlocks = hrisSettingsGroups.flatMap((group) => group.blocks)

  const sections = [
    {
      key: 'hrisSettings',
      title: 'HRIS Settings',
      loadingText: 'Loading HRIS settings...',
      blocks: hrisAllBlocks,
      ...createSectionSaveActions({
        keyPrefix: 'hris',
        sectionKey: 'hrisSettings',
        sectionTitle: 'HRIS Settings',
        saveButtonLabel: 'Save HRIS Settings All Data',
        groups: hrisSettingsGroups,
      }),
      renderBlock: (block) => hrisRenderersByCategory[block.category]?.(block) ?? null,
    },
    {
      key: 'assetSettings',
      title: 'Asset Settings',
      loadingText: 'Loading asset settings...',
      blocks: ASSET_SETTINGS_BLOCKS,
      ...createSectionSaveActions({
        keyPrefix: 'asset',
        sectionKey: 'assetSettings',
        sectionTitle: 'Asset Settings',
        saveButtonLabel: 'Save Asset Settings All Data',
        blocks: ASSET_SETTINGS_BLOCKS,
        selectedMap: selectedAssetByCat,
        savedMap: savedAssetByCat,
        syncFn: executeAssetBlockSync,
      }),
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
            isSubmittingThis={
              submittingKey === `asset:${block.category}` || submittingKey === 'asset:__ALL__'
            }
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
      ...createSectionSaveActions({
        keyPrefix: 'afm',
        sectionKey: 'accountsSettings',
        sectionTitle: 'Accounts Settings',
        saveButtonLabel: 'Save Accounts Settings All Data',
        blocks: ACCOUNTS_SETTINGS_BLOCKS,
        resolveBlock: buildEffectiveAfmBlock,
        selectedMap: selectedAfmByCat,
        savedMap: savedAfmByCat,
        syncFn: executeAfmBlockSync,
      }),
      renderBlock: (block) => {
        const effectiveBlock = buildEffectiveAfmBlock(block)
        const savedNames = savedAfmByCat[effectiveBlock.category] || []
        let hasDbData = savedNames.length > 0
        if (!hasDbData) {
          if (effectiveBlock.modalMode === 'afm-ptype-pthrough-map') {
            hasDbData = allPTypePThroughMaps.length > 0
          } else if (effectiveBlock.modalMode === 'afm-vtype-ptype-map') {
            hasDbData = allVTypePTypeMaps.length > 0
          } else if (effectiveBlock.modalMode === 'afm-user-location') {
            hasDbData = allUserLocations.length > 0
          } else {
            const targetAfmType = allAfmLookupTypes.find(
              (item) =>
                String(item?.typeName ?? '').trim().toLowerCase() ===
                effectiveBlock.category.toLowerCase(),
            )
            hasDbData = Array.isArray(targetAfmType?.lookupValues) && targetAfmType.lookupValues.length > 0
          }
        }

        return (
          <SetupCategoryBlock
            key={effectiveBlock.category}
            block={effectiveBlock}
            selectedNames={selectedAfmByCat[effectiveBlock.category] || []}
            savedNames={savedNames}
            hasDbData={hasDbData}
            isBusy={isBusy}
            isSubmittingThis={
              submittingKey === `afm:${effectiveBlock.category}` || submittingKey === 'afm:__ALL__'
            }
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
    {
      key: 'itemSettings',
      title: 'Procurement & Inventory Settings',
      loadingText: 'Loading procurement & inventory settings...',
      blocks: ITEM_SETTINGS_BLOCKS,
      ...createSectionSaveActions({
        keyPrefix: 'item',
        sectionKey: 'itemSettings',
        sectionTitle: 'Procurement & Inventory Settings',
        saveButtonLabel: 'Save Procurement & Inventory Settings All Data',
        blocks: ITEM_SETTINGS_BLOCKS,
        resolveBlock: buildEffectiveItemBlock,
        selectedMap: selectedItemByCat,
        savedMap: savedItemByCat,
        syncFn: executeItemBlockSync,
      }),
      renderBlock: (block) => {
        const effectiveBlock = buildEffectiveItemBlock(block)
        const savedNames = savedItemByCat[effectiveBlock.category] || []
        const categoryRecords = allItemRecords[effectiveBlock.category] || []
        const hasDbData = savedNames.length > 0 || categoryRecords.length > 0

        return (
          <SetupCategoryBlock
            key={effectiveBlock.category}
            block={effectiveBlock}
            selectedNames={selectedItemByCat[effectiveBlock.category] || []}
            savedNames={savedNames}
            hasDbData={hasDbData}
            isBusy={isBusy}
            isSubmittingThis={
              submittingKey === `item:${effectiveBlock.category}` ||
              submittingKey === 'item:__ALL__'
            }
            onToggleBlock={toggleBlock(setSelectedItemByCat)}
            onToggleItem={toggleItem(setSelectedItemByCat)}
            onOpenModal={(target) => setModalState({ mode: target.modalMode, block: target })}
            onReset={handleResetItem}
            onAddToDb={handleAddItemToDb}
          />
        )
      },
    },
  ]

  return (
    <>
      <FormPage
        title={'Global Settings'}
        hideCreate={true}
        hideActions={true}
      >
        <div className={'space-y-4'}>
          <div className={'flex items-center justify-end gap-2'}>
            {allSectionsClosed ? (
              <button
                type={'button'}
                onClick={handleOpenAll}
                className={
                  'inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded border border-[#1a73e8] bg-white text-[#1a73e8] hover:bg-blue-50 transition-colors cursor-pointer'
                }
              >
                Open All
              </button>
            ) : (
              <button
                type={'button'}
                onClick={handleCloseAll}
                className={
                  'inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 transition-colors cursor-pointer'
                }
              >
                Close All
              </button>
            )}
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
                  onClick={(e) => {
                    if (e.target.closest('button')) return
                    if (window.getSelection()?.toString()) return
                    toggleSection(section.key)
                  }}
                  onKeyDown={(e) => {
                    if (e.target !== e.currentTarget) return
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
                      <>
                        {section.topAction}
                        <div className={'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 items-stretch'}>
                          {section.blocks.map(section.renderBlock)}
                        </div>
                        {section.footerAction}
                      </>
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
