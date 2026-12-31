/**
 * @file Controlled form presentation for User.
 * Sections: field helpers, feature field groups, validation display, and exported form component.
 * Receive values/errors/callbacks through props; saving, navigation, and API calls stay in the page.
 */
import { useState } from 'react'
import DateInput from '../../../../components/shared/DateInput'
import { getPasswordInputProps } from '../../../../components/shared/PasswordInput'
import SearchableSelect from '../../../../components/shared/SearchableSelect'
import { shiftIsoDate } from '../validation/userValidation'

function EyeIcon({ hidden }) {
  return (
    <svg viewBox={'0 0 24 24'} fill={'none'} stroke={'currentColor'} strokeWidth={'2'} strokeLinecap={'round'} strokeLinejoin={'round'} aria-hidden={'true'}>
      {hidden ? (
        <>
          <path d={'M3 3l18 18'} />
          <path d={'M10.6 10.6a2 2 0 0 0 2.8 2.8'} />
          <path d={'M9.9 4.2A10.5 10.5 0 0 1 21 12a14 14 0 0 1-2.1 3.2'} />
          <path d={'M6.6 6.6A14 14 0 0 0 3 12c2.3 4 5.3 6 9 6a9.7 9.7 0 0 0 3-.5'} />
        </>
      ) : (
        <>
          <path d={'M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12'} />
          <circle cx={'12'} cy={'12'} r={'2.5'} />
        </>
      )}
    </svg>
  )
}

function FieldError({ id, message }) {
  if (!message) return null
  return <p id={id} className={'erp-field-error text-rose-600 text-xs font-medium mt-1'}>{message}</p>
}

function fieldClass(error, readOnly = false) {
  return ['erp-form-control', readOnly ? 'erp-readonly' : '', error ? 'erp-form-control-invalid' : ''].filter(Boolean).join(' ')
}

