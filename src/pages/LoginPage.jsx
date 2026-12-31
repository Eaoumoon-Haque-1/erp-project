/**
 * @file Split-screen API-backed login page with local math security verification
 * and optional Cloudflare Turnstile fallback when the backend flags `captchaRequired: true`.
 */
import { Turnstile } from '@marsidev/react-turnstile'
import { useRef, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import useAuth from '../auth/useAuth'
import { getPasswordInputProps } from '../components/shared/PasswordInput'

const TURNSTILE_SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY?.trim() || ''
const CAPTCHA_ALWAYS = import.meta.env.VITE_CAPTCHA_ALWAYS === 'true'
const CAPTCHA_REQUIRED_MESSAGE = 'Please complete the captcha to continue'
const CAPTCHA_LOAD_MESSAGE = 'Captcha could not be loaded. Refresh and try again.'

function createMathChallenge(previousPrompt = '') {
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const useSubtraction = Math.random() < 0.35
    const left = useSubtraction
      ? Math.floor(Math.random() * 14) + 6
      : Math.floor(Math.random() * 18) + 2
    const right = useSubtraction
      ? Math.floor(Math.random() * (left - 1)) + 1
      : Math.floor(Math.random() * 18) + 2
    const operator = useSubtraction ? '-' : '+'
    const answer = useSubtraction ? left - right : left + right
    const prompt = `${left} ${operator} ${right} = ?`
    if (prompt !== previousPrompt) {
      return { left, right, operator, answer, prompt }
    }
  }
  return { left: 7, right: 12, operator: '+', answer: 19, prompt: '7 + 12 = ?' }
}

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

function GearIcon() {
  return (
    <svg viewBox={'0 0 32 32'} fill={'none'} aria-hidden={'true'}>
      <path
        d={
          'M19.3 3.4 20.1 6a10.4 10.4 0 0 1 2.5 1l2.4-1.2 2.2 2.2-1.2 2.4c.4.8.8 1.6 1 2.5l2.6.8v3.1l-2.6.8a10.4 10.4 0 0 1-1 2.5l1.2 2.4-2.2 2.2-2.4-1.2a10.4 10.4 0 0 1-2.5 1l-.8 2.6h-3.1l-.8-2.6a10.4 10.4 0 0 1-2.5-1l-2.4 1.2-2.2-2.2 1.2-2.4a10.4 10.4 0 0 1-1-2.5l-2.6-.8v-3.1l2.6-.8a10.4 10.4 0 0 1 1-2.5L4.8 8 7 5.8l2.4 1.2a10.4 10.4 0 0 1 2.5-1l.8-2.6h3.1l.4.8h2.3l.8-.8Z'
        }
        fill={'#cbd5e1'}
        stroke={'#0f172a'}
        strokeWidth={'1.6'}
        strokeLinejoin={'round'}
      />
      <circle cx={'16'} cy={'16'} r={'5.2'} fill={'#f8fafc'} stroke={'#0f172a'} strokeWidth={'1.6'} />
      <circle cx={'16'} cy={'16'} r={'2.2'} fill={'#94a3b8'} stroke={'#0f172a'} strokeWidth={'1.4'} />
    </svg>
  )
}

function ProductivityChartIcon() {
  return (
    <svg viewBox={'0 0 32 32'} fill={'none'} aria-hidden={'true'}>
      <rect x={'4'} y={'4'} width={'24'} height={'24'} rx={'2'} fill={'#ffffff'} stroke={'#1e293b'} strokeWidth={'1.8'} />
      <path d={'M4 12h24M4 20h24M12 4v24M20 4v24'} stroke={'#cbd5e1'} strokeWidth={'1.1'} />
      <path
        d={'M6.5 23 13 17l4.2 3 8.3-11'}
        stroke={'#dc2626'}
        strokeWidth={'2.4'}
        strokeLinecap={'round'}
        strokeLinejoin={'round'}
      />
    </svg>
  )
}

function HandshakeIcon() {
  return (
    <svg viewBox={'0 0 32 32'} fill={'none'} aria-hidden={'true'}>
      <path
        d={'M3.5 14.5 9.2 8.8c1-.9 2.4-1.1 3.6-.5l3.2 1.6 3.5-1.5c1.1-.5 2.4-.2 3.3.6l5.7 5.5-3.4 3.4-1.6-1.4-4.7 4.7a2.1 2.1 0 0 1-3 0l-1-1-1.3 1.3a2 2 0 0 1-2.8 0L3.5 14.5Z'}
        fill={'#f59e0b'}
        stroke={'#0f172a'}
        strokeWidth={'1.6'}
        strokeLinejoin={'round'}
      />
      <path
        d={'M13.5 12.2 18.8 17.5M11.2 15l4.9 4.9M19.8 13.8l3.7 3.6'}
        stroke={'#0f172a'}
        strokeWidth={'1.5'}
        strokeLinecap={'round'}
      />
    </svg>
  )
}

