/**
 * @file Controlled form presentation for HR Education Level.
 */
function FieldError({ id, message }) {
  if (!message) return null
  return (
    <p id={id} className={'erp-field-error'}>
      {message}
    </p>
  )
}

function fieldClass(error, extra = '') {
  return ['erp-form-control', extra, error ? 'erp-form-control-invalid' : ''].filter(Boolean).join(' ')
}

function RequiredLabel({ htmlFor, children }) {
  return (
    <label className={'erp-field-label'} htmlFor={htmlFor}>
      {children}
      <span className={'erp-required'} aria-hidden={'true'}>
        *
      </span>
    </label>
  )
}

function HrEduLevelForm({ values, errors, eduLevelRef, onChange }) {
  return (
    <div className={'erp-hr-edu-level-form'}>
      <div className={'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-x-[30px] gap-y-3.5'}>
        <div>
          <RequiredLabel htmlFor={'EDU_LEVEL_NAME'}>Level of Education</RequiredLabel>
          <input
            ref={eduLevelRef}
            id={'EDU_LEVEL_NAME'}
            name={'EDU_LEVEL_NAME'}
            type={'text'}
            maxLength={50}
            className={fieldClass(errors.EDU_LEVEL_NAME)}
            placeholder={'Enter Level of Education'}
            value={values.EDU_LEVEL_NAME || ''}
            required
            aria-invalid={Boolean(errors.EDU_LEVEL_NAME)}
            aria-describedby={errors.EDU_LEVEL_NAME ? 'EDU_LEVEL_NAME-error' : undefined}
            onChange={onChange}
          />
          <FieldError id={'EDU_LEVEL_NAME-error'} message={errors.EDU_LEVEL_NAME} />
        </div>

        <div>
          <label className={'erp-field-label'} htmlFor={'SHORT_NAME'}>
            Short Name
          </label>
          <input
            id={'SHORT_NAME'}
            name={'SHORT_NAME'}
            type={'text'}
            className={fieldClass(errors.SHORT_NAME)}
            placeholder={'e.g. SSC, BSc'}
            value={values.SHORT_NAME || ''}
            aria-invalid={Boolean(errors.SHORT_NAME)}
            aria-describedby={errors.SHORT_NAME ? 'SHORT_NAME-error' : undefined}
            onChange={onChange}
          />
          <FieldError id={'SHORT_NAME-error'} message={errors.SHORT_NAME} />
        </div>

        <div>
          <label className={'erp-field-label'} htmlFor={'SORT_ORDER'}>
            Sort Order
          </label>
          <input
            id={'SORT_ORDER'}
            name={'SORT_ORDER'}
            type={'number'}
            min={1}
            className={fieldClass(errors.SORT_ORDER)}
            placeholder={'e.g. 1'}
            value={values.SORT_ORDER || ''}
            step={'1'}
            inputMode={'numeric'}
            aria-invalid={Boolean(errors.SORT_ORDER)}
            aria-describedby={errors.SORT_ORDER ? 'SORT_ORDER-error' : undefined}
            onChange={onChange}
          />
          <FieldError id={'SORT_ORDER-error'} message={errors.SORT_ORDER} />
        </div>

        <div className={'flex flex-col justify-end pb-2'}>
          <label className={'erp-switch-field cursor-pointer items-center'}>
            <input
              className={'erp-switch-control'}
              type={'checkbox'}
              role={'switch'}
              name={'STATUS'}
              checked={values.STATUS === '1'}
              onChange={(e) =>
                onChange({
                  target: {
                    name: 'STATUS',
                    type: 'checkbox',
                    checked: e.target.checked,
                  },
                })
              }
            />
            <span className={'text-sm font-semibold text-gray-700'}>Is Active?</span>
          </label>
          <FieldError id={'STATUS-error'} message={errors.STATUS} />
        </div>
      </div>
    </div>
  )
}

export default HrEduLevelForm
