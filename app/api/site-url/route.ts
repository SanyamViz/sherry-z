import { NextResponse } from 'next/server'
import { getSiteUrl } from '@/lib/site-url'

export async function GET() {
  try {
    const url = getSiteUrl()
    return NextResponse.json({ url })
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Invalid site URL configuration'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}