/**
 * @file Feature UI component for Employee Information: EmployeeField.
 * Sections: local display/interaction helpers and the exported controlled component.
 * Keep page navigation and API persistence in the owning page unless this component is the workflow boundary.
 */
import AutoGrowTextarea from "../../../../components/shared/AutoGrowTextarea";
import DateInput from "../../../../components/shared/DateInput";
import SearchableSelect from "../../../../components/shared/SearchableSelect";

function EmployeeField({
  name,
  label,
  value = "",
  displayValue,
  error,
  required = false,
  options,
  searchable = false,
  type = "text",
  placeholder,
  readOnly = false,
  disabled = false,
  maxLength,
  min,
  max,
  step,
  inputMode,
  digitsOnly = false,
  decimalOnly = false,
  textarea = false,
  rows = 1,
  textareaClass = '',
  autoGrow = true,
  onChange,
  onDateReject,
}) {
  const className = [
    "erp-form-control",
    textarea ? "erp-textarea" : "",
    textareaClass,
    readOnly || disabled ? "erp-readonly" : "",
    error ? "erp-form-control-invalid" : "",
  ]
    .filter(Boolean)
    .join(" ");
  const describedBy = error ? `${name}-error` : undefined;
  const handleChange = (event) => {
    if (digitsOnly) {
      const digits = event.target.value.replace(/\D/g, "");
      if (digits !== event.target.value) event.target.value = digits;
      onChange(event);
      return;
    }
    if (decimalOnly) {
      const cleaned = event.target.value.replace(/[^0-9.]/g, "");
      const dotIndex = cleaned.indexOf(".");
      const normalized = dotIndex === -1
        ? cleaned
        : `${cleaned.slice(0, dotIndex + 1)}${cleaned.slice(dotIndex + 1).replace(/\./g, "")}`;
      if (normalized !== event.target.value) event.target.value = normalized;
    }
    onChange(event);
  };

  return (
    <div className={"erp-employee-field"}>
      <label className={"erp-field-label"} htmlFor={name}>
        {label}
        {required && (
          <span className={"erp-required"} aria-hidden={"true"}>
            *
          </span>
        )}
      </label>
      {options && searchable ? (
        <SearchableSelect
          id={name}
          name={name}
          value={value == null ? "" : String(value)}
          options={options}
          placeholder={placeholder || `--Select ${label}--`}
          disabled={disabled}
          readOnly={readOnly}
          error={Boolean(error)}
          allowClear={!required}
          hidePlaceholderOption={true}
          hideOptionCode={true}
          fallbackDisplay={displayValue || ""}
          onChange={(nextValue) =>
            onChange({
              target: {
                name,
                type: "select-one",
                value: nextValue ?? "",
              },
            })
          }
          inputClassName={[
            "erp-form-control !h-[36px] !min-h-[36px] !max-h-[36px] !rounded-[3px] !px-[10px] !py-[5px] !pr-12 !text-[16px]",
            readOnly || disabled ? "erp-readonly" : "",
            error ? "erp-form-control-invalid" : "",
          ]
            .filter(Boolean)
            .join(" ")}
        />
      ) : options ? (
        <select
          id={name}
          name={name}
          className={className}
          value={value}
          required={required}
          disabled={readOnly || disabled}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          onChange={onChange}
        >
          <option value={""}>{placeholder || `--Select ${label}--`}</option>
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      ) : textarea ? (
        <AutoGrowTextarea
          id={name}
          name={name}
          className={className}
          value={value}
          placeholder={placeholder}
          maxLength={maxLength}
          required={required}
          rows={rows}
          readOnly={readOnly}
          disabled={disabled}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          autoGrow={autoGrow}
          onChange={handleChange}
        />
      ) : type === "date" ? (
        <DateInput
          id={name}
          name={name}
          className={className}
          value={value}
          placeholder={placeholder}
          min={min}
          max={max}
          required={required}
          readOnly={readOnly}
          disabled={disabled}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          onChange={handleChange}
          onDateReject={onDateReject}
        />
      ) : (
        <input
          id={name}
          name={name}
          type={type}
          className={className}
          value={displayValue ?? value}
          placeholder={placeholder}
          maxLength={maxLength}
          min={min}
          max={max}
          step={step}
          inputMode={inputMode}
          required={required}
          readOnly={readOnly}
          disabled={disabled}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          onChange={handleChange}
        />
      )}
      {error && (
        <p id={`${name}-error`} className={"erp-field-error"}>
          {error}
        </p>
      )}
    </div>
  );
}

export default EmployeeField;
