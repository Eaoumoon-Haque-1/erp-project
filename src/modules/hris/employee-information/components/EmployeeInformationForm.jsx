/**
 * @file Controlled form presentation for Employee Information.
 * Sections: field helpers, feature field groups, validation display, and exported form component.
 * Receive values/errors/callbacks through props; saving, navigation, and API calls stay in the page.
 */
import { getTodayIsoDate, shiftIsoDate } from "../../../../utils/dateFormat";
import EmployeeField from "./EmployeeField";
import EmployeePhotoField from "./EmployeePhotoField";
import EmployeeSectionCard from "./EmployeeSectionCard";
import RepeatableEmployeeTable from "./RepeatableEmployeeTable";
import {
  bloodGroupOptions as defaultBloodGroupOptions,
  businessUnitOptions as defaultBusinessUnitOptions,
  countryOptions as defaultCountryOptions,
  degreeTitleOptions as defaultDegreeTitleOptions,
  departmentOptions as defaultDepartmentOptions,
  designationOptions as defaultDesignationOptions,
  disabilityTypeOptions as defaultDisabilityTypeOptions,
  thanaOptions,
  districtOptions,
  educationLevelOptions as defaultEducationLevelOptions,
  employmentStatusOptions as defaultEmploymentStatusOptions,
  employmentTypeOptions as defaultEmploymentTypeOptions,
  genderOptions as defaultGenderOptions,
  maritalStatusOptions,
  nationalityOptions as defaultNationalityOptions,
  religionOptions as defaultReligionOptions,
  reportingOfficerOptions as defaultReportingOfficerOptions,
  boardOptions as defaultBoardOptions,
  resultOptions as defaultResultOptions,
  toSelectOptions,
} from "../data/employeeOptions";
import {
  EMPLOYEE_CERTIFICATION_TABLE,
  EMPLOYEE_EDUCATION_TABLE,
  EMPLOYEE_JOB_EXPERIENCE_TABLE,
  EMPLOYEE_TRAINING_TABLE,
} from "../validation/employeeInformationValidation";

const yesNoOptions = [
  { value: "NO", label: "No" },
  { value: "YES", label: "Yes" },
];

const contactOwnerOptions = [
  { value: "Personal", label: "Personal" },
  { value: "Office", label: "Office" },
];

function Grid({ children, className = "" }) {
  return (
    <div
      className={["erp-form-grid", "erp-employee-form-grid", className]
        .filter(Boolean)
        .join(" ")}
    >
      {children}
    </div>
  );
}

function CompoundFieldGroup({ children, columns, ariaLabel, compactLabels = false }) {
  return (
    <div
      className={[
        "erp-employee-compound-field",
        compactLabels ? "erp-employee-compound-field-compact-labels" : "",
      ].filter(Boolean).join(" ")}
      style={{ "--erp-compound-columns": columns }}
      role={"group"}
      aria-label={ariaLabel}
    >
      {children}
    </div>
  );
}

function DerivedOfficerFields({ officer }) {
  const fields = [
    ["Officer's ID", officer?.employeeId || ""],
    ["Officer's Name", officer?.name || ""],
    ["Department", officer?.department || ""],
    ["Designation", officer?.designation || ""],
  ];
  return fields.map(([label, value]) => (
    <div className={"erp-employee-field"} key={label}>
      <span className={"erp-field-label"}>{label}</span>
      <input
        className={"erp-form-control erp-readonly"}
        type={"text"}
        value={value}
        readOnly
        aria-label={label}
      />
    </div>
  ));
}

