/**
 * @file Shared reusable UI/workflow component: UserAssignmentTabs.
 * Sections: reusable helpers, component behavior, accessibility, and rendered UI.
 * In Assign Employee tab, displays only the User-wise employee assignment history list
 * (active row first, dates in dd-mm-yyyy format).
 */
import { useMemo, useState } from "react";

function formatDateDdMmYyyy(value) {
  const raw = String(value ?? "").trim();
  if (!raw) return "—";
  const match = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (match) {
    return `${match[3]}-${match[2]}-${match[1]}`;
  }
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) return raw;
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const year = date.getFullYear();
  return `${day}-${month}-${year}`;
}

function sortEmployeeHistoryRows(rows = []) {
  return [...rows].sort((a, b) => {
    const aActive = String(a?.STATUS) === "1" ? 1 : 0;
    const bActive = String(b?.STATUS) === "1" ? 1 : 0;
    if (aActive !== bActive) return bActive - aActive;
    const aId = Number(a?.RAW_ID ?? a?.id ?? 0) || 0;
    const bId = Number(b?.RAW_ID ?? b?.id ?? 0) || 0;
    return bId - aId;
  });
}

function localDateString() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function FieldError({ message }) {
  if (!message) return null;
  return <p className={"erp-field-error"}>{message}</p>;
}

function fieldClass(error) {
  return [
    "erp-form-control",
    error ? "erp-form-control-invalid" : "",
  ]
    .filter(Boolean)
    .join(" ");
}

function RemoveButton({ label, onClick }) {
  return (
    <button
      type={"button"}
      className={
        "inline-flex size-8 items-center justify-center rounded bg-[#fa5c70] font-bold text-white shadow-sm transition-colors hover:bg-[#e04b5f]"
      }
      aria-label={label}
      title={"Remove"}
      onClick={onClick}
    >
      <span aria-hidden={"true"}>×</span>
    </button>
  );
}

