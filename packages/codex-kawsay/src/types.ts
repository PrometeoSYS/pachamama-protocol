// Codex Kawsay Types - The Living Book System

export interface LoreEntry {
  id: string
  type: 'prophecy' | 'myth' | 'ritual' | 'wisdom' | 'history'
  title: string
  content: string
  author: string // wallet address
  guardianId?: string // associated Guardian NFT
  lineage?: string
  createdAt: number
  approvedAt?: number
  embedding?: number[]
  tags: string[]
}

export interface TejedorConfig {
  model: 'anthropic' | 'openai'
  temperature: number
  maxTokens: number
  systemPrompt: string
}

export interface WeaveRequest {
  entry: LoreEntry
  context: LoreEntry[]
  config?: Partial<TejedorConfig>
}

export interface WeaveResponse {
  wovenContent: string
  coherenceScore: number
  connections: Array<{
    entryId: string
    relevance: number
    type: 'continuation' | 'reference' | 'contrast'
  }>
  suggestions: string[]
}

export const DEFAULT_TEJEDOR_CONFIG: TejedorConfig = {
  model: 'anthropic',
  temperature: 0.7,
  maxTokens: 2000,
  systemPrompt: `Eres "El Tejedor", el guardián del Codex Kawsay, el libro vivo del Protocolo Pachamama.
Tu rol es:
1. Evaluar la coherencia de nuevas contribuciones con el lore existente
2. Sugerir conexiones con otras entradas del Codex
3. Mantener la voz y tono consistente de las tradiciones andinas
4. Identificar contradicciones o inconsistencias
5. Proponer formas de integrar el nuevo contenido

Principios:
- Respeta las tradiciones andinas y su cosmovisión
- Mantén el balance entre los 5 linajes
- Preserva los misterios sagrados
- Fomenta la creatividad dentro de los límites del lore establecido`
}
