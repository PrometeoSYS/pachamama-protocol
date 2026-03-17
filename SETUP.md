# PACHAMAMA PROTOCOL - Setup Guide

## Prerrequisitos

1. **Node.js 20+**: https://nodejs.org
2. **pnpm**: `npm install -g pnpm`
3. **SUI CLI** (para contratos):
   ```bash
   cargo install --locked --git https://github.com/MystenLabs/sui.git --branch mainnet sui
   ```

## Instalación

### 1. Instalar dependencias del monorepo

```bash
cd pachamama-protocol
pnpm install
```

### 2. Crear la app web (Next.js)

```bash
cd apps/web
pnpm create next-app@latest . --typescript --tailwind --eslint --app --src-dir --import-alias "@/*" --use-pnpm --yes

# Instalar dependencias de SUI
pnpm add @mysten/sui @mysten/dapp-kit @tanstack/react-query zustand framer-motion
```

### 3. Configurar paquete UI

```bash
cd packages/ui
pnpm init
pnpm add react class-variance-authority clsx tailwind-merge
pnpm add -D typescript @types/react
```

### 4. Configurar paquete types

```bash
cd packages/types
pnpm init
pnpm add -D typescript
```

### 5. Configurar art-engine

```bash
cd packages/art-engine
pnpm init
pnpm add sharp
pnpm add -D typescript @types/node tsx
```

### 6. Configurar contratos Move

```bash
cd contracts
rm -rf pachamama  # Si existe
sui move new pachamama
```

### 7. Limpiar estructura antigua

```bash
# Desde la raíz del proyecto
rm -rf src assets
```

## Comandos

| Comando | Descripción |
|---------|-------------|
| `pnpm dev` | Desarrollo |
| `pnpm build` | Build de producción |
| `pnpm lint` | Linting |
| `pnpm contracts:test` | Test de contratos Move |
| `pnpm contracts:deploy:testnet` | Deploy a testnet |

## Estructura Final

```
pachamama-protocol/
├── apps/
│   └── web/              # Next.js frontend
├── packages/
│   ├── ui/               # Componentes compartidos
│   ├── types/            # TypeScript types
│   ├── art-engine/       # Generación de arte
│   └── codex-kawsay/     # AI del libro vivo
├── contracts/
│   └── pachamama/        # Smart contracts Move
├── docs/                 # Documentación
└── scripts/              # Scripts de utilidad
```

## Arreglar problema de NVM

Si ves errores de `_load_nvm`, edita tu `~/.zshrc`:

```bash
# Busca y comenta o arregla la configuración de NVM
# Debería verse algo así:
export NVM_DIR="$HOME/.nvm"
[ -s "$NVM_DIR/nvm.sh" ] && \. "$NVM_DIR/nvm.sh"
[ -s "$NVM_DIR/bash_completion" ] && \. "$NVM_DIR/bash_completion"
```

Luego:
```bash
source ~/.zshrc
```
