import { useAuth } from '@smartbite/auth'
import { useRouter } from '@tanstack/react-router'

/** Signed-in user + sign out, for use on the dark backdrop (headers, sidebars, top bars) */
export function AccountMenu() {
  const { user, signOut } = useAuth()
  const router = useRouter()

  if (!user) return null

  const onSignOut = async () => {
    // Redirects to the identity provider to end its session too, so nothing after this runs
    // outside mock mode.
    await signOut()
    // Re-run route guards so a protected page the user is on redirects away
    await router.invalidate()
  }

  return (
    <div className="account-menu">
      <span>
        {user.name}
        <small>{user.roles.join(' · ')}</small>
      </span>
      <button type="button" onClick={onSignOut}>
        Sign out
      </button>
    </div>
  )
}
