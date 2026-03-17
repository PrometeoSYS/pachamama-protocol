# Pachamama Guardian Asset Creation Guide

Guía completa para crear los assets de pixel art de los 3,333 Guardians.

## Herramienta

**Pixelorama** (instalado en `/Applications/Pixelorama.app`)
- Abrir: `open /Applications/Pixelorama.app`
- Documentación: https://orama-interactive.itch.io/pixelorama

---

## Especificaciones Técnicas

### Canvas
```
Working Size:  64 x 64 pixels
Export Size:   2048 x 2048 pixels (scaled con nearest neighbor)
Format:        PNG con transparencia (alpha channel)
Color Mode:    RGBA
```

### Estructura de Layers en Pixelorama
```
11. aura          (blend: add, opacity: 60%)
10. front_effect  (blend: screen, opacity: 80%)
 9. headwear      (blend: normal, opacity: 100%)
 8. accessory     (blend: normal, opacity: 100%)
 7. mouth         (blend: normal, opacity: 100%)
 6. eyes          (blend: normal, opacity: 100%)
 5. face          (blend: normal, opacity: 100%)
 4. pattern       (blend: multiply, opacity: 80%)
 3. body          (blend: normal, opacity: 100%)
 2. back_effect   (blend: screen, opacity: 70%)
 1. background    (blend: normal, opacity: 100%)
```

---

## Paletas de Colores por Lineage

### ALTUS (Sky Kingdom) - Ave Cósmica
```
#4A3C1F  Deep shadow (brown-olive)
#8B7355  Mid shadow (warm brown)
#B8860B  Shadow (dark goldenrod)
#DAA520  Mid-dark (goldenrod)
#FFD700  Primary (gold)
#FFE55C  Mid-light (light gold)
#FFFACD  Highlight (lemon chiffon)
#FFFFFF  Pure highlight (white)
#87CEEB  Accent (sky blue)
#000000  Outline (black)
```

### UMBRA (Shadow Realm) - Felino Nocturno
```
#0D0D0D  Near black
#191970  Midnight blue (shadow)
#2F2F4F  Dark slate
#228B22  Jade green (secondary)
#355E3B  Hunter green
#4B0082  Indigo
#800080  Purple (accent)
#90EE90  Light green (highlight)
#9400D3  Dark violet
#000000  Outline (black)
```

### IGNIS (Fire Domain) - Dragón/Quetzalcoatl
```
#1A0A0A  Deep shadow (near black-red)
#4A1010  Dark maroon
#8B0000  Dark red (shadow)
#B22222  Fire brick
#FF0000  Red (primary)
#FF4500  Orange red
#FFA500  Orange (secondary)
#FFD700  Gold (accent)
#FFFF00  Yellow (highlight)
#000000  Outline (black)
```

### LOTUS (Ethereal Garden) - Flor del Despertar
```
#2E1A47  Deep violet shadow
#4B0082  Indigo
#663399  Rebecca purple
#8B00FF  Violet (accent)
#BA55D3  Medium orchid
#DDA0DD  Plum
#FFC0CB  Pink (secondary)
#E6E6FA  Lavender (shadow-light)
#FFFAFA  Snow
#FFFFFF  White (primary)
```

### AMARU (Ocean Depths) - Serpiente Cósmica
```
#0D3D3D  Deep ocean
#005555  Dark cyan
#008080  Teal (shadow)
#20B2AA  Light sea green
#40E0D0  Turquoise (primary)
#50C878  Emerald (accent)
#7FFFD4  Aquamarine (highlight)
#AFEEEE  Pale turquoise
#C0C0C0  Silver (secondary)
#000000  Outline (black)
```

---

## Assets Requeridos por Categoría

### 1. BACKGROUND (5 assets)
No específicos por lineage. Basados en rareza.

| Asset | Rareza | Colores |
|-------|--------|---------|
| `bg_common.png` | Common | `#1A1A2E`, `#16213E` |
| `bg_rare.png` | Rare | `#2E4A62`, `#3D5A5A` |
| `bg_legendary.png` | Legendary | `#5B2C6F`, gradient |
| `bg_mythic.png` | Mythic | `#0D0221`, cosmic effect |
| `bg_animated.png` | Mythic | Particle effects |

### 2. BODY (5 tipos x 5 lineages = 25 assets)
Forma base del Guardian.

