import { describe, it, expect } from 'vitest'
import {
  LINEAGES,
  LINEAGES_ARRAY,
  LINEAGE_NAMES,
  getLineageById,
  getLineageByName,
  getLineageColor,
  getLineageIcon,
} from './lineages'

describe('LINEAGES', () => {
  it('has all 5 lineages', () => {
    expect(Object.keys(LINEAGES)).toHaveLength(5)
  })

  it('has correct lineage names', () => {
    expect(LINEAGE_NAMES).toContain('ALTUS')
    expect(LINEAGE_NAMES).toContain('UMBRA')
    expect(LINEAGE_NAMES).toContain('IGNIS')
    expect(LINEAGE_NAMES).toContain('LOTUS')
    expect(LINEAGE_NAMES).toContain('AMARU')
  })

  it('each lineage has required properties', () => {
    LINEAGES_ARRAY.forEach((lineage) => {
      expect(lineage).toHaveProperty('id')
      expect(lineage).toHaveProperty('name')
      expect(lineage).toHaveProperty('color')
      expect(lineage).toHaveProperty('bgClass')
      expect(lineage).toHaveProperty('textClass')
      expect(lineage).toHaveProperty('icon')
      expect(lineage).toHaveProperty('rarity')
      expect(lineage).toHaveProperty('weight')
      expect(lineage).toHaveProperty('description')
    })
  })

  it('weights sum to 100', () => {
    const totalWeight = LINEAGES_ARRAY.reduce((sum, l) => sum + l.weight, 0)
    expect(totalWeight).toBe(100)
  })

  it('ids are sequential from 0', () => {
    const ids = LINEAGES_ARRAY.map((l) => l.id).sort((a, b) => a - b)
    expect(ids).toEqual([0, 1, 2, 3, 4])
  })
})

describe('getLineageById', () => {
  it('returns correct lineage for valid id', () => {
    expect(getLineageById(0)?.name).toBe('ALTUS')
    expect(getLineageById(1)?.name).toBe('UMBRA')
    expect(getLineageById(2)?.name).toBe('IGNIS')
    expect(getLineageById(3)?.name).toBe('LOTUS')
    expect(getLineageById(4)?.name).toBe('AMARU')
  })

  it('returns undefined for invalid id', () => {
    expect(getLineageById(5)).toBeUndefined()
    expect(getLineageById(-1)).toBeUndefined()
  })
})

describe('getLineageByName', () => {
  it('returns correct lineage for valid name', () => {
    expect(getLineageByName('ALTUS')?.id).toBe(0)
    expect(getLineageByName('AMARU')?.id).toBe(4)
  })

  it('is case insensitive', () => {
    expect(getLineageByName('altus')?.name).toBe('ALTUS')
    expect(getLineageByName('Ignis')?.name).toBe('IGNIS')
  })

  it('returns undefined for invalid name', () => {
    expect(getLineageByName('INVALID')).toBeUndefined()
  })
})

describe('getLineageColor', () => {
  it('returns color for valid lineage', () => {
    expect(getLineageColor('ALTUS')).toBe('#87ceeb')
    expect(getLineageColor('AMARU')).toBe('#00ff88')
  })

  it('returns default white for invalid lineage', () => {
    expect(getLineageColor('INVALID')).toBe('#ffffff')
  })
})

describe('getLineageIcon', () => {
  it('returns icon for valid lineage', () => {
    expect(getLineageIcon('ALTUS')).toBe('🌤️')
    expect(getLineageIcon('AMARU')).toBe('🐍')
  })

  it('returns default llama for invalid lineage', () => {
    expect(getLineageIcon('INVALID')).toBe('🦙')
  })
})
