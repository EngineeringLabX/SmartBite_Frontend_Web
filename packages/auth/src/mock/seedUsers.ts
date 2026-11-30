import type { AuthUser } from '@smartbite/types'

/**
 * Demo accounts for offline UI work (VITE_AUTH_MODE=mock) and the dev user switcher.
 *
 * There are no passwords here any more. The real backend never lets this app see a password, so the
 * mock does not pretend to check one — picking an account signs you straight in.
 */
export const SEED_USERS: AuthUser[] = [
  {
    id: '1',
    subjectId: 'mock-consumer',
    name: 'Demo Consumer',
    email: 'consumer@smartbite.test',
    roles: ['Consumer'],
  },
  {
    id: '2',
    subjectId: 'mock-restaurant',
    name: 'Demo Restaurant',
    email: 'restaurant@smartbite.test',
    roles: ['Restaurant', 'Consumer'],
  },
  {
    id: '3',
    subjectId: 'mock-chef',
    name: 'Demo Home-Chef',
    email: 'chef@smartbite.test',
    roles: ['Home-Chef', 'Consumer'],
  },
  {
    id: '4',
    subjectId: 'mock-rider',
    name: 'Demo Rider',
    email: 'rider@smartbite.test',
    roles: ['Delivery Partner'],
  },
  {
    id: '5',
    subjectId: 'mock-admin',
    name: 'Demo Admin',
    email: 'admin@smartbite.test',
    roles: ['Platform Admin', 'SecurityAdmin', 'Consumer'],
  },
]
