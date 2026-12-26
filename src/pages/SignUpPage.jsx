/**
 * @file Public organization & user sign-up page wired to POST /api/v1/auth/signup.
 */
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { checkSignupAvailability, getAuthErrorMessage, signupAccount } from '../api/authApi'
import PasswordInput from '../components/shared/PasswordInput'
import PasswordPolicy from '../components/shared/PasswordPolicy'
import SearchableSelect from '../components/shared/SearchableSelect'
import { isPasswordPolicyMet } from '../utils/passwordPolicy'

const OTHER_OPTION_VALUE = '__OTHER__'

const DEPARTMENT_OPTIONS = [
  'Human Resources (HR)',
  'Information Technology (IT)',
  'Finance (FIN)',
  'Accounting (ACCT)',
  'Marketing (MKT)',
  'Legal / Compliance (LEGAL)',
  'Procurement (PROC)',
  'Customer Service (CS)',
  'Quality Assurance (QA)',
  'Logistics (LOG)',
]

const DESIGNATION_OPTIONS = [
  'Chief Executive Officer (CEO)',
  'Chief Human Resources Officer (CHRO)',
  'Chief Technology Officer (CTO)',
  'Chief Financial Officer (CFO)',
  'Managing Director (MD)',
  'General Manager (GM)',
  'Manager (MG)',
  'Software Engineer (SE)',
  'System Engineer (SYE)',
  'Executive (EX)',
]

const DEPARTMENT_SELECT_OPTIONS = [
  ...DEPARTMENT_OPTIONS.map((label) => ({ value: label, label })),
  { value: OTHER_OPTION_VALUE, label: 'Other' },
]

const DESIGNATION_SELECT_OPTIONS = [
  ...DESIGNATION_OPTIONS.map((label) => ({ value: label, label })),
  { value: OTHER_OPTION_VALUE, label: 'Other' },
]

const INITIAL_VALUES = {
  businessMode: 'SINGLE',
  groupName: '',
  businessUnit: '',
  address: '',
  email: '',
  mobileNo: '',
  department: '',
  customDepartment: '',
  designation: '',
  customDesignation: '',
  fullName: '',
  userName: '',
  password: '',
  confirmPassword: '',
}

const EMAIL_PATTERN = /^[A-Za-z0-9+_.-]+@[A-Za-z0-9.-]+$/
const MOBILE_PATTERN = /^01[0-9]{9}$/

function buildAvailabilityErrors(availability = {}, targetField = null) {
  const next = {}
  if ((!targetField || targetField === 'userName') && availability?.userNameTaken) {
    next.userName = 'Username must be unique.'
  }
  if ((!targetField || targetField === 'email') && availability?.emailTaken) {
    next.email = 'Email must be unique for the business unit.'
  }
  if ((!targetField || targetField === 'mobileNo') && availability?.mobileNoTaken) {
    next.mobileNo = 'Mobile No must be unique for the business unit.'
  }
  return next
}

