export const PENDING_EXPIRY_MINUTES = 20
export const TIMEZONE = 'Asia/Kolkata'
export const BUSINESS_DAY_START_HOUR = 5

export function businessDayStart(): Date {
  const now = new Date()
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
  const parts = formatter.formatToParts(now)
  const year = Number(parts.find((p) => p.type === 'year')?.value ?? '2024')
  const month = Number(parts.find((p) => p.type === 'month')?.value ?? '1') - 1
  const day = Number(parts.find((p) => p.type === 'day')?.value ?? '1')
  const hour = Number(parts.find((p) => p.type === 'hour')?.value ?? '0')
  const minute = Number(parts.find((p) => p.type === 'minute')?.value ?? '0')

  let start = new Date(Date.UTC(year, month, day, BUSINESS_DAY_START_HOUR, 0, 0))
  if (hour < BUSINESS_DAY_START_HOUR) {
    start.setUTCDate(start.getUTCDate() - 1)
  }
  return start
}

export function pendingExpiryMs(): number {
  return PENDING_EXPIRY_MINUTES * 60 * 1000
}