import { useAuth } from '@smartbite/auth'
import { createFileRoute, Link, useRouter } from '@tanstack/react-router'
import { useEffect, useRef, useState } from 'react'
import { DEFAULT_LANDING } from '../../utils/guards'
import { authErrorMessage, safeRedirect } from '../../utils/redirect'

export const Route = createFileRoute('/auth/callback')({
  component: AuthCallback,
})

/*
 * Where the identity provider sends the browser back to, with ?code=... in the URL.
 *
 * This route exchanges that code for tokens, loads the user's roles from SecurityManagement, and
 * forwards them on. It is outside _app, so no page chrome flashes up during the hand-off.
 */
function AuthCallback() {
  const { completeSignIn } = useAuth()
  const router = useRouter()
  const [error, setError] = useState<string | null>(null)

  // React 18+ StrictMode runs effects twice in development. The authorization code is
  // single-use, so a second exchange would fail — this makes sure it only runs once.
  const started = useRef(false)

  useEffect(() => {
    if (started.current) return
    started.current = true

    const finish = async () => {
      try {
        const { returnTo } = await completeSignIn()
        await router.invalidate()
        // replace: true so Back does not return to this one-shot callback URL.
        await router.navigate({ href: safeRedirect(returnTo, DEFAULT_LANDING), replace: true })
      } catch (err) {
        setError(authErrorMessage(err))
      }
    }

    void finish()
  }, [completeSignIn, router])

  if (error) {
    return (
      <section className="narrow">
        <h1>Sign-in failed</h1>
        <p className="error" role="alert">
          {error}
        </p>
        <Link to="/login" className="button">
          Try again
        </Link>
      </section>
    )
  }

  return (
    <section className="narrow">
      <p aria-live="polite">Signing you in…</p>
    </section>
  )
}