function SignUpPage() {
  const navigate = useNavigate()
  const [values, setValues] = useState(INITIAL_VALUES)
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState('')
  const [info, setInfo] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const isMultiple = values.businessMode === 'MULTIPLE'
  const isOtherDepartment = values.department === OTHER_OPTION_VALUE
  const isOtherDesignation = values.designation === OTHER_OPTION_VALUE

  const handleChange = (event) => {
    const { name, value } = event.target
    const nextValues = {
      ...values,
      [name]: value,
      ...(name === 'businessMode' && value === 'SINGLE' ? { groupName: '' } : {}),
    }
    setValues(nextValues)
    setErrors((current) => {
      const nextErrors = {
        ...current,
        [name]: undefined,
        ...(name === 'businessMode' ? { groupName: undefined } : {}),
      }
      if (name === 'password' || name === 'confirmPassword') {
        if (nextValues.confirmPassword && nextValues.confirmPassword !== nextValues.password) {
          nextErrors.confirmPassword = 'Confirm Password does not match.'
        } else {
          nextErrors.confirmPassword = undefined
        }
      }
      return nextErrors
    })
    setMessage('')
  }

  const handleUniqueFieldBlur = (field) => async () => {
    const raw = String(values[field] ?? '').trim()
    if (!raw) return
    if (field === 'userName' && (raw.length < 2 || raw.length > 20)) return
    if (field === 'email' && !EMAIL_PATTERN.test(raw)) return
    if (field === 'mobileNo' && !MOBILE_PATTERN.test(raw)) return

    try {
      const availability = await checkSignupAvailability({ [field]: raw })
      const dupErrors = buildAvailabilityErrors(availability, field)
      if (Object.keys(dupErrors).length > 0) {
        setErrors((current) => ({ ...current, ...dupErrors }))
      }
    } catch {
      // Final validation still runs on submit
    }
  }

  const handleSelectFieldChange = (field, customField) => (selectedValue) => {
    setValues((current) => ({
      ...current,
      [field]: selectedValue,
      ...(selectedValue !== OTHER_OPTION_VALUE ? { [customField]: '' } : {}),
    }))
    setErrors((current) => ({
      ...current,
      [field]: undefined,
      ...(selectedValue !== OTHER_OPTION_VALUE ? { [customField]: undefined } : {}),
    }))
    setMessage('')
  }

  const handleReset = () => {
    setValues(INITIAL_VALUES)
    setErrors({})
    setMessage('')
    setInfo('')
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (submitting) return

    const nextErrors = {}
    if (isMultiple) {
      const cleanGroup = values.groupName.trim()
      if (!cleanGroup) nextErrors.groupName = 'Group Name is required.'
      else if (cleanGroup.length < 2) nextErrors.groupName = 'Group Name must be at least 2 characters.'
      else if (cleanGroup.length > 100) nextErrors.groupName = 'Group Name cannot exceed 100 characters.'
    }

    const cleanBu = values.businessUnit.trim()
    if (!cleanBu) nextErrors.businessUnit = 'Business Unit is required.'
    else if (cleanBu.length < 2) nextErrors.businessUnit = 'Business Unit must be at least 2 characters.'
    else if (cleanBu.length > 100) nextErrors.businessUnit = 'Business Unit cannot exceed 100 characters.'

    const cleanAddress = values.address.trim()
    if (!cleanAddress) nextErrors.address = 'Address is required.'
    else if (cleanAddress.length < 2) nextErrors.address = 'Address must be at least 2 characters.'
    else if (cleanAddress.length > 500) nextErrors.address = 'Address cannot exceed 500 characters.'

    const cleanEmail = values.email.trim()
    if (!cleanEmail) nextErrors.email = 'Email is required.'
    else if (cleanEmail.length > 100) nextErrors.email = 'Email cannot exceed 100 characters.'
    else if (!EMAIL_PATTERN.test(cleanEmail)) nextErrors.email = 'Enter a valid email address.'

    const cleanMobile = values.mobileNo.trim()
    if (!cleanMobile) nextErrors.mobileNo = 'Mobile No is required.'
    else if (!MOBILE_PATTERN.test(cleanMobile)) {
      nextErrors.mobileNo = 'Mobile No must be 11 digits starting with 01.'
    }

    const cleanCustomDept = values.customDepartment.trim()
    if (!values.department) {
      nextErrors.department = 'Department is required.'
    } else if (isOtherDepartment) {
      if (!cleanCustomDept) nextErrors.customDepartment = 'Department Name is required.'
      else if (cleanCustomDept.length < 2) nextErrors.customDepartment = 'Department Name must be at least 2 characters.'
      else if (cleanCustomDept.length > 150) nextErrors.customDepartment = 'Department Name cannot exceed 150 characters.'
    }

    const cleanCustomDesig = values.customDesignation.trim()
    if (!values.designation) {
      nextErrors.designation = 'Designation is required.'
    } else if (isOtherDesignation) {
      if (!cleanCustomDesig) nextErrors.customDesignation = 'Designation Name is required.'
      else if (cleanCustomDesig.length < 2) nextErrors.customDesignation = 'Designation Name must be at least 2 characters.'
      else if (cleanCustomDesig.length > 150) nextErrors.customDesignation = 'Designation Name cannot exceed 150 characters.'
    }

    const cleanFullName = values.fullName.trim()
    if (!cleanFullName) nextErrors.fullName = 'Full Name is required.'
    else if (cleanFullName.length < 2) nextErrors.fullName = 'Full Name must be at least 2 characters.'
    else if (cleanFullName.length > 100) nextErrors.fullName = 'Full Name cannot exceed 100 characters.'

    const cleanUserName = values.userName.trim()
    if (!cleanUserName) nextErrors.userName = 'Username is required.'
    else if (cleanUserName.length < 2) nextErrors.userName = 'Username must be at least 2 characters.'
    else if (cleanUserName.length > 20) nextErrors.userName = 'Username cannot exceed 20 characters.'

    if (!values.password) nextErrors.password = 'Password is required.'
    else if (!isPasswordPolicyMet(values.password)) {
      nextErrors.password = 'Password does not meet the requirements.'
    }
    if (!values.confirmPassword) nextErrors.confirmPassword = 'Confirm password is required.'
    else if (values.confirmPassword !== values.password) {
      nextErrors.confirmPassword = 'Passwords do not match.'
    }

    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) {
      requestAnimationFrame(() => document.querySelector('[aria-invalid=true]')?.focus())
      return
    }

    setSubmitting(true)
    setMessage('')
    setInfo('')
    try {
      let availabilityErrors = {}
      try {
        const availability = await checkSignupAvailability({
          userName: cleanUserName,
          email: cleanEmail,
          mobileNo: cleanMobile,
        })
        availabilityErrors = buildAvailabilityErrors(availability)
      } catch {
        // Proceed to authoritative server validation on submit
      }
      if (Object.keys(availabilityErrors).length > 0) {
        setErrors((current) => ({ ...current, ...availabilityErrors }))
        setSubmitting(false)
        requestAnimationFrame(() => document.querySelector('[aria-invalid=true]')?.focus())
        return
      }

      const response = await signupAccount({
        businessMode: values.businessMode,
        groupName: isMultiple ? values.groupName.trim() : null,
        businessUnit: cleanBu,
        address: cleanAddress,
        email: cleanEmail,
        mobileNo: cleanMobile,
        department: isOtherDepartment ? cleanCustomDept : values.department,
        designation: isOtherDesignation ? cleanCustomDesig : values.designation,
        fullName: cleanFullName,
        userName: cleanUserName,
        password: values.password,
        confirmPassword: values.confirmPassword,
      })
      setInfo(response?.message || 'Account created successfully. You can sign in now.')
      setValues(INITIAL_VALUES)
    } catch (error) {
      const apiMessage = getAuthErrorMessage(error, 'Unable to create account.')
      const lower = apiMessage.toLowerCase()
      if (lower.includes('username')) {
        setErrors((current) => ({ ...current, userName: apiMessage }))
      } else if (lower.includes('email')) {
        setErrors((current) => ({ ...current, email: apiMessage }))
      } else if (lower.includes('mobile')) {
        setErrors((current) => ({ ...current, mobileNo: apiMessage }))
      } else if (lower.includes('business unit')) {
        setErrors((current) => ({ ...current, businessUnit: apiMessage }))
      } else if (lower.includes('business group') || lower.includes('group name')) {
        setErrors((current) => ({ ...current, groupName: apiMessage }))
      } else {
        setMessage(apiMessage)
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className={'auth-page px-4 py-8'}>
      <section
        className={'w-full max-w-3xl rounded-xl border border-slate-200 bg-white p-6 sm:p-8 shadow-lg'}
        aria-labelledby={!info ? 'signup-title' : undefined}
        aria-label={info ? 'Account created' : undefined}
      >
        <div className={'auth-brand'}>
          <img src={'/images/TimeERP.png'} alt={'TimeERP.bd'} />
        </div>
        {!info && (
          <div className={'auth-card-heading'}>
            <h1 id={'signup-title'}>Sign Up</h1>
            <p>Create your business organization and user account.</p>
          </div>
        )}

        {info ? (
          <div className={'pt-10 pb-2 space-y-10'}>
            <p
              className={'m-0 text-center text-[18px] font-semibold text-[var(--color-brand-primary)]'}
              role={'status'}
            >
              {info}
            </p>
            <button
              type={'button'}
              className={'primary-button auth-submit'}
              onClick={() => navigate('/login', { replace: true })}
            >
              Go to login
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className={'space-y-4'}>
            {/* Radio Buttons: Single vs Multiple Business Unit */}
            <div className={'rounded-lg border border-slate-200 bg-slate-50 px-4 py-3'}>
              <div className={'flex flex-wrap items-center gap-6'}>
                <label className={'inline-flex items-center gap-2 text-sm font-medium text-slate-800 cursor-pointer'}>
                  <input
                    type={'radio'}
                    name={'businessMode'}
                    value={'SINGLE'}
                    checked={values.businessMode === 'SINGLE'}
                    onChange={handleChange}
                    className={'h-4 w-4 accent-[#1453b8] cursor-pointer'}
                  />
                  <span>1. Single Business Unit</span>
                </label>

                <label className={'inline-flex items-center gap-2 text-sm font-medium text-slate-800 cursor-pointer'}>
                  <input
                    type={'radio'}
                    name={'businessMode'}
                    value={'MULTIPLE'}
                    checked={values.businessMode === 'MULTIPLE'}
                    onChange={handleChange}
                    className={'h-4 w-4 accent-[#1453b8] cursor-pointer'}
                  />
                  <span>2. Multiple Business Unit</span>
                </label>
              </div>
            </div>

            <div className={'grid grid-cols-1 md:grid-cols-2 gap-4'}>
              {isMultiple && (
                <div>
                  <label className={'erp-field-label'} htmlFor={'groupName'}>
                    Group Name <span className={'erp-required'}>*</span>
                  </label>
                  <input
                    id={'groupName'}
                    name={'groupName'}
                    type={'text'}
                    maxLength={100}
                    placeholder={'Enter Group Name'}
                    className={['erp-form-control', errors.groupName ? 'erp-form-control-invalid' : ''].filter(Boolean).join(' ')}
                    value={values.groupName}
                    aria-invalid={Boolean(errors.groupName)}
                    onChange={handleChange}
                  />
                  {errors.groupName && <p className={'erp-field-error'} role={'alert'}>{errors.groupName}</p>}
                </div>
              )}

              <div>
                <label className={'erp-field-label'} htmlFor={'businessUnit'}>
                  Business Unit <span className={'erp-required'}>*</span>
                </label>
                <input
                  id={'businessUnit'}
                  name={'businessUnit'}
                  type={'text'}
                  maxLength={100}
                  placeholder={'Enter Business Unit'}
                  className={['erp-form-control', errors.businessUnit ? 'erp-form-control-invalid' : ''].filter(Boolean).join(' ')}
                  value={values.businessUnit}
                  aria-invalid={Boolean(errors.businessUnit)}
                  onChange={handleChange}
                />
                {errors.businessUnit && <p className={'erp-field-error'} role={'alert'}>{errors.businessUnit}</p>}
              </div>

              <div>
                <label className={'erp-field-label'} htmlFor={'address'}>
                  Address <span className={'erp-required'}>*</span>
                </label>
                <input
                  id={'address'}
                  name={'address'}
                  type={'text'}
                  maxLength={500}
                  placeholder={'Enter Address'}
                  className={['erp-form-control', errors.address ? 'erp-form-control-invalid' : ''].filter(Boolean).join(' ')}
                  value={values.address}
                  aria-invalid={Boolean(errors.address)}
                  onChange={handleChange}
                />
                {errors.address && <p className={'erp-field-error'} role={'alert'}>{errors.address}</p>}
              </div>

              <div>
                <label className={'erp-field-label'} htmlFor={'email'}>
                  Email <span className={'erp-required'}>*</span>
                </label>
                <input
                  id={'email'}
                  name={'email'}
                  type={'email'}
                  maxLength={100}
                  autoComplete={'email'}
                  placeholder={'Enter Email'}
                  className={['erp-form-control', errors.email ? 'erp-form-control-invalid' : ''].filter(Boolean).join(' ')}
                  value={values.email}
                  aria-invalid={Boolean(errors.email)}
                  onChange={handleChange}
                  onBlur={handleUniqueFieldBlur('email')}
                />
                {errors.email && <p className={'erp-field-error'} role={'alert'}>{errors.email}</p>}
              </div>

              <div>
                <label className={'erp-field-label'} htmlFor={'mobileNo'}>
                  Mobile No <span className={'erp-required'}>*</span>
                </label>
                <input
                  id={'mobileNo'}
                  name={'mobileNo'}
                  type={'tel'}
                  maxLength={11}
                  autoComplete={'tel'}
                  placeholder={'01XXXXXXXXX'}
                  className={['erp-form-control', errors.mobileNo ? 'erp-form-control-invalid' : ''].filter(Boolean).join(' ')}
                  value={values.mobileNo}
                  aria-invalid={Boolean(errors.mobileNo)}
                  onChange={handleChange}
                  onBlur={handleUniqueFieldBlur('mobileNo')}
                />
                {errors.mobileNo && <p className={'erp-field-error'} role={'alert'}>{errors.mobileNo}</p>}
              </div>

              <div>
                <label className={'erp-field-label'} htmlFor={'department'}>
                  Department <span className={'erp-required'}>*</span>
                </label>
                <SearchableSelect
                  id={'department'}
                  name={'department'}
                  value={values.department}
                  options={DEPARTMENT_SELECT_OPTIONS}
                  placeholder={'--Select/Write Department--'}
                  hidePlaceholderOption={true}
                  error={Boolean(errors.department)}
                  inputClassName={'erp-form-control !pr-12'}
                  onChange={handleSelectFieldChange('department', 'customDepartment')}
                />
                {errors.department && <p className={'erp-field-error'} role={'alert'}>{errors.department}</p>}
              </div>

              {isOtherDepartment && (
                <div>
                  <label className={'erp-field-label'} htmlFor={'customDepartment'}>
                    Other Department Name <span className={'erp-required'}>*</span>
                  </label>
                  <input
                    id={'customDepartment'}
                    name={'customDepartment'}
                    type={'text'}
                    maxLength={150}
                    placeholder={'Enter Department Name (e.g. Operations (OPS))'}
                    className={['erp-form-control', errors.customDepartment ? 'erp-form-control-invalid' : ''].filter(Boolean).join(' ')}
                    value={values.customDepartment}
                    aria-invalid={Boolean(errors.customDepartment)}
                    onChange={handleChange}
                  />
                  {errors.customDepartment && <p className={'erp-field-error'} role={'alert'}>{errors.customDepartment}</p>}
                </div>
              )}

              <div>
                <label className={'erp-field-label'} htmlFor={'designation'}>
                  Designation <span className={'erp-required'}>*</span>
                </label>
                <SearchableSelect
                  id={'designation'}
                  name={'designation'}
                  value={values.designation}
                  options={DESIGNATION_SELECT_OPTIONS}
                  placeholder={'--Select/Write Designation--'}
                  hidePlaceholderOption={true}
                  error={Boolean(errors.designation)}
                  inputClassName={'erp-form-control !pr-12'}
                  onChange={handleSelectFieldChange('designation', 'customDesignation')}
                />
                {errors.designation && <p className={'erp-field-error'} role={'alert'}>{errors.designation}</p>}
              </div>

              {isOtherDesignation && (
                <div>
                  <label className={'erp-field-label'} htmlFor={'customDesignation'}>
                    Other Designation Name <span className={'erp-required'}>*</span>
                  </label>
                  <input
                    id={'customDesignation'}
                    name={'customDesignation'}
                    type={'text'}
                    maxLength={150}
                    placeholder={'Enter Designation Name (e.g. Director (DIR))'}
                    className={['erp-form-control', errors.customDesignation ? 'erp-form-control-invalid' : ''].filter(Boolean).join(' ')}
                    value={values.customDesignation}
                    aria-invalid={Boolean(errors.customDesignation)}
                    onChange={handleChange}
                  />
                  {errors.customDesignation && <p className={'erp-field-error'} role={'alert'}>{errors.customDesignation}</p>}
                </div>
              )}

              <div>
                <label className={'erp-field-label'} htmlFor={'fullName'}>
                  Full Name <span className={'erp-required'}>*</span>
                </label>
                <input
                  id={'fullName'}
                  name={'fullName'}
                  type={'text'}
                  maxLength={100}
                  autoComplete={'name'}
                  placeholder={'Enter Full Name'}
                  className={['erp-form-control', errors.fullName ? 'erp-form-control-invalid' : ''].filter(Boolean).join(' ')}
                  value={values.fullName}
                  aria-invalid={Boolean(errors.fullName)}
                  onChange={handleChange}
                />
                {errors.fullName && <p className={'erp-field-error'} role={'alert'}>{errors.fullName}</p>}
              </div>

              <div>
                <label className={'erp-field-label'} htmlFor={'userName'}>
                  Username <span className={'erp-required'}>*</span>
                </label>
                <input
                  id={'userName'}
                  name={'userName'}
                  type={'text'}
                  maxLength={20}
                  autoComplete={'username'}
                  placeholder={'Enter Username'}
                  className={['erp-form-control', errors.userName ? 'erp-form-control-invalid' : ''].filter(Boolean).join(' ')}
                  value={values.userName}
                  aria-invalid={Boolean(errors.userName)}
                  onChange={handleChange}
                  onBlur={handleUniqueFieldBlur('userName')}
                />
                {errors.userName && <p className={'erp-field-error'} role={'alert'}>{errors.userName}</p>}
              </div>

              <div>
                <PasswordInput
                  id={'password'}
                  name={'password'}
                  label={'Password'}
                  value={values.password}
                  error={errors.password}
                  autoComplete={'new-password'}
                  onChange={handleChange}
                />
              </div>

              <div>
                <PasswordInput
                  id={'confirmPassword'}
                  name={'confirmPassword'}
                  label={'Confirm Password'}
                  value={values.confirmPassword}
                  error={errors.confirmPassword}
                  autoComplete={'new-password'}
                  onChange={handleChange}
                />
              </div>
            </div>

            <PasswordPolicy password={values.password} confirmPassword={values.confirmPassword} />

            {message && <p className={'auth-error'} role={'alert'}>{message}</p>}

            <div className={'erp-form-actions'}>
              <button
                type={'button'}
                className={'secondary-button'}
                disabled={submitting}
                onClick={handleReset}
              >
                Reset
              </button>
              <button
                type={'submit'}
                className={'primary-button'}
                disabled={submitting}
              >
                {submitting ? 'Submitting...' : 'Sign Up'}
              </button>
            </div>

            <p className={'auth-field-link !mt-3 !mb-0'}>
              Already have an account? <Link to={'/login'}>Sign in</Link>
            </p>
          </form>
        )}
      </section>
    </main>
  )
}

export default SignUpPage
