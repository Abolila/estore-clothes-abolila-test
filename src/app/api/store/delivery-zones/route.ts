import { NextResponse } from 'next/server'
import { prisma } from '@/lib/db'

/** Public list of active delivery zones and cities for checkout */
export async function GET() {
  try {
    const zones = await prisma.deliveryZone.findMany({
      where: { isActive: true },
      include: {
        cities: { where: { isActive: true }, orderBy: { nameEn: 'asc' } },
      },
      orderBy: { rate: 'asc' },
    })
    return NextResponse.json({ zones })
  } catch (error) {
    console.error('Delivery zones GET error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}