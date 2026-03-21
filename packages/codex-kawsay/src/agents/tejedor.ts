/**
 * El Tejedor - The Weaver AI Agent
 *
 * Core AI agent for the Codex Kawsay system.
 * Evaluates, weaves, and connects lore contributions.
 */

import Anthropic from '@anthropic-ai/sdk'
import OpenAI from 'openai'
import {
  LoreEntry,
  TejedorConfig,
  WeaveRequest,
  WeaveResponse,
  DEFAULT_TEJEDOR_CONFIG,
} from '../types'

export class Tejedor {
  private anthropic: Anthropic | null = null
  private openai: OpenAI | null = null
  private config: TejedorConfig

  constructor(config?: Partial<TejedorConfig>) {
    this.config = { ...DEFAULT_TEJEDOR_CONFIG, ...config }
    this.initClients()
  }

  private initClients() {
    const anthropicKey = process.env.ANTHROPIC_API_KEY
    const openaiKey = process.env.OPENAI_API_KEY

    if (anthropicKey) {
      this.anthropic = new Anthropic({ apiKey: anthropicKey })
    }

    if (openaiKey) {
      this.openai = new OpenAI({ apiKey: openaiKey })
    }
  }

  /**
   * Weave a new lore entry into the existing Codex
   */
  async weave(request: WeaveRequest): Promise<WeaveResponse> {
    const { entry, context, config } = request
    const mergedConfig = { ...this.config, ...config }

    const contextSummary = this.buildContextSummary(context)
    const prompt = this.buildWeavePrompt(entry, contextSummary)

    const response = await this.generate(prompt, mergedConfig)
    return this.parseWeaveResponse(response, context)
  }

  /**
   * Evaluate a new entry for coherence
   */
  async evaluate(entry: LoreEntry, context: LoreEntry[]): Promise<{
    score: number
    issues: string[]
    suggestions: string[]
  }> {
    const contextSummary = this.buildContextSummary(context)
    const prompt = this.buildEvaluatePrompt(entry, contextSummary)

    const response = await this.generate(prompt, this.config)
    return this.parseEvaluateResponse(response)
  }

  /**
   * Generate a prophecy or wisdom based on context
   */
  async generateWisdom(
    lineage: string,
    theme: string,
    context: LoreEntry[]
  ): Promise<string> {
    const contextSummary = this.buildContextSummary(context.filter(e => e.lineage === lineage))

    const prompt = `Como El Tejedor del Codex Kawsay, genera una sabiduría o profecía para el linaje ${lineage}.

Tema: ${theme}

Contexto del linaje:
${contextSummary}

Genera una entrada de sabiduría que:
1. Sea coherente con el lore existente del linaje
2. Use lenguaje poético y simbólico andino
3. Contenga una enseñanza o revelación
4. Tenga entre 100-200 palabras

Responde SOLO con el texto de la sabiduría, sin explicaciones.`

    return this.generate(prompt, { ...this.config, temperature: 0.8 })
  }

  /**
   * Find connections between entries
   */
  async findConnections(
    entry: LoreEntry,
    candidates: LoreEntry[]
  ): Promise<Array<{ entryId: string; relevance: number; type: string }>> {
    const prompt = `Analiza la siguiente entrada del Codex Kawsay y encuentra conexiones con las entradas candidatas.

NUEVA ENTRADA:
Título: ${entry.title}
Tipo: ${entry.type}
Linaje: ${entry.lineage || 'Universal'}
Contenido: ${entry.content}

ENTRADAS CANDIDATAS:
${candidates.map((c, i) => `[${i}] ${c.title} (${c.type}, ${c.lineage || 'Universal'}): ${c.content.slice(0, 200)}...`).join('\n\n')}

Responde en JSON con el formato:
{
  "connections": [
    { "index": 0, "relevance": 0.9, "type": "continuation", "reason": "..." },
    ...
  ]
}

Solo incluye conexiones con relevancia > 0.5. Tipos: continuation, reference, contrast.`

    const response = await this.generate(prompt, { ...this.config, temperature: 0.3 })

    try {
      const parsed = JSON.parse(response)
      return parsed.connections.map((c: { index: number; relevance: number; type: string }) => ({
        entryId: candidates[c.index]?.id ?? '',
        relevance: c.relevance,
        type: c.type,
      })).filter((c: { entryId: string }) => c.entryId)
    } catch {
      return []
    }
  }

