import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { createPatternCanvas, createTextCanvas } from '../../utils/canvasTextures'

// Proporciones de un vaso térmico/tumbler: más ancho arriba que abajo.
const CUP_RADIUS_TOP = 3.6
const CUP_RADIUS_BOTTOM = 2.7
const CUP_HEIGHT = 9
const CUP_SEGMENTS = 64
const CUP_RADIUS_DELTA = CUP_RADIUS_TOP - CUP_RADIUS_BOTTOM

// Tamaño de banda (en ratio de alto de vaso) para escala = 1.
const BASE_VERTICAL_RATIO = 2.6 / CUP_HEIGHT
const BAND_RADIAL_OFFSET = 0.02

function radiusAt(t) {
  return CUP_RADIUS_BOTTOM + CUP_RADIUS_DELTA * t
}

// Gestiona la escena Three.js del vaso: geometría, luces, controles de
// órbita y las capas (logo / texto / patrón) proyectadas sobre la
// superficie curva. Es una clase JS "vanilla" (no un hook) para mantener
// el ciclo de vida imperativo de Three.js separado de React.
export class CupScene {
  constructor(container) {
    this.container = container

    this.scene = new THREE.Scene()
    this.scene.background = new THREE.Color(0xe9eaee)

    this.camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100)
    this.camera.position.set(0, 1.2, 16)

    this.renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    container.appendChild(this.renderer.domElement)

    // Se registra antes de crear OrbitControls para que, al pasar la rueda
    // sobre una capa, nuestro handler corra primero y pueda cancelar el
    // zoom de la cámara (mismo elemento => el orden de registro decide).
    this._setupWheelInterception()

    this.controls = new OrbitControls(this.camera, this.renderer.domElement)
    this.controls.enableDamping = true
    this.controls.minDistance = 9
    this.controls.maxDistance = 24
    this.controls.target.set(0, 0, 0)

    this._buildLights()
    this._buildCup()

    this.layers = []
    this._activeBandMeshes = []
    this._logoTextures = new Map()
    this._textTextures = new Map()
    this._patternTextures = new Map()

    // Callbacks que asigna React desde afuera para reaccionar a la
    // interacción directa (arrastrar / escalar) sobre el vaso.
    this.onSelectLayer = null
    this.onTransformLayer = null

    this.raycaster = new THREE.Raycaster()
    this._activePointers = new Map()
    this._drag = null
    this._pinch = null
    this._setupPointerInteraction()

    this._resizeObserver = new ResizeObserver(() => this.resize())
    this._resizeObserver.observe(container)
    this.resize()

