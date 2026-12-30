import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

export type Telemetry = { alive: number; kills: number; step: number; fps: number; size: number }
type Engine = WebAssembly.Exports & {
  memory: WebAssembly.Memory
  __wasm_call_ctors: () => void
  blood_alloc: (size: number, alignment: number) => number
  blood_free: (ptr: number, size: number) => void
  init: (ptr: number, length: number, seed: number) => void
  step: (ptr: number, length: number, grid: number, gridLength: number, dt: number, x: number, z: number, endless: number) => number
  fire_minigun: (ptr: number, length: number, grid: number, gridLength: number, x: number, z: number, radius: number, force: number) => number
  fire_rocket: (ptr: number, length: number, grid: number, gridLength: number, x: number, z: number, radius: number) => number
}
const COUNT = 60000
const STRIDE = 8
const FLOATS = COUNT * STRIDE
const GRID = 8192 + COUNT
const box = (w: number, h: number, d: number, color: number) =>
  new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color, roughness: 0.9 }))

function placedBox(parent: THREE.Object3D, size: [number, number, number], pos: [number, number, number], color: number) {
  const mesh = box(...size, color)
  mesh.position.set(...pos)
  parent.add(mesh)
  return mesh
}

function town(scene: THREE.Scene) {
  const ground = box(220, 0.5, 240, 0x343b3c)
  ground.position.y = -0.5
  scene.add(ground)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 256
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Unable to create the ground texture')
  ctx.fillStyle = '#555b59'
  ctx.fillRect(0, 0, 256, 256)
  for (let y = 0; y < 256; y += 16) {
    for (let x = -16; x < 256; x += 32) {
      const shade = 70 + ((x * 11 + y * 7 + 1024) % 18)
      ctx.fillStyle = `rgb(${shade},${shade + 3},${shade + 1})`
      ctx.fillRect(x + (y % 32 ? 16 : 0) + 1, y + 1, 30, 14)
    }
  }
  const texture = new THREE.CanvasTexture(canvas)
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping
  texture.repeat.set(28, 38)
  texture.colorSpace = THREE.SRGBColorSpace
  const plaza = new THREE.Mesh(new THREE.PlaneGeometry(68, 170), new THREE.MeshStandardMaterial({ map: texture, roughness: 1 }))
  plaza.rotation.x = -Math.PI / 2
  plaza.position.set(0, -0.22, -4)
  scene.add(plaza)

  const colors = [0x8e665c, 0x9c876b, 0x627875, 0xa18472, 0x6d7277, 0x95745d, 0x817b6a]
  const warm = new THREE.MeshBasicMaterial({ color: 0xffc971 })
  const dark = new THREE.MeshStandardMaterial({ color: 0x242b2c })
  const shopNames = ['BOULANGERIE', 'CAFE', 'APOTHEKE', 'BLUMEN', 'BISTRO']
  const shopSigns = shopNames.map(name => {
    const sign = document.createElement('canvas')
    sign.width = 512
    sign.height = 96
    const context = sign.getContext('2d')
    if (!context) throw new Error('Unable to create storefront signs')
    context.fillStyle = '#e9d8b0'
    context.fillRect(0, 0, sign.width, sign.height)
    context.strokeStyle = '#775440'
    context.lineWidth = 6
    context.strokeRect(4, 4, sign.width - 8, sign.height - 8)
    context.fillStyle = '#514136'
    context.font = 'bold 53px Georgia, serif'
    context.textAlign = 'center'
    context.textBaseline = 'middle'
    context.fillText(name, sign.width / 2, sign.height / 2, 470)
    const map = new THREE.CanvasTexture(sign)
    map.colorSpace = THREE.SRGBColorSpace
    return new THREE.MeshBasicMaterial({ map })
  })
  const windows: THREE.Matrix4[] = []
  for (const side of [-1, 1]) {
    placedBox(scene, [4.5, 0.2, 154], [side * 30.25, -0.1, 0], 0x77756a)
    placedBox(scene, [0.2, 0.24, 154], [side * 28, -0.08, 0], 0xaaa18b)
    for (let n = 0; n < 13; n++) {
      const z = -64 + n * 11.5
      const height = 13 + (n % 4) * 2.4
      const x = side * 38
      placedBox(scene, [11, height, 11], [x, height / 2, z], colors[(n + (side + 1) * 2) % colors.length])
      placedBox(scene, [11.5, 0.5, 11.5], [x, height + 0.2, z], 0x3e4543)
      const roof = new THREE.Mesh(new THREE.ConeGeometry(8, 4, 4), dark)
      roof.position.set(x, height + 2.2, z)
      roof.rotation.y = Math.PI / 4
      scene.add(roof)
      for (let floor = 0; floor < Math.floor(height / 4) - 1; floor++) {
        for (let w = -1; w <= 1; w++) {
          const matrix = new THREE.Matrix4()
          matrix.makeTranslation(side * 32.45, 6 + floor * 3.8, z + w * 2.9)
          windows.push(matrix)
        }
      }
      const storefront = side * 32.4
      placedBox(scene, [0.18, 3.8, 10.2], [storefront, 1.9, z], 0x55453d)
      for (const offset of [-3.1, 3.1]) {
        const display = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.3, 2.55), warm)
        display.position.set(side * 32.28, 1.65, z + offset)
        scene.add(display)
        placedBox(scene, [0.15, 0.1, 2.6], [side * 32.18, 1.65, z + offset], 0x6a4a37)
      }
      placedBox(scene, [0.14, 2.8, 1.7], [side * 32.27, 1.4, z], 0x382f2a)
      placedBox(scene, [0.16, 1.4, 1.1], [side * 32.17, 1.9, z], 0xe6b774)
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(8.7, 1), shopSigns[n % shopSigns.length])
      sign.position.set(side * 32.14, 4.7, z)
      sign.rotation.y = side === -1 ? Math.PI / 2 : -Math.PI / 2
      scene.add(sign)
      for (let stripe = 0; stripe < 8; stripe++) {
        const awning = placedBox(scene, [2.4, 0.15, 1.1], [side * 31.3, 3.75, z - 3.85 + stripe * 1.1], stripe % 2 ? 0xede0c1 : (n % 2 ? 0x6d7765 : 0x9b5146))
        awning.rotation.z = side * 0.16
      }
    }
  }
  const win = new THREE.InstancedMesh(new THREE.BoxGeometry(0.12, 1.75, 1.3), warm, windows.length)
  windows.forEach((m, i) => win.setMatrixAt(i, m))
  scene.add(win)

  // The tower closes the perspective at the far end of the square.
  placedBox(scene, [20, 17, 15], [0, 8.5, -76], 0x9b9581)
  placedBox(scene, [11, 34, 11], [0, 17, -76], 0xaca38c)
  placedBox(scene, [12, 1, 12], [0, 34, -76], 0x706f63)
  const spire = new THREE.Mesh(new THREE.ConeGeometry(8, 19, 4), new THREE.MeshStandardMaterial({ color: 0x222e37 }))
  spire.position.set(0, 44, -76)
  spire.rotation.y = Math.PI / 4
  scene.add(spire)
  placedBox(scene, [4, 7, 0.2], [0, 3.5, -68.4], 0x3d2925)
  const clock = new THREE.Mesh(new THREE.CircleGeometry(2.5, 32), new THREE.MeshBasicMaterial({ color: 0xffe6a3 }))
  clock.position.set(0, 26, -70.4)
  scene.add(clock)
  placedBox(scene, [0.12, 1.4, 0.1], [0, 26.65, -70.25], 0x4c4940)
  placedBox(scene, [1.1, 0.12, 0.1], [0.5, 26, -70.25], 0x4c4940)
  const churchLight = new THREE.PointLight(0xffc37b, 35, 38)
  churchLight.position.set(0, 20, -64)
  scene.add(churchLight)

  const bulbGeo = new THREE.SphereGeometry(0.22, 6, 4)
  const bulbs: THREE.Matrix4[] = []
  const wirePositions: number[] = []
  for (let row = 0; row < 8; row++) {
    const z = -52 + row * 15
    for (let j = 0; j <= 16; j++) {
      const x = -32 + j * 4
      const y = 12.5 - 2.3 * (1 - (x / 32) ** 2)
      bulbs.push(new THREE.Matrix4().makeTranslation(x, y, z))
      if (j) {
        const px = x - 4
        const py = 12.5 - 2.3 * (1 - (px / 32) ** 2)
        wirePositions.push(px, py + 0.15, z, x, y + 0.15, z)
      }
    }
  }
  const lights = new THREE.InstancedMesh(bulbGeo, new THREE.MeshBasicMaterial({ color: 0xffde9d }), bulbs.length)
  bulbs.forEach((m, i) => lights.setMatrixAt(i, m))
  scene.add(lights)
  const wire = new THREE.BufferGeometry()
  wire.setAttribute('position', new THREE.Float32BufferAttribute(wirePositions, 3))
  scene.add(new THREE.LineSegments(wire, new THREE.LineBasicMaterial({ color: 0x403d35 })))

  const treeCount = 18
  const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.25, 0.4, 4.5, 7), new THREE.MeshStandardMaterial({ color: 0x5d4935 }), treeCount)
  const crowns = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 }), treeCount * 3)
  const matrix = new THREE.Matrix4()
  const rotation = new THREE.Quaternion()
  const position = new THREE.Vector3()
  const scale = new THREE.Vector3()
  const treeColor = new THREE.Color()
  for (let i = 0; i < treeCount; i++) {
    const x = i % 2 ? 30.1 : -30.1
    const z = -58 + Math.floor(i / 2) * 15
    trunks.setMatrixAt(i, matrix.makeTranslation(x, 2.25, z))
    for (let branch = 0; branch < 3; branch++) {
      position.set(x + (branch - 1) * 0.8, 5 + (branch % 2) * 1.1, z + (branch - 1) * 0.75)
      scale.set(1.7, 2.1, 1.7)
      crowns.setMatrixAt(i * 3 + branch, matrix.compose(position, rotation, scale))
      crowns.setColorAt(i * 3 + branch, treeColor.setHex([0x405e43, 0x50684b, 0x3b5846][(i + branch) % 3]))
    }
  }
  scene.add(trunks, crowns)
}

