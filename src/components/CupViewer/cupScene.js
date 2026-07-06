import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { DecalGeometry } from 'three/addons/geometries/DecalGeometry.js'
import { createPatternCanvas, createTextCanvas } from '../../utils/canvasTextures'

// Proporciones de un vaso térmico/tumbler: más ancho arriba que abajo.
const CUP_RADIUS_TOP = 3.6
const CUP_RADIUS_BOTTOM = 2.7
const CUP_HEIGHT = 9
const CUP_SEGMENTS = 64

// Gestiona la escena Three.js del vaso: geometría, luces, controles de
// órbita y las capas (logo / texto / patrón) proyectadas como decals sobre
// la superficie curva. Es una clase JS "vanilla" (no un hook) para mantener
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

    this.controls = new OrbitControls(this.camera, this.renderer.domElement)
    this.controls.enableDamping = true
    this.controls.minDistance = 9
    this.controls.maxDistance = 24
    this.controls.target.set(0, 0, 0)

    this._buildLights()
    this._buildCup()

    this.layers = []
    this._activeDecalMeshes = []
    this._logoTextures = new Map()
    this._textTextures = new Map()
    this._patternTextures = new Map()

    this._resizeObserver = new ResizeObserver(() => this.resize())
    this._resizeObserver.observe(container)
    this.resize()

    this._animate = this._animate.bind(this)
    this._raf = requestAnimationFrame(this._animate)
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
    this._rebuildAllDecals()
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
      this._rebuildAllDecals()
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
    const key = `${layer.icon}|${layer.color}`
    const cached = this._patternTextures.get(layer.id)
    if (cached && cached.key === key) return cached
    cached?.texture?.dispose()
    const canvas = createPatternCanvas({ iconId: layer.icon, color: layer.color })
    const texture = new THREE.CanvasTexture(canvas)
    texture.colorSpace = THREE.SRGBColorSpace
    const entry = { key, texture, aspect: 1 }
    this._patternTextures.set(layer.id, entry)
    return entry
  }

  _clearAllDecalMeshes() {
    for (const mesh of this._activeDecalMeshes) {
      this.scene.remove(mesh)
      mesh.geometry.dispose()
      mesh.material.dispose()
    }
    this._activeDecalMeshes = []
  }

  // El logo siempre se dibuja al final (encima) porque es "el elemento
  // principal"; patrón y texto se proyectan antes, debajo de él.
  _rebuildAllDecals() {
    this._clearAllDecalMeshes()
    const ordered = [
      ...this.layers.filter((l) => l.type !== 'logo'),
      ...this.layers.filter((l) => l.type === 'logo'),
    ]

    for (const layer of ordered) {
      if (layer.type === 'logo') {
        if (!layer.src) continue
        const entry = this._ensureLogoTexture(layer)
        if (entry.texture) this._addDecalMesh(layer, entry.texture, entry.aspect, 1)
      } else if (layer.type === 'text') {
        if (!layer.text?.trim()) continue
        const entry = this._ensureTextTexture(layer)
        this._addDecalMesh(layer, entry.texture, entry.aspect, 1)
      } else if (layer.type === 'pattern') {
        const entry = this._ensurePatternTexture(layer)
        const count = Math.max(1, Math.round(layer.repeticiones || 8))
        for (let i = 0; i < count; i++) {
          const angleDeg = layer.angleDeg + (360 / count) * i
          this._addDecalMesh({ ...layer, angleDeg }, entry.texture, entry.aspect, layer.opacity ?? 1)
        }
      }
    }
  }

  // Ubica una capa sobre la superficie curva del vaso: lanza un rayo
  // horizontal desde afuera hacia el eje del vaso a la altura/ángulo
  // pedidos, y usa el punto + normal de impacto para orientar el decal.
  _addDecalMesh(layer, texture, aspect, opacity) {
    const { angleDeg, heightRatio, scale, rotationDeg = 0 } = layer
    const theta = THREE.MathUtils.degToRad(angleDeg)
    const y = -CUP_HEIGHT / 2 + heightRatio * CUP_HEIGHT
    const rayRadius = Math.max(CUP_RADIUS_TOP, CUP_RADIUS_BOTTOM) + 5

    // theta=0 apunta hacia +Z (de frente a la cámara por defecto).
    const origin = new THREE.Vector3(rayRadius * Math.sin(theta), y, rayRadius * Math.cos(theta))
    const direction = new THREE.Vector3(-Math.sin(theta), 0, -Math.cos(theta)).normalize()
    const raycaster = new THREE.Raycaster(origin, direction, 0, rayRadius * 2)
    const hits = raycaster.intersectObject(this.cupMesh)
    if (!hits.length) return
    const hit = hits[0]

    const normalMatrix = new THREE.Matrix3().getNormalMatrix(this.cupMesh.matrixWorld)
    const worldNormal = hit.face.normal.clone().applyMatrix3(normalMatrix).normalize()

    const helper = new THREE.Object3D()
    helper.position.copy(hit.point)
    helper.lookAt(hit.point.clone().add(worldNormal))
    helper.rotateZ(THREE.MathUtils.degToRad(rotationDeg))

    const baseHeight = 2.6 * scale
    const size = new THREE.Vector3(baseHeight * aspect, baseHeight, 2.5)

    const geometry = new DecalGeometry(this.cupMesh, helper.position, helper.rotation, size)
    const material = new THREE.MeshStandardMaterial({
      map: texture,
      transparent: true,
      opacity,
      depthTest: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      roughness: 0.5,
    })
    const mesh = new THREE.Mesh(geometry, material)
    this.scene.add(mesh)
    this._activeDecalMeshes.push(mesh)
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
    this._clearAllDecalMeshes()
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
