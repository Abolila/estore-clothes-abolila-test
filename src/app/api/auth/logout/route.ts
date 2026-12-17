/**
 * @fileoverview Logout API endpoint
 * 
 * POST /api/auth/logout
 * 
 * Response:
 * - 200: { success: true }
 * 
 * @module api/auth/logout
 */

import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { deleteSession } from '@/lib/auth'

export async function POST() {
  try {
    const cookieStore = await cookies()
    const token = cookieStore.get('admin_session')?.value

    if (token) {
      await deleteSession(token)
    }

    cookieStore.delete('admin_session')

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Logout error:', error)
    return NextResponse.json({ success: true })
  }
}