function helicopter() {
  const group = new THREE.Group()
  const olive = 0x62694e
  const body = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), new THREE.MeshStandardMaterial({ color: olive, roughness: 0.85 }))
  body.scale.set(5, 2.1, 2.1)
  group.add(body)
  placedBox(group, [4, 2.8, 4], [-1, 0.1, 0], olive)
  const nose = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), new THREE.MeshStandardMaterial({ color: 0x26373a, roughness: 0.35 }))
  nose.scale.set(2.1, 1.25, 1.85)
  nose.position.set(3.4, 0.7, 0)
  group.add(nose)
  const tail = placedBox(group, [8, 0.8, 0.8], [-7.3, 0.7, 0], olive)
  tail.rotation.z = -0.06
  placedBox(group, [1, 3, 0.25], [-11, 1.6, 0], 0x70765a)
  for (const z of [-1.6, 1.6]) {
    placedBox(group, [8, 0.12, 0.12], [0, -2.7, z], 0x202c2b)
    for (const x of [-2, 2]) {
      const strut = placedBox(group, [0.12, 1.3, 0.12], [x, -2.1, z], 0x252f2c)
      strut.rotation.z = x * 0.1
    }
  }
  placedBox(group, [2.4, 1.7, 0.1], [-1, 0.2, 2.03], 0x222c29)
  const rotor = new THREE.Group()
  rotor.position.y = 2.35
  placedBox(rotor, [15, 0.08, 0.35], [0, 0, 0], 0x222928)
  placedBox(rotor, [0.35, 0.08, 15], [0, 0, 0], 0x222928)
  group.add(rotor)
  const tailRotor = new THREE.Group()
  tailRotor.position.set(-11, 1, 0.55)
  placedBox(tailRotor, [0.12, 3, 0.12], [0, 0, 0], 0x202827)
  placedBox(tailRotor, [3, 0.12, 0.12], [0, 0, 0], 0x202827)
  group.add(tailRotor)
  const label = document.createElement('canvas')
  label.width = 128; label.height = 64
  const ctx = label.getContext('2d')
  if (!ctx) throw new Error('Unable to create helicopter marking')
  ctx.fillStyle = '#e8ddae'; ctx.fillRect(0, 0, 128, 64)
  ctx.fillStyle = '#333b2e'; ctx.font = 'bold 48px monospace'; ctx.fillText('07', 29, 49)
  const decal = new THREE.Mesh(new THREE.PlaneGeometry(2, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(label), side: THREE.DoubleSide }))
  decal.position.set(-8, 0.9, 0.46)
  group.add(decal)
  return { group, rotor, tailRotor }
}

