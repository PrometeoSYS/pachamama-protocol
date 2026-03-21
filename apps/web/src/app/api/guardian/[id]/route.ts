/**
 * Guardian Rendering API
 *
 * Fetches Guardian DNA from SUI blockchain and renders image dynamically.
 *
 * GET /api/guardian/{objectId}         → Returns SVG
 * GET /api/guardian/{objectId}?format=svg  → Returns SVG
 * GET /api/guardian/{objectId}?format=json → Returns traits JSON
 */

import { NextRequest, NextResponse } from 'next/server'
import { getObject } from '@/lib/sui-client'
import { dnaToTraits, type ProTraits } from '@/lib/dna-to-traits'

// Import renderer from art-engine
import { renderSVG } from '@pachamama/art-engine'

interface RouteParams {
  params: Promise<{ id: string }>
}

export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const { id: objectId } = await params
    const format = request.nextUrl.searchParams.get('format') || 'svg'

    // Validate object ID format
    if (!objectId.startsWith('0x') || objectId.length < 10) {
      return NextResponse.json(
        { error: 'Invalid object ID format' },
        { status: 400 }
      )
    }

    // Fetch Guardian from SUI blockchain
    const response = await getObject(objectId)

    if (!response.data?.content?.fields) {
      return NextResponse.json(
        { error: 'Guardian not found' },
        { status: 404 }
      )
    }

    const fields = response.data.content.fields as Record<string, unknown>

    // Extract DNA (stored as vector<u8> which comes as array of numbers)
    const rawDna = fields.dna
    if (!Array.isArray(rawDna) || rawDna.length !== 64 || !rawDna.every(b => typeof b === 'number')) {
      return NextResponse.json(
        { error: 'Invalid DNA data' },
        { status: 400 }
      )
    }
    const dnaArray = rawDna as number[]

    // Extract other Guardian fields
    const guardianId = Number(fields.token_id ?? 0)
    const generation = Number(fields.generation ?? 0)
    // Evolution stage is derived from level (1=Seed, 2=Sprout, etc.)
    const level = Number(fields.level ?? 1)
    const evolutionStage = Math.max(0, level - 1)

    // Convert DNA to visual traits
    const traits = dnaToTraits(dnaArray, guardianId, generation, evolutionStage)

    // Return based on format
    if (format === 'json') {
      return NextResponse.json({
        objectId,
        guardianId,
        traits,
        dna: dnaArray.map(b => b.toString(16).padStart(2, '0')).join(''),
      })
    }

    // Render SVG
    const svg = renderSVG(traits as ProTraits)

    return new NextResponse(svg, {
      headers: {
        'Content-Type': 'image/svg+xml',
        'Cache-Control': 'public, max-age=31536000, immutable', // Cache forever (DNA is immutable)
      },
    })
  } catch (error) {
    console.error('Guardian render error:', error)

    // Return a placeholder SVG on error
    const errorSvg = generateErrorSVG('Error loading Guardian')

    return new NextResponse(errorSvg, {
      status: 500,
      headers: {
        'Content-Type': 'image/svg+xml',
        'Cache-Control': 'no-cache',
      },
    })
  }
}

/**
 * Generate a simple error placeholder SVG
 */
function generateErrorSVG(message: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 36" shape-rendering="crispEdges">
  <rect width="36" height="36" fill="#1a1a24"/>
  <text x="18" y="16" text-anchor="middle" fill="#666" font-size="4" font-family="sans-serif">?</text>
  <text x="18" y="24" text-anchor="middle" fill="#444" font-size="2" font-family="sans-serif">${message}</text>
</svg>`
}
