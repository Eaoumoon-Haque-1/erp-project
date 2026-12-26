/** @file Converts Leave Allocation API records to and from form/list field names (mirrors userSetupApiMapper). */
export function mapLeaveAllocationFromApi(record = {}, labels = {}) {
  const empTypeId = record.empTypeId != null ? String(record.empTypeId) : ''
  const leaveTypeId =
    record.leaveTypeId ?? record.leaveCategoryId != null
      ? String(record.leaveTypeId ?? record.leaveCategoryId)
      : ''

  const statusStr = record.status != null ? String(record.status) : '1'

  return {
    ID: record.id != null ? String(record.id) : '',
    BG_ID: record.bgId != null ? String(record.bgId) : '',
    GROUP_NAME: record.groupName || '',
    BU_ID: record.buId != null ? String(record.buId) : '',
    BUSINESS_UNIT: record.businessUnitName || labels.businessUnitNames?.get(String(record.buId)) || '',

    EMP_TYPE_ID: empTypeId,
    EMPLOYEE_TYPE:
      record.employeeTypeName ||
      labels.employmentTypeNames?.get(empTypeId) ||
      '',

    LEAVE_TYPE_ID: leaveTypeId,
    LEAVE_TYPE_NAME:
      record.leaveTypeName ||
      labels.leaveTypeNames?.get(leaveTypeId) ||
      labels.leaveCategoryNames?.get(leaveTypeId) ||
      '',

    TOTAL_LEAVE_DAYS: record.totalLeaveDays == null ? '' : String(record.totalLeaveDays),
    LEAVE_YEAR: record.leaveYear == null ? '' : String(record.leaveYear),
    SANDWICH_LEAVE_APPLICABLE: String(record.sandwichLeaveApplicable ?? 0),
    WITH_PAY: String(record.withPay ?? 1),
    STATUS: statusStr,

    CREATED_USER_ID: record.createdUserId != null ? String(record.createdUserId) : '',
    CREATED_USER_NAME: record.createdUserName || '',
    CREATED_EMP_ID: record.createdEmpId != null ? String(record.createdEmpId) : '',
    CREATED_EMP_NAME: record.createdEmpName || '',
    CREATED_DATETIME: record.createdDatetime || null,
    CREATED_APP: record.createdApp || '',

    UPDATED_USER_ID: record.updatedUserId != null ? String(record.updatedUserId) : '',
    UPDATED_USER_NAME: record.updatedUserName || '',
    UPDATED_EMP_ID: record.updatedEmpId != null ? String(record.updatedEmpId) : '',
    UPDATED_EMP_NAME: record.updatedEmpName || '',
    UPDATED_DATETIME: record.updatedDatetime || null,
    UPDATED_APP: record.updatedApp || '',
  }
}

export function mapLeaveAllocationToApi(values = {}) {
  return {
    bgId: values.BG_ID ? Number(values.BG_ID) : null,
    buId: values.BU_ID ? Number(values.BU_ID) : null,
    empTypeId: values.EMP_TYPE_ID ? Number(values.EMP_TYPE_ID) : null,
    leaveTypeId: values.LEAVE_TYPE_ID ? Number(values.LEAVE_TYPE_ID) : null,
    totalLeaveDays: values.TOTAL_LEAVE_DAYS !== '' && values.TOTAL_LEAVE_DAYS != null
      ? Number(values.TOTAL_LEAVE_DAYS)
      : null,
    leaveYear: values.LEAVE_YEAR !== '' && values.LEAVE_YEAR != null
      ? Number(values.LEAVE_YEAR)
      : null,
    sandwichLeaveApplicable:
      values.SANDWICH_LEAVE_APPLICABLE !== undefined && values.SANDWICH_LEAVE_APPLICABLE !== ''
        ? Number(values.SANDWICH_LEAVE_APPLICABLE)
        : 0,
    withPay:
      values.WITH_PAY !== undefined && values.WITH_PAY !== ''
        ? Number(values.WITH_PAY)
        : 1,
    status: values.STATUS !== undefined && values.STATUS !== '' ? Number(values.STATUS) : 1,
  }
}
