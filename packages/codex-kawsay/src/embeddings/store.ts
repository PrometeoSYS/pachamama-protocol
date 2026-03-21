/**
 * Embedding Store - Vector storage for semantic search
 *
 * Stores lore entries with embeddings for finding related content.
 */

import OpenAI from 'openai'
import { LoreEntry } from '../types'

export interface EmbeddingResult {
  entry: LoreEntry
  similarity: number
}

export class EmbeddingStore {
  private openai: OpenAI | null = null
  private entries: Map<string, LoreEntry> = new Map()
  private embeddings: Map<string, number[]> = new Map()

  constructor() {
    const apiKey = process.env.OPENAI_API_KEY
    if (apiKey) {
      this.openai = new OpenAI({ apiKey })
    }
  }

  /**
   * Add a lore entry to the store
   */
  async add(entry: LoreEntry): Promise<void> {
    this.entries.set(entry.id, entry)

    if (this.openai) {
      const embedding = await this.createEmbedding(entry.content)
      this.embeddings.set(entry.id, embedding)
      entry.embedding = embedding
    }
  }

  /**
   * Search for similar entries
   */
  async search(query: string, limit = 10): Promise<EmbeddingResult[]> {
    if (!this.openai) {
      // Fallback to keyword search
      return this.keywordSearch(query, limit)
    }

    const queryEmbedding = await this.createEmbedding(query)
    const results: EmbeddingResult[] = []

    for (const [id, embedding] of this.embeddings) {
      const entry = this.entries.get(id)
      if (!entry) continue

      const similarity = this.cosineSimilarity(queryEmbedding, embedding)
      results.push({ entry, similarity })
    }

    return results
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, limit)
  }

  /**
   * Find entries by lineage
   */
  findByLineage(lineage: string): LoreEntry[] {
    return Array.from(this.entries.values())
      .filter(e => e.lineage === lineage)
  }

  /**
   * Find entries by type
   */
  findByType(type: LoreEntry['type']): LoreEntry[] {
    return Array.from(this.entries.values())
      .filter(e => e.type === type)
  }

  /**
   * Get all entries
   */
  getAll(): LoreEntry[] {
    return Array.from(this.entries.values())
  }

  /**
   * Get entry by ID
   */
  get(id: string): LoreEntry | undefined {
    return this.entries.get(id)
  }

  /**
   * Remove entry
   */
  remove(id: string): boolean {
    this.embeddings.delete(id)
    return this.entries.delete(id)
  }

  /**
   * Get store stats
   */
  getStats(): {
    total: number
    byType: Record<string, number>
    byLineage: Record<string, number>
    hasEmbeddings: number
  } {
    const entries = Array.from(this.entries.values())

    const byType: Record<string, number> = {}
    const byLineage: Record<string, number> = {}

    for (const entry of entries) {
      byType[entry.type] = (byType[entry.type] || 0) + 1
      const lineage = entry.lineage || 'Universal'
      byLineage[lineage] = (byLineage[lineage] || 0) + 1
    }

    return {
      total: entries.length,
      byType,
      byLineage,
      hasEmbeddings: this.embeddings.size,
    }
  }

  /**
   * Export store data
   */
  export(): { entries: LoreEntry[]; embeddings: Record<string, number[]> } {
    return {
      entries: Array.from(this.entries.values()),
      embeddings: Object.fromEntries(this.embeddings),
    }
  }

  /**
   * Import store data
   */
  import(data: { entries: LoreEntry[]; embeddings?: Record<string, number[]> }): void {
    for (const entry of data.entries) {
      this.entries.set(entry.id, entry)
    }

    if (data.embeddings) {
      for (const [id, embedding] of Object.entries(data.embeddings)) {
        this.embeddings.set(id, embedding)
      }
    }
  }

  private async createEmbedding(text: string): Promise<number[]> {
    if (!this.openai) {
      throw new Error('OpenAI not configured')
    }

    const response = await this.openai.embeddings.create({
      model: 'text-embedding-3-small',
      input: text,
    })

    return response.data[0].embedding
  }

  private cosineSimilarity(a: number[], b: number[]): number {
    if (a.length !== b.length) return 0

    let dotProduct = 0
    let normA = 0
    let normB = 0

    for (let i = 0; i < a.length; i++) {
      dotProduct += a[i] * b[i]
      normA += a[i] * a[i]
      normB += b[i] * b[i]
    }

    const denominator = Math.sqrt(normA) * Math.sqrt(normB)
    return denominator === 0 ? 0 : dotProduct / denominator
  }

  private keywordSearch(query: string, limit: number): EmbeddingResult[] {
    const keywords = query.toLowerCase().split(/\s+/)
    const results: EmbeddingResult[] = []

    for (const entry of this.entries.values()) {
      const text = `${entry.title} ${entry.content} ${entry.tags.join(' ')}`.toLowerCase()
      let matches = 0

      for (const keyword of keywords) {
        if (text.includes(keyword)) matches++
      }

      if (matches > 0) {
        results.push({
          entry,
          similarity: matches / keywords.length,
        })
      }
    }

    return results
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, limit)
  }
}

// Singleton instance
let storeInstance: EmbeddingStore | null = null

export function getEmbeddingStore(): EmbeddingStore {
  if (!storeInstance) {
    storeInstance = new EmbeddingStore()
  }
  return storeInstance
}
