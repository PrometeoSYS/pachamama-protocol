# Pachamama Protocol - Testnet Deployment

**Network**: SUI Testnet
**Date**: 2026-03-16
**Version**: v2 (with staking, rituals, ownership history)

## Contract IDs

| Object | ID |
|--------|-----|
| **Package** | `0x3cc28eca8944c733e66e2366b837ee62df18d45770bd26d3f34718460444419d` |
| **Collection** | `0x57ac7f5a2e05d35b35d0ca96a433fde2fc2839b2812c69bd6fc6776c34715d2f` |
| **KawsayTreasury** | `0x2471b7021648db365f10f89207f4bb76e6d1cd382d25a3f93f66edac09f4d829` |
| **AdminCap** | `0xf345821bff15464bb5baf7a82e55492d76f1959ea34a11f8ff9a983bb97e5068` |
| **Publisher** | `0xc26c23cf7a53c869e1cf7d4b1b40121608ce7359ffc6d1eaa9d593bf67ee8b85` |
| **UpgradeCap** | `0xfa325c647b1f40988739362898901d9bf2bdb688d796c28fe63286dca2afdb44` |
| **Display** | `0xb3bac53b6311b91d329d7f3d4e0b49f3186c453ea58cb2acb8ca29a1ad48f05c` |
| **KAWSAY Metadata** | `0x51295fcea4d589db3cd4575a2cfb3d0965d26c87704ce005f1c18106b71f8537` |

## Modules

- `guardian` - Core NFT with 64-byte DNA
- `kawsay` - $KAWSAY token with staking & 1% protocol fee
- `breeding` - Tinkuy system with rituals & twins
- `kiosk` - Marketplace with 2% royalty split + 1% protocol
- `calendar` - 13 moons, lunar phases
- `affirmations` - Codex Kawsay wisdom
- `numbers` - Sacred mathematics
- `protocol_treasury` - Centralized fee collection
- `ownership_history` - Previous owner tracking

## Key Features

### KAWSAY Token
- 1% protocol fee on claims
- Staking bonuses: 5% (7d), 15% (30d), 30% (90d), 50% (365d)
- Achievements: First Harvest, Devoted Guardian, etc.
- Multiple sinks: breeding, rituals, rename, evolution, cosmetics

### Breeding (Tinkuy)
- 4 Rituals: Pachamama (50), Inti (100), Quilla (200), Viracocha (500)
- Cosmic Twins: 0.1% base + bonuses
- 6 Elemental Combinations: Steam, Storm, Volcanic, Garden, Rainbow, Abyss
- Ancestral Memory: ALL previous generations

### Marketplace (Kiosk)
- 2% creator royalty (split among previous owners)
- 1% protocol fee
- Weighted distribution: closer to sale = higher share
