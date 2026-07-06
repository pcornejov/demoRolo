# Simulador de Vasos Personalizados

Simulador web para previsualizar logos y diseños sobre vasos personalizados
antes de imprimir. Todo el procesamiento corre en el navegador (canvas 2D +
Three.js), sin backend.

## Stack

- Vite + React (JavaScript)
- Three.js para el render 3D del vaso (Fase 2+)
- Procesamiento de imagen 100% client-side con Canvas 2D

## Estructura del proyecto

```
src/
  components/
    LogoConverter/     Fase 1 — conversión de logo a 1 color
    CupViewer/         Fase 2 — vaso 3D con el logo aplicado (próximamente)
    LayerEditor/       Fase 3 — editor de capas: patrones + texto + logo (próximamente)
  utils/
    imageProcessing.js  Funciones de canvas: carga de imagen, detección de
                         transparencia, conversión a color sólido
  App.jsx
  main.jsx
```

## Fases

1. **Conversión de logo a 1 color** ✅ — sube un PNG (con transparencia) o JPG
   (con fondo claro), elige un color (blanco, negro, dorado, plateado) y
   ajusta el umbral para afinar qué se considera parte del logo.
2. **Vaso 3D con logo aplicado** — cilindro en Three.js con el logo como
   decal, controles de órbita, escala y posición.
3. **Diseño compuesto** — capas independientes de patrón temático, texto
   curvado y logo, con panel editor lateral y exportación a PNG.

## Desarrollo

```bash
npm install
npm run dev
```

## Build / Deploy

El proyecto se despliega en GitHub Pages vía GitHub Actions
(`.github/workflows/deploy.yml`) al hacer push a `main`. El `base` de Vite
está configurado como `/demoRolo/` en `vite.config.js` para que coincida con
la URL del repo (GitHub Pages sirve las rutas respetando mayúsculas/minúsculas).

```bash
npm run build
```
