/**
 * @file Shared reusable UI/workflow component: DateInput.
 * Sections: reusable helpers, component behavior, accessibility, and rendered UI.
 * Changing this file can affect many features; keep props backward-compatible when possible.
 */
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import {
  formatIsoDate,
  parseDisplayDateInput,
  parseIsoDate,
} from "../../utils/dateFormat";

function DateInput({
  id,
  name,
  value,
  className,
  min,
  max,
  required = false,
  readOnly = false,
  disabled = false,
  placeholder = "DD/MM/YYYY",
  popperPlacement = "bottom-start",
  popperClassName,
  onChange,
  onDateReject,
  ...accessibilityProps
}) {
  const handleChangeRaw = (event) => {
    if (readOnly || disabled) return;
    const typedIso = parseDisplayDateInput(event?.target?.value);
    if (!typedIso) return;
    if (max && typedIso > max) {
      event.preventDefault();
      onDateReject?.({ target: { name, value: typedIso, reason: "max" } });
      return;
    }
    if (min && typedIso < min) {
      event.preventDefault();
      onDateReject?.({ target: { name, value: typedIso, reason: "min" } });
    }
  };

  return (
    <DatePicker
      id={id}
      name={name}
      selected={parseIsoDate(value)}
      minDate={parseIsoDate(min)}
      maxDate={parseIsoDate(max) ?? undefined}
      dateFormat={"dd/MM/yyyy"}
      strictParsing
      showMonthDropdown
      showYearDropdown
      dropdownMode={"select"}
      placeholderText={placeholder}
      className={className}
      wrapperClassName={"erp-date-picker-wrapper"}
      popperPlacement={popperPlacement}
      popperClassName={["!z-[9999]", popperClassName].filter(Boolean).join(" ")}
      required={required}
      readOnly={readOnly}
      disabled={disabled}
      {...(readOnly ? { open: false } : {})}
      autoComplete={"off"}
      {...accessibilityProps}
      onChangeRaw={handleChangeRaw}
      onChange={(date) =>
        onChange?.({
          target: {
            name,
            value: formatIsoDate(date),
            type: "text",
          },
        })
      }
    />
  );
}

export default DateInput;
