/**
 * @file Validation schema and constants for Department-Designation Mapping (HR_DEPT_DESIG_MAP).
 */
export const DESIGNATION_MAPPING_TABLE = 'HR_DEPT_DESIG_MAP'

export const MAPPING_STATUS_OPTIONS = [
  { value: '1', label: 'Active' },
  { value: '0', label: 'Inactive' },
]

export const initialDesignationDepartmentMappingValues = {
  BG_ID: '',
  BU_ID: '',
  GROUP_NAME: '',
  BUSINESS_UNIT: '',
  DEPT_ID: '',
  DEPARTMENT_NAME: '',
  DESIG_ID: '',
  DESIGNATION_NAME: '',
  STATUS: '1',
}

/**
 * Validates department-designation mapping form fields.
 * @param {object} values Form values
 * @returns {{isValid: boolean, errors: object}}
 */
export function validateDesignationDepartmentMapping(
  values,
  existingMappings = [],
  excludeMappingId = '',
) {
  const errors = {}

  const deptId = String(values.DEPT_ID || '').trim()
  const desigId = String(values.DESIG_ID || '').trim()

  if (!deptId) {
    errors.DEPT_ID = 'Department Name is required'
  }

  if (!desigId) {
    errors.DESIG_ID = 'Designation Name is required'
  } else if (
    deptId &&
    Array.isArray(existingMappings) &&
    existingMappings.some((m) => {
      if (excludeMappingId && String(m.id ?? '') === String(excludeMappingId)) return false
      return String(m.deptId ?? '') === deptId && String(m.desigId ?? '') === desigId
    })
  ) {
    errors.DESIG_ID = 'This Designation is already mapped to the selected Department'
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  }
}