function LightbulbIcon() {
  return (
    <svg viewBox={'0 0 32 32'} fill={'none'} aria-hidden={'true'}>
      <path
        d={'M16 4.2c-4.5 0-8 3.4-8 7.8 0 2.7 1.3 4.8 3.3 6.5.9.8 1.5 1.9 1.7 3h6c.2-1.1.8-2.2 1.7-3 2-1.7 3.3-3.8 3.3-6.5 0-4.4-3.5-7.8-8-7.8Z'}
        fill={'#fde047'}
        stroke={'#0f172a'}
        strokeWidth={'1.7'}
        strokeLinejoin={'round'}
      />
      <path d={'M12.5 21.8h7v2.4a2.2 2.2 0 0 1-2.2 2.2h-2.6a2.2 2.2 0 0 1-2.2-2.2v-2.4Z'} fill={'#cbd5e1'} stroke={'#0f172a'} strokeWidth={'1.6'} />
      <path d={'M13.2 24.2h5.6'} stroke={'#0f172a'} strokeWidth={'1.5'} strokeLinecap={'round'} />
    </svg>
  )
}

function TargetGoalIcon() {
  return (
    <svg viewBox={'0 0 32 32'} fill={'none'} aria-hidden={'true'}>
      <circle cx={'15'} cy={'17'} r={'10.5'} fill={'#ef4444'} stroke={'#0f172a'} strokeWidth={'1.5'} />
      <circle cx={'15'} cy={'17'} r={'7.4'} fill={'#ffffff'} />
      <circle cx={'15'} cy={'17'} r={'4.7'} fill={'#ef4444'} />
      <circle cx={'15'} cy={'17'} r={'2.1'} fill={'#ffffff'} />
      <path d={'M15 17 26.5 5.5'} stroke={'#0284c7'} strokeWidth={'2.2'} strokeLinecap={'round'} />
      <path d={'M22.5 5.2h4.3v4.3l-2.2-2.1-2.1-2.2Z'} fill={'#38bdf8'} stroke={'#0f172a'} strokeWidth={'1.2'} strokeLinejoin={'round'} />
    </svg>
  )
}

const HERO_PILLARS = [
  { label: 'Streamline\nOperations', Icon: GearIcon },
  { label: 'Boost\nProductivity', Icon: ProductivityChartIcon },
  { label: 'Enhance\nCollaboration', Icon: HandshakeIcon },
  { label: 'Drive\nInnovation', Icon: LightbulbIcon },
  { label: 'Achieve\nBusiness Goals', Icon: TargetGoalIcon },
]

function RefreshIcon() {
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
      <path d={'M21 12a9 9 0 1 1-2.64-6.36'} />
      <path d={'M21 3v6h-6'} />
    </svg>
  )
}

function ArrowRightIcon() {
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
      <path d={'M5 12h14'} />
      <path d={'m13 6 6 6-6 6'} />
    </svg>
  )
}

