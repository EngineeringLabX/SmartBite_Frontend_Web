import { isMockAuth, useAuth } from '@smartbite/auth'
import { createFileRoute, redirect, useRouter } from '@tanstack/react-router'
import { useState } from 'react'
import { authErrorMessage, safeRedirect, validateRedirectSearch } from '../../utils/redirect'
import { homeFor } from '../../utils/guards'
import { BrandPanel } from './-components/BrandPanel'
import { GitHubIcon, GoogleIcon, LogoMark } from './-components/icons'
import styles from './login.module.css'

export const Route = createFileRoute('/login/')({
  validateSearch: validateRedirectSearch,
  beforeLoad: ({ context, search }) => {
    const user = context.auth.getUser()
    if (user) {
      throw redirect({ href: safeRedirect(search.redirect, homeFor(user)) })
    }
  },
  component: Login,
})

/*
 * There is no password field here on purpose.
 *
 * Sign-in uses OpenID Connect: we send the browser to the identity provider, the password is typed
 * on its page, and it sends back an authorization code to /auth/callback. SmartBite never handles
 * the password, which is what makes social sign-in, MFA and passkeys possible — and what keeps the
 * switch to Entra External ID a configuration change.
 */
function Login() {
  const { signIn } = useAuth()
  const router = useRouter()
  const { redirect: redirectTo } = Route.useSearch()
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  const startSignIn = async () => {
    setError(null)
    setNotice(null)
    setPending(true)
    try {
      // Redirects the browser, so nothing below runs — except in mock mode, which resolves here.
      await signIn({ returnTo: redirectTo })

      if (isMockAuth) {
        await router.invalidate()
        const user = router.options.context.auth.getUser()
        await router.navigate({ href: safeRedirect(redirectTo, user ? homeFor(user) : '/') })
      }
    } catch (err) {
      setError(authErrorMessage(err))
      setPending(false)
    }
  }

  // Social providers need an external identity provider configured. The local POC server has only
  // its own accounts, so these light up when Entra External ID is in place.
  const comingSoon = (feature: string) => {
    setError(null)
    setNotice(`${feature} isn't available yet.`)
  }

  return (
    <div className={styles.page}>
      <div className={styles.card}>
        <BrandPanel />

        <section className={styles.formPanel}>
          <div className={styles.formInner}>
            <span className={styles.logo}>
              <LogoMark />
            </span>
            <h1 className={styles.title}>Sign In</h1>
            <p className={styles.subtitle}>Your personalised food companion</p>

            <div className={styles.social}>
              <button type="button" className={styles.socialButton} onClick={() => comingSoon('Google sign-in')}>
                <GoogleIcon /> Google
              </button>
              <button type="button" className={styles.socialButton} onClick={() => comingSoon('GitHub sign-in')}>
                <GitHubIcon /> GitHub
              </button>
            </div>

            <div className={styles.divider}>or</div>

            {error && (
              <p className={styles.message} role="alert">
                {error}
              </p>
            )}
            {notice && <p className={`${styles.message} ${styles.notice}`}>{notice}</p>}

            <button type="button" className={styles.submit} disabled={pending} onClick={startSignIn}>
              {pending ? 'Redirecting…' : 'Continue with email'}
            </button>

            <p className={styles.footer}>
              {isMockAuth
                ? 'Demo mode — no password needed.'
                : 'You will be taken to the secure SmartBite sign-in page. New here? You can create an account there.'}
            </p>
          </div>
        </section>
      </div>
    </div>
  )
}