function UserAssignmentTabs({
  businessUnitOptions = [],
  employeeRows = [],
  businessUnitRows = [],
  showEmployeeHistory = true,
  showBusinessUnitHistory = false,
  readOnly = false,
  activeTab,
  generalError,
  onTabChange,
  onAddBusinessUnit,
  onRemoveBusinessUnit,
  protectedBusinessUnitId = "",
}) {
  const [selectedBusinessUnitId, setSelectedBusinessUnitId] = useState("");
  const [businessUnitStatus, setBusinessUnitStatus] = useState("1");
  const [businessUnitError, setBusinessUnitError] = useState("");

  const orderedEmployeeRows = useMemo(
    () => sortEmployeeHistoryRows(employeeRows),
    [employeeRows],
  );

  const handleAddBusinessUnit = () => {
    if (!selectedBusinessUnitId) {
      setBusinessUnitError("Please select a Business Unit to add.");
      return;
    }
    const businessUnit = businessUnitOptions.find(
      (option) => option.value === selectedBusinessUnitId,
    );
    if (!businessUnit) return;
    if (
      businessUnitRows.some((row) => row.BU_ID === selectedBusinessUnitId)
    ) {
      setBusinessUnitError("This Business Unit is already assigned.");
      return;
    }

    const activeFrom = localDateString();
    onAddBusinessUnit({
      id: `business-unit-map-${Date.now()}`,
      BU_ID: businessUnit.value,
      NAME: businessUnit.label,
      STATUS: businessUnitStatus,
      ...(showBusinessUnitHistory ? {
        ACTIVE_FROM: activeFrom,
        ACTIVE_TO: businessUnitStatus === "1" ? "" : activeFrom,
      } : {}),
    });
    setSelectedBusinessUnitId("");
    setBusinessUnitStatus("1");
    setBusinessUnitError("");
  };

  return (
    <section className={"erp-employee-card erp-employee-tabs mt-6"}>
      <div
        className={"erp-employee-tab-list"}
        role={"tablist"}
        aria-label={"Assign Employee and Business Unit tabs"}
      >
        {[
          { key: "employee", label: "Assigned Employee" },
          { key: "bu", label: "Assign Business Unit" },
        ].map((tab) => (
          <button
            key={tab.key}
            type={"button"}
            role={"tab"}
            className={[
              "erp-employee-tab",
              activeTab === tab.key ? "erp-employee-tab-active" : "",
            ]
              .filter(Boolean)
              .join(" ")}
            aria-selected={activeTab === tab.key}
            aria-controls={`user-assignment-panel-${tab.key}`}
            onClick={() => onTabChange(tab.key)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div
        className={"erp-employee-tab-panel"}
        id={`user-assignment-panel-${activeTab}`}
        role={"tabpanel"}
      >
        {activeTab === "employee" ? (
          <div className={"space-y-4"}>
            <div className={"erp-employee-attendance-table-wrap"}>
              <table className={"erp-table erp-employee-attendance-table"}>
                <thead>
                  <tr>
                    <th className={"w-[60px]"}>#</th>
                    <th className={showEmployeeHistory ? "w-[43%]" : undefined}>
                      Employee (ID : Name)
                    </th>
                    {showEmployeeHistory && <th className={"w-[19%]"}>Valid From Date</th>}
                    {showEmployeeHistory && <th className={"w-[19%]"}>Valid To Date</th>}
                    <th className={showEmployeeHistory ? "w-[19%]" : "w-[150px]"}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {orderedEmployeeRows.length === 0 ? (
                    <tr>
                      <td className={"erp-empty-cell"} colSpan={showEmployeeHistory ? 5 : 3}>
                        No employee assigned
                      </td>
                    </tr>
                  ) : (
                    orderedEmployeeRows.map((row, index) => (
                      <tr key={row.id ?? `${row.EMPL_ID}-${index}`}>
                        <td>{index + 1}</td>
                        <td>
                          {row.DISPLAY_NAME ||
                            (row.CODE && row.NAME ? `${row.CODE} : ${row.NAME}` : row.NAME) ||
                            "—"}
                        </td>
                        {showEmployeeHistory && (
                          <td>
                            {formatDateDdMmYyyy(row.VALID_FROM_DATE ?? row.ACTIVE_FROM)}
                          </td>
                        )}
                        {showEmployeeHistory && (
                          <td>
                            {formatDateDdMmYyyy(row.VALID_TO_DATE ?? row.ACTIVE_TO)}
                          </td>
                        )}
                        <td>
                          <span
                            className={[
                              "inline-flex rounded-[5px] px-[5px] py-[3px] text-xs font-bold leading-none text-white shadow-sm",
                              String(row.STATUS) === "1"
                                ? "bg-action-success"
                                : "bg-action-danger",
                            ].join(" ")}
                          >
                            {String(row.STATUS) === "1" ? "Active" : "Inactive"}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className={"space-y-4"}>
            {!readOnly && (
              <>
                <div className={"flex max-w-xl items-end gap-6"}>
                  <div className={"flex-1"}>
                    <label className={"erp-field-label"} htmlFor={"ASSIGN_BUSINESS_UNIT_ID"}>
                      Business Unit
                    </label>
                    <select
                      id={"ASSIGN_BUSINESS_UNIT_ID"}
                      className={fieldClass(businessUnitError)}
                      value={selectedBusinessUnitId}
                      onChange={(event) => {
                        setSelectedBusinessUnitId(event.target.value);
                        setBusinessUnitError("");
                      }}
                    >
                      {!selectedBusinessUnitId && (
                        <option value={""} hidden disabled>Business Unit</option>
                      )}
                      {businessUnitOptions.map((businessUnit) => (
                        <option
                          key={businessUnit.value}
                          value={businessUnit.value}
                        >
                          {businessUnit.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <span className={"erp-field-label"} aria-hidden={"true"}>
                      &nbsp;
                    </span>
                    <label className={"erp-switch-field cursor-pointer"}>
                      <input
                        className={"erp-switch-control"}
                        type={"checkbox"}
                        role={"switch"}
                        checked={businessUnitStatus === "1"}
                        onChange={(event) =>
                          setBusinessUnitStatus(event.target.checked ? "1" : "0")
                        }
                      />
                      <span>Is Active?</span>
                    </label>
                  </div>
                </div>
                <FieldError message={businessUnitError} />
              </>
            )}

            <div className={"erp-employee-attendance-table-wrap"}>
              <table className={"erp-table erp-employee-attendance-table"}>
                <thead>
                  <tr>
                    <th className={"w-[60px]"}>#</th>
                    <th>Business Unit</th>
                    {showBusinessUnitHistory && <th className={"w-[170px]"}>Valid From Date</th>}
                    {showBusinessUnitHistory && <th className={"w-[170px]"}>Valid To Date</th>}
                    <th className={"w-[150px]"}>Status</th>
                    {!readOnly && <th className={"w-[100px] text-center"}>Action</th>}
                  </tr>
                </thead>
                <tbody>
                  {businessUnitRows.length === 0 ? (
                    <tr>
                      <td
                        className={"erp-empty-cell"}
                        colSpan={
                          (showBusinessUnitHistory ? 5 : 3) + (readOnly ? 0 : 1)
                        }
                      >
                        No business unit assigned
                      </td>
                    </tr>
                  ) : (
                    businessUnitRows.map((row, index) => (
                      <tr key={row.id ?? `${row.BU_ID}-${index}`}>
                        <td>{index + 1}</td>
                        <td>{row.NAME}</td>
                        {showBusinessUnitHistory && (
                          <td>{formatDateDdMmYyyy(row.ACTIVE_FROM)}</td>
                        )}
                        {showBusinessUnitHistory && (
                          <td>{formatDateDdMmYyyy(row.ACTIVE_TO)}</td>
                        )}
                        <td>
                          <span
                            className={[
                              "inline-flex rounded-[5px] px-[5px] py-[3px] text-xs font-bold leading-none text-white shadow-sm",
                              String(row.STATUS) === "1"
                                ? "bg-action-success"
                                : "bg-action-danger",
                            ].join(" ")}
                          >
                            {String(row.STATUS) === "1" ? "Active" : "Inactive"}
                          </span>
                        </td>
                        {!readOnly && (
                          <td className={"text-center"}>
                            {String(row.BU_ID) === String(protectedBusinessUnitId) ? (
                              <span aria-label={"Required Business Unit"}>—</span>
                            ) : (
                              <RemoveButton
                                label={`Remove ${row.NAME}`}
                                onClick={() => onRemoveBusinessUnit(index)}
                              />
                            )}
                          </td>
                        )}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {!readOnly && (
              <button
                type={"button"}
                className={"primary-button erp-add-row-button"}
                onClick={handleAddBusinessUnit}
              >
                + Add More
              </button>
            )}
          </div>
        )}
      </div>
      <FieldError message={generalError} />
    </section>
  );
}

export default UserAssignmentTabs;