  private async generate(prompt: string, config: TejedorConfig): Promise<string> {
    if (config.model === 'anthropic' && this.anthropic) {
      const response = await this.anthropic.messages.create({
        model: 'claude-sonnet-4-20250514',
        max_tokens: config.maxTokens,
        temperature: config.temperature,
        system: config.systemPrompt,
        messages: [{ role: 'user', content: prompt }],
      })

      const textBlock = response.content.find(block => block.type === 'text')
      return textBlock?.type === 'text' ? textBlock.text : ''
    }

    if (config.model === 'openai' && this.openai) {
      const response = await this.openai.chat.completions.create({
        model: 'gpt-4-turbo-preview',
        max_tokens: config.maxTokens,
        temperature: config.temperature,
        messages: [
          { role: 'system', content: config.systemPrompt },
          { role: 'user', content: prompt },
        ],
      })

      return response.choices[0]?.message?.content ?? ''
    }

    throw new Error('No AI provider configured. Set ANTHROPIC_API_KEY or OPENAI_API_KEY.')
  }

  private buildContextSummary(entries: LoreEntry[]): string {
    if (entries.length === 0) return 'No hay entradas previas en el Codex.'

    const grouped = entries.reduce((acc, entry) => {
      const key = entry.lineage || 'Universal'
      if (!acc[key]) acc[key] = []
      acc[key].push(entry)
      return acc
    }, {} as Record<string, LoreEntry[]>)

    return Object.entries(grouped)
      .map(([lineage, items]) => {
        const summary = items.slice(0, 3).map(e => `- ${e.title}: ${e.content.slice(0, 100)}...`).join('\n')
        return `## ${lineage} (${items.length} entradas)\n${summary}`
      })
      .join('\n\n')
  }

  private buildWeavePrompt(entry: LoreEntry, contextSummary: string): string {
    return `Evalúa y teje la siguiente nueva contribución al Codex Kawsay.

NUEVA CONTRIBUCIÓN:
Título: ${entry.title}
Tipo: ${entry.type}
Autor: ${entry.author.slice(0, 8)}...
Linaje: ${entry.lineage || 'Universal'}
Contenido:
${entry.content}

CONTEXTO DEL CODEX:
${contextSummary}

Analiza y responde en JSON:
{
  "wovenContent": "Versión mejorada/editada del contenido que se integra mejor con el lore existente",
  "coherenceScore": 0.85,
  "connections": ["ids de entradas relacionadas si las conoces"],
  "suggestions": ["Sugerencias para mejorar la coherencia"]
}

El coherenceScore debe reflejar qué tan bien encaja con el lore existente (0-1).`
  }

  private buildEvaluatePrompt(entry: LoreEntry, contextSummary: string): string {
    return `Evalúa la coherencia de esta contribución con el Codex Kawsay existente.

CONTRIBUCIÓN A EVALUAR:
Título: ${entry.title}
Tipo: ${entry.type}
Linaje: ${entry.lineage || 'Universal'}
Contenido: ${entry.content}

CONTEXTO:
${contextSummary}

Responde en JSON:
{
  "score": 0.85,
  "issues": ["Lista de problemas de coherencia"],
  "suggestions": ["Sugerencias de mejora"]
}`
  }

  private parseWeaveResponse(response: string, context: LoreEntry[]): WeaveResponse {
    try {
      const parsed = JSON.parse(response)
      return {
        wovenContent: parsed.wovenContent || '',
        coherenceScore: Math.min(1, Math.max(0, parsed.coherenceScore || 0.5)),
        connections: (parsed.connections || []).map((id: string) => ({
          entryId: id,
          relevance: 0.7,
          type: 'reference' as const,
        })),
        suggestions: parsed.suggestions || [],
      }
    } catch {
      return {
        wovenContent: '',
        coherenceScore: 0.5,
        connections: [],
        suggestions: ['Error parsing AI response'],
      }
    }
  }

  private parseEvaluateResponse(response: string): {
    score: number
    issues: string[]
    suggestions: string[]
  } {
    try {
      const parsed = JSON.parse(response)
      return {
        score: Math.min(1, Math.max(0, parsed.score || 0.5)),
        issues: parsed.issues || [],
        suggestions: parsed.suggestions || [],
      }
    } catch {
      return {
        score: 0.5,
        issues: ['Error parsing evaluation'],
        suggestions: [],
      }
    }
  }
}

// Singleton instance
let tejedorInstance: Tejedor | null = null

export function getTejedor(config?: Partial<TejedorConfig>): Tejedor {
  if (!tejedorInstance) {
    tejedorInstance = new Tejedor(config)
  }
  return tejedorInstance
}