function TextField({ name, label, values, errors, inputRef, onChange, digitsOnly = false, passwordVisible = false, onTogglePassword, ...props }) {
  const handleChange = (event) => {
    if (!digitsOnly) {
      onChange(event)
      return
    }
    const digits = event.target.value.replace(/\D/g, '')
    if (digits !== event.target.value) event.target.value = digits
    onChange(event)
  }
  return (
    <div>
      <label className={'erp-field-label'} htmlFor={name}>
        {label}{props.required && <span className={'erp-required'} aria-hidden={'true'}>*</span>}
      </label>
      {props.type === 'date' ? (
        <DateInput
          id={name}
          name={name}
          className={fieldClass(errors[name], props.readOnly)}
          value={values[name]}
          min={props.min}
          max={props.max}
          required={props.required}
          readOnly={props.readOnly}
          disabled={props.disabled}
          aria-invalid={Boolean(errors[name])}
          aria-describedby={errors[name] ? `${name}-error` : undefined}
          onChange={handleChange}
        />
      ) : props.type === 'password' ? (
        <div className={'auth-password-field'}>
          <input
            ref={inputRef}
            id={name}
            name={name}
            className={fieldClass(errors[name], props.readOnly)}
            value={values[name]}
            aria-invalid={Boolean(errors[name])}
            aria-describedby={errors[name] ? `${name}-error` : undefined}
            onChange={handleChange}
            {...props}
            {...getPasswordInputProps(passwordVisible, props.style)}
          />
          <button
            type={'button'}
            aria-label={passwordVisible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
            onClick={onTogglePassword}
          >
            <EyeIcon hidden={passwordVisible} />
          </button>
        </div>
      ) : (
        <input ref={inputRef} id={name} name={name} className={fieldClass(errors[name], props.readOnly)} value={values[name]} aria-invalid={Boolean(errors[name])} aria-describedby={errors[name] ? `${name}-error` : undefined} onChange={handleChange} {...props} />
      )}
      <FieldError id={`${name}-error`} message={errors[name]} />
    </div>
  )
}

function SelectField({ name, label, values, errors, options, onChange, disabled = false, placeholder = 'Select...', required = true }) {
  const hasValue = values[name] !== '' && values[name] !== null && values[name] !== undefined
  return (
    <div>
      <label className={'erp-field-label'} htmlFor={name}>
        {label}{required && <span className={'erp-required'} aria-hidden={'true'}>*</span>}
      </label>
      <select id={name} name={name} className={fieldClass(errors[name], disabled)} value={values[name]} required={required} disabled={disabled} aria-invalid={Boolean(errors[name])} aria-describedby={errors[name] ? `${name}-error` : undefined} onChange={onChange}>
        {!hasValue && <option value={''} hidden disabled>{placeholder}</option>}
        {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
      <FieldError id={`${name}-error`} message={errors[name]} />
    </div>
  )
}

function UserForm({
  values,
  errors = {},
  groupOptions = [],
  groupsLoading = false,
  unitsLoading = false,
  businessGroupReadOnly = false,
  businessUnitReadOnly = false,
  userNameRef,
  businessUnitOptions = [],
  roleOptions = [],
  rolesLoading = false,
  employeeOptions = [],
  employeesLoading = false,
  employeeDisplayValue = '',
  showEmployeeField = false,
  showPasswordFields = true,
  requirePassword = true,
  readOnly = false,
  onChange = () => {},
  onEmployeeChange,
}) {
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const isAdminTrue = (values.IS_ADMIN || 'true') === 'true'
  const effectiveDataPermission = isAdminTrue ? 'All Data' : (values.DATA_PERMISSION || 'All Data')
  const effectiveStatus = isAdminTrue ? '1' : values.STATUS
  const isAdminLocked = readOnly || isAdminTrue

  return (
    <div className={'erp-form-grid erp-user-form-grid'}>
      <SelectField name={'BG_ID'} label={'Group Name'} values={values} errors={errors} options={groupOptions} disabled={readOnly || businessGroupReadOnly || groupsLoading} placeholder={groupsLoading ? 'Loading Business Groups...' : 'Select Group...'} onChange={onChange} />
      <SelectField name={'BU_ID'} label={'Business Unit'} values={values} errors={errors} options={businessUnitOptions} disabled={readOnly || businessUnitReadOnly || !values.BG_ID || unitsLoading} placeholder={unitsLoading ? 'Loading Business Units...' : 'Select Business Unit...'} onChange={onChange} />
      <TextField name={'FULL_NAME'} label={'Full Name'} values={values} errors={errors} type={'text'} maxLength={100} placeholder={'Enter Full Name'} required readOnly={readOnly} onChange={onChange} />
      <TextField name={'USER_NAME'} label={'User Name'} values={values} errors={errors} inputRef={userNameRef} type={'text'} maxLength={20} placeholder={'Enter User Name'} required readOnly={readOnly} onChange={onChange} />
      <TextField name={'EMAIL'} label={'Email'} values={values} errors={errors} type={'email'} maxLength={100} placeholder={'Enter Email'} readOnly={readOnly} onChange={onChange} />
      <TextField name={'MOBILE_NO'} label={'Mobile No'} values={values} errors={errors} type={'tel'} inputMode={'numeric'} digitsOnly maxLength={11} placeholder={'01XXXXXXXXX'} readOnly={readOnly} onChange={onChange} />
      {showPasswordFields && (
        <>
          <TextField name={'PASSWORD'} label={'Password'} values={values} errors={errors} type={'password'} minLength={8} maxLength={64} placeholder={requirePassword ? 'Enter Password' : 'Leave blank to keep current password'} required={requirePassword} autoComplete={'off'} passwordVisible={showPassword} onTogglePassword={() => setShowPassword((current) => !current)} onChange={onChange} />
          <TextField name={'CONFIRM_PASSWORD'} label={'Confirm Password'} values={values} errors={errors} type={'password'} minLength={8} maxLength={64} placeholder={requirePassword ? 'Confirm Password' : 'Confirm only a new password'} required={requirePassword} autoComplete={'off'} passwordVisible={showConfirmPassword} onTogglePassword={() => setShowConfirmPassword((current) => !current)} onChange={onChange} />
        </>
      )}
      <TextField name={'FROM_DATE'} label={'Validate From Date'} values={values} errors={errors} type={'date'} max={shiftIsoDate(values.TO_DATE, -1) || undefined} readOnly={readOnly} disabled={readOnly} onChange={onChange} />
      <TextField name={'TO_DATE'} label={'Validate To Date'} values={values} errors={errors} type={'date'} min={shiftIsoDate(values.FROM_DATE, 1) || undefined} readOnly={readOnly} disabled={readOnly} onChange={onChange} />
      <SelectField name={'ROLE_ID'} label={'User Role'} values={values} errors={errors} options={roleOptions} disabled={readOnly || !values.BU_ID || rolesLoading} placeholder={rolesLoading ? 'Loading User Roles...' : values.BU_ID ? 'Select User Role...' : 'Select Business Unit first...'} onChange={onChange} />
      {showEmployeeField && (
        <div>
          <label className={'erp-field-label'} htmlFor={'EMPLOYEE_ID'}>
            Employee Name
          </label>
          <SearchableSelect
            id={'EMPLOYEE_ID'}
            name={'EMPLOYEE_ID'}
            value={values.EMPLOYEE_ID || ''}
            options={employeeOptions}
            placeholder={employeesLoading ? 'Loading Employees...' : 'Employee ID : Employee Name'}
            fallbackDisplay={employeeDisplayValue}
            hidePlaceholderOption={true}
            hideOptionCode={true}
            disabled={readOnly || employeesLoading}
            readOnly={readOnly}
            error={Boolean(errors.EMPLOYEE_ID || errors.ASSIGNMENTS)}
            onChange={(val, opt) => {
              if (onEmployeeChange) {
                onEmployeeChange(val, opt)
              } else {
                onChange({ target: { name: 'EMPLOYEE_ID', value: val, type: 'select-one' } })
              }
            }}
            inputClassName={`erp-form-control !h-[38px] !rounded-md !text-[13px] ${readOnly ? 'erp-readonly' : ''}`}
          />
          <FieldError id={'EMPLOYEE_ID-error'} message={errors.EMPLOYEE_ID || errors.ASSIGNMENTS} />
        </div>
      )}
      <div>
        <span className={'erp-field-label'} aria-hidden={'true'}>&nbsp;</span>
        <label className={'erp-checkbox-field'}>
          <input type={'checkbox'} name={'IS_ANDROID_FIXED'} checked={values.IS_ANDROID_FIXED === '1'} disabled={readOnly} onChange={onChange} />
          <span>Android ID Fixed</span>
        </label>
      </div>
      <TextField name={'ANDROID_ID'} label={'Android ID'} values={values} errors={errors} type={'text'} maxLength={100} placeholder={values.IS_ANDROID_FIXED === '1' ? 'Enter Android ID' : 'Enable Android ID Fixed to edit'} readOnly={readOnly || values.IS_ANDROID_FIXED !== '1'} onChange={onChange} />
      <fieldset className={'erp-menu-radio-field erp-user-admin-row-start'}>
        <legend className={'erp-field-label'}>
          is Admin?
        </legend>
        <div className={'flex min-h-[36px] flex-wrap items-center gap-4'}>
          {[
            { value: 'true', label: 'True' },
            { value: 'false', label: 'False' },
          ].map((option) => (
            <label key={option.value} className={'erp-radio-option'}>
              <input
                type={'radio'}
                name={'IS_ADMIN'}
                value={option.value}
                checked={(values.IS_ADMIN || 'true') === option.value}
                disabled={readOnly}
                onChange={onChange}
              />
              <span>{option.label}</span>
            </label>
          ))}
        </div>
        <FieldError id={'IS_ADMIN-error'} message={errors.IS_ADMIN} />
      </fieldset>
      <fieldset className={'erp-menu-radio-field'}>
        <legend className={'erp-field-label'}>
          Data Permission
        </legend>
        <div className={'flex min-h-[36px] flex-wrap items-center gap-4'}>
          {['All Data', 'Own Data'].map((option) => (
            <label
              key={option}
              className={[
                'erp-radio-option',
                isAdminTrue && !readOnly ? 'cursor-not-allowed opacity-75' : '',
              ].filter(Boolean).join(' ')}
            >
              <input
                type={'radio'}
                name={'DATA_PERMISSION'}
                value={option}
                checked={effectiveDataPermission === option}
                disabled={isAdminLocked}
                aria-readonly={isAdminTrue || undefined}
                onChange={onChange}
              />
              <span>{option}</span>
            </label>
          ))}
        </div>
        <FieldError id={'DATA_PERMISSION-error'} message={errors.DATA_PERMISSION} />
      </fieldset>
      <div>
        <label className={'erp-field-label'} htmlFor={'STATUS'}>
          is Active ?
        </label>
        <label
          className={[
            'erp-switch-field',
            isAdminTrue && !readOnly ? 'cursor-not-allowed opacity-75' : '',
          ].filter(Boolean).join(' ')}
        >
          <input
            id={'STATUS'}
            className={'erp-switch-control'}
            type={'checkbox'}
            role={'switch'}
            name={'STATUS'}
            checked={effectiveStatus === '1'}
            disabled={isAdminLocked}
            aria-readonly={isAdminTrue || undefined}
            onChange={onChange}
          />
          <span>{effectiveStatus === '1' ? 'Active' : 'Inactive'}</span>
        </label>
      </div>
    </div>
  )
}

export default UserForm
