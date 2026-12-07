/**
 * @file Common static dropdown data configuration used across ERP modules.
 */

export const PURCHASE_THROUGH_OPTIONS = [
  { value: 'Online PO', label: 'Online PO' },
  { value: 'Offline PO', label: 'Offline PO' },
  { value: 'Online L/C', label: 'Online L/C' },
  { value: 'Offline L/C', label: 'Offline L/C' },
  { value: 'Direct', label: 'Direct' },
  { value: 'Gift', label: 'Gift' },
]

export const ALLOCATION_TYPE_OPTIONS = [
  { value: 'Employee Based', label: 'Employee Based' },
  { value: 'Location Based', label: 'Location Based' },
  { value: 'Department Based', label: 'Department Based' },
  { value: 'Store Based', label: 'Store Based' },
]

export const USAGE_STATUS_OPTIONS = [
  { value: 'In Use', label: 'In Use' },
  { value: 'Idle', label: 'Idle' },
  { value: 'Standby', label: 'Standby' },
  { value: 'Shared Use', label: 'Shared Use' },
  { value: 'Under Maintenance', label: 'Under Maintenance' },
]

export const ASSET_CONDITION_OPTIONS = [
  { value: 'New', label: 'New' },
  { value: 'Excellent', label: 'Excellent' },
  { value: 'Good', label: 'Good' },
  { value: 'Fair', label: 'Fair' },
  { value: 'Poor', label: 'Poor' },
  { value: 'Damaged', label: 'Damaged' },
]

export const ASSET_STATUS_OPTIONS = [
  { value: 'In Stock', label: 'In Stock' },
  { value: 'Assigned', label: 'Assigned' },
  { value: 'Installed', label: 'Installed' },
  { value: 'Damaged', label: 'Damaged' },
  { value: 'Lost', label: 'Lost' },
  { value: 'Stolen', label: 'Stolen' },
  { value: 'Disposed', label: 'Disposed' },
  { value: 'Sold', label: 'Sold' },
  { value: 'Retired', label: 'Retired' },
]

export const WARRANTY_PROVIDER_TYPE_OPTIONS = [
  { value: 'Manufacturer', label: 'Manufacturer' },
  { value: 'Supplier', label: 'Supplier' },
  { value: 'Authorized Service Center', label: 'Authorized Service Center' },
]

export const WARRANTY_TERMS_OPTIONS = [
  { value: 'Parts & Labor', label: 'Parts & Labor' },
  { value: 'Parts Only', label: 'Parts Only' },
  { value: 'Labor Only', label: 'Labor Only' },
  { value: 'Full Replacement', label: 'Full Replacement' },
  { value: 'Parts Replacement', label: 'Parts Replacement' },
  { value: 'Repair Only', label: 'Repair Only' },
  { value: 'On-site Service', label: 'On-site Service' },
  { value: 'Carry-in Warranty', label: 'Carry-in Warranty' },
  { value: 'Door-to-Door Service', label: 'Door-to-Door Service' },
  { value: 'Software Support', label: 'Software Support' },
]

export const GUARANTEE_PROVIDER_TYPE_OPTIONS = [
  { value: 'Manufacturer', label: 'Manufacturer' },
  { value: 'Supplier', label: 'Supplier' },
  { value: 'Authorized Service Center', label: 'Authorized Service Center' },
]

export const MOVEMENT_TYPE_OPTIONS = [
  { value: 'Return', label: 'Return' },
  { value: 'Transfer', label: 'Transfer' },
  { value: 'Assign', label: 'Assign' },
]

export const dropdownData = {
  purchaseThrough: PURCHASE_THROUGH_OPTIONS,
  allocationType: ALLOCATION_TYPE_OPTIONS,
  usageStatus: USAGE_STATUS_OPTIONS,
  assetCondition: ASSET_CONDITION_OPTIONS,
  assetStatus: ASSET_STATUS_OPTIONS,
  warrantyProviderType: WARRANTY_PROVIDER_TYPE_OPTIONS,
  warrantyTerms: WARRANTY_TERMS_OPTIONS,
  guaranteeProviderType: GUARANTEE_PROVIDER_TYPE_OPTIONS,
  movementType: MOVEMENT_TYPE_OPTIONS,
}

export function getDropdownOptions(key) {
  return dropdownData[key] || []
}



export default dropdownData
