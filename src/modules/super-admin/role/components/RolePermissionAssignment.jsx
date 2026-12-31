/**
 * @file Feature UI component for Role: RolePermissionAssignment.
 * Sections: local display/interaction helpers and the exported controlled component.
 * Keep page navigation and API persistence in the owning page unless this component is the workflow boundary.
 */
import SearchableMultiSelect from '../../../../components/shared/SearchableMultiSelect'

function FieldError({ id, message }) {
  if (!message) return null
  return <p id={id} className={'erp-field-error'}>{message}</p>
}

function fieldClass(error) {
  return ['erp-form-control', error ? 'erp-form-control-invalid' : ''].filter(Boolean).join(' ')
}

function RolePermissionAssignment({
  values,
  errors,
  moduleOptions = [],
  menuOptions = [],
  permissionOptions = [],
  onChange,
  onAdd,
  saveLabel = '',
  saving = false,
}) {
  return (
    <div className={['erp-role-assignment-grid', saveLabel ? 'erp-role-assignment-grid-save' : ''].filter(Boolean).join(' ')}>
      <div>
        <label className={'erp-field-label'} htmlFor={'MODULE_ID'}>
          Module Name<span className={'erp-required'} aria-hidden={'true'}>*</span>
        </label>
        <select id={'MODULE_ID'} name={'MODULE_ID'} className={fieldClass(errors.MODULE_ID)} value={values.MODULE_ID} aria-required={'true'} aria-invalid={Boolean(errors.MODULE_ID)} aria-describedby={errors.MODULE_ID ? 'role-MODULE_ID-error' : undefined} onChange={onChange}>
          <option value={''}>Select...</option>
          {moduleOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
        </select>
        <FieldError id={'role-MODULE_ID-error'} message={errors.MODULE_ID} />
      </div>

      <div>
        <label className={'erp-field-label'} htmlFor={'MENU_ID'}>
          Menu Name<span className={'erp-required'} aria-hidden={'true'}>*</span>
        </label>
        <select id={'MENU_ID'} name={'MENU_ID'} className={fieldClass(errors.MENU_ID)} value={values.MENU_ID} disabled={!values.MODULE_ID} aria-required={'true'} aria-invalid={Boolean(errors.MENU_ID)} aria-describedby={errors.MENU_ID ? 'role-MENU_ID-error' : undefined} onChange={onChange}>
          <option value={''}>Select...</option>
          {menuOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
        </select>
        <FieldError id={'role-MENU_ID-error'} message={errors.MENU_ID} />
      </div>

      <div>
        <label className={'erp-field-label'} htmlFor={'PERMISSION_ID'}>
          Permission Name<span className={'erp-required'} aria-hidden={'true'}>*</span>
        </label>
        <SearchableMultiSelect
          id={'PERMISSION_ID'}
          name={'PERMISSION_ID'}
          value={values.PERMISSION_ID}
          options={permissionOptions}
          placeholder={'--Select Permissions--'}
          searchPlaceholder={'Type to search permission_name...'}
          emptyText={!values.MENU_ID ? 'Select Menu first' : 'No permissions available'}
          disabled={!values.MENU_ID}
          error={Boolean(errors.PERMISSION_ID)}
          onChange={(_commaStr, value) => onChange({ target: { name: 'PERMISSION_ID', value } })}
        />
        <FieldError id={'PERMISSION_ID-error'} message={errors.PERMISSION_ID} />
      </div>

      <button
        type={onAdd ? 'button' : 'submit'}
        className={saveLabel ? 'primary-button mt-[28px] max-[1100px]:mt-0 h-[36px] min-w-[82px] whitespace-nowrap' : 'erp-role-add-button'}
        disabled={saveLabel ? saving : false}
        aria-label={saveLabel || 'Add permission'}
        title={saveLabel || 'Add permission'}
        onClick={onAdd}
      >
        {saveLabel ? (saving ? 'Saving...' : saveLabel) : <span aria-hidden={'true'}>+</span>}
      </button>
    </div>
  )
}

export default RolePermissionAssignment