function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { isAuthenticated, login } = useAuth()
  const usernameRef = useRef(null)
  const securityRef = useRef(null)
  const turnstileRef = useRef(null)

  const [values, setValues] = useState({ username: '', password: '' })
  const [challenge, setChallenge] = useState(() => createMathChallenge())
  const [securityAnswer, setSecurityAnswer] = useState('')
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [captchaToken, setCaptchaToken] = useState('')
  const [needCaptcha, setNeedCaptcha] = useState(CAPTCHA_ALWAYS)
  const [captchaFailed, setCaptchaFailed] = useState(false)

  if (isAuthenticated) return <Navigate to={'/'} replace />

  const refreshChallenge = (focusInput = false) => {
    setChallenge((current) => createMathChallenge(current.prompt))
    setSecurityAnswer('')
    setErrors((current) => ({ ...current, securityAnswer: undefined }))
    setMessage('')
    if (focusInput) {
      requestAnimationFrame(() => securityRef.current?.focus())
    }
  }

  const handleChange = (event) => {
    const { name, value } = event.target
    setValues((current) => ({ ...current, [name]: value }))
    setErrors((current) => ({ ...current, [name]: undefined }))
    setMessage('')
  }

  const handleSecurityChange = (event) => {
    const nextValue = event.target.value.replace(/[^0-9]/g, '')
    setSecurityAnswer(nextValue)
    setErrors((current) => ({ ...current, securityAnswer: undefined }))
    setMessage('')
  }

  const handleCaptchaError = () => {
    setCaptchaToken('')
    setCaptchaFailed(true)
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (submitting) return

    const nextErrors = {}
    if (!values.username.trim()) nextErrors.username = 'Username is required.'
    if (!values.password) nextErrors.password = 'Password is required.'

    const trimmedAnswer = securityAnswer.trim()
    let wrongVerification = false
    if (!trimmedAnswer) {
      nextErrors.securityAnswer = 'Security verification is required.'
    } else if (Number(trimmedAnswer) !== challenge.answer) {
      nextErrors.securityAnswer = 'Incorrect verification answer. Please try again.'
      wrongVerification = true
    }

    setErrors(nextErrors)

    if (wrongVerification) {
      setChallenge((current) => createMathChallenge(current.prompt))
      setSecurityAnswer('')
    }

    if (Object.keys(nextErrors).length > 0) {
      requestAnimationFrame(() => {
        if (wrongVerification && !nextErrors.username && !nextErrors.password) {
          securityRef.current?.focus()
          return
        }
        document.querySelector('[aria-invalid=true]')?.focus()
      })
      return
    }

    const usedToken = captchaToken
    setSubmitting(true)
    setMessage('')

    try {
      await login({
        username: values.username.trim(),
        password: values.password,
        ...(usedToken ? { captchaToken: usedToken } : {}),
      })
      const destination = location.state?.from?.pathname || '/'
      navigate(destination, { replace: true })
    } catch (error) {
      refreshChallenge(false)
      if (error.response?.data?.captchaRequired === true) {
        setNeedCaptcha(true)
        setMessage(CAPTCHA_REQUIRED_MESSAGE)
      } else {
        const apiMessage =
          error.response?.data?.message ||
          (error.response?.status === 401
            ? 'Invalid username or password.'
            : 'Unable to sign in. Please try again.')
        setMessage(apiMessage)
        requestAnimationFrame(() => usernameRef.current?.focus())
      }
    } finally {
      if (usedToken) {
        setCaptchaToken('')
        turnstileRef.current?.reset()
      }
      setSubmitting(false)
    }
  }

  return (
    <main className={'login-split-page'}>
      <Link to={'/signup'} className={'login-top-signup-btn'}>
        <span>Try Signup For Free</span>
        <ArrowRightIcon />
      </Link>
      <section className={'login-hero-panel'} aria-label={'Workspace overview'}>
        <div className={'login-hero-content'}>
          <h1 className={'login-hero-title'}>
            Time ERP as a Strategic
            <br />
            Lever
            <br />
            for <span className={'login-hero-accent'}>Digital</span>
            <br />
            <span className={'login-hero-accent'}>Transformation</span>
          </h1>
          <p className={'login-hero-subtitle'}>
            Transform your business with intelligent ERP solutions. Integrate operations, empower
            teams, and accelerate sustainable business growth.
          </p>
          <p className={'login-hero-tagline'}>Integrate. Innovate. Grow.</p>
          <div className={'login-hero-icons'}>
            {HERO_PILLARS.map(({ label, Icon }) => (
              <div key={label} className={'login-hero-icon-tile'}>
                <Icon />
                <span className={'login-hero-icon-label'}>
                  {label.split('\n').map((line, index) => (
                    <span key={line}>
                      {index > 0 && <br />}
                      {line}
                    </span>
                  ))}
                </span>
              </div>
            ))}
          </div>
          <p className={'login-hero-footer'}>
            <a
              href={'https://www.tse.bd/'}
              target={'_blank'}
              rel={'noopener noreferrer'}
              className={'login-hero-footer-link'}
            >
              THE SOFTWARE ENGINEERS LTD.
            </a>
          </p>
        </div>
      </section>

      <section className={'login-form-panel'} aria-labelledby={'login-title'}>
        <div className={'login-form-shell'}>
          <div className={'login-brand'}>
            <img src={'/images/TimeERP.png'} alt={'TimeERP.bd'} />
          </div>

          <h2 id={'login-title'} className={'login-heading'}>
            Welcome back
          </h2>
          <p className={'login-subheading'}>
            Sign in to your secure management workspace.
          </p>

          <form onSubmit={handleSubmit} autoComplete={'off'} noValidate>
            <div className={'login-field'}>
              <label className={'login-label'} htmlFor={'username'}>
                username
              </label>
              <input
                ref={usernameRef}
                id={'username'}
                name={'username'}
                className={[
                  'login-input',
                  errors.username ? 'login-input-invalid' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                value={values.username}
                autoComplete={'username'}
                autoFocus
                aria-invalid={Boolean(errors.username)}
                onChange={handleChange}
              />
              {errors.username && (
                <p className={'erp-field-error'}>{errors.username}</p>
              )}
            </div>

            <div className={'login-field'}>
              <div className={'login-label-row'}>
                <label className={'login-label'} htmlFor={'password'}>
                  Password
                </label>
                <Link to={'/forgot-password'} className={'login-forgot-link'}>
                  Forgot password?
                </Link>
              </div>
              <div className={'login-input-wrap'}>
                <input
                  id={'password'}
                  name={'password'}
                  className={[
                    'login-input',
                    'login-input-password',
                    errors.password ? 'login-input-invalid' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  value={values.password}
                  aria-invalid={Boolean(errors.password)}
                  onChange={handleChange}
                  {...getPasswordInputProps(showPassword)}
                />
                <button
                  type={'button'}
                  className={'login-password-toggle'}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword((current) => !current)}
                >
                  <EyeIcon hidden={showPassword} />
                </button>
              </div>
              {errors.password && (
                <p className={'erp-field-error'}>{errors.password}</p>
              )}
            </div>

            <div className={'login-field'}>
              <label className={'login-label'} htmlFor={'securityAnswer'}>
                Security verification
              </label>
              <div
                className={[
                  'login-captcha-group',
                  errors.securityAnswer ? 'login-captcha-group-invalid' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
              >
                <span
                  className={'login-captcha-question'}
                  aria-live={'polite'}
                >
                  {challenge.prompt}
                </span>
                <input
                  ref={securityRef}
                  id={'securityAnswer'}
                  name={'securityAnswer'}
                  type={'text'}
                  inputMode={'numeric'}
                  autoComplete={'off'}
                  className={'login-captcha-input'}
                  value={securityAnswer}
                  aria-invalid={Boolean(errors.securityAnswer)}
                  aria-label={`Security verification: ${challenge.prompt}`}
                  onChange={handleSecurityChange}
                />
                <button
                  type={'button'}
                  className={'login-captcha-refresh'}
                  aria-label={'Refresh security verification'}
                  title={'Generate new question'}
                  onClick={() => refreshChallenge(true)}
                >
                  <RefreshIcon />
                </button>
              </div>
              {errors.securityAnswer && (
                <p className={'erp-field-error'}>{errors.securityAnswer}</p>
              )}
            </div>

            {needCaptcha && (
              <div className={'login-field flex flex-col items-center'}>
                {TURNSTILE_SITE_KEY ? (
                  <div className={'origin-center scale-75 -my-2'}>
                    <Turnstile
                      ref={turnstileRef}
                      siteKey={TURNSTILE_SITE_KEY}
                      scriptOptions={{ onError: handleCaptchaError }}
                      onSuccess={(token) => {
                        setCaptchaFailed(false)
                        setCaptchaToken(token)
                      }}
                      onExpire={() => setCaptchaToken('')}
                      onError={handleCaptchaError}
                    />
                  </div>
                ) : (
                  <p className={'erp-field-error'} role={'alert'}>
                    {CAPTCHA_LOAD_MESSAGE}
                  </p>
                )}
                {captchaFailed && TURNSTILE_SITE_KEY && (
                  <p className={'erp-field-error'} role={'alert'}>
                    {CAPTCHA_LOAD_MESSAGE}
                  </p>
                )}
              </div>
            )}

            {message && (
              <p className={'auth-error'} role={'alert'}>
                {message}
              </p>
            )}

            <button
              type={'submit'}
              className={'login-submit-btn'}
              disabled={
                submitting ||
                (needCaptcha &&
                  (!TURNSTILE_SITE_KEY || captchaFailed || !captchaToken))
              }
            >
              <span>{submitting ? 'Signing in...' : 'Sign in'}</span>
              {!submitting && <ArrowRightIcon />}
            </button>

            <p className={'login-return-wrap'}>
              Don&apos;t have an account?{' '}
              <Link to={'/signup'} className={'login-return-link'}>
                Sign up
              </Link>
            </p>
          </form>
        </div>
      </section>
    </main>
  )
}

export default LoginPage
