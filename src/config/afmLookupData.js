export const afmLookupData = {
  paymentTerms: "PTR001",
  voucherType: "VT001",
  paymentThrough: "PTH001",
  paymentType: "PT001",
  depreciationMethod: "DM001",
  assetSpecification: "AS001",
};


export const VOUCHER_TYPE = [
  { value: 'Bank Payment Voucher', label: 'Bank Payment Voucher' },
  { value: 'Bank Receive Voucher', label: 'Bank Receive Voucher' },
  { value: 'Cash Payment Voucher', label: 'Cash Payment Voucher' },
  { value: 'Cash Receive Voucher', label: 'Cash Receive Voucher' },
  { value: 'Contra Voucher', label: 'Contra Voucher' },
  { value: 'Journal Voucher', label: 'Journal Voucher' },
]

export const afmLookupDropDownData = {
  voucherType: VOUCHER_TYPE,
}

export function getDropdownOptions(key) {
  return afmLookupDropDownData[key] || []
}


export default afmLookupDropDownData