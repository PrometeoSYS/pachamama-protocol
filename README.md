# PACHAMAMA PROTOCOL

## El Juego de la Consciencia Universal

> "No es un juego que juegas. Es una practica que te transforma."

NFTs 8-bit evolutivos con ADN + Juego de aventura onchain basado en conocimiento ancestral verificado cientificamente.

---

## Vision

Crear un proyecto NFT y juego de nivel mundial que:

- **Preserve** conocimiento ancestral de multiples culturas en la blockchain
- **Transforme** a los jugadores a traves de aventura y practicas reales
- **Innove** con NFTs dinamicos que evolucionan (ADN unico)
- **Escale** usando SUI - la blockchain mas avanzada para gaming
- **Dure** en el tiempo gracias a almacenamiento 100% onchain

---

## Por Que SUI?

| Caracteristica | SUI | Otras Chains |
|----------------|-----|--------------|
| NFTs Dinamicos | **NATIVO** | Hacks/workarounds |
| TPS | **297,000** | 30-3,000 |
| Costo transaccion | **$0.002** | $0.01-$50 |
| Storage onchain | **100x mas barato** | Caro o imposible |
| Gaming projects | **70+ activos** | Variable |
| NFTs minteados | **52 millones+** | - |

---

## Stack Tecnologico

```
┌─────────────────────────────────────────────────────────────┐
│                    ARQUITECTURA SUI                         │
├─────────────────────────────────────────────────────────────┤
│  CAPA 1: Frontend                                           │
│  - React/Next.js                                            │
│  - Sui Wallet Kit (zkLogin disponible)                      │
│  - UX Web2 con seguridad Web3                               │
├─────────────────────────────────────────────────────────────┤
│  CAPA 2: Smart Contracts (Move)                             │
│  - NFTs como objetos nativos                                │
│  - Dynamic Fields para evolucion                            │
│  - Kiosk Standard para royalties                            │
├─────────────────────────────────────────────────────────────┤
│  CAPA 3: SUI Network                                        │
│  - 297,000 TPS con Mysticeti V2                             │
│  - Finality 400ms                                           │
│  - Storage onchain barato                                   │
├─────────────────────────────────────────────────────────────┤
│  CAPA 4: On-Demand Rendering (NO IPFS/Walrus necesario)     │
│  - Imagenes renderizan desde DNA en blockchain              │
│  - SVG animado procedural (breathing, blink, glow)          │
│  - Cache inmutable (DNA nunca cambia)                       │
│  - API: /api/guardian/{objectId}                            │
└─────────────────────────────────────────────────────────────┘
```

---

## Caracteristicas Principales

### NFTs 8-bit con ADN (Guardianes)

```move
// Cada Guardian tiene ADN unico que determina su evolucion
struct Guardian has key, store {
    id: UID,
    lineage: u8,        // Kuntur, Balam, Long, Padma, Amaru
    level: u8,          // 1-6
    dna: vector<u8>,    // ADN unico (32 bytes)
    elements: Elements, // Tierra, Aire, Fuego, Agua, Eter
    traits: vector<Trait>,
}

// El NFT EVOLUCIONA sin re-mint
public fun evolve(guardian: &mut Guardian, experience: u64) {
    // Cambios dinamicos en el mismo objeto
    guardian.level = calculate_new_level(guardian, experience);
    update_visual_traits(guardian);
}
```

- Arte pixel on-demand (SVG procedural desde DNA)
- 5 linajes basados en tradiciones ancestrales
- **ADN unico** que determina rasgos y evolucion
- **NFTs dinamicos nativos** - evolucionan sin crear nuevo token
- Kiosk Standard - royalties enforced

### Juego de Aventura

- **Antagonistas y combate** (no solo meditacion)
- Meditacion/afirmaciones para **recargar energia**
- 5 regiones basadas en tradiciones reales
- NPCs sabios con conocimiento verificado
- Sistema basado en ciencia, no supersticiones

### Sistema Economico (Ayni)

- $KAWSAY token de energia vital
- Basado en reciprocidad andina
- Anti-especulacion por diseno
- Valor en utilidad, no trading

---

## Documentacion

### Investigacion
- [Culturas Andinas](docs/research/01-ANDEAN-CULTURES.md)
- [Culturas Mesoamericanas](docs/research/02-MESOAMERICAN-CULTURES.md)
- [Filosofias Orientales](docs/research/03-EASTERN-PHILOSOPHY.md)
- [Ciencia de la Meditacion](docs/research/04-MEDITATION-SCIENCE.md)
- [Medicina Ancestral](docs/research/05-ANCESTRAL-MEDICINE.md)

### Diseno del Juego
- [Game Design Document](docs/game-design/GDD.md)
- [Sistema de Guardianes](docs/game-design/GUARDIANS.md)
- [Mundo y Regiones](docs/game-design/WORLD.md)
- [Mecanicas de Gameplay](docs/game-design/MECHANICS.md)
- [Economia (Tokenomics)](docs/game-design/TOKENOMICS.md)

### Tecnico
- [Arquitectura SUI](docs/technical/ARCHITECTURE.md)
- [Smart Contracts Move](docs/technical/CONTRACTS.md)

---

## Roadmap

### Fase 1: NFT Genesis - DEPLOYED TO TESTNET
- [x] Sistema de ADN (64 bytes)
- [x] Arte pixel procedural (SVG animado)
- [x] 16 modulos Move (249 tests)
- [x] Frontend pixel art (7 paginas)
- [x] Deploy a SUI Testnet
- [ ] Launch en Mainnet

### Fase 2: Ecosistema NFT
- [x] Kiosk + royalties (5%)
- [x] Sistema de breeding (Tinkuy)
- [x] Traits dinamicos (DNA → rendering)
- [ ] Comunidad activa

### Fase 3: El Juego
- [ ] Primera region (Tawantinsuyu)
- [ ] Sistema de combate/aventura
- [ ] NPCs y ensenanzas
- [ ] Meditacion como mecanica de recarga

### Fase 4: Expansion
- [ ] 5 regiones completas
- [ ] AI Agents para Guardianes
- [x] $KAWSAY token (implementado)
- [ ] Gobernanza

---

## Tech Stack

| Componente | Tecnologia |
|------------|------------|
| Blockchain | **SUI Network** |
| Lenguaje | **Move** |
| Frontend | Next.js 16, React 19, Tailwind v4 |
| Wallet | @mysten/dapp-kit-react |
| Images | On-demand rendering (DNA → SVG) |
| NFT Standard | Kiosk + Dynamic Fields |
| Marketplaces | Clutchy, TradePort, BlueMove |

---

## Links Utiles

- [SUI Documentation](https://docs.sui.io)
- [Move Language](https://move-language.github.io/move/)
- [SUI NFT Standards](https://blog.sui.io/nft-standards-royalties/)

---

## Contacto

Proyecto desarrollado por munay

---

## Licencia

Este proyecto preserva conocimiento ancestral de la humanidad.
El conocimiento es de todos. El codigo es open source.
