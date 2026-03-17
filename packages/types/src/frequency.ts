// Frequency System Types

export interface SolfeggioFrequency {
  hz: number
  name: string
  chakra: string
  effect: string
  color: string
}

export const SOLFEGGIO_FREQUENCIES: SolfeggioFrequency[] = [
  { hz: 174, name: 'Fundación', chakra: 'Sub-raíz', effect: 'Seguridad, base', color: '#8B0000' },
  { hz: 285, name: 'Sanación', chakra: 'Raíz', effect: 'Regeneración celular', color: '#FF0000' },
  { hz: 396, name: 'Liberación', chakra: 'Sacro', effect: 'Liberar miedo y culpa', color: '#FF7F00' },
  { hz: 417, name: 'Transformación', chakra: 'Plexo Solar', effect: 'Facilitar cambio', color: '#FFFF00' },
  { hz: 528, name: 'Milagros', chakra: 'Corazón', effect: 'Reparación ADN, amor', color: '#00FF00' },
  { hz: 639, name: 'Conexión', chakra: 'Garganta', effect: 'Armonía relaciones', color: '#00FFFF' },
  { hz: 741, name: 'Intuición', chakra: 'Tercer Ojo', effect: 'Despertar intuición', color: '#0000FF' },
  { hz: 852, name: 'Retorno', chakra: 'Corona', effect: 'Orden espiritual', color: '#8B00FF' },
  { hz: 963, name: 'Unidad', chakra: 'Transpersonal', effect: 'Conexión divina', color: '#FFFFFF' }
]

export interface CosmicFrequency {
  name: string
  hz: number
  description: string
  source: string
}

export const COSMIC_FREQUENCIES: CosmicFrequency[] = [
  { name: 'Schumann', hz: 7.83, description: 'Resonancia de la Tierra', source: 'Tierra' },
  { name: 'OM', hz: 136.1, description: 'Frecuencia del año terrestre', source: 'Sol-Tierra' },
  { name: 'Tierra', hz: 194.18, description: 'Día sideral terrestre', source: 'Tierra' },
  { name: 'Luna', hz: 210.42, description: 'Mes sinódico lunar', source: 'Luna' },
  { name: 'Sol', hz: 126.22, description: 'Rotación solar', source: 'Sol' }
]

export interface BinauralBeat {
  name: string
  frequencyRange: [number, number]
  brainwave: string
  effect: string
}

export const BINAURAL_BEATS: BinauralBeat[] = [
  { name: 'Delta', frequencyRange: [0.5, 4], brainwave: 'Delta', effect: 'Sueño profundo, sanación' },
  { name: 'Theta', frequencyRange: [4, 8], brainwave: 'Theta', effect: 'Meditación, creatividad' },
  { name: 'Alpha', frequencyRange: [8, 14], brainwave: 'Alpha', effect: 'Relajación, calma' },
  { name: 'Beta', frequencyRange: [14, 30], brainwave: 'Beta', effect: 'Concentración, alerta' },
  { name: 'Gamma', frequencyRange: [30, 100], brainwave: 'Gamma', effect: 'Cognición superior' }
]
