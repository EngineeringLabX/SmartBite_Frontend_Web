import { DEMO_ACCOUNTS, useAuth } from '@smartbite/auth'
import { useRouter } from '@tanstack/react-router'
import type { ChangeEvent } from 'react'
import { homeFor } from '../utils/guards'
import styles from './DevUserSwitcher.module.css'

/**
 * DEV + MOCK ONLY — one-click sign-in as any demo account, to test each portal without a backend.
 *
 * Rendered only when import.meta.env.DEV AND VITE_AUTH_MODE=mock (see __root.tsx), so it cannot
 * reach production and cannot be used against a real identity provider: there are no passwords to
 * replay, because sign-in happens on the provider's own page.
 */
export function DevUserSwitcher() {
  const { user, signIn, signOut } = useAuth()
  const router = useRouter()

  const switchUser = async (e: ChangeEvent<HTMLSelectElement>) => {
    const account = DEMO_ACCOUNTS.find((a) => a.email === e.target.value)
    if (!account) {
      await signOut()
      await router.invalidate()
      return
    }

    await signIn({ loginHint: account.email })
    await router.invalidate()
    await router.navigate({ to: homeFor(account) })
  }

  return (
    <label className={styles.switcher}>
      DEV user
      <select value={user?.email ?? ''} onChange={switchUser}>
        <option value="">Signed out</option>
        {DEMO_ACCOUNTS.map((a) => (
          <option key={a.email} value={a.email}>
            {a.roles[0]} — {a.name}
          </option>
        ))}
      </select>
    </label>
  )
}
