/**
 * @file Password field with a show/hide toggle, using the existing auth/erp input styles.
 * The wrapper takes an optional className (e.g. 'auth-field' on the public auth pages).
 */
import { useState } from 'react'

function EyeIcon({ hidden }) {
  return (
    <svg
      viewBox={'0 0 24 24'}
      fill={'none'}
      stroke={'currentColor'}
      strokeWidth={'2'}
      strokeLinecap={'round'}
      strokeLinejoin={'round'}
      aria-hidden={'true'}
    >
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

const SUPPORTS_TEXT_SECURITY =
  typeof CSS !== 'undefined' &&
  typeof CSS.supports === 'function' &&
  CSS.supports('-webkit-text-security', 'disc')

/**
 * Shared input attributes that prevent browser password manager dropdowns,
 * autofill suggestions, and spellcheck/autocorrect popups while preserving masking.
 * @param {boolean} visible Whether the password characters are currently shown
 * @param {object} [baseStyle] Optional existing inline styles
 * @returns {object}
 */
export function getPasswordInputProps(visible = false, baseStyle = undefined) {
  return {
    type: SUPPORTS_TEXT_SECURITY ? 'text' : visible ? 'text' : 'password',
    autoComplete: 'off',
    spellCheck: false,
    autoCapitalize: 'none',
    autoCorrect: 'off',
    'data-lpignore': 'true',
    'data-1p-ignore': 'true',
    'data-form-type': 'other',
    style:
      SUPPORTS_TEXT_SECURITY && !visible
        ? { ...baseStyle, WebkitTextSecurity: 'disc' }
        : baseStyle,
  }
}

function PasswordInput({
  id,
  name,
  label,
  value,
  error,
  inputRef,
  required = true,
  className,
  onChange,
}) {
  const [visible, setVisible] = useState(false)

  return (
    <div className={className}>
      <label className={'erp-field-label'} htmlFor={id}>
        {label}{required && <> <span className={'erp-required'}>*</span></>}
      </label>
      <div className={'auth-password-field'}>
        <input
          ref={inputRef}
          id={id}
          name={name}
          className={['erp-form-control', error ? 'erp-form-control-invalid' : ''].filter(Boolean).join(' ')}
          value={value}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          onChange={onChange}
          {...getPasswordInputProps(visible)}
        />
        <button
          type={'button'}
          aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
          onClick={() => setVisible((current) => !current)}
        >
          <EyeIcon hidden={visible} />
        </button>
      </div>
      {error && <p id={`${id}-error`} className={'erp-field-error'} role={'alert'}>{error}</p>}
    </div>
  )
}

export default PasswordInput