function zombieGeometry() {
  const parts: THREE.BufferGeometry[] = []
  const add = (w: number, h: number, d: number, x: number, y: number, z: number, color: number, tilt = 0) => {
    const geo = new THREE.BoxGeometry(w, h, d)
    geo.rotateX(tilt)
    geo.translate(x, y, z)
    const shade = new THREE.Color(color)
    const colors = new Float32Array(geo.attributes.position.count * 3)
    for (let i = 0; i < colors.length; i += 3) {
      colors[i] = shade.r
      colors[i + 1] = shade.g
      colors[i + 2] = shade.b
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    parts.push(geo)
  }
  add(0.28, 0.62, 0.20, 0, 1.08, 0, 0x887764, 0.12)
  add(0.15, 0.17, 0.03, -0.05, 1.07, 0.12, 0x69433a)
  add(0.23, 0.29, 0.22, 0, 1.53, 0.03, 0xa5ad87, 0.12)
  add(0.24, 0.07, 0.23, 0, 1.68, 0.03, 0x4d4a3e)
  add(0.24, 0.055, 0.025, 0, 1.55, 0.15, 0x41483b)
  for (const side of [-1, 1]) {
    add(0.055, 0.035, 0.03, side * 0.065, 1.55, 0.17, 0xe0d4a1)
    add(0.10, 0.62, 0.13, side * 0.085, 0.46, 0, 0x4d5350, side * 0.06)
    add(0.11, 0.09, 0.19, side * 0.085, 0.14, 0.04, 0x383c37)
    add(0.10, 0.44, 0.11, side * 0.20, 1.12, 0.20, 0x81725e, -0.9)
    add(0.11, 0.13, 0.13, side * 0.20, 0.97, 0.37, 0xa5ad87)
  }
  add(0.12, 0.04, 0.03, 0, 1.44, 0.15, 0x574037)
  const merged = mergeGeometries(parts)
  parts.forEach(p => p.dispose())
  if (!merged) throw new Error('Could not construct zombie geometry')
  return merged
}

type Effect = { object: THREE.Object3D; age: number; duration: number; kind: 'tracer' | 'blast' }

export class Game {
  private readonly element: HTMLElement
  private readonly engine: Engine
  private readonly size: number
  private readonly report: (stats: Telemetry) => void
  private readonly scene = new THREE.Scene()
  private readonly camera = new THREE.PerspectiveCamera(52, 1, 0.1, 350)
  private readonly renderer: THREE.WebGLRenderer
  private readonly heli = helicopter()
  private readonly gun = new THREE.Group()
  private readonly gunnerView = new THREE.Group()
  private readonly ray = new THREE.Raycaster()
  private readonly pointer = new THREE.Vector2(0, 0)
  private readonly ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)
  private readonly aim = new THREE.Vector3()
  private readonly heliPosition = new THREE.Vector3()
  private readonly tracerStart = new THREE.Vector3()
  private readonly effects: Effect[] = []
  private readonly uniforms = { time: { value: 0 } }
  private readonly crowd: THREE.InstancedMesh
  private readonly dataPtr: number
  private readonly gridPtr: number
  private data: Float32Array
  private positions: THREE.InstancedInterleavedBuffer
  private frame = 0
  private last = 0
  private clock = 0
  private reportAt = 0
  private frames = 0
  private kills = 0
  private alive = COUNT
  private stepMs = 0
  private firing = false
  private gunner = true
  private endless = false
  private shotTimer = 0
  private rocketTimer = 0
  private shake = 0

  static async create(element: HTMLElement, report: (stats: Telemetry) => void) {
    const response = await fetch(`${import.meta.env.BASE_URL}zombie.wasm`)
    if (!response.ok) throw new Error(`Could not load zombie.wasm (HTTP ${response.status})`)
    const bytes = await response.arrayBuffer()
    const { instance } = await WebAssembly.instantiate(bytes)
    const engine = instance.exports as Engine
    engine.__wasm_call_ctors()
    return new Game(element, engine, bytes.byteLength / 1024, report)
  }

  private constructor(element: HTMLElement, engine: Engine, size: number, report: (stats: Telemetry) => void) {
    this.element = element
    this.engine = engine
    this.size = size
    this.report = report
    this.dataPtr = engine.blood_alloc(FLOATS * 4, 16) >>> 0
    this.gridPtr = engine.blood_alloc(GRID * 4, 16) >>> 0
    if (!this.dataPtr || !this.gridPtr) throw new Error('Unable to allocate simulation memory')
    engine.init(this.dataPtr, FLOATS, 42)
    engine.step(this.dataPtr, FLOATS, this.gridPtr, GRID, 0, 0, -5, 0)
    this.data = new Float32Array(engine.memory.buffer, this.dataPtr, FLOATS)
    this.positions = new THREE.InstancedInterleavedBuffer(this.data, STRIDE)
    this.positions.setUsage(THREE.DynamicDrawUsage)
    const geometry = zombieGeometry()
    geometry.setAttribute('crowdPosition', new THREE.InterleavedBufferAttribute(this.positions, 3, 0))
    geometry.setAttribute('crowdVariant', new THREE.InterleavedBufferAttribute(this.positions, 1, 7))
    const material = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, vertexColors: true })
    material.onBeforeCompile = shader => {
      shader.uniforms.crowdTime = this.uniforms.time
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec3 crowdPosition;\nattribute float crowdVariant;\nuniform float crowdTime;')
        .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
          float facing = crowdVariant * 6.283185;
          float c = cos(facing);
          float s = sin(facing);
          objectNormal.xz = mat2(c, -s, s, c) * objectNormal.xz;`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          transformed.xz = mat2(c, -s, s, c) * transformed.xz;
          transformed.y += sin(crowdTime * 5.0 + crowdVariant * 12.0) * 0.035;
          transformed += crowdPosition;`)
    }
    this.crowd = new THREE.InstancedMesh(geometry, material, COUNT)
    this.crowd.frustumCulled = false
    const identity = new THREE.Matrix4()
    const color = new THREE.Color()
    const palette = [0xe3efdc, 0xd7e3ce, 0xf1dfd0, 0xd1d7cd, 0xead8ca, 0xcbdcc9, 0xeee9d9]
    for (let i = 0; i < COUNT; i++) {
      this.crowd.setMatrixAt(i, identity)
      this.crowd.setColorAt(i, color.setHex(palette[(i * 13 + Math.floor(i / 300)) % palette.length]))
    }
    this.scene.add(this.crowd)
    this.scene.background = new THREE.Color(0x162238)
    this.scene.fog = new THREE.FogExp2(0x162238, 0.0065)
    this.scene.add(new THREE.HemisphereLight(0xa6b8d1, 0x454239, 1.7))
    const moon = new THREE.DirectionalLight(0xb7c9dc, 1.2)
    moon.position.set(-20, 50, 20)
    this.scene.add(moon)
    town(this.scene)
    this.scene.add(this.heli.group)
    this.makeGun()
    this.makeGunnerView()
    this.camera.add(this.gunnerView)
    this.heli.group.visible = false
    this.scene.add(this.camera)
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5))
    this.renderer.outputColorSpace = THREE.SRGBColorSpace
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.2
    element.appendChild(this.renderer.domElement)
    window.addEventListener('resize', this.resize)
    window.addEventListener('pointermove', this.move)
    window.addEventListener('pointerup', this.up)
    window.addEventListener('blur', this.up)
    window.addEventListener('keydown', this.key)
    this.renderer.domElement.addEventListener('pointerdown', this.down)
    this.renderer.domElement.addEventListener('contextmenu', this.context)
    this.resize()
    this.frame = requestAnimationFrame(this.tick)
  }

  private makeGun() {
    placedBox(this.gun, [0.23, 0.2, 0.95], [0, 0, 0], 0x252a28)
    for (let i = 0; i < 6; i++) {
      const angle = i * Math.PI / 3
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.25, 6), new THREE.MeshStandardMaterial({ color: 0x202523, metalness: 0.6, roughness: 0.45 }))
      barrel.rotation.x = Math.PI / 2
      barrel.position.set(Math.cos(angle) * 0.075, Math.sin(angle) * 0.075, -0.8)
      this.gun.add(barrel)
    }
    placedBox(this.gun, [0.12, 0.4, 0.12], [0, -0.23, 0.3], 0x181e1c)
    for (let i = 0; i < 10; i++) placedBox(this.gun, [0.07, 0.08, 0.07], [0.18 + i * 0.055, -0.09 - i * i * 0.002, 0.1], 0xc59646)
    this.gun.position.set(0.63, -0.48, -1.15)
  }

  private makeGunnerView() {
    this.gunnerView.add(this.gun)
    placedBox(this.gunnerView, [0.13, 2, 0.13], [-1.25, 0, -1.7], 0x313a30)
    placedBox(this.gunnerView, [3, 0.16, 0.16], [0, 0.82, -1.7], 0x313a30)
    placedBox(this.gunnerView, [3, 0.24, 0.6], [0, -0.82, -1.45], 0x424a39)
    placedBox(this.gunnerView, [0.18, 1.3, 0.12], [1.35, 0.1, -1.7], 0x313a30)
    const armMaterial = new THREE.MeshStandardMaterial({ color: 0xb3916f, roughness: 1 })
    const armGeometry = new THREE.CylinderGeometry(0.09, 0.12, 0.8, 8)
    const leftArm = new THREE.Mesh(armGeometry, armMaterial)
    leftArm.position.set(0.12, -0.6, -0.92)
    leftArm.rotation.z = -1.05
    this.gunnerView.add(leftArm)
    const rightArm = new THREE.Mesh(armGeometry, armMaterial)
    rightArm.position.set(0.95, -0.6, -0.92)
    rightArm.rotation.z = 1.05
    this.gunnerView.add(rightArm)
    placedBox(this.gunnerView, [0.17, 0.15, 0.18], [0.47, -0.42, -1.05], 0x403e32)
    placedBox(this.gunnerView, [0.17, 0.15, 0.18], [0.68, -0.42, -1.05], 0x403e32)
  }

  private resize = () => {
    const w = this.element.clientWidth, h = this.element.clientHeight
    if (!w || !h) return
    this.camera.aspect = w / h
    this.camera.updateProjectionMatrix()
    this.renderer.setSize(w, h)
  }
  private move = (event: PointerEvent) => {
    const rect = this.renderer.domElement.getBoundingClientRect()
    this.pointer.set(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1)
    const reticle = document.querySelector<HTMLElement>('.reticle')
    if (reticle) { reticle.style.left = `${event.clientX}px`; reticle.style.top = `${event.clientY}px` }
  }
  private down = (event: PointerEvent) => {
    this.move(event)
    if (event.button === 0) this.firing = true
    if (event.button === 2) this.rocket()
  }
  private up = () => { this.firing = false }
  private context = (event: Event) => event.preventDefault()
  private key = (event: KeyboardEvent) => {
    if (event.code === 'Space' && !event.repeat) { event.preventDefault(); this.rocket() }
  }

  private target() {
    this.ray.setFromCamera(this.pointer, this.camera)
    return this.ray.ray.intersectPlane(this.ground, this.aim) !== null
  }
  private shoot(radius: number, force: number, rocket: boolean) {
    if (!this.target()) return
    const x = THREE.MathUtils.clamp(this.aim.x, -28, 28)
    const z = THREE.MathUtils.clamp(this.aim.z, -63, 64)
    const hits = rocket
      ? this.engine.fire_rocket(this.dataPtr, FLOATS, this.gridPtr, GRID, x, z, radius)
      : this.engine.fire_minigun(this.dataPtr, FLOATS, this.gridPtr, GRID, x, z, radius, force)
    this.kills += hits
    this.alive = Math.max(0, this.alive - hits)
    const end = new THREE.Vector3(x, 0.3, z)
    if (rocket) {
      const sphere = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), new THREE.MeshBasicMaterial({ color: 0xff9a34, transparent: true, opacity: 0.85 }))
      sphere.position.copy(end)
      this.scene.add(sphere)
      this.effects.push({ object: sphere, age: 0, duration: 0.65, kind: 'blast' })
      this.shake = 0.55
    } else {
      this.tracerStart.copy(this.heliPosition).add(new THREE.Vector3(0, -1, 0))
      const geom = new THREE.BufferGeometry().setFromPoints([this.tracerStart, end])
      const tracer = new THREE.Line(geom, new THREE.LineBasicMaterial({ color: 0xffe6a3, transparent: true }))
      this.scene.add(tracer)
      this.effects.push({ object: tracer, age: 0, duration: 0.12, kind: 'tracer' })
      const spark = new THREE.Mesh(new THREE.SphereGeometry(0.35, 6, 4), new THREE.MeshBasicMaterial({ color: 0xffd079, transparent: true }))
      spark.position.copy(end)
      this.scene.add(spark)
      this.effects.push({ object: spark, age: 0, duration: 0.16, kind: 'tracer' })
    }
  }
  private rocket() {
    if (this.rocketTimer > 0) return
    this.rocketTimer = 1.2
    this.shoot(5.5, 13, true)
  }
  setGunner(value: boolean) {
    this.gunner = value
    this.gunnerView.visible = value
    this.heli.group.visible = !value
  }
  setEndless(value: boolean) { this.endless = value }
  reset() {
    this.engine.init(this.dataPtr, FLOATS, Math.floor(Math.random() * 100000))
    this.engine.step(this.dataPtr, FLOATS, this.gridPtr, GRID, 0, 0, -5, this.endless ? 1 : 0)
    this.alive = COUNT
    this.kills = 0
  }

  private tick = (now: number) => {
    const dt = this.last ? Math.min((now - this.last) / 1000, 0.05) : 0
    this.last = now
    this.clock += dt
    this.uniforms.time.value = this.clock
    const angle = this.clock * 0.11 + 0.8
    this.heliPosition.set(Math.cos(angle) * 24, 17 + Math.sin(this.clock * 0.7) * 0.4, Math.sin(angle) * 24)
    this.heli.group.position.copy(this.heliPosition)
    this.heli.group.rotation.y = -angle
    this.heli.rotor.rotation.y += dt * 30
    this.heli.tailRotor.rotation.z += dt * 35
    const direction = new THREE.Vector3(-Math.sin(angle), 0, Math.cos(angle))
    if (this.gunner) {
      this.camera.position.copy(this.heliPosition).add(new THREE.Vector3(0, -0.3, 0)).addScaledVector(direction, 2)
      this.camera.lookAt(this.heliPosition.x * -1.15, 0, this.heliPosition.z * -1.15)
    } else {
      this.camera.position.set(this.heliPosition.x * 1.9, this.heliPosition.y + 12, this.heliPosition.z * 1.9)
      this.camera.lookAt(this.heliPosition.x * 0.45, 6, this.heliPosition.z * 0.45)
    }
    if (this.shake > 0) {
      this.camera.position.x += (Math.random() - 0.5) * this.shake
      this.camera.position.y += (Math.random() - 0.5) * this.shake
      this.shake = Math.max(0, this.shake - dt * 1.4)
    }
    this.shotTimer -= dt
    this.rocketTimer -= dt
    if (this.firing && this.shotTimer <= 0) { this.shoot(0.75, 6, false); this.shotTimer = 0.075 }
    const start = performance.now()
    this.alive = this.engine.step(this.dataPtr, FLOATS, this.gridPtr, GRID, dt, 0, -5, this.endless ? 1 : 0)
    this.stepMs = performance.now() - start
    if (this.data.buffer !== this.engine.memory.buffer) {
      this.data = new Float32Array(this.engine.memory.buffer, this.dataPtr, FLOATS)
      this.positions.array = this.data
    }
    this.positions.needsUpdate = true
    for (let i = this.effects.length - 1; i >= 0; i--) {
      const effect = this.effects[i]
      effect.age += dt
      if (effect.kind === 'blast') effect.object.scale.setScalar(1 + effect.age * 12)
      const mesh = effect.object as THREE.Mesh
      ;(mesh.material as THREE.Material).opacity = Math.max(0, 1 - effect.age / effect.duration)
      if (effect.age >= effect.duration) {
        this.scene.remove(effect.object)
        mesh.geometry.dispose()
        ;(mesh.material as THREE.Material).dispose()
        this.effects.splice(i, 1)
      }
    }
    this.renderer.render(this.scene, this.camera)
    this.frames++
    if (now - this.reportAt > 400) {
      const elapsed = now - this.reportAt
      this.report({ alive: this.alive, kills: this.kills, step: this.stepMs, fps: this.reportAt ? Math.round(this.frames * 1000 / elapsed) : 0, size: this.size })
      this.frames = 0
      this.reportAt = now
    }
    this.frame = requestAnimationFrame(this.tick)
  }

  dispose() {
    cancelAnimationFrame(this.frame)
    window.removeEventListener('resize', this.resize)
    window.removeEventListener('pointermove', this.move)
    window.removeEventListener('pointerup', this.up)
    window.removeEventListener('blur', this.up)
    window.removeEventListener('keydown', this.key)
    this.renderer.domElement.removeEventListener('pointerdown', this.down)
    this.renderer.domElement.removeEventListener('contextmenu', this.context)
    this.scene.traverse(object => {
      if (object instanceof THREE.Mesh || object instanceof THREE.LineSegments || object instanceof THREE.Line) {
        object.geometry.dispose()
        const materials = Array.isArray(object.material) ? object.material : [object.material]
        materials.forEach(material => {
          if (material instanceof THREE.MeshStandardMaterial || material instanceof THREE.MeshBasicMaterial) material.map?.dispose()
          material.dispose()
        })
      }
    })
    this.engine.blood_free(this.dataPtr, FLOATS * 4)
    this.engine.blood_free(this.gridPtr, GRID * 4)
    this.renderer.dispose()
    this.renderer.domElement.remove()
  }
}