    this._animate = this._animate.bind(this)
    this._raf = requestAnimationFrame(this._animate)
  }

  _pointerToNDC(e) {
    const rect = this.renderer.domElement.getBoundingClientRect()
    return new THREE.Vector2(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1,
    )
  }

  _pickLayerAt(ndc) {
    this.raycaster.setFromCamera(ndc, this.camera)
    const hits = this.raycaster.intersectObjects(this._activeBandMeshes, false)
    return hits.length ? hits[0].object.userData.layerId : null
  }

  _pickCupPoint(ndc) {
    this.raycaster.setFromCamera(ndc, this.camera)
    const hits = this.raycaster.intersectObject(this.cupMesh, false)
    return hits.length ? hits[0].point : null
  }

  _pointToTransform(point) {
    const angleDeg = THREE.MathUtils.radToDeg(Math.atan2(point.x, point.z))
    const heightRatio = THREE.MathUtils.clamp((point.y + CUP_HEIGHT / 2) / CUP_HEIGHT, 0, 1)
    return { angleDeg, heightRatio }
  }

  // Interceptar la rueda antes que OrbitControls: si el cursor está sobre
  // una capa, la rueda la escala en vez de hacer zoom a la cámara.
  _setupWheelInterception() {
    this._onWheel = (e) => {
      const layerId = this._pickLayerAt(this._pointerToNDC(e))
      if (!layerId) return
      const layer = this.layers.find((l) => l.id === layerId)
      if (!layer) return
      e.preventDefault()
      e.stopImmediatePropagation()
      const factor = e.deltaY > 0 ? 0.92 : 1.08
      const newScale = THREE.MathUtils.clamp(layer.scale * factor, 0.3, 6)
      this.onTransformLayer?.(layerId, { scale: newScale })
    }
    this.renderer.domElement.addEventListener('wheel', this._onWheel, { passive: false })
  }

  // Arrastrar con un dedo/mouse mueve la capa tocada (posición horizontal
  // y vertical sobre el vaso); con dos dedos, pellizcar la escala.
  _setupPointerInteraction() {
    const dom = this.renderer.domElement
    dom.style.touchAction = 'none'

    this._onPointerDown = (e) => {
      this._activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
      const ndc = this._pointerToNDC(e)

      if (this._activePointers.size === 2) {
        const layerId = this._drag?.layerId ?? this._pickLayerAt(ndc)
        if (layerId) {
          this._drag = null
          const [p1, p2] = [...this._activePointers.values()]
          const startDistance = Math.hypot(p1.x - p2.x, p1.y - p2.y)
          const layer = this.layers.find((l) => l.id === layerId)
          this._pinch = { layerId, startDistance, startScale: layer?.scale ?? 1 }
          this.controls.enabled = false
        }
        return
      }

      const layerId = this._pickLayerAt(ndc)
      if (!layerId) return
      dom.setPointerCapture?.(e.pointerId)
      this._drag = { layerId, pointerId: e.pointerId }
      this.controls.enabled = false
      this.onSelectLayer?.(layerId)
    }

    this._onPointerMove = (e) => {
      if (this._activePointers.has(e.pointerId)) {
        this._activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
      }

      if (this._pinch && this._activePointers.size === 2) {
        const [p1, p2] = [...this._activePointers.values()]
        const distance = Math.hypot(p1.x - p2.x, p1.y - p2.y)
        const ratio = distance / this._pinch.startDistance
        const newScale = THREE.MathUtils.clamp(this._pinch.startScale * ratio, 0.3, 6)
        this.onTransformLayer?.(this._pinch.layerId, { scale: newScale })
        return
      }

      if (this._drag && e.pointerId === this._drag.pointerId) {
        const point = this._pickCupPoint(this._pointerToNDC(e))
        if (!point) return
        this.onTransformLayer?.(this._drag.layerId, this._pointToTransform(point))
      }
    }

    this._onPointerUp = (e) => {
      this._activePointers.delete(e.pointerId)
      if (this._drag && e.pointerId === this._drag.pointerId) {
        this._drag = null
        this.controls.enabled = true
      }
      if (this._pinch && this._activePointers.size < 2) {
        this._pinch = null
        this.controls.enabled = true
      }
    }

    dom.addEventListener('pointerdown', this._onPointerDown)
    dom.addEventListener('pointermove', this._onPointerMove)
    window.addEventListener('pointerup', this._onPointerUp)
    window.addEventListener('pointercancel', this._onPointerUp)
  }

  _buildLights() {
    const ambient = new THREE.AmbientLight(0xffffff, 0.6)
    const hemi = new THREE.HemisphereLight(0xffffff, 0x9c9c9c, 0.5)
    const key = new THREE.DirectionalLight(0xffffff, 1.1)
    key.position.set(5, 8, 6)
    const fill = new THREE.DirectionalLight(0xffffff, 0.4)
    fill.position.set(-6, 3, -5)
    this.scene.add(ambient, hemi, key, fill)
  }

  _buildCup() {
    const geometry = new THREE.CylinderGeometry(
      CUP_RADIUS_TOP,
      CUP_RADIUS_BOTTOM,
      CUP_HEIGHT,
      CUP_SEGMENTS,
      1,
      true,
    )
    this.cupMaterial = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.45,
      metalness: 0,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      clearcoat: 0.15,
      clearcoatRoughness: 0.4,
    })
    this.cupMesh = new THREE.Mesh(geometry, this.cupMaterial)
    this.scene.add(this.cupMesh)

    const bottomGeometry = new THREE.CircleGeometry(CUP_RADIUS_BOTTOM, CUP_SEGMENTS)
    this.bottomMesh = new THREE.Mesh(bottomGeometry, this.cupMaterial)
    this.bottomMesh.rotation.x = Math.PI / 2
    this.bottomMesh.position.y = -CUP_HEIGHT / 2
    this.scene.add(this.bottomMesh)
  }

  setCupColor(hex) {
    this.cupMaterial.color.set(hex)
  }

  // Reemplaza el set de capas (logo / patrón / texto) y recompone la
  // escena. Las texturas se cachean por capa para no regenerarlas en cada
  // ajuste de posición/escala (solo cuando cambia su contenido real).
  setLayers(layers) {
    this.layers = layers
    const currentIds = new Set(layers.map((l) => l.id))
    for (const cache of [this._logoTextures, this._textTextures, this._patternTextures]) {
      for (const id of [...cache.keys()]) {
        if (!currentIds.has(id)) {
          cache.get(id).texture?.dispose()
          cache.delete(id)
        }
      }
    }
    this._rebuildAllBands()
  }

  _ensureLogoTexture(layer) {
    const cached = this._logoTextures.get(layer.id)
    if (cached && cached.key === layer.src) return cached
    cached?.texture?.dispose()
    const entry = { key: layer.src, texture: null, aspect: 1 }
    this._logoTextures.set(layer.id, entry)
    new THREE.TextureLoader().load(layer.src, (texture) => {
      texture.colorSpace = THREE.SRGBColorSpace
      entry.texture = texture
      entry.aspect = texture.image.width / texture.image.height
      this._rebuildAllBands()
    })
    return entry
  }

  _ensureTextTexture(layer) {
    const key = `${layer.text}|${layer.font}|${layer.color}`
    const cached = this._textTextures.get(layer.id)
    if (cached && cached.key === key) return cached
    cached?.texture?.dispose()
    const canvas = createTextCanvas({ text: layer.text, font: layer.font, color: layer.color })
    const texture = new THREE.CanvasTexture(canvas)
    texture.colorSpace = THREE.SRGBColorSpace
    const entry = { key, texture, aspect: canvas.width / canvas.height }
    this._textTextures.set(layer.id, entry)
    return entry
  }

  _ensurePatternTexture(layer) {
    const key = `${layer.icon}|${layer.color}|${layer.rotationDeg}`
    const cached = this._patternTextures.get(layer.id)
    if (cached && cached.key === key) return cached
    cached?.texture?.dispose()
    const canvas = createPatternCanvas({ iconId: layer.icon, color: layer.color, rotationDeg: layer.rotationDeg })
    const texture = new THREE.CanvasTexture(canvas)
    texture.colorSpace = THREE.SRGBColorSpace
    const entry = { key, texture, aspect: 1 }
    this._patternTextures.set(layer.id, entry)
    return entry
  }

  _clearAllBandMeshes() {
    for (const mesh of this._activeBandMeshes) {
      this.scene.remove(mesh)
      mesh.geometry.dispose()
      mesh.material.dispose()
    }
    this._activeBandMeshes = []
  }

  // El logo siempre se dibuja al final (encima) porque es "el elemento
  // principal"; patrón y texto se proyectan antes, debajo de él.
  _rebuildAllBands() {
    this._clearAllBandMeshes()
    const ordered = [
      ...this.layers.filter((l) => l.type !== 'logo'),
      ...this.layers.filter((l) => l.type === 'logo'),
    ]

    for (const layer of ordered) {
      if (layer.type === 'logo') {
        if (!layer.src) continue
        const entry = this._ensureLogoTexture(layer)
        if (!entry.texture) continue
        this._addBandMesh(layer, entry.texture, entry.aspect, 1, {
          repeatEnabled: layer.repeatEnabled,
          repeatCount: layer.repeatCount,
        })
      } else if (layer.type === 'text') {
        if (!layer.text?.trim()) continue
        const entry = this._ensureTextTexture(layer)
        this._addBandMesh(layer, entry.texture, entry.aspect, 1)
      } else if (layer.type === 'pattern') {
        const entry = this._ensurePatternTexture(layer)
        this._addBandMesh(layer, entry.texture, 1, layer.opacity ?? 1, {
          repeatEnabled: true,
          repeatCount: Math.max(1, Math.round(layer.repeticiones || 8)),
        })
      }
    }
  }

  // Calcula el ancho angular y alto (en ratio de vaso) de una banda.
  // El ancho se deriva del aspect ratio real de la textura para que no se
  // vea estirada: mientras más grande la escala, más se extiende alrededor
  // del vaso (hasta cubrirlo por completo) en vez de cortarse.
  _computeBandDims({ aspect, scale, heightRatio, repeatEnabled }) {
    const verticalRatio = THREE.MathUtils.clamp(BASE_VERTICAL_RATIO * scale, 0.04, 3)
    if (repeatEnabled) {
      return { verticalRatio, angularWidthDeg: 360 }
    }
    const worldHeight = verticalRatio * CUP_HEIGHT
    const worldWidth = worldHeight * aspect
    const bandRadius = radiusAt(THREE.MathUtils.clamp(heightRatio, 0, 1))
    const angularWidthRad = worldWidth / bandRadius
    const angularWidthDeg = THREE.MathUtils.clamp(THREE.MathUtils.radToDeg(angularWidthRad), 4, 360)
    return { verticalRatio, angularWidthDeg }
  }

  // Construye una franja curva pegada a la superficie del vaso (misma
  // fórmula que su CylinderGeometry), en vez de proyectar un decal plano:
  // así el contenido siempre sigue la curvatura real sin cortarse al
  // crecer, y puede envolver el vaso por completo si el ancho llega a 360°.
  _buildBandGeometry({ centerAngleDeg, heightRatio, angularWidthDeg, verticalRatio }) {
    const centerTheta = THREE.MathUtils.degToRad(centerAngleDeg)
    const angularWidthRad = THREE.MathUtils.degToRad(Math.min(angularWidthDeg, 360))
    const tCenter = heightRatio
    const tMin = tCenter - verticalRatio / 2
    const tMax = tCenter + verticalRatio / 2

    const segX = Math.max(4, Math.min(128, Math.round(THREE.MathUtils.radToDeg(angularWidthRad) / 5)))

    const positions = []
    const normals = []
    const uvs = []

    for (let i = 0; i <= segX; i++) {
      const u = i / segX
      const theta = centerTheta - angularWidthRad / 2 + u * angularWidthRad
      const sinT = Math.sin(theta)
      const cosT = Math.cos(theta)

      // Normal real de un tronco de cono (perpendicular a las tangentes
      // angular y vertical de su superficie), no una aproximación radial.
      const normal = new THREE.Vector3(CUP_HEIGHT * sinT, -CUP_RADIUS_DELTA, CUP_HEIGHT * cosT).normalize()

      for (const t of [tMin, tMax]) {
        const tClamped = THREE.MathUtils.clamp(t, -1, 2)
        const radius = radiusAt(tClamped) + BAND_RADIAL_OFFSET
        const y = -CUP_HEIGHT / 2 + tClamped * CUP_HEIGHT
        positions.push(radius * sinT, y, radius * cosT)
        normals.push(normal.x, normal.y, normal.z)
        uvs.push(u, t === tMin ? 0 : 1)
      }
    }

    const indices = []
    for (let i = 0; i < segX; i++) {
      const a = i * 2
      const b = a + 1
      const c = a + 2
      const d = a + 3
      indices.push(a, c, b, c, d, b)
    }

    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3))
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
    geometry.setIndex(indices)
    return geometry
  }

  _addBandMesh(layer, texture, aspect, opacity, { repeatEnabled = false, repeatCount = 1 } = {}) {
    const { verticalRatio, angularWidthDeg } = this._computeBandDims({
      aspect,
      scale: layer.scale,
      heightRatio: layer.heightRatio,
      repeatEnabled,
    })

    if (repeatEnabled) {
      texture.wrapS = THREE.RepeatWrapping
      texture.repeat.set(repeatCount, 1)
    } else {
      texture.wrapS = THREE.ClampToEdgeWrapping
      texture.repeat.set(1, 1)
    }
    texture.needsUpdate = true

    const geometry = this._buildBandGeometry({
      centerAngleDeg: layer.angleDeg,
      heightRatio: layer.heightRatio,
      angularWidthDeg,
      verticalRatio,
    })
    const material = new THREE.MeshStandardMaterial({
      map: texture,
      transparent: true,
      opacity,
      side: THREE.DoubleSide,
      depthTest: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      roughness: 0.5,
    })
    const mesh = new THREE.Mesh(geometry, material)
    mesh.userData.layerId = layer.id
    this.scene.add(mesh)
    this._activeBandMeshes.push(mesh)
  }

  resize() {
    const { clientWidth, clientHeight } = this.container
    if (!clientWidth || !clientHeight) return
    this.camera.aspect = clientWidth / clientHeight
    this.camera.updateProjectionMatrix()
    this.renderer.setSize(clientWidth, clientHeight)
  }

  exportImage() {
    this.renderer.render(this.scene, this.camera)
    return this.renderer.domElement.toDataURL('image/png')
  }

  _animate() {
    this._raf = requestAnimationFrame(this._animate)
    this.controls.update()
    this.renderer.render(this.scene, this.camera)
  }

  dispose() {
    cancelAnimationFrame(this._raf)
    this._resizeObserver.disconnect()
    this.controls.dispose()
    const dom = this.renderer.domElement
    dom.removeEventListener('wheel', this._onWheel)
    dom.removeEventListener('pointerdown', this._onPointerDown)
    dom.removeEventListener('pointermove', this._onPointerMove)
    window.removeEventListener('pointerup', this._onPointerUp)
    window.removeEventListener('pointercancel', this._onPointerUp)
    this._clearAllBandMeshes()
    for (const cache of [this._logoTextures, this._textTextures, this._patternTextures]) {
      for (const entry of cache.values()) entry.texture?.dispose()
    }
    this.cupMesh.geometry.dispose()
    this.bottomMesh.geometry.dispose()
    this.cupMaterial.dispose()
    this.renderer.dispose()
    this.container.removeChild(this.renderer.domElement)
  }
}
