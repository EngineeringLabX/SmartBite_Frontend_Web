import { isMockAuth, useAuth } from '@smartbite/auth'
import { createFileRoute, Link, redirect, useRouter } from '@tanstack/react-router'
import { useState } from 'react'
import { authErrorMessage, safeRedirect, validateRedirectSearch } from '../../../utils/redirect'
import { homeFor } from '../../../utils/guards'

export const Route = createFileRoute('/_app/register/')({
  validateSearch: validateRedirectSearch,
  beforeLoad: ({ context, search }) => {
    const user = context.auth.getUser()
    if (user) {
      throw redirect({ href: safeRedirect(search.redirect, homeFor(user)) })
    }
  },
  component: Register,
})

/*
 * Sign-up happens on the identity provider, not here.
 *
 * The old form on this page asked people to choose their own role, which would have let anyone
 * register as a Restaurant or a Platform Admin. Roles now come from SecurityManagement: a new
 * account gets Consumer, and anything more is granted by an administrator.
 */
function Register() {
  const { signIn } = useAuth()
  const router = useRouter()
  const { redirect: redirectTo } = Route.useSearch()
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  const startSignUp = async () => {
    setError(null)
    setPending(true)
    try {
      // The POC server has no separate sign-up URL, so this lands on its sign-in page, which
      // carries a "Register as a new user" link. Entra External ID has a real sign-up flow.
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

  return (
    <section className="narrow">
      <h1>Create an account</h1>
      <p>
        SmartBite accounts are created on our secure sign-in page. You will be taken there now, and
        brought straight back afterwards.
      </p>
      <p className="muted">
        New accounts start as a customer. If you run a restaurant, cook from home or want to deliver,
        an administrator can upgrade your account once you have signed up.
      </p>

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}

      <button type="button" className="button" disabled={pending} onClick={startSignUp}>
        {pending ? 'Redirecting…' : 'Continue to sign up'}
      </button>

      <p className="muted">
        Already have an account?{' '}
        <Link to="/login" search={{ redirect: redirectTo }}>
          Log in
        </Link>
      </p>
    </section>
  )
}
