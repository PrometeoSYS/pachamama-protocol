#!/bin/bash

# ===========================================
# PACHAMAMA PROTOCOL - Setup Script
# ===========================================
# Este script configura todo el proyecto correctamente

set -e

echo "=========================================="
echo "  PACHAMAMA PROTOCOL - Setup"
echo "=========================================="

# Colores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Verificar dependencias
echo -e "\n${YELLOW}[1/7] Verificando dependencias...${NC}"

if ! command -v node &> /dev/null; then
    echo -e "${RED}Node.js no está instalado. Instálalo desde https://nodejs.org${NC}"
    exit 1
fi

if ! command -v pnpm &> /dev/null; then
    echo "Instalando pnpm..."
    npm install -g pnpm
fi

echo -e "${GREEN}✓ Node.js $(node -v)${NC}"
echo -e "${GREEN}✓ pnpm $(pnpm -v)${NC}"

# Verificar SUI CLI (opcional para desarrollo inicial)
if command -v sui &> /dev/null; then
    echo -e "${GREEN}✓ SUI CLI $(sui --version)${NC}"
else
    echo -e "${YELLOW}⚠ SUI CLI no instalado (necesario para contratos)${NC}"
    echo "  Instalar: cargo install --locked --git https://github.com/MystenLabs/sui.git sui"
fi

# Instalar dependencias del root
echo -e "\n${YELLOW}[2/7] Instalando dependencias del monorepo...${NC}"
pnpm install

# Crear app web con Next.js
echo -e "\n${YELLOW}[3/7] Configurando aplicación web (Next.js)...${NC}"
if [ ! -f "apps/web/package.json" ]; then
    cd apps/web
    pnpm create next-app@latest . --typescript --tailwind --eslint --app --src-dir --import-alias "@/*" --use-pnpm --yes

    # Instalar dependencias de SUI
    pnpm add @mysten/sui @mysten/dapp-kit @tanstack/react-query zustand framer-motion

    cd ../..
    echo -e "${GREEN}✓ Next.js app creada${NC}"
else
    echo -e "${GREEN}✓ Next.js app ya existe${NC}"
fi

# Crear paquete UI
echo -e "\n${YELLOW}[4/7] Configurando paquete UI...${NC}"
if [ ! -f "packages/ui/package.json" ]; then
    cd packages/ui
    pnpm init
    pnpm add react class-variance-authority clsx tailwind-merge
    pnpm add -D typescript @types/react
    cd ../..
    echo -e "${GREEN}✓ Paquete UI creado${NC}"
else
    echo -e "${GREEN}✓ Paquete UI ya existe${NC}"
fi

# Crear paquete types
echo -e "\n${YELLOW}[5/7] Configurando paquete types...${NC}"
if [ ! -f "packages/types/package.json" ]; then
    cd packages/types
    pnpm init
    pnpm add -D typescript
    cd ../..
    echo -e "${GREEN}✓ Paquete types creado${NC}"
else
    echo -e "${GREEN}✓ Paquete types ya existe${NC}"
fi

# Crear paquete art-engine
echo -e "\n${YELLOW}[6/7] Configurando art-engine...${NC}"
if [ ! -f "packages/art-engine/package.json" ]; then
    cd packages/art-engine
    pnpm init
    pnpm add sharp canvas
    pnpm add -D typescript @types/node tsx
    cd ../..
    echo -e "${GREEN}✓ Art engine creado${NC}"
else
    echo -e "${GREEN}✓ Art engine ya existe${NC}"
fi

# Configurar contratos Move
echo -e "\n${YELLOW}[7/7] Configurando contratos Move...${NC}"
if [ ! -f "contracts/pachamama/Move.toml" ]; then
    if command -v sui &> /dev/null; then
        cd contracts
        rm -rf pachamama
        sui move new pachamama
        cd ..
        echo -e "${GREEN}✓ Proyecto Move creado${NC}"
    else
        echo -e "${YELLOW}⚠ SUI CLI no disponible, creando Move.toml manualmente${NC}"
    fi
else
    echo -e "${GREEN}✓ Proyecto Move ya existe${NC}"
fi

# Limpiar carpetas vacías antiguas
echo -e "\n${YELLOW}Limpiando estructura antigua...${NC}"
rm -rf src assets 2>/dev/null || true

echo -e "\n${GREEN}=========================================="
echo "  ✓ SETUP COMPLETADO"
echo "==========================================${NC}"
echo ""
echo "Próximos pasos:"
echo "  1. cd apps/web && pnpm dev    # Iniciar frontend"
echo "  2. cd contracts/pachamama     # Trabajar en contratos"
echo ""
echo "Comandos útiles:"
echo "  pnpm dev                      # Desarrollo"
echo "  pnpm build                    # Build"
echo "  pnpm contracts:test           # Test contratos"
echo ""
