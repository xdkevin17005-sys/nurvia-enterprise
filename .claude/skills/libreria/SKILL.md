---
name: libreria
description: Librería (las librerías elegidas por Kevin). Leer SIEMPRE antes de escribir código de interfaz, componentes, animaciones, shaders, fondos, diseño, páginas web, landing, SEO, diagramas o despliegue. Dice qué librería usar para cada cosa, cómo empezar y cómo adaptarla. Primero se reutiliza código que ya existe; solo se programa desde cero si no existe en ninguna.
---

# Librería

## La regla

1. **Buscar primero** la pieza en estas librerías.
2. Si existe, **usarla**.
3. Si no encaja tal cual, **adaptarla** (colores, textos, tamaños, o pasarla de React a HTML/CSS/JS).
4. Solo si **no existe en ninguna**, decir «no está en tus librerías» y programarlo desde cero.

Al entregar, nombrar de qué librería salió cada pieza, o avisar de que se hizo desde cero y por qué.

## Cómo empezar (en cada tarea)

1. Comprobar que `~/.claude/CLAUDE.md` tiene la sección «Librerías primero». Si falta, añadirla.
2. Mirar el proyecto: `package.json`, `components.json`, `src/components`. Reutilizar lo ya instalado antes de añadir nada.
3. Ver el tipo de proyecto:
   - **React / Next / Astro**: instalar la pieza (ver comandos).
   - **HTML o JS sin React**: usar Uiverse, Hairline y Paper Shaders (`@paper-design/shaders`); de las librerías React, copiar la idea y reescribirla. No meter React en una app que no lo tiene sin preguntar.
4. Elegir con la tabla, instalar, adaptar a los tokens del proyecto, respetar «reducir movimiento» y probar.

## Qué usar para cada cosa

| Necesito | Usar, en este orden |
| --- | --- |
| Botones, formularios, diálogos, menús, tablas | shadcn, Astryx |
| Componentes con animación | Animate UI, Magic UI, Vengeance UI |
| Textos animados, fondos, efectos llamativos | React Bits, Magic UI, Vengeance UI |
| Botones, cargadores, interruptores en HTML/CSS puro | Uiverse |
| Bloques y secciones listas | Forge UI, UI Lora, Magic UI |
| Fondos y efectos con shaders | Paper Shaders |
| Dibujos isométricos que siguen el ratón | Hairline |
| Diseñar una página nueva | Hallmark, AI Design Skills, Open Design |
| Quitar el aspecto «hecho por IA» | Unslop (al final, pantalla por pantalla) |
| SEO | Claude SEO |
| Diagramas y arquitectura | Archify |
| Publicar en servidor propio | Coolify |
| Inspiración para paneles (dashboards) | codexrui.com |

Flujo para una página completa: Hallmark (dirección) → shadcn o Astryx (base) → React Bits, Hairline o Paper Shaders (movimiento) → Unslop (repaso) → Claude SEO.

## Librerías de componentes

Casi todas son compatibles con el CLI de shadcn: `npx shadcn@latest add <URL>` copia el código al proyecto y se puede editar. Si el proyecto no tiene `components.json`, antes `npx shadcn@latest init`. Para encontrar el nombre exacto, leer el `registry.json` de cada una.

| Librería | Qué es y cuándo | Cómo empezar | Catálogo |
| --- | --- | --- | --- |
| **shadcn** | Base de componentes accesibles; para casi toda interfaz React | `npx shadcn@latest add button` | https://ui.shadcn.com |
| **Animate UI** | Anima los componentes de shadcn; fondos, textos, iconos | `npx shadcn@latest add https://animate-ui.com/r/<nombre>.json` | https://animate-ui.com/r/registry.json |
| **Magic UI** | Efectos para landings: dock, haces, números, confeti, bordes | `npx shadcn@latest add https://magicui.design/r/<nombre>.json` | https://magicui.design/r/registry.json |
| **Vengeance UI** | Interacciones poco comunes: libro que se hojea, rejillas expandibles | `npx shadcn@latest add https://raw.githubusercontent.com/Ashutoshx7/VengeanceUI/main/public/r/<nombre>.json` | `registry.json` en esa misma carpeta |
| **Forge UI** | Bloques para copiar y pegar con Motion y GSAP | `npx shadcn@latest add https://forgeui.in/r/<nombre>.json` | https://forgeui.in/r/registry.json |
| **React Bits** | Textos animados, fondos, cursores | `npx shadcn@latest add https://reactbits.dev/r/<Nombre>-TS-TW.json` (también `JS-CSS`, `JS-TW`, `TS-CSS`) | https://reactbits.dev/r/registry.json |
| **UI Lora** | Componentes para web (Next.js) y móvil (React Native). **Solo lo gratuito** | `npx shadcn@latest add https://uilora.com/<campo url>`; si falla, descargar ese JSON y copiar sus archivos | https://uilora.com/r/registry.json |
| **Uiverse** | Miles de elementos HTML/CSS de la comunidad; sirve en cualquier proyecto | Copiar HTML y CSS de la pieza y renombrar clases | https://uiverse.io · código en https://github.com/uiverse-io/galaxy |

## Shaders

**Paper Shaders**: fondos y efectos en la GPU (`MeshGradient`, `DotOrbit`, `Dithering`, `PaperTexture`…).

