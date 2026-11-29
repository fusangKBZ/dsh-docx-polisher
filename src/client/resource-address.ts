/**
 * Parses DSH right-sidebar file resource addresses (`dsh-resource://file/...`)
 * without importing internal host packages so the client bundle remains pure.
 */
export const FILE_ADDRESS_PREFIX = 'dsh-resource://file/'

export type ParsedFileAddress =
  | { scope: 'session'; sessionId: string; path: string }
  | { scope: 'absolute'; path: string }

function isDriveSegment(segment: string | undefined): boolean {
  return segment !== undefined && /^[A-Za-z]:$/.test(segment)
}

export function parseFileAddress(address: string): ParsedFileAddress | undefined {
  try {
    if (!address || !address.startsWith(FILE_ADDRESS_PREFIX)) return undefined
    const end = address.search(/[?#]/)
    const raw = address.slice(FILE_ADDRESS_PREFIX.length, end === -1 ? undefined : end)
    const [scope, ...rest] = raw.split('/')
    if (scope === 'session') {
      const [id, ...segments] = rest
      if (!id || segments.length === 0) return undefined
      const decoded = segments.map(decodeURIComponent)
      // Preserve Windows drive letter (`D:/...`) or leading `/` for absolute paths inside session scope
      const joined = decoded.join('/')
      const normalizedPath = joined.startsWith('/') || isDriveSegment(decoded[0])
        ? joined
        : joined
      return {
        scope: 'session',
        sessionId: decodeURIComponent(id),
        path: normalizedPath,
      }
    }
    if (scope === 'absolute') {
      const unc = rest[0] === '' && rest.length > 1
      const segments = (unc ? rest.slice(1) : rest).map(decodeURIComponent)
      if (segments.length === 0 || segments[0] === '') return undefined
      if (unc) return { scope: 'absolute', path: `//${segments.join('/')}` }
      return {
        scope: 'absolute',
        path: isDriveSegment(segments[0]) ? segments.join('/') : `/${segments.join('/')}`,
      }
    }
    return undefined
  } catch {
    return undefined
  }
}

export function fileAddressBasename(address: string): string {
  const parsed = parseFileAddress(address)
  const target = parsed?.path ?? address
  const segments = target.split(/[\\/]/).filter(Boolean)
  return segments[segments.length - 1] ?? address
}