function EmployeeInformationForm({
  values,
  errors,
  activeTab,
  previewUrl,
  photoInputRef,
  onChange,
  onTabChange,
  onRowChange,
  onAddRow,
  onRemoveRow,
  onReorderRows,
  onDateReject,
  onRowDateReject,
  referenceOptions = {},
  showBusinessUnitField = true,
  businessUnitReadOnly = false,
  businessUnitDisplayName = '',
  readOnly = false,
}) {
  const fieldErrors = errors.fields || {};
  const {
    bloodGroupOptions = defaultBloodGroupOptions,
    businessUnitOptions = defaultBusinessUnitOptions,
    countryOptions = defaultCountryOptions,
    degreeTitleOptions = defaultDegreeTitleOptions,
    departmentOptions = defaultDepartmentOptions,
    designationOptions = defaultDesignationOptions,
    disabilityTypeOptions = defaultDisabilityTypeOptions,
    educationLevelOptions = defaultEducationLevelOptions,
    employmentStatusOptions = defaultEmploymentStatusOptions,
    employmentTypeOptions = defaultEmploymentTypeOptions,
    workScheduleOptions = [],
    probationStatusOptions = [],
    genderOptions = defaultGenderOptions,
    nationalityOptions = defaultNationalityOptions,
    religionOptions = defaultReligionOptions,
    reportingOfficerOptions = defaultReportingOfficerOptions,
    boardOptions = defaultBoardOptions,
    resultOptions = defaultResultOptions,
  } = referenceOptions;
  const selectedUnit = businessUnitOptions.find(
    (item) => item.value === values.BUSINESS_UNIT_ID,
  );
  const selectedGroupId = values.BG_ID || selectedUnit?.bgId;
  const forSelectedGroup = (items) => items.filter(
    (item) => !selectedGroupId || !item.bgId || item.bgId === selectedGroupId,
  );
  const forSelectedScope = (items) => forSelectedGroup(items).filter(
    (item) =>
      !values.BUSINESS_UNIT_ID ||
      (!item.buId && !item.businessUnitId) ||
      (item.buId || item.businessUnitId) === values.BUSINESS_UNIT_ID,
  );
  const groupLookupOptions = (items) => {
    if (!selectedGroupId) return [];
    return items.filter((item) => {
      if (String(item.bgId ?? "") !== String(selectedGroupId)) return false;
      const itemBuId = String(item.buId || item.businessUnitId || "");
      if (values.BUSINESS_UNIT_ID && itemBuId && itemBuId !== String(values.BUSINESS_UNIT_ID)) {
        return false;
      }
      return true;
    });
  };
  const officer = reportingOfficerOptions.find(
    (item) => item.value === values.REPORTING_OFFICER_ID,
  );
  const departments = forSelectedScope(departmentOptions);
  const designations = forSelectedGroup(designationOptions).filter(
    (item) =>
      item.businessUnitId === values.BUSINESS_UNIT_ID &&
      item.departmentId === values.DEPARTMENT_ID,
  );
  const reportingOfficers = reportingOfficerOptions.filter((item) => {
    if (values.ID && String(item.value) === String(values.ID)) return false;
    if (selectedGroupId && String(item.bgId ?? "") !== String(selectedGroupId)) return false;
    const itemBuId = String(item.buId || item.businessUnitId || "");
    if (values.BUSINESS_UNIT_ID && itemBuId !== String(values.BUSINESS_UNIT_ID)) return false;
    return true;
  });
  const reportingOfficerSelectOptions = reportingOfficers.map((item) => ({
    value: item.value,
    code: item.code || item.employeeId || "",
    label:
      item.label ||
      (item.employeeId && item.name
        ? `${item.employeeId}: ${item.name}`
        : item.name || item.employeeId || item.value),
  }));
  const scopedEmploymentTypes = forSelectedScope(employmentTypeOptions);
  const scopedWorkSchedules = forSelectedScope(workScheduleOptions);
  const scopedProbationStatuses = forSelectedScope(probationStatusOptions);
  const scopedEmploymentStatuses = forSelectedScope(employmentStatusOptions);
  const selectedEmploymentStatus = scopedEmploymentStatuses.find(
    (item) => item.value === values.EMPLOYMENT_STATUS,
  );
  const todayIso = getTodayIsoDate();
  const field = (name, label, props = {}) => (
    <EmployeeField
      key={name}
      name={name}
      label={label}
      value={values[name]}
      error={fieldErrors[name]}
      onChange={onChange}
      onDateReject={onDateReject}
      {...props}
      readOnly={readOnly || props.readOnly}
      disabled={readOnly || props.disabled}
    />
  );

  const educationColumns = [
    {
      key: "EDUCATION_LEVEL_ID",
      label: "Education Level",
      options: toSelectOptions(educationLevelOptions),
      className: "erp-table-cell-wide",
    },
    {
      key: "DEGREE_TITLE_ID",
      label: "Degree Title",
      options: toSelectOptions(degreeTitleOptions),
      // Only the degrees of the row's Education Level are offered (the backend
      // rejects a degree that belongs to another level).
      getOptions: (row) => toSelectOptions(degreeTitleOptions).filter(
        (option) => option.levelOfEducationId === row.EDUCATION_LEVEL_ID,
      ),
      disabled: (row) => !row.EDUCATION_LEVEL_ID,
      emptyLabel: (row, options) => {
        if (!row.EDUCATION_LEVEL_ID) return "Select level first";
        return options.length === 0 ? "No degree found" : "Select...";
      },
      className: "erp-table-cell-wide",
    },
    { key: "MAJOR_GROUP", label: "Major/Group", maxLength: 150 },
    {
      key: "INSTITUTE_NAME",
      label: "Institute Name",
      // required: true,
      maxLength: 200,
      className: "erp-table-cell-xwide",
    },
    {
      key: "Board",
      label: "Board",
      // required: true,
      maxLength: 200,
      className: "erp-table-cell-xwide",
      options: toSelectOptions(boardOptions),
    },
    {
      key: "RESULT",
      label: "Result",
      // required: true,
      options: toSelectOptions(resultOptions),
    },
    {
      key: "CGPA_MARKS",
      label: "CGPA/Marks",
      type: "number",
      min: "0",
      step: "any",
    },
    {
      key: "SCALE_MARKS",
      label: "Scale/Marks",
      type: "number",
      min: "0.01",
      step: "any",
    },
    {
      key: "YEAR_OF_PASSING",
      label: "Year of Passing",
      // required: true,
      type: "text",
      maxLength: 4,
      digitsOnly: true,
    },
    {
      key: "DURATION",
      label: "Duration (Years)",
      type: "number",
      min: "0.01",
      step: "any",
    },
  ];
  // Label er por required: true,
  const trainingColumns = [
    {
      key: "TRAINING_TITLE",
      label: "Training Title",
      maxLength: 200,
      className: "erp-table-cell-xwide",
    },
    {
      key: "COUNTRY_ID",
      label: "Country",
      options: toSelectOptions(groupLookupOptions(countryOptions)),
      disabled: !values.BUSINESS_UNIT_ID,
      className: "erp-table-cell-wide",
    },
    {
      key: "TOPICS_COVERED",
      label: "Topics Covered",
      maxLength: 500,
      className: "erp-table-cell-xwide",
    },
    {
      key: "TRAINING_YEAR",
      label: "Training Year",
      type: "number",
      min: "1900",
      step: "1",
      maxLength: 4,
      digitsOnly: true,
    },
    {
      key: "INSTITUTE_NAME",
      label: "Institute Name",
      maxLength: 200,
      className: "erp-table-cell-xwide",
    },
    {
      key: "DURATION",
      label: "Duration",
      type: "text",
      maxLength: 150,
    },
    { key: "LOCATION", label: "Location", maxLength: 150 },
  ];
  // Label er por required: true,
  const certificationColumns = [
    {
      key: "CERTIFICATION",
      label: "Certification",
      maxLength: 200,
      className: "erp-table-cell-xwide",
    },
    {
      key: "INSTITUTE_NAME",
      label: "Institute Name",
      maxLength: 200,
      className: "erp-table-cell-xwide",
    },
    {
      key: "LOCATION",
      label: "Location",
      maxLength: 150,
      className: "erp-table-cell-wide",
    },
    {
      key: "DURATION",
      label: "Duration",
      type: "date-range",
      className: "erp-duration-column",
    },
  ];

  // Label er por required: true,
  const jobColumns = [
    {
      key: "COMPANY_NAME",
      label: "Company Name",
      maxLength: 200,
      className: "erp-table-cell-xwide",
    },
    {
      key: "COMPANY_BUSINESS",
      label: "Company Business",
      maxLength: 200,
      className: "erp-table-cell-xwide",
    },
    { key: "DESIGNATION", label: "Designation", maxLength: 150 },
    { key: "DEPARTMENT", label: "Department", maxLength: 200 },
    {
      key: "EMPLOYMENT_PERIOD_START_DT",
      label: "Start Date",
      type: "date",
      max: () => getTodayIsoDate(),
    },
    {
      key: "EMPLOYMENT_PERIOD_END_DT",
      label: "End Date",
      type: "date",
      min: (row) => row.EMPLOYMENT_PERIOD_START_DT || undefined,
      max: () => getTodayIsoDate(),
      disabled: (row) => row.CURRENTLY_WORKING === "1",
    },
    {
      key: "CURRENTLY_WORKING",
      label: "Currently Working",
      type: "checkbox",
      checkboxLabel: "Yes",
    },
    {
      key: "RESPONSIBILITIES",
      label: "Responsibilities",
      textarea: true,
      maxLength: 500,
      className: "erp-table-cell-xwide",
    },
  ];

  return (
    <>
      <EmployeeSectionCard
        className={"erp-employee-primary-section"}
      >
        <div className={"erp-employee-information-layout"}>
          <Grid className={"erp-employee-information-fields"}>
            <CompoundFieldGroup columns={"minmax(0, 0.95fr) minmax(0, 1.45fr)"} ariaLabel={"Employee code and name"} compactLabels>
              {field("EMPLOYEE_ID", "ID", {
                required: true,
                readOnly: true,
              })}
              {field("EMPLOYEE_NAME", "Employee Name", {
                required: true,
                maxLength: 150,
                placeholder: "Enter employee name",
              })}
            </CompoundFieldGroup>
            {showBusinessUnitField && field("BUSINESS_UNIT_ID", "Business Unit", {
              required: true,
              options: businessUnitReadOnly ? undefined : businessUnitOptions,
              displayValue: businessUnitReadOnly
                ? businessUnitDisplayName || selectedUnit?.label || values.BUSINESS_UNIT_ID
                : undefined,
              readOnly: businessUnitReadOnly,
            })}
            {/* {field('GENDER_ID', 'Gender', { required: true, options: toSelectOptions(genderOptions) })} */}
            {field("DEPARTMENT_ID", "Department", {
              required: true,
              options: departments,
              disabled: !values.BUSINESS_UNIT_ID,
            })}
            {field("DESIGNATION_ID", "Designation", {
              required: true,
              options: designations,
              disabled: !values.BUSINESS_UNIT_ID || !values.DEPARTMENT_ID,
            })}
            {field("HIGHEST_EDUCATION_ID", "Highest Education", {
              options: toSelectOptions(educationLevelOptions),
            })}
            {field("REPORTING_OFFICER_ID", "Reporting Officer", {
              options: reportingOfficerSelectOptions,
              searchable: true,
              placeholder: "--Select Reporting Officer--",
              displayValue:
                officer?.label ||
                (officer?.employeeId && officer?.name
                  ? `${officer.employeeId}: ${officer.name}`
                  : officer?.name || ""),
            })}
            <CompoundFieldGroup columns={"minmax(0, 1fr) minmax(0, 1fr)"} ariaLabel={"Joining and notice details"} compactLabels>
              {field("JOINING_DATE", "Joining Date", {
                type: "date",
              })}
              {field("NOTICE_PERIOD", "Notice Period (Months)", {
                type: "number",
                min: "0",
                step: "1",
                placeholder: "Enter months",
              })}
            </CompoundFieldGroup>
            <CompoundFieldGroup columns={"minmax(0, 1fr) minmax(0, 1fr)"} ariaLabel={"Employment details"} compactLabels>
              {field("EMPLOYMENT_TYPE_ID", "Employment Type", {
                options: scopedEmploymentTypes,
                placeholder: "Select...",
              })}
              {field("WORK_SCHEDULE", "Work Schedule", {
                options: scopedWorkSchedules,
                placeholder: "Select...",
              })}
            </CompoundFieldGroup>
            <CompoundFieldGroup columns={"minmax(0, 1.15fr) minmax(0, 0.7fr) minmax(0, 1.15fr)"} ariaLabel={"Probation details"} compactLabels>
              {field("PROBATION_STATUS", "Probation Status", {
                options: scopedProbationStatuses,
                placeholder: "Select...",
              })}
              {field("PROBATIONARY_PERIOD", "Months", {
                type: "number",
                min: "1",
                step: "1",
                placeholder: "Months",
              })}
              {field("CONFIRMATION_DATE", "Completion Date", {
                type: "date",
                readOnly: true,
                placeholder: "dd/mm/yyyy",
              })}
            </CompoundFieldGroup>
            <CompoundFieldGroup columns={"minmax(0, 1fr) minmax(0, 1fr)"} ariaLabel={"Employee status details"} compactLabels>
              {field("EMPLOYMENT_STATUS", "Employee Status", {
                options: scopedEmploymentStatuses,
                placeholder: "Select...",
              })}
              {field("SEPARATION_DATE", "Resigned Date", {
                type: "date",
                required: Boolean(selectedEmploymentStatus?.isDateFieldRequired),
                placeholder: "dd/mm/yyyy",
              })}
            </CompoundFieldGroup>
            <CompoundFieldGroup columns={"minmax(0, 1.15fr) minmax(0, 0.85fr)"} ariaLabel={"Contact mobile details"} compactLabels>
              {field("OFFICE_MOBILE_NO", "Contact Mobile No", {
                type: "tel",
                inputMode: "numeric",
                digitsOnly: true,
                maxLength: 11,
                placeholder: "01XXXXXXXXX",
              })}
              {field("SIM_OWNER", "SIM Owner", {
                options: contactOwnerOptions,
                placeholder: "Select...",
              })}
            </CompoundFieldGroup>
            <CompoundFieldGroup columns={"minmax(0, 1.15fr) minmax(0, 0.85fr)"} ariaLabel={"Contact email details"} compactLabels>
              {field("OFFICE_EMAIL", "Contact Email", {
                type: "email",
                maxLength: 150,
                placeholder: "Enter contact email",
              })}
              {field("EMAIL_OWNER", "Email Owner", {
                options: contactOwnerOptions,
                placeholder: "Select...",
              })}
            </CompoundFieldGroup>
            <CompoundFieldGroup columns={"minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1fr)"} ariaLabel={"Religion, gender, and blood group"} compactLabels>
              {field("RELIGION_ID", "Religion", {
                options: toSelectOptions(religionOptions),
                placeholder: "Select...",
              })}
              {field("GENDER_ID", "Gender", {
                options: toSelectOptions(genderOptions),
                placeholder: "Select...",
              })}
              {field("BLOOD_GROUP", "Blood Group", {
                options: toSelectOptions(bloodGroupOptions),
                placeholder: "Select...",
              })}
            </CompoundFieldGroup>
          </Grid>
          <EmployeePhotoField
            previewUrl={previewUrl}
            error={fieldErrors.PHOTO}
            inputRef={photoInputRef}
            onChange={onChange}
            readOnly={readOnly}
          />
        </div>
      </EmployeeSectionCard>

      <section className={"erp-employee-card erp-employee-tabs"}>
        <div
          className={"erp-employee-tab-list"}
          role={"tablist"}
          aria-label={"Employee information sections"}
        >
          {[
            // ["office", "Office Time"],
            ["personal", "Personal Information"],
            ["address", "Address & Contact"],
            ["marital", "Marital Status"],
            ["reporting", "Reporting Officer"],
            ["disability", "Disability"],
            ["education", "Education"],
            ["experience", "Job Experience"],
            ["training", "Training"],
            ["certification", "Professional Certification"],
          ].map(([key, label]) => (
            <button
              key={key}
              type={"button"}
              role={"tab"}
              className={[
                "erp-employee-tab",
                activeTab === key ? "erp-employee-tab-active" : "",
              ]
                .filter(Boolean)
                .join(" ")}
              aria-selected={activeTab === key}
              aria-controls={`employee-tab-${key}`}
              onClick={() => onTabChange(key)}
            >
              {label}
            </button>
          ))}
        </div>
        <div
          className={"erp-employee-tab-panel"}
          id={`employee-tab-${activeTab}`}
          role={"tabpanel"}
        >
          {/* {activeTab === "office" && (
            <EmployeeSectionCard title={"Office Time"}>
              <Grid>
                {field("SHIFT_ID", "Shift", {
                  required: true,
                  options: shiftOptions,
                })}
                {field("OFFICE_IN_TIME", "Office In Time", {
                  required: true,
                  type: "time",
                })}
                {field("OFFICE_OUT_TIME", "Office Out Time", {
                  required: true,
                  type: "time",
                })}
                {field("OVERTIME_ALLOWANCE", "Overtime Allowance", {
                  required: true,
                  options: yesNoOptions,
                })}
              </Grid>
            </EmployeeSectionCard>
          )} */}

          {activeTab === "reporting" && (
            <EmployeeSectionCard title={"Reporting Officer"}>
              <Grid>
                {field("REPORTING_OFFICER_ID", "Reporting Officer", {
                  options: reportingOfficerSelectOptions,
                  searchable: true,
                  placeholder: "--Select Reporting Officer--",
                  displayValue:
                    officer?.label ||
                    (officer?.employeeId && officer?.name
                      ? `${officer.employeeId}: ${officer.name}`
                      : officer?.name || ""),
                })}
                <DerivedOfficerFields officer={officer} />
              </Grid>
            </EmployeeSectionCard>
          )}

          {activeTab === "personal" && (
            <EmployeeSectionCard title={"Personal Information"}>
              <Grid>
                {field("FATHER_NAME", "Father's Name", {
                  // required: true,
                  maxLength: 150,
                })}
                {field("MOTHER_NAME", "Mother's Name", {
                  // required: true,
                  maxLength: 150,
                })}
                {field("DATE_OF_BIRTH", "Date of Birth", {
                  // required: true,
                  type: "date",
                  max: todayIso,
                })}
                {/* {field('BIRTH_PLACE', 'Birth Place', { required: true, maxLength: 150 })} */}
                {field("NATIONALITY_ID", "Nationality", {
                  // required: true,
                  options: toSelectOptions(groupLookupOptions(nationalityOptions)),
                  disabled: !values.BUSINESS_UNIT_ID,
                })}
                {field("HEIGHT_ID", "Height (Feet)", {
                  inputMode: "decimal",
                  decimalOnly: true,
                  placeholder: "Enter height",
                })}
                {field("WEIGHT_ID", "Weight (Kg)", {
                  inputMode: "decimal",
                  decimalOnly: true,
                  placeholder: "Enter weight",
                })}
                {field("NID", "NID", {
                  inputMode: "numeric",
                  digitsOnly: true,
                  maxLength: 20,
                  placeholder: "Enter NID",
                })}
                {field("PASSPORT_NO", "Passport No", { maxLength: 20 })}
                {field("DRIVING_LICENSE_NO", "Driving License No", {
                  maxLength: 30,
                })}
              </Grid>
            </EmployeeSectionCard>
          )}

          {activeTab === "disability" && (
            <EmployeeSectionCard title={"Disability"}>
              <Grid>
                {field("DISABILITY_STATUS", "Disability Status", {
                  options: yesNoOptions,
                })}
                {field("DISABILITY_TYPES", "Disability Type", {
                  options: toSelectOptions(groupLookupOptions(disabilityTypeOptions)),
                  disabled: !values.BUSINESS_UNIT_ID || values.DISABILITY_STATUS !== "YES",
                })}
                {field("DISABILITY_DETAILS", "Disability Details", {
                  textarea: true,
                  maxLength: 500,
                  rows: 3,
                  placeholder: "Enter disability details",
                  disabled: values.DISABILITY_STATUS !== "YES",
                })}
                {field(
                  "HAS_NATIONAL_DISABILITY_ID",
                  "National Disability ID No",
                  {
                    options: yesNoOptions,
                    disabled: values.DISABILITY_STATUS !== "YES",
                  },
                )}
                {field("NATIONAL_DISABILITY_ID", "National Disability ID", {
                  maxLength: 50,
                  placeholder: "Enter National Disability ID",
                  disabled:
                    values.DISABILITY_STATUS !== "YES" ||
                    values.HAS_NATIONAL_DISABILITY_ID !== "YES",
                })}
              </Grid>
            </EmployeeSectionCard>
          )}

          {activeTab === "marital" && (
            <EmployeeSectionCard title={"Marital Status"}>
              <Grid>
                {field("MARITAL_STATUS", "Marital Status", {
                  // required: true,
                  options: toSelectOptions(maritalStatusOptions),
                })}
                {field("SPOUSE_NAME", "Spouse Name", {
                  // required: values.MARITAL_STATUS === "Married",
                  maxLength: 150,
                  disabled: values.MARITAL_STATUS !== "Married",
                })}
                {field("DATE_OF_MARRIAGE", "Date of Marriage", {
                  // required: values.MARITAL_STATUS === "Married",
                  type: "date",
                  min: shiftIsoDate(values.DATE_OF_BIRTH, 1) || undefined,
                  max: todayIso,
                  disabled: values.MARITAL_STATUS !== "Married",
                })}
                {field("NO_OF_CHILD", "No. of Child", {
                  type: "number",
                  min: "0",
                  step: "1",
                  readOnly: true,
                })}
                {field("MALE_CHILD", "Male Child", {
                  type: "number",
                  min: "0",
                  step: "1",
                  disabled: values.MARITAL_STATUS === "Single",
                })}
                {field("FEMALE_CHILD", "Female Child", {
                  type: "number",
                  min: "0",
                  step: "1",
                  disabled: values.MARITAL_STATUS === "Single",
                })}
              </Grid>
            </EmployeeSectionCard>
          )}

          {activeTab === "address" && (
            <EmployeeSectionCard title={"Address"}>
              <Grid>
                {field("PRESENT_ADDRESS", "Present Address", {
                  // required: true,
                  maxLength: 500,
                  textarea: true,
                })}
                {field("PERMANENT_ADDRESS", "Permanent Address", {
                  // required: true,
                  maxLength: 500,
                  textarea: true,
                })}
                {field("DISTRICT", "District", {
                  // required: true,
                  options: toSelectOptions(districtOptions),
                })}
                {field("THANA", "Thana", {
                  // required: true,
                  options: toSelectOptions(thanaOptions),
                })}
                {/* </Grid>
      </EmployeeSectionCard>

      <EmployeeSectionCard title={'Contact Number'}>
        <Grid> */}
                {field("PERSONAL_MOBILE_NO", "Personal Mobile No", {
                  // required: true,
                  type: "tel",
                  inputMode: "numeric",
                  digitsOnly: true,
                  maxLength: 11,
                  placeholder: "01XXXXXXXXX",
                })}
                {field("EMERGENCY_MOBILE_NO", "Emergency Contact", {
                  // required: true,
                  type: "tel",
                  inputMode: "numeric",
                  digitsOnly: true,
                  maxLength: 11,
                  placeholder: "01XXXXXXXXX",
                })}
                {field("WHATSAPP_NO", "WhatsApp No", {
                  type: "tel",
                  inputMode: "numeric",
                  digitsOnly: true,
                  maxLength: 11,
                  placeholder: "01XXXXXXXXX",
                })}
                {field("EMAIL", "Personal Email", {
                  // required: true,
                  type: "email",
                  maxLength: 150,
                })}
              </Grid>
            </EmployeeSectionCard>
          )}

          {activeTab === "education" && (
            <RepeatableEmployeeTable
              embedded
              title={"Education"}
              tableName={EMPLOYEE_EDUCATION_TABLE}
              rows={values.education}
              errors={errors.education}
              columns={educationColumns}
              wrapClassName={"erp-education-table-wrap"}
              onChange={(index, key, value) =>
                onRowChange("education", index, key, value)
              }
              onAdd={() => onAddRow("education")}
              onRemove={(index) => onRemoveRow("education", index)}
              onReorder={(sourceIndex, targetIndex) =>
                onReorderRows("education", sourceIndex, targetIndex)
              }
              readOnly={readOnly}
            />
          )}
          {activeTab === "training" && (
            <RepeatableEmployeeTable
              embedded
              title={"Training"}
              tableName={EMPLOYEE_TRAINING_TABLE}
              rows={values.training}
              errors={errors.training}
              columns={trainingColumns}
              onChange={(index, key, value) =>
                onRowChange("training", index, key, value)
              }
              onAdd={() => onAddRow("training")}
              onRemove={(index) => onRemoveRow("training", index)}
              onReorder={(sourceIndex, targetIndex) =>
                onReorderRows("training", sourceIndex, targetIndex)
              }
              readOnly={readOnly}
            />
          )}
          {activeTab === "certification" && (
            <RepeatableEmployeeTable
              embedded
              title={"Professional Certification"}
              tableName={EMPLOYEE_CERTIFICATION_TABLE}
              rows={values.certification}
              errors={errors.certification}
              columns={certificationColumns}
              onChange={(index, key, value) =>
                onRowChange("certification", index, key, value)
              }
              onAdd={() => onAddRow("certification")}
              onRemove={(index) => onRemoveRow("certification", index)}
              onReorder={(sourceIndex, targetIndex) =>
                onReorderRows("certification", sourceIndex, targetIndex)
              }
              readOnly={readOnly}
            />
          )}
          {activeTab === "experience" && (
            <RepeatableEmployeeTable
              embedded
              title={"Job Experience"}
              tableName={EMPLOYEE_JOB_EXPERIENCE_TABLE}
              rows={values.jobExperience}
              errors={errors.jobExperience}
              columns={jobColumns}
              onChange={(index, key, value) =>
                onRowChange("jobExperience", index, key, value)
              }
              onDateReject={(index, key, detail) =>
                onRowDateReject?.("jobExperience", index, key, detail)
              }
              onAdd={() => onAddRow("jobExperience")}
              onRemove={(index) => onRemoveRow("jobExperience", index)}
              onReorder={(sourceIndex, targetIndex) =>
                onReorderRows("jobExperience", sourceIndex, targetIndex)
              }
              readOnly={readOnly}
            />
          )}
        </div>
      </section>
    </>
  );
}

export default EmployeeInformationForm;