| Body Type | Descripción |
|-----------|-------------|
| `standard.png` | Forma base normal |
| `athletic.png` | Más musculoso/definido |
| `robust.png` | Más grande y sólido |
| `elegant.png` | Más estilizado |
| `ethereal.png` | Semi-transparente, místico |

**Estructura de archivos:**
```
body/
├── altus/
│   ├── standard.png
│   ├── athletic.png
│   ├── robust.png
│   ├── elegant.png
│   └── ethereal.png
├── umbra/
│   └── ... (mismos 5)
├── ignis/
│   └── ...
├── lotus/
│   └── ...
└── amaru/
    └── ...
```

### 3. PATTERNS (6 tipos x 5 lineages = 30 assets)
Patrones que van sobre el body (blend: multiply).

| Pattern | Rareza | Descripción |
|---------|--------|-------------|
| `plain.png` | Common | Sin patrón (transparente) |
| `spotted.png` | Common | Manchas |
| `striped.png` | Rare | Rayas |
| `geometric.png` | Rare | Formas geométricas |
| `iridescent.png` | Legendary | Efecto tornasol |
| `bioluminescent.png` | Mythic | Puntos brillantes |

### 4. FACE (1 base x 5 lineages = 5 assets)
Estructura facial base.

```
face/
├── altus/face_base.png      (pico de ave)
├── umbra/face_base.png      (hocico felino)
├── ignis/face_base.png      (escamas de dragón)
├── lotus/face_base.png      (pétalos suaves)
└── amaru/face_base.png      (cabeza de serpiente)
```

### 5. EYES (6 tipos x 5 lineages = 30 assets)
Los ojos son colorizables por el engine.

| Eye Type | Rareza | Descripción |
|----------|--------|-------------|
| `normal.png` | Common | Ojos normales |
| `bright.png` | Common | Ojos brillantes |
| `glowing.png` | Rare | Con glow effect |
| `heterochromatic.png` | Rare | Dos colores |
| `third_eye.png` | Legendary | Tercer ojo |
| `cosmic_eyes.png` | Mythic | Galaxias en los ojos |

### 6. MOUTH (6 tipos x 5 lineages = 30 assets)

| Mouth Type | Rareza | Descripción |
|------------|--------|-------------|
| `neutral.png` | Common | Boca cerrada neutral |
| `smile.png` | Common | Sonrisa suave |
| `fierce.png` | Rare | Expresión feroz |
| `chanting.png` | Rare | Cantando/rezando |
| `fire_breath.png` | Legendary | Fuego saliendo |
| `sacred_speech.png` | Mythic | Símbolos sagrados |

### 7. ACCESSORIES (5 tipos = 5 assets)
No específicos por lineage.

| Accessory | Rareza | Descripción |
|-----------|--------|-------------|
| `simple.png` | Common | Collar simple |
| `ornate.png` | Rare | Collar elaborado |
| `sacred.png` | Legendary | Amuleto sagrado |
| `artifact.png` | Mythic | Artefacto ancestral |

### 8. HEADWEAR (4 tipos = 4 assets)
No específicos por lineage.

| Headwear | Rareza | Descripción |
|----------|--------|-------------|
| `band.png` | Common | Banda simple |
| `feathers.png` | Rare | Plumas decorativas |
| `crown.png` | Legendary | Corona sagrada |
| `halo.png` | Mythic | Halo de luz |

### 9. EFFECTS (4 tipos x 5 lineages = 20 assets)
Efectos visuales en front y back.

| Effect | Rareza | Ubicación |
|--------|--------|-----------|
| `subtle_aura.png` | Rare | back |
| `particles.png` | Rare | front |
| `strong_aura.png` | Legendary | back + front |
| `full_manifestation.png` | Mythic | envolvente |

### 10. AURA (3 tipos x 5 lineages = 15 assets)
Auras que envuelven al Guardian (blend: add).

| Aura | Rareza | Descripción |
|------|--------|-------------|
| `faint.png` | Rare | Aura tenue |
| `medium.png` | Legendary | Aura visible |
| `intense.png` | Mythic | Aura intensa |

---

## Total de Assets Requeridos

| Categoría | Cantidad |
|-----------|----------|
| Background | 5 |
| Body | 25 |
| Patterns | 30 |
| Face | 5 |
| Eyes | 30 |
| Mouth | 30 |
| Accessories | 5 |
| Headwear | 4 |
| Effects | 20 |
| Aura | 15 |
| **TOTAL** | **169 assets** |

---

## Técnicas de Pixel Art

### 1. Hue Shifting (OBLIGATORIO)
- Sombras → shift hacia azul/púrpura (-15° hue)
- Highlights → shift hacia amarillo/naranja (+15° hue)

```
Ejemplo con rojo (#FF0000):
  Sombra:    #8B0000 → #6B0020 (shift a magenta)
  Base:      #FF0000
  Highlight: #FF4500 → #FF6600 (shift a naranja)
```

### 2. Anti-Aliasing Manual
En 64x64 no usar AA automático. Hacer manual con colores intermedios.

### 3. Dithering Limitado
Usar solo cuando sea necesario para gradientes suaves. Patrones:
- Checkerboard 50%
- Horizontal lines 25%

### 4. Outlines
- Usar **selout** (selective outlining)
- Outline más claro donde hay luz
- Outline más oscuro donde hay sombra

### 5. Clusters de Pixels
- Evitar pixels sueltos (huérfanos)
- Mínimo 2x2 para áreas de color
- Excepción: highlights puntuales

---

## Workflow en Pixelorama

### Crear Nuevo Proyecto
1. File → New → 64x64 pixels
2. Crear layers según estructura (11 layers)
3. Importar paleta del lineage

### Guardar Paleta
1. Ir a Edit → Preferences → Palettes
2. Create new palette
3. Nombrar: `pachamama_altus`, `pachamama_umbra`, etc.

### Exportar Asset
1. File → Export → PNG
2. Asegurar transparencia activada
3. Guardar en carpeta correcta según categoría

### Exportar con Scale
Para preview a 2048x2048:
1. Image → Scale Image
2. 2048 x 2048
3. Interpolation: **Nearest Neighbor** (crítico!)

---

## Checklist por Asset

- [ ] Canvas 64x64
- [ ] Paleta correcta del lineage
- [ ] Hue shifting en sombras/highlights
- [ ] Sin pixels huérfanos
- [ ] Outline con selout
- [ ] Transparencia correcta
- [ ] Nombrado correcto: `tipo.png`
- [ ] En carpeta correcta

---

## Orden de Creación Recomendado

### Fase 1: Bases (Prioridad Alta)
1. `body/*/standard.png` (5 assets) - La forma icónica de cada lineage
2. `face/*/face_base.png` (5 assets)
3. `eyes/*/normal.png` (5 assets)
4. `mouth/*/neutral.png` (5 assets)
5. `background/bg_common.png` (1 asset)

**Total Fase 1: 21 assets** → Permite generar previews básicos

### Fase 2: Variaciones Comunes
6. Resto de body types (20 assets)
7. Resto de eyes comunes (5 assets)
8. Resto de mouths comunes (5 assets)
9. Patterns common (10 assets)

**Total Fase 2: 40 assets**

### Fase 3: Rarezas
10. Backgrounds rare/legendary/mythic (4 assets)
11. Eyes rare/legendary/mythic (15 assets)
12. Mouths rare/legendary/mythic (15 assets)
13. Patterns rare+ (20 assets)
14. Accessories (5 assets)
15. Headwear (4 assets)

**Total Fase 3: 63 assets**

### Fase 4: Efectos
16. Effects (20 assets)
17. Auras (15 assets)

**Total Fase 4: 35 assets**

---

## Referencias Visuales

### ALTUS - Ave Cósmica
- Kuntur (cóndor andino)
- Garuda (águila hindú)
- Fénix dorado
- Plumas con degradado dorado → blanco

### UMBRA - Felino Nocturno
- Jaguar Maya (Balam)
- Pantera negra
- Ojos verdes brillantes en oscuridad
- Manchas sutiles en el pelaje negro

### IGNIS - Dragón/Serpiente Emplumada
- Quetzalcoatl
- Dragón chino (Long)
- Escamas rojas/naranjas
- Plumas de fuego en la cabeza

### LOTUS - Flor del Despertar
- Flor de loto abierta
- Pétalos como "piel"
- Colores pastel → blanco puro
- Aura etérea

### AMARU - Serpiente Cósmica
- Amaru andino
- Ouroboros
- Escamas turquesa/esmeralda
- Cuerpo fluido, ondulante

---

## Comando para Abrir Pixelorama

```bash
open /Applications/Pixelorama.app
```

---

**Autor:** Pachamama Protocol Team
**Fecha:** Marzo 2025
**Versión:** 1.0