- React: `npm i @paper-design/shaders-react` · sin React: `npm i @paper-design/shaders`
- Fijar la versión exacta (cambian cosas entre versiones 0.0.x). `speed={0}` deja la imagen quieta.
- Catálogo: https://shaders.paper.design

## Diseño

- **Hallmark** (skill `hallmark`): páginas y webs nuevas. En diseños que ya existen, solo si Kevin lo nombra.
- **Astryx** (Meta, React): sistema de diseño completo. `npm install @astryxdesign/core @astryxdesign/theme-neutral @stylexjs/stylex` y `npm install -D @astryxdesign/cli`; importar `reset.css`, `astryx.css` y `theme.css`. Doc: https://astryx.atmeta.com
- **Hairline** (skills `hairline-create` y `hairline-adopt`): figuras de línea isométricas; `adopt` convierte un SVG. Web: https://hairline.lucasmarkes.com
- **Unslop** (skill `unslop:unslop`): repasa espaciado, color, iconos, textos y tipografía.
- **AI Design Skills** (skills `landing-page-design` y `figma-designer`): estructura de landings y trabajo en Figma.
- **Open Design** (https://github.com/nexu-io/open-design): programa aparte, alternativa a Claude Design. Es una aplicación entera (Node y pnpm); **preguntar antes de instalarla**. Arranque en su `QUICKSTART.md`.

## SEO, diagramas y despliegue

- **Claude SEO** (skills `seo`, `seo-audit`, `seo-technical`, `seo-schema`…): para webs públicas. Antes de la primera auditoría, `/seo setup`.
- **Archify** (skill `archify`): diagramas de arquitectura, flujos, secuencias y datos en HTML.
- **Coolify**: alojamiento en servidor propio (mínimo 2 CPU, 2 GB de RAM, 10 GB de disco). Se instala en el VPS, no en este PC: `curl -fsSL https://cdn.coollabs.io/coolify/install.sh | sudo bash`. El servidor cuesta dinero: **preguntar antes**. Doc: https://coolify.io/docs

## Referencia visual

**codexrui.com** (panel «Dashboard v62 / Haven»): es de pago. Mirarlo como inspiración; **no copiar su código** salvo que Kevin lo haya comprado.

## Complementos

Si hacen falta: Motion (motion.dev), GSAP, Lenis, AutoAnimate, iconos Lucide, y las skills `ui-ux-pro-max` y `apple-design`.

## Inspiración (mirar, no copiar)

Webs y apps para ver ideas. No son librerías: se miran para decidir la dirección, y se reescribe el código con las librerías de arriba.

- **godly.design**: galería de webs y apps bien diseñadas.
- **Framer Marketplace** (https://www.framer.com/marketplace/templates/): plantillas; mirar ritmo y estructura, no copiar la plantilla tal cual.
- **details.so/inspo**: detalles de interfaz (botones, estados, transiciones).
- **designspells.com**: ideas de diseño y composición.

## Repositorios de GitHub

Se consultan para ver código o reglas. No se clonan ni se instalan sin preguntar.

- **Astryx** (Meta): https://github.com/meta/astryx.git. Sistema de diseño; ver la sección «Diseño».
- **Web design guidelines** (Vercel): https://github.com/vercel-labs/agent-skills/tree/main/skills/web-design-guidelines. Reglas para revisar interfaces; ya existe como skill `web-design-guidelines`.
- **TokenEconomizer** (Microsoft): https://github.com/microsoft/TokenEconomizer.git. Herramienta para gastar menos tokens; no es de interfaz, se revisa antes de usarla.

## Trucos de movimiento (scroll)

Efectos que se ven en webs modernas. Se hacen con **GSAP ScrollTrigger** (pin, scrub), **Lenis** (scroll suave) y **Motion**.

1. **Scroll que mueve un vídeo**: el vídeo avanza según cuánto bajas.
2. **Webs que nunca terminan**: el contenido sigue apareciendo mientras bajas, sin un final visible.
3. **Image sequence**: no es un vídeo. Son cientos de fotos que el scroll pasa una por una (se dibujan en un `<canvas>`). Pesa: optimizar tamaño y precargar.
4. **Pin and scrub**: la sección se queda quieta y el scroll mueve lo que hay dentro.
5. **Texto que se ilumina**: las palabras se encienden mientras bajas.
6. **Scale reveal**: la foto empieza pequeña y llena la pantalla.
7. **Tarjetas que se apilan**: cada tarjeta se queda pegada y la siguiente la cubre.

Siempre: respetar «reducir movimiento» (`prefers-reduced-motion`) y probar en móvil.

## Páginas de aterrizaje

Para una landing completa (orden: principal, prueba social, problema, solución, cómo funciona, preguntas, llamada final y pie), usar la sub-skill **`libreria/landing/SKILL.md`**.

## Cuidados

- Revisar la licencia al instalar. React Bits es MIT + Commons Clause: sirve en productos, pero no se pueden revender los componentes.
- Nunca usar partes de pago ni claves de licencia que Kevin no tenga.
- No instalar una librería entera si solo se necesita una pieza.
- Si un comando falla, mirar la documentación actual de la librería antes de rendirse.
