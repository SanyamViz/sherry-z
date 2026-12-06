export function getSiteUrl(): string {
  const raw = process.env.NEXT_PUBLIC_SITE_URL
  if (!raw) {
    throw new Error('NEXT_PUBLIC_SITE_URL is not set')
  }
  try {
    const url = new URL(raw)
    url.protocol = 'https:'
    url.host = url.host.replace(/^www\./, '')
    url.pathname = url.pathname.replace(/\/$/, '')
    url.search = ''
    url.hash = ''
    if (url.host.endsWith('.vercel.app')) {
      const parts = url.host.split('.')
      if (parts.length > 2) {
        throw new Error(`Invalid vercel.app host: ${url.host} (contains extra subdomain)`)
      }
    }
    return url.toString()
  } catch (e) {
    if (e instanceof Error && e.message.includes('Invalid vercel.app host')) throw e
    throw new Error(`Invalid NEXT_PUBLIC_SITE_URL: ${raw}`)
  }
}

export function buildTableUrl(tableNo: number): string {
  return `${getSiteUrl()}/t/${tableNo}`
}