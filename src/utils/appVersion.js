/** App release version — injected from package.json at build time. */
export const APP_NAME = 'Expin'
export const APP_VERSION = import.meta.env.VITE_APP_VERSION || '0.0.0'

export function formatAppVersion(version = APP_VERSION) {
  return version.startsWith('v') ? version : `v${version}`
}
