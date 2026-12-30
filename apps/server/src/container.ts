/**
 * Set only by the Dockerfile. The container then replaces the macOS sandbox:
 * compose.yaml removes network access, privileges and writable storage.
 */
export const containerized =
  process.platform === 'linux' && process.env.PROTOFORGE_CONTAINER === '1'
