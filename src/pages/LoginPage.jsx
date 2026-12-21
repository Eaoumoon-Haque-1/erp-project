/**
 * @file Split-screen API-backed login page with local math security verification
 * and optional Cloudflare Turnstile fallback when the backend flags `captchaRequired: true`.
 */
import { Turnstile } from '@marsidev/react-turnstile'
import { useRef, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import useAuth from '../auth/useAuth'

const TURNSTILE_SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY?.trim() || ''
const CAPTCHA_ALWAYS = import.meta.env.VITE_CAPTCHA_ALWAYS === 'true'
const WEBSITE_URL = import.meta.env.VITE_WEBSITE_URL?.trim() || ''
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

function DashboardIcon() {
  return (
    <svg
      viewBox={'0 0 24 24'}
      fill={'none'}
      stroke={'currentColor'}
      strokeWidth={'1.75'}
      strokeLinecap={'round'}
      strokeLinejoin={'round'}
      aria-hidden={'true'}
    >
      <rect x={'3'} y={'3'} width={'8'} height={'18'} rx={'1.5'} />
      <rect x={'14'} y={'3'} width={'7'} height={'7'} rx={'1.5'} />
      <rect x={'14'} y={'13'} width={'7'} height={'8'} rx={'1.5'} />
    </svg>
  )
}

function CodeIcon() {
  return (
    <svg
      viewBox={'0 0 24 24'}
      fill={'none'}
      stroke={'currentColor'}
      strokeWidth={'1.75'}
      strokeLinecap={'round'}
      strokeLinejoin={'round'}
      aria-hidden={'true'}
    >
      <path d={'m8 8-4 4 4 4'} />
      <path d={'m16 8 4 4-4 4'} />
      <path d={'m13.5 6-3 12'} />
    </svg>
  )
}

function HierarchyIcon() {
  return (
    <svg
      viewBox={'0 0 24 24'}
      fill={'none'}
      stroke={'currentColor'}
      strokeWidth={'1.75'}
      strokeLinecap={'round'}
      strokeLinejoin={'round'}
      aria-hidden={'true'}
    >
      <rect x={'9.5'} y={'3'} width={'5'} height={'4'} rx={'1'} />
      <path d={'M12 7v4'} />
      <path d={'M5 14v-3h14v3'} />
      <rect x={'3'} y={'14'} width={'4'} height={'4'} rx={'1'} />
      <rect x={'10'} y={'14'} width={'4'} height={'4'} rx={'1'} />
      <rect x={'17'} y={'14'} width={'4'} height={'4'} rx={'1'} />
    </svg>
  )
}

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
      <section className={'login-hero-panel'} aria-label={'Workspace overview'}>
        <div className={'login-hero-content'}>
          <p className={'login-hero-kicker'}>TSE / DIGITAL OPERATIONS</p>
          <h1 className={'login-hero-title'}>
            Engineering
            <br />
            what&rsquo;s <span className={'login-hero-accent'}>next.</span>
          </h1>
          <p className={'login-hero-subtitle'}>
            One workspace to manage your website, content and customer conversations.
          </p>
          <div className={'login-hero-icons'} aria-hidden={'true'}>
            <div className={'login-hero-icon-tile'}>
              <DashboardIcon />
            </div>
            <div className={'login-hero-icon-tile'}>
              <CodeIcon />
            </div>
            <div className={'login-hero-icon-tile'}>
              <HierarchyIcon />
            </div>
          </div>
          <p className={'login-hero-footer'}>THE SOFTWARE ENGINEERS LTD.</p>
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

          <form onSubmit={handleSubmit} noValidate>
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
                  type={showPassword ? 'text' : 'password'}
                  className={[
                    'login-input',
                    'login-input-password',
                    errors.password ? 'login-input-invalid' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  value={values.password}
                  autoComplete={'current-password'}
                  aria-invalid={Boolean(errors.password)}
                  onChange={handleChange}
                />
                <button
                  type={'button'}
                  className={'login-password-toggle'}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  title={showPassword ? 'Hide password' : 'Show password'}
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
              {WEBSITE_URL ? (
                <a href={WEBSITE_URL} className={'login-return-link'}>
                  Return to website
                </a>
              ) : (
                <Link to={'/'} className={'login-return-link'}>
                  Return to website
                </Link>
              )}
            </p>
          </form>
        </div>
      </section>
    </main>
  )
}

export default LoginPage
