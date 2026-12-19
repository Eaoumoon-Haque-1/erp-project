/**
 * @file Create-page controller for Employee Information.
 * Sections: controlled state/refs, change handlers, validation submit/reset, and form-page composition.
 * Handles create/edit API calls while field markup stays in the matching form component.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import useAuth from "../../../../auth/useAuth";
import { getApiErrorMessage, normalizeApiError } from "../../../../api/errors";
import { showError } from "../../../../components/shared/actionAlerts";
import ActionForm from "../../../../components/shared/ActionForm";
import PageHeader from "../../../../components/shared/PageHeader";
import { getTodayIsoDate } from "../../../../utils/dateFormat";
import { getImageSource } from "../../../../utils/imageDataUrl";
import { employeeProfilesApi, employeesApi } from "../api/employeeApi";
import EmployeeInformationForm from "../components/EmployeeInformationForm";
import {
  mapCertificationsToApi,
  mapEducationsToApi,
  mapEmployeeFromApi,
  mapEmployeeToApi,
  mapJobExperiencesToApi,
  mapTrainingsToApi,
  withProfileRows,
} from "../data/employeeApiMapper";
import { loadEmployeeReferences } from "../data/employeeReferences";
import {
  EMPLOYEE_TABLE,
  createCertificationRow,
  createEducationRow,
  createInitialEmployeeValues,
  createJobExperienceRow,
  createTrainingRow,
  validateEmployeeInformation,
} from "../validation/employeeInformationValidation";

const rowFactories = {
  education: createEducationRow,
  training: createTrainingRow,
  certification: createCertificationRow,
  jobExperience: createJobExperienceRow,
};

const emptyReferenceOptions = {
  businessUnitOptions: [],
  departmentOptions: [],
  designationOptions: [],
  employmentTypeOptions: [],
  workScheduleOptions: [],
  probationStatusOptions: [],
  employmentStatusOptions: [],
  reportingOfficerOptions: [],
  educationLevelOptions: [],
  degreeTitleOptions: [],
  genderOptions: [],
  religionOptions: [],
  nationalityOptions: [],
  bloodGroupOptions: [],
  disabilityTypeOptions: [],
  countryOptions: [],
};

const emptyErrors = () => ({
  fields: {},
  education: [],
  training: [],
  certification: [],
  jobExperience: [],
});

function getNextEmployeeCode(employees = []) {
  const codes = employees
    .map((employee) => String(employee.employeeCode ?? '').trim())
    .map((code) => code.match(/^EMP-(\d+)$/i))
    .filter(Boolean)
    .map((match) => ({
      number: Number(match[1]),
      width: match[1].length,
    }))

  if (!codes.length) return 'EMP-0001'

  const latest = codes.reduce((highest, current) => (
    current.number > highest.number ? current : highest
  ))
  return `EMP-${String(latest.number + 1).padStart(latest.width, '0')}`
}

function getProbationCompletionDate(joiningDate, probationMonths) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(joiningDate ?? ""));
  const months = Number(probationMonths);
  if (!match || !Number.isInteger(months) || months <= 0) return "";

  const year = Number(match[1]);
  const monthIndex = Number(match[2]) - 1;
  const day = Number(match[3]);
  const targetMonthStart = new Date(Date.UTC(year, monthIndex + months, 1));
  const targetYear = targetMonthStart.getUTCFullYear();
  const targetMonthIndex = targetMonthStart.getUTCMonth();
  const lastDay = new Date(Date.UTC(targetYear, targetMonthIndex + 1, 0)).getUTCDate();

  return [
    targetYear,
    String(targetMonthIndex + 1).padStart(2, "0"),
    String(Math.min(day, lastDay)).padStart(2, "0"),
  ].join("-");
}

const visibleEmployeeFields = new Set([
  "BUSINESS_UNIT_ID",
  "EMPLOYEE_NAME",
  "EMPLOYEE_ID",
  "PHOTO",
  "DEPARTMENT_ID",
  "DESIGNATION_ID",
  "HIGHEST_EDUCATION_ID",
  "REPORTING_OFFICER_ID",
  "EMPLOYMENT_TYPE_ID",
  "JOINING_DATE",
  "CONFIRMATION_DATE",
  "EMPLOYMENT_STATUS",
  "PROBATIONARY_PERIOD",
  "NOTICE_PERIOD",
  "SEPARATION_DATE",
  "OFFICE_EMAIL",
  "OFFICE_MOBILE_NO",
  "RELIGION_ID",
  "GENDER_ID",
  "BLOOD_GROUP",
]);

const tabFields = {
  office: [
    "SHIFT_ID",
    "OFFICE_IN_TIME",
    "OFFICE_OUT_TIME",
    "OVERTIME_ALLOWANCE",
  ],
  reporting: ["REPORTING_OFFICER_ID"],
  personal: [
    "FATHER_NAME",
    "MOTHER_NAME",
    "DATE_OF_BIRTH",
    "NATIONALITY_ID",
    "HEIGHT_ID",
    "WEIGHT_ID",
    "NID",
    "PASSPORT_NO",
    "DRIVING_LICENSE_NO",
  ],
  disability: [
    "DISABILITY_STATUS",
    "DISABILITY_TYPES",
    "DISABILITY_DETAILS",
    "HAS_NATIONAL_DISABILITY_ID",
    "NATIONAL_DISABILITY_ID",
  ],
  marital: [
    "MARITAL_STATUS",
    "SPOUSE_NAME",
    "DATE_OF_MARRIAGE",
    "NO_OF_CHILD",
    "MALE_CHILD",
    "FEMALE_CHILD",
  ],
  address: [
    "PRESENT_ADDRESS",
    "PERMANENT_ADDRESS",
    "DISTRICT",
    "THANA",
    "PERSONAL_MOBILE_NO",
    "WHATSAPP_NO",
    "EMERGENCY_MOBILE_NO",
    "EMAIL",
  ],
};

function findInvalidTab(errors) {
  const fieldNames = Object.keys(errors.fields || {});
  if (fieldNames.some((name) => visibleEmployeeFields.has(name))) return null;

  const fieldTab = Object.entries(tabFields).find(([, names]) =>
    names.some((name) => fieldNames.includes(name)),
  );
  if (fieldTab) return fieldTab[0];
  if (errors.education.some((row) => Object.keys(row).length))
    return "education";
  if (errors.training.some((row) => Object.keys(row).length)) return "training";
  if (errors.certification.some((row) => Object.keys(row).length))
    return "certification";
  if (errors.jobExperience.some((row) => Object.keys(row).length))
    return "experience";
  return null;
}

function EmployeeInformationCreate() {
  const { employeeId } = useParams();
  const isEdit = Boolean(employeeId);
  const navigate = useNavigate();
  const { session } = useAuth();
  const sessionGroupId = String(session?.bgId ?? session?.businessGroupId ?? "").trim();
  const sessionBusinessUnitId = String(session?.buId ?? session?.businessUnitId ?? "").trim();
  const photoInputRef = useRef(null);
  const [values, setValues] = useState(() => ({
    ...createInitialEmployeeValues(),
    BG_ID: isEdit ? "" : sessionGroupId,
    BUSINESS_UNIT_ID: isEdit ? "" : sessionBusinessUnitId,
  }));
  const [errors, setErrors] = useState(emptyErrors);
  const [activeTab, setActiveTab] = useState("personal");
  const [referenceOptions, setReferenceOptions] = useState(emptyReferenceOptions);
  const [referenceData, setReferenceData] = useState({ businessUnits: [] });
  const [originalValues, setOriginalValues] = useState(null);
  const [createdEmployeeId, setCreatedEmployeeId] = useState("");
  const [autoEmployeeCode, setAutoEmployeeCode] = useState("EMP-0001");
  const [submitting, setSubmitting] = useState(false);
  const previewUrl = useMemo(
    () => values.PHOTO instanceof File ? URL.createObjectURL(values.PHOTO) : getImageSource(values.PHOTO),
    [values.PHOTO],
  );

  useEffect(
    () => () => {
      if (previewUrl?.startsWith("blob:")) URL.revokeObjectURL(previewUrl);
    },
    [previewUrl],
  );

  useEffect(() => {
    let active = true;
    const referenceRequest = loadEmployeeReferences({
      bgId: sessionGroupId,
      buId: sessionBusinessUnitId,
    });
    const recordRequest = isEdit
      ? Promise.all([
          employeesApi.get(employeeId),
          employeeProfilesApi.getEducations(employeeId),
          employeeProfilesApi.getTrainings(employeeId),
          employeeProfilesApi.getCertifications(employeeId),
          employeeProfilesApi.getJobExperiences(employeeId),
        ])
      : Promise.resolve(null);

    Promise.all([referenceRequest, recordRequest])
      .then(([referenceResult, recordResult]) => {
        if (!active) return;
        setReferenceOptions(referenceResult.options);
        setReferenceData(referenceResult.references);
        if (recordResult) {
          const [record, educations, trainings, certifications, jobExperiences] = recordResult;
          if (
            (sessionGroupId && String(record?.bgId ?? "") !== sessionGroupId) ||
            (sessionBusinessUnitId && String(record?.buId ?? "") !== sessionBusinessUnitId)
          ) {
            getApiErrorMessage(
              new Error("You do not have permission to edit an employee outside your Business Group / Business Unit."),
              "You do not have permission to edit this Employee Information.",
            );
            navigate("/hris/hris-forms/employee-information");
            return;
          }
          const mapped = {
            ...withProfileRows(mapEmployeeFromApi(record), {
              educations, trainings, certifications, jobExperiences,
            }),
            BG_ID: sessionGroupId || String(record?.bgId ?? ""),
            BUSINESS_UNIT_ID: sessionBusinessUnitId || String(record?.buId ?? ""),
          };
          setValues(mapped);
          setOriginalValues(mapped);
        } else {
          const nextCode = getNextEmployeeCode(referenceResult.references.employees);
          setAutoEmployeeCode(nextCode);
          setValues((current) => ({
            ...current,
            BG_ID: sessionGroupId,
            BUSINESS_UNIT_ID: sessionBusinessUnitId,
            EMPLOYEE_ID: nextCode,
          }));
        }
      })
      .catch((error) => getApiErrorMessage(error, `Unable to load ${isEdit ? "Employee Information" : "employee dropdown options"}.`));
    return () => { active = false; };
  }, [employeeId, isEdit, navigate, sessionBusinessUnitId, sessionGroupId]);

  const getImmediateDateFieldError = (fieldName, candidateValue, currentValues) => {
    const clean = String(candidateValue ?? "").trim();
    if (!clean) return undefined;
    const todayIso = getTodayIsoDate();
    if (fieldName === "DATE_OF_BIRTH") {
      if (clean > todayIso) return "Date of Birth cannot be in the future.";
      if (currentValues.DATE_OF_MARRIAGE && clean >= currentValues.DATE_OF_MARRIAGE) {
        return "Date of Birth must be before Date of Marriage.";
      }
    }
    if (fieldName === "DATE_OF_MARRIAGE") {
      if (clean > todayIso) return "Date of Marriage cannot be in the future.";
      if (currentValues.DATE_OF_BIRTH && clean <= currentValues.DATE_OF_BIRTH) {
        return "Date of Marriage must be after Date of Birth.";
      }
    }
    return undefined;
  };

  const handleDateReject = (event) => {
    const { name, value, reason } = event?.target || {};
    if (!name) return;
    const message =
      getImmediateDateFieldError(name, value, values) ||
      (reason === "max"
        ? `${name === "DATE_OF_BIRTH" ? "Date of Birth" : "Date of Marriage"} cannot be in the future.`
        : "Date of Marriage must be after Date of Birth.");
    setErrors((current) => ({
      ...current,
      fields: { ...current.fields, [name]: message },
    }));
    void showError(message);
  };

  const handleChange = (event) => {
    const { name, type, value, files } = event.target;
    const nextValue = type === "file" ? (files?.[0] ?? null) : value;
    if (name === "DATE_OF_BIRTH" || name === "DATE_OF_MARRIAGE") {
      const immediateError = getImmediateDateFieldError(name, nextValue, values);
      if (immediateError) {
        setErrors((current) => ({
          ...current,
          fields: { ...current.fields, [name]: immediateError },
        }));
        void showError(immediateError);
        return;
      }
    }
    setValues((current) => ({
      ...current,
      [name]: nextValue,
      ...((name === "JOINING_DATE" || name === "PROBATIONARY_PERIOD")
        ? {
            CONFIRMATION_DATE: getProbationCompletionDate(
              name === "JOINING_DATE" ? nextValue : current.JOINING_DATE,
              name === "PROBATIONARY_PERIOD" ? nextValue : current.PROBATIONARY_PERIOD,
            ),
          }
        : {}),
      ...(name === "MALE_CHILD" || name === "FEMALE_CHILD"
        ? {
            NO_OF_CHILD: String(
              Number(name === "MALE_CHILD" ? value : current.MALE_CHILD) +
                Number(name === "FEMALE_CHILD" ? value : current.FEMALE_CHILD),
            ),
          }
        : {}),
      ...(name === "BUSINESS_UNIT_ID"
        ? {
            DEPARTMENT_ID: "",
            DESIGNATION_ID: "",
            REPORTING_OFFICER_ID: "",
            NATIONALITY_ID: "",
            DISABILITY_TYPES: "",
            training: current.training.map((row) => ({ ...row, COUNTRY_ID: "" })),
          }
        : {}),
      ...(name === "DEPARTMENT_ID" ? { DESIGNATION_ID: "" } : {}),
      ...(name === "MARITAL_STATUS" && value !== "Married"
        ? { SPOUSE_NAME: "", DATE_OF_MARRIAGE: "" }
        : {}),
      ...(name === "DISABILITY_STATUS" && value !== "YES"
        ? {
            DISABILITY_TYPES: "",
            DISABILITY_DETAILS: "",
            HAS_NATIONAL_DISABILITY_ID: "NO",
            NATIONAL_DISABILITY_ID: "",
          }
        : {}),
      ...(name === "HAS_NATIONAL_DISABILITY_ID" && value !== "YES"
        ? { NATIONAL_DISABILITY_ID: "" }
        : {}),
    }));
    setErrors((current) => ({
      ...current,
      fields: {
        ...current.fields,
        [name]: undefined,
        ...((name === "DATE_OF_BIRTH" || name === "DATE_OF_MARRIAGE")
          ? { DATE_OF_BIRTH: undefined, DATE_OF_MARRIAGE: undefined }
          : {}),
        ...((name === "JOINING_DATE" || name === "PROBATIONARY_PERIOD")
          ? { CONFIRMATION_DATE: undefined }
          : {}),
        ...(name === "DISABILITY_STATUS"
          ? {
              DISABILITY_TYPES: undefined,
              DISABILITY_DETAILS: undefined,
              HAS_NATIONAL_DISABILITY_ID: undefined,
              NATIONAL_DISABILITY_ID: undefined,
            }
          : {}),
        ...(name === "HAS_NATIONAL_DISABILITY_ID"
          ? { NATIONAL_DISABILITY_ID: undefined }
          : {}),
      },
    }));
  };

  const getImmediateRowDateFieldError = (section, key, candidateValue, row = {}) => {
    if (section !== "jobExperience") return undefined;
    const clean = String(candidateValue ?? "").trim();
    if (!clean) return undefined;
    const todayIso = getTodayIsoDate();
    if (key === "EMPLOYMENT_PERIOD_START_DT") {
      if (clean > todayIso) return "Employment Start Date cannot be in the future.";
      if (row.EMPLOYMENT_PERIOD_END_DT && clean > row.EMPLOYMENT_PERIOD_END_DT) {
        return "Employment Start Date cannot be after Employment End Date.";
      }
    }
    if (key === "EMPLOYMENT_PERIOD_END_DT") {
      if (clean > todayIso) return "Employment end date cannot be a future date.";
      if (row.EMPLOYMENT_PERIOD_START_DT && clean < row.EMPLOYMENT_PERIOD_START_DT) {
        return "Employment End Date must be on or after the start date.";
      }
    }
    return undefined;
  };

  const setRowFieldError = (section, index, key, message) => {
    setErrors((current) => {
      const existing = current[section] || [];
      const rowCount = Math.max(existing.length, index + 1);
      const nextRows = Array.from({ length: rowCount }, (_, rowIndex) => {
        const base = existing[rowIndex] || {};
        return rowIndex === index ? { ...base, [key]: message } : base;
      });
      return { ...current, [section]: nextRows };
    });
  };

  const handleRowDateReject = (section, index, key, detail) => {
    if (!section || !key) return;
    const currentRow = values[section]?.[index] || {};
    const message =
      getImmediateRowDateFieldError(section, key, detail?.value, currentRow) ||
      (detail?.reason === "max"
        ? (key === "EMPLOYMENT_PERIOD_START_DT"
            ? "Employment Start Date cannot be in the future."
            : "Employment end date cannot be a future date.")
        : "Employment End Date must be on or after the start date.");
    setRowFieldError(section, index, key, message);
    void showError(message);
  };

  const handleRowChange = (section, index, key, value) => {
    if (
      section === "jobExperience" &&
      (key === "EMPLOYMENT_PERIOD_START_DT" || key === "EMPLOYMENT_PERIOD_END_DT")
    ) {
      const immediateError = getImmediateRowDateFieldError(
        section,
        key,
        value,
        values[section]?.[index],
      );
      if (immediateError) {
        setRowFieldError(section, index, key, immediateError);
        void showError(immediateError);
        return;
      }
    }
    setValues((current) => ({
      ...current,
      [section]: current[section].map((row, rowIndex) =>
        rowIndex === index
          ? {
              ...row,
              [key]: value,
              ...(key === "CURRENTLY_WORKING" && value === "1"
                ? { EMPLOYMENT_PERIOD_END_DT: "" }
                : {}),
              // The degree list depends on the level, so a new level clears the degree.
              ...(section === "education" && key === "EDUCATION_LEVEL_ID"
                ? { DEGREE_TITLE_ID: "" }
                : {}),
            }
          : row,
      ),
    }));
    setErrors((current) => ({
      ...current,
      [section]: current[section].map((row, rowIndex) =>
        rowIndex === index
          ? {
              ...row,
              [key]: undefined,
              ...(section === "jobExperience" &&
              (key === "EMPLOYMENT_PERIOD_START_DT" || key === "EMPLOYMENT_PERIOD_END_DT")
                ? {
                    EMPLOYMENT_PERIOD_START_DT: undefined,
                    EMPLOYMENT_PERIOD_END_DT: undefined,
                  }
                : {}),
              ...(section === "education" && key === "EDUCATION_LEVEL_ID"
                ? { DEGREE_TITLE_ID: undefined }
                : {}),
            }
          : row,
      ),
    }));
  };

  const handleAddRow = (section) => {
    setValues((current) => ({
      ...current,
      [section]: [...current[section], rowFactories[section]()],
    }));
  };

  const handleRemoveRow = (section, index) => {
    setValues((current) => ({
      ...current,
      [section]:
        current[section].length === 1
          ? [rowFactories[section]()]
          : current[section].filter((_, rowIndex) => rowIndex !== index),
    }));
    setErrors((current) => ({
      ...current,
      [section]: current[section].filter((_, rowIndex) => rowIndex !== index),
    }));
  };

  const handleReorderRows = (section, sourceIndex, targetIndex) => {
    const moveItem = (items) => {
      const nextItems = [...items];
      const [movedItem] = nextItems.splice(sourceIndex, 1);
      nextItems.splice(targetIndex, 0, movedItem);
      return nextItems;
    };

    setValues((current) => ({
      ...current,
      [section]: moveItem(current[section]),
    }));
    setErrors((current) => ({
      ...current,
      [section]: moveItem(current[section]),
    }));
  };

  const saveProfileSections = (id, nextValues) => Promise.all([
    employeeProfilesApi.saveEducations(id, mapEducationsToApi(nextValues.education, id)),
    employeeProfilesApi.saveTrainings(id, mapTrainingsToApi(nextValues.training, id)),
    employeeProfilesApi.saveCertifications(id, mapCertificationsToApi(nextValues.certification, id)),
    employeeProfilesApi.saveJobExperiences(id, mapJobExperiencesToApi(nextValues.jobExperience, id)),
  ]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    const result = validateEmployeeInformation(values);
    setValues(result.values);
    setErrors(result.errors);
    if (!result.isValid) {
      const invalidTab = findInvalidTab(result.errors);
      if (invalidTab) setActiveTab(invalidTab);
      requestAnimationFrame(() =>
        document.querySelector('[aria-invalid="true"]')?.focus(),
      );
      return false;
    }
    setSubmitting(true);
    let savedId = employeeId || createdEmployeeId;
    try {
      const scopedValues = {
        ...result.values,
        BG_ID: sessionGroupId || result.values.BG_ID,
        BUSINESS_UNIT_ID: sessionBusinessUnitId || result.values.BUSINESS_UNIT_ID,
      };
      const payload = await mapEmployeeToApi(scopedValues, referenceData.businessUnits);
      if (savedId) {
        await employeesApi.update(savedId, payload);
      } else {
        const created = await employeesApi.create(payload);
        savedId = created?.id;
        if (!savedId) throw new Error("Employee was saved, but the API did not return its ID.");
        setCreatedEmployeeId(String(savedId));
      }
      await saveProfileSections(savedId, result.values);
      navigate("/hris/hris-forms/employee-information");
      return true;
    } catch (error) {
      const normalized = normalizeApiError(error, `Unable to ${isEdit || createdEmployeeId ? "update" : "create"} Employee Information.`, {
        buId: "BUSINESS_UNIT_ID", employeeName: "EMPLOYEE_NAME", employeeCode: "EMPLOYEE_ID",
        deptId: "DEPARTMENT_ID", desigId: "DESIGNATION_ID", employmentTypeId: "EMPLOYMENT_TYPE_ID",
        workScheduleId: "WORK_SCHEDULE", probationStatusId: "PROBATION_STATUS",
        probationCompletionDate: "CONFIRMATION_DATE", resignedDate: "SEPARATION_DATE",
        joiningDate: "JOINING_DATE", employeeStatusId: "EMPLOYMENT_STATUS",
        simOwner: "SIM_OWNER", emailOwner: "EMAIL_OWNER",
        reportingOfficerId: "REPORTING_OFFICER_ID", gender: "GENDER_ID", religion: "RELIGION_ID",
        bloodGroup: "BLOOD_GROUP", height: "HEIGHT_ID", weight: "WEIGHT_ID",
        district: "DISTRICT", thana: "THANA", officeMobileNo: "OFFICE_MOBILE_NO",
        personalMobileNo: "PERSONAL_MOBILE_NO", emergencyContact: "EMERGENCY_MOBILE_NO",
        personalEmail: "EMAIL", officeEmail: "OFFICE_EMAIL",
      });
      setErrors((current) => ({ ...current, fields: { ...current.fields, ...normalized.fieldErrors } }));
      getApiErrorMessage(error, normalized.message);
      return false;
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    setValues(isEdit && originalValues ? originalValues : {
      ...createInitialEmployeeValues(),
      BG_ID: sessionGroupId,
      BUSINESS_UNIT_ID: sessionBusinessUnitId,
      EMPLOYEE_ID: autoEmployeeCode,
    });
    setErrors(emptyErrors());
    setActiveTab("personal");
    if (photoInputRef.current) photoInputRef.current.value = "";
  };

  return (
    <div className={"erp-list-page erp-employee-page"}>
      <PageHeader
        title={`Employee Information ${isEdit ? "Edit" : "Create"}`}
        actionLabel={"List"}
        actionTo={"/hris/hris-forms/employee-information"}
      />
      <ActionForm
        entityName={"Employee Information"}
        action={isEdit ? "update" : "create"}
        data-table={EMPLOYEE_TABLE}
        onSubmit={handleSubmit}
        onReset={handleReset}
        noValidate
      >
        <EmployeeInformationForm
          values={values}
          errors={errors}
          activeTab={activeTab}
          previewUrl={previewUrl}
          photoInputRef={photoInputRef}
          onChange={handleChange}
          onTabChange={setActiveTab}
          onRowChange={handleRowChange}
          onAddRow={handleAddRow}
          onRemoveRow={handleRemoveRow}
          onReorderRows={handleReorderRows}
          onDateReject={handleDateReject}
          onRowDateReject={handleRowDateReject}
          referenceOptions={referenceOptions}
          showBusinessUnitField={true}
          businessUnitReadOnly
          businessUnitDisplayName={isEdit
            ? referenceOptions.businessUnitOptions.find(
              (option) => option.value === values.BUSINESS_UNIT_ID,
            )?.label || session?.businessUnitName || ''
            : session?.businessUnitName || referenceOptions.businessUnitOptions.find(
              (option) => option.value === sessionBusinessUnitId,
            )?.label || ''}
        />
        <section className={"erp-employee-card erp-employee-submit-card"}>
          <div className={"erp-form-actions"}>
            <button type={"reset"} className={"secondary-button"}>
              Reset
            </button>
            <button type={"submit"} className={"primary-button"} disabled={submitting}>
              {submitting ? "Saving..." : isEdit ? "Update" : "Save"}
            </button>
          </div>
        </section>
      </ActionForm>
    </div>
  );
}

export default EmployeeInformationCreate;
