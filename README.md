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
│  CAPA 4: Walrus (Storage)                                   │
│  - Almacenamiento descentralizado                           │
│  - Arte 100% onchain                                        │
│  - Metadata verificable                                     │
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

- Arte pixel 100% onchain (SVG/Walrus)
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

### Fase 1: NFT Genesis (ACTUAL)
- [ ] Diseno sistema de ADN
- [ ] Arte 8-bit de Guardianes
- [ ] Smart contracts Move
- [ ] Coleccion de 10,000 Guardianes
- [ ] Sistema de evolucion basico
- [ ] Deploy en SUI Mainnet

### Fase 2: Ecosistema NFT
- [ ] Marketplace con royalties
- [ ] Sistema de breeding/ADN
- [ ] Traits dinamicos
- [ ] Comunidad

### Fase 3: El Juego
- [ ] Primera region (Tawantinsuyu)
- [ ] Sistema de combate/aventura
- [ ] NPCs y ensenanzas
- [ ] Meditacion como mecanica de recarga

### Fase 4: Expansion
- [ ] 5 regiones completas
- [ ] AI Agents para Guardianes
- [ ] $KAWSAY token
- [ ] Gobernanza

---

## Tech Stack

| Componente | Tecnologia |
|------------|------------|
| Blockchain | **SUI Network** |
| Lenguaje | **Move** |
| Frontend | React/Next.js |
| Wallet | Sui Wallet Kit, zkLogin |
| Storage | Walrus (onchain) |
| NFT Standard | Kiosk + Dynamic Fields |
| Marketplaces | Clutchy, TradePort, BlueMove |

---

## Links Utiles

- [SUI Documentation](https://docs.sui.io)
- [Move Language](https://move-language.github.io/move/)
- [SUI NFT Standards](https://blog.sui.io/nft-standards-royalties/)
- [Walrus Storage](https://walrus.xyz)

---

## Contacto

Proyecto desarrollado por munay

---

## Licencia

Este proyecto preserva conocimiento ancestral de la humanidad.
El conocimiento es de todos. El codigo es open source.
