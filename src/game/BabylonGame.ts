import {
  Engine,
  Scene,
  UniversalCamera,
  Vector3,
  HemisphericLight,
  DirectionalLight,
  PointLight,
  MeshBuilder,
  StandardMaterial,
  Color3,
  Mesh,
  AbstractMesh,
  PointerEventTypes,
  type Nullable,
} from '@babylonjs/core'
import { useGameStore, type Zombie } from '../store/gameStore'
import { createCollisionBox, checkCollision, resolveCollision, type CollisionBox } from '../utils/collision'
import { audioManager } from '../utils/audio'
import { GameRules } from './GameRules'
import { MAP_CONFIG, PLAYER_CONFIG, ZOMBIE_CONFIG, WAVE_CONFIG } from '../config/gameConfig'
import { createSeededRandom } from '../utils/seededRandom'

export class BabylonGame {
  private engine: Engine
  private scene: Scene
  private camera!: UniversalCamera
  private canvas: HTMLCanvasElement
  private playerPosition: Vector3
  private velocity: Vector3
  private moveForward = false
  private moveBackward = false
  private moveLeft = false
  private moveRight = false
  private canJump = false
  private lastDamageTime = 0
  private collisionBoxes: CollisionBox[] = []
  private playerRadius = PLAYER_CONFIG.COLLISION_RADIUS
  private zombieMeshes: Map<string, AbstractMesh> = new Map()
  private weaponMesh: Nullable<AbstractMesh> = null
  private muzzleFlashMesh: Nullable<AbstractMesh> = null
  private muzzleFlashEndTime = 0
  private recoil = 0
  private lastShotTime = 0
  private spawnTimer = 0
  private lastGroanTimes: Map<string, number> = new Map()
  private elapsedTime = 0
  private convertedToDead: Set<string> = new Set()
  private waveStartTimer = 0
  private lastWave = 0
  private inputCleanup: (() => void)[] = []

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas
    this.engine = new Engine(canvas, true, { antialias: true, preserveDrawingBuffer: true })
    this.scene = new Scene(this.engine)
    this.playerPosition = new Vector3(0, PLAYER_CONFIG.HEIGHT, 0)
    this.velocity = Vector3.Zero()

    this.setupScene()
    this.setupLights()
    this.setupFloor()
    this.setupWalls()
    this.setupDecorations()
    this.setupCamera()
    this.setupPointerLock()
    this.setupInput()
    this.setupWeapon()
    this.setupFog()
    this.startGameLoop()
  }

  private setupScene() {
    this.scene.clearColor = new Color3(0.05, 0.05, 0.06)
  }

  private setupLights() {
    new HemisphericLight(
      'hemi',
      new Vector3(0, 1, 0),
      this.scene,
      0.6
    )

    const dirLight = new DirectionalLight(
      'dir',
      new Vector3(-1, -2, -0.5),
      this.scene
    )
    dirLight.position = new Vector3(10, 15, 5)
    dirLight.intensity = 1.2

    new PointLight('point1', new Vector3(0, 8, 0), this.scene, 0.8)
    new PointLight('point2', new Vector3(-10, 5, -10), this.scene, 0.5)
    new PointLight('point3', new Vector3(10, 5, 10), this.scene, 0.5)
  }

  private setupFloor() {
    const size = MAP_CONFIG.FLOOR_SIZE
    const floor = MeshBuilder.CreateGround(
      'floor',
      { width: size, height: size, subdivisions: 20 },
      this.scene
    )
    const mat = new StandardMaterial('floorMat', this.scene)
    mat.diffuseColor = new Color3(0.35, 0.35, 0.29)
    mat.specularColor = new Color3(0.1, 0.1, 0.1)
    mat.emissiveColor = new Color3(0.23, 0.23, 0.16)
    mat.alpha = 1
    floor.material = mat
    floor.receiveShadows = true
  }

  private setupWalls() {
    const walls = GameRules.getWalls()
    const wallMat = new StandardMaterial('wallMat', this.scene)
    wallMat.diffuseColor = new Color3(0.42, 0.35, 0.29)
    wallMat.emissiveColor = new Color3(0.23, 0.16, 0.1)

    walls.forEach((w, i) => {
      const wall = MeshBuilder.CreateBox(
        `wall_${i}`,
        { width: w.size[0], height: w.size[1], depth: w.size[2] },
        this.scene
      )
      wall.position.set(...w.position)
      wall.material = wallMat
      wall.receiveShadows = true
      wall.checkCollisions = false
      this.collisionBoxes.push(createCollisionBox(w.position, w.size))
    })

    const rnd = createSeededRandom(0x5eed)
    const { PILLAR_COUNT, PILLAR_RADIUS_MIN, PILLAR_RADIUS_MAX } = MAP_CONFIG
    for (let i = 0; i < PILLAR_COUNT; i++) {
      const angle = (i / PILLAR_COUNT) * Math.PI * 2
      const radius = PILLAR_RADIUS_MIN + rnd() * (PILLAR_RADIUS_MAX - PILLAR_RADIUS_MIN)
      const pillar = MeshBuilder.CreateCylinder(
        `pillar_${i}`,
        { height: 3, diameter: 0.6 },
        this.scene
      )
      pillar.position.set(Math.cos(angle) * radius, 1.5, Math.sin(angle) * radius)
      pillar.material = wallMat
    }
  }

  private setupDecorations() {
    const rnd = createSeededRandom(0xdead)
    const obstaclePositions: [number, number, number][] = []
    const obstacleSizes: [number, number, number][] = []
    const {
      OBSTACLE_SMALL_COUNT,
      OBSTACLE_LARGE_COUNT,
      OBSTACLE_SMALL_RADIUS,
      OBSTACLE_LARGE_RADIUS,
      OBSTACLE_SMALL_SIZE,
      OBSTACLE_SMALL_HEIGHT,
      OBSTACLE_LARGE_SIZE,
    } = MAP_CONFIG

    for (let i = 0; i < OBSTACLE_SMALL_COUNT; i++) {
      const angle = (i / OBSTACLE_SMALL_COUNT) * Math.PI * 2
      const radius = OBSTACLE_SMALL_RADIUS[0] + rnd() * (OBSTACLE_SMALL_RADIUS[1] - OBSTACLE_SMALL_RADIUS[0])
      const x = Math.cos(angle) * radius
      const z = Math.sin(angle) * radius
      const size = OBSTACLE_SMALL_SIZE[0] + rnd() * (OBSTACLE_SMALL_SIZE[1] - OBSTACLE_SMALL_SIZE[0])
      const height = OBSTACLE_SMALL_HEIGHT[0] + rnd() * (OBSTACLE_SMALL_HEIGHT[1] - OBSTACLE_SMALL_HEIGHT[0])
      obstaclePositions.push([x, height / 2, z])
      obstacleSizes.push([size, height, size])
    }
    for (let i = 0; i < OBSTACLE_LARGE_COUNT; i++) {
      const angle = (i / OBSTACLE_LARGE_COUNT) * Math.PI * 2 + Math.PI / 8
      const radius = OBSTACLE_LARGE_RADIUS[0] + rnd() * (OBSTACLE_LARGE_RADIUS[1] - OBSTACLE_LARGE_RADIUS[0])
      const x = Math.cos(angle) * radius
      const z = Math.sin(angle) * radius
      obstaclePositions.push([x, OBSTACLE_LARGE_SIZE[1] / 2, z])
      obstacleSizes.push([OBSTACLE_LARGE_SIZE[0], OBSTACLE_LARGE_SIZE[1], OBSTACLE_LARGE_SIZE[0]])
    }

    obstaclePositions.forEach((pos, i) => {
      const box = MeshBuilder.CreateBox(
        `obstacle_${i}`,
        { width: obstacleSizes[i][0], height: obstacleSizes[i][1], depth: obstacleSizes[i][2] },
        this.scene
      )
      box.position.set(...pos)
      const mat = new StandardMaterial(`obsMat_${i}`, this.scene)
      mat.diffuseColor = new Color3(0.15, 0.12, 0.1)
      box.material = mat
      this.collisionBoxes.push(createCollisionBox(pos, obstacleSizes[i]))
    })
  }

  private setupCamera() {
    this.camera = new UniversalCamera(
      'camera',
      new Vector3(0, PLAYER_CONFIG.HEIGHT, 0),
      this.scene
    )
    this.camera.attachControl(this.canvas, true)
    this.camera.fov = (75 * Math.PI) / 180
    this.camera.minZ = 0.1
    this.camera.maxZ = 1000
    this.camera.speed = 0
    this.camera.angularSensibility = 2000
  }

  private setupPointerLock() {
    this.scene.onPointerObservable.add((pointerInfo) => {
      if (pointerInfo.type === PointerEventTypes.POINTERDOWN && pointerInfo.event.button === 0) {
        this.canvas.requestPointerLock?.()
      }
    })
  }

  private setupInput() {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space'].includes(e.code)) {
        e.preventDefault()
      }
      switch (e.code) {
        case 'KeyW': this.moveForward = true; break
        case 'KeyS': this.moveBackward = true; break
        case 'KeyA': this.moveLeft = true; break
        case 'KeyD': this.moveRight = true; break
        case 'Space':
          if (this.canJump) {
            this.velocity.y += PLAYER_CONFIG.JUMP_FORCE
            this.canJump = false
          }
          break
      }
    }

    const handleKeyUp = (e: KeyboardEvent) => {
      switch (e.code) {
        case 'KeyW': this.moveForward = false; break
        case 'KeyS': this.moveBackward = false; break
        case 'KeyA': this.moveLeft = false; break
        case 'KeyD': this.moveRight = false; break
      }
    }

    window.addEventListener('keydown', handleKeyDown, { passive: false })
    window.addEventListener('keyup', handleKeyUp)

    const handleMouseDown = (e: MouseEvent) => {
      if (e.button === 0) this.shoot()
    }

    const handleKeyPress = (e: KeyboardEvent) => {
      if (e.code === 'KeyR') {
        const state = useGameStore.getState()
        if (state.isReloading || state.ammo >= state.maxAmmo || state.reserveAmmo <= 0) return
        state.setIsReloading(true)
        audioManager.playSound('reload', 0.5)
        const need = state.maxAmmo - state.ammo
        const take = Math.min(need, state.reserveAmmo)
        setTimeout(() => {
          const s = useGameStore.getState()
          s.setAmmo(s.ammo + take)
          s.setReserveAmmo(s.reserveAmmo - take)
          s.setIsReloading(false)
        }, GameRules.getWeaponConfig().RELOAD_DURATION_MS)
      }
    }

    window.addEventListener('mousedown', handleMouseDown)
    window.addEventListener('keydown', handleKeyPress)

    this.inputCleanup.push(
      () => window.removeEventListener('keydown', handleKeyDown),
      () => window.removeEventListener('keyup', handleKeyUp),
      () => window.removeEventListener('mousedown', handleMouseDown),
      () => window.removeEventListener('keydown', handleKeyPress)
    )
  }

  private setupWeapon() {
    const fpRoot = new Mesh('fpRoot', this.scene)
    fpRoot.parent = this.camera
    fpRoot.position.set(0.35, -0.35, -0.6)

    const skinMat = new StandardMaterial('armSkin', this.scene)
    skinMat.diffuseColor = new Color3(0.76, 0.6, 0.5)
    skinMat.specularColor = new Color3(0.1, 0.1, 0.1)

    const sleeveMat = new StandardMaterial('sleeve', this.scene)
    sleeveMat.diffuseColor = new Color3(0.2, 0.2, 0.25)

    const leftForearm = MeshBuilder.CreateBox('leftForearm', { width: 0.12, height: 0.35, depth: 0.12 }, this.scene)
    leftForearm.parent = fpRoot
    leftForearm.position.set(-0.15, 0.05, 0.1)
    leftForearm.rotation.z = 0.15
    leftForearm.material = sleeveMat

    const rightForearm = MeshBuilder.CreateBox('rightForearm', { width: 0.1, height: 0.3, depth: 0.1 }, this.scene)
    rightForearm.parent = fpRoot
    rightForearm.position.set(0.08, -0.02, 0.15)
    rightForearm.rotation.z = -0.1
    rightForearm.material = sleeveMat

    const rightHand = MeshBuilder.CreateBox('rightHand', { width: 0.08, height: 0.12, depth: 0.1 }, this.scene)
    rightHand.parent = fpRoot
    rightHand.position.set(0.12, -0.12, 0.2)
    rightHand.material = skinMat

    const gunMat = new StandardMaterial('gunMat', this.scene)
    gunMat.diffuseColor = new Color3(0.12, 0.12, 0.12)
    gunMat.specularColor = new Color3(0.5, 0.5, 0.5)

    const gunDark = new StandardMaterial('gunDark', this.scene)
    gunDark.diffuseColor = new Color3(0.08, 0.08, 0.08)
    gunDark.specularColor = new Color3(0.4, 0.4, 0.4)

    const gunBody = MeshBuilder.CreateBox('gunBody', { width: 0.12, height: 0.35, depth: 0.6 }, this.scene)
    gunBody.parent = fpRoot
    gunBody.position.set(0, 0, 0)
    gunBody.material = gunMat

    for (let i = 0; i < 8; i++) {
      const serration = MeshBuilder.CreateBox('serration', { width: 0.13, height: 0.02, depth: 0.02 }, this.scene)
      serration.parent = fpRoot
      serration.position.set(0, 0.18, -0.2 + (i / 8) * 0.4)
      serration.material = gunDark
    }

    const magazine = MeshBuilder.CreateBox('magazine', { width: 0.1, height: 0.15, depth: 0.2 }, this.scene)
    magazine.parent = fpRoot
    magazine.position.set(0, -0.25, 0.1)
    magazine.material = gunDark

    const grip = MeshBuilder.CreateBox('grip', { width: 0.1, height: 0.25, depth: 0.15 }, this.scene)
    grip.parent = fpRoot
    grip.position.set(0, -0.2, 0.15)
    grip.material = gunDark

    const barrel = MeshBuilder.CreateCylinder('barrel', { height: 0.25, diameter: 0.05 }, this.scene)
    barrel.parent = fpRoot
    barrel.position.set(0, 0.05, -0.35)
    barrel.material = gunDark

    const barrelTip = MeshBuilder.CreateCylinder('barrelTip', { height: 0.05, diameterTop: 0.05, diameterBottom: 0.06 }, this.scene)
    barrelTip.parent = fpRoot
    barrelTip.position.set(0, 0.05, -0.48)
    barrelTip.material = gunMat

    const sight = MeshBuilder.CreateBox('sight', { width: 0.15, height: 0.05, depth: 0.05 }, this.scene)
    sight.parent = fpRoot
    sight.position.set(0, 0.2, -0.1)
    sight.material = gunMat

    const trigger = MeshBuilder.CreateBox('trigger', { width: 0.03, height: 0.08, depth: 0.05 }, this.scene)
    trigger.parent = fpRoot
    trigger.position.set(0, -0.12, 0.15)
    trigger.material = gunDark

    const flashMat = new StandardMaterial('muzzleFlash', this.scene)
    flashMat.diffuseColor = new Color3(1, 0.9, 0.3)
    flashMat.emissiveColor = new Color3(1, 0.8, 0.2)
    const muzzleFlash = MeshBuilder.CreateSphere('muzzleFlash', { diameter: 0.2 }, this.scene)
    muzzleFlash.parent = fpRoot
    muzzleFlash.position.set(0, 0.05, -0.52)
    muzzleFlash.material = flashMat
    muzzleFlash.setEnabled(false)
    this.muzzleFlashMesh = muzzleFlash

    this.weaponMesh = fpRoot
  }

  private setupFog() {
    this.scene.fogMode = Scene.FOGMODE_LINEAR
    this.scene.fogColor = new Color3(0.16, 0.16, 0.16)
    this.scene.fogStart = 15
    this.scene.fogEnd = 60
  }

  private shoot() {
    const state = useGameStore.getState()
    const { ammo, zombies, isReloading, setAmmo, updateZombie, addScore, incrementKills, removeZombie } = state
    const cfg = GameRules.getWeaponConfig()
    const now = Date.now()
    if (isReloading || now - this.lastShotTime < cfg.FIRE_RATE_MS || ammo <= 0) return

    this.lastShotTime = now
    setAmmo(ammo - 1)
    this.recoil = 0.1
    this.muzzleFlashEndTime = now + 80
    if (this.muzzleFlashMesh) this.muzzleFlashMesh.setEnabled(true)
    audioManager.playSound('shoot', 0.7)

    const ray = this.scene.createPickingRay(
      this.engine.getRenderWidth() / 2,
      this.engine.getRenderHeight() / 2,
      null,
      this.camera
    )
    const rayDir = { x: ray.direction.x, y: ray.direction.y, z: ray.direction.z }
    const camPos = { x: this.camera.position.x, y: this.camera.position.y, z: this.camera.position.z }
    const damage = GameRules.getShotDamage()
    const killScore = GameRules.getKillScore()

    zombies.forEach((zombie) => {
      if (zombie.isDead) return
      const zombiePos = { x: zombie.position[0], y: zombie.position[1], z: zombie.position[2] }
      if (!GameRules.checkHit(rayDir, zombiePos, camPos)) return

      const newHealth = zombie.health - damage
      updateZombie(zombie.id, { health: newHealth })
      if (newHealth <= 0) {
        updateZombie(zombie.id, { isDead: true })
        addScore(killScore)
        incrementKills()
        audioManager.playSound('zombieDeath', 0.6)
        setTimeout(() => {
          const mesh = this.zombieMeshes.get(zombie.id)
          if (mesh) {
            mesh.dispose()
            this.zombieMeshes.delete(zombie.id)
          }
          removeZombie(zombie.id)
        }, 2000)
      }
    })
  }

  private createZombieMesh(zombie: Zombie): AbstractMesh {
    const root = new Mesh(`zombie_${zombie.id}`, this.scene)
    root.position.set(...zombie.position)

    const bodyMat = new StandardMaterial('zombieBody', this.scene)
    bodyMat.diffuseColor = new Color3(0.42, 0.56, 0.35)
    bodyMat.emissiveColor = new Color3(0.16, 0.29, 0.16)

    const body = MeshBuilder.CreateBox('body', { width: 0.8, height: 1.2, depth: 0.6 }, this.scene)
    body.parent = root
    body.material = bodyMat

    const chest = MeshBuilder.CreateBox('chest', { width: 0.7, height: 0.8, depth: 0.3 }, this.scene)
    chest.parent = root
    chest.position.set(0, 0.3, 0.35)
    chest.material = bodyMat

    const clothMat = new StandardMaterial('zombieCloth', this.scene)
    clothMat.diffuseColor = new Color3(0.29, 0.23, 0.16)
    const clothL = MeshBuilder.CreateBox('clothL', { width: 0.15, height: 0.4, depth: 0.1 }, this.scene)
    clothL.parent = root
    clothL.position.set(-0.35, -0.2, 0.32)
    clothL.material = clothMat
    const clothR = MeshBuilder.CreateBox('clothR', { width: 0.15, height: 0.4, depth: 0.1 }, this.scene)
    clothR.parent = root
    clothR.position.set(0.35, -0.2, 0.32)
    clothR.material = clothMat

    const headMat = new StandardMaterial('zombieHead', this.scene)
    headMat.diffuseColor = new Color3(0.55, 0.65, 0.48)
    headMat.emissiveColor = new Color3(0.23, 0.35, 0.23)
    const head = MeshBuilder.CreateBox('head', { width: 0.65, height: 0.65, depth: 0.65 }, this.scene)
    head.parent = root
    head.position.y = 1.1
    head.material = headMat

    const decayMat = new StandardMaterial('zombieDecay', this.scene)
    decayMat.diffuseColor = new Color3(0.35, 0.29, 0.23)
    decayMat.emissiveColor = new Color3(0.16, 0.1, 0.04)
    const decay = MeshBuilder.CreateBox('decay', { width: 0.15, height: 0.2, depth: 0.1 }, this.scene)
    decay.parent = root
    decay.position.set(-0.2, 1.15, 0.33)
    decay.material = decayMat

    const eyeMat = new StandardMaterial('zombieEye', this.scene)
    eyeMat.emissiveColor = new Color3(1, 0, 0)
    const leftEye = MeshBuilder.CreateSphere('leftEye', { diameter: 0.16 }, this.scene)
    leftEye.parent = root
    leftEye.position.set(-0.15, 1.2, 0.33)
    leftEye.material = eyeMat
    const rightEye = MeshBuilder.CreateSphere('rightEye', { diameter: 0.16 }, this.scene)
    rightEye.parent = root
    rightEye.position.set(0.15, 1.2, 0.33)
    rightEye.material = eyeMat

    const mouthMat = new StandardMaterial('zombieMouth', this.scene)
    mouthMat.diffuseColor = new Color3(0.29, 0, 0)
    mouthMat.emissiveColor = new Color3(0.16, 0, 0)
    const mouth = MeshBuilder.CreateBox('mouth', { width: 0.3, height: 0.15, depth: 0.05 }, this.scene)
    mouth.parent = root
    mouth.position.set(0, 1.0, 0.33)
    mouth.material = mouthMat

    const armMat = new StandardMaterial('zombieArm', this.scene)
    armMat.diffuseColor = new Color3(0.42, 0.56, 0.35)
    const leftArmU = MeshBuilder.CreateBox('leftArmU', { width: 0.25, height: 1.1, depth: 0.25 }, this.scene)
    leftArmU.parent = root
    leftArmU.position.set(-0.65, 0.4, 0)
    leftArmU.material = armMat
    const leftArmL = MeshBuilder.CreateBox('leftArmL', { width: 0.25, height: 0.4, depth: 0.25 }, this.scene)
    leftArmL.parent = root
    leftArmL.position.set(-0.65, -0.3, 0)
    leftArmL.material = armMat
    const leftHand = MeshBuilder.CreateBox('leftHand', { width: 0.3, height: 0.2, depth: 0.3 }, this.scene)
    leftHand.parent = root
    leftHand.position.set(-0.65, -0.55, 0)
    leftHand.material = armMat
    const rightArmU = MeshBuilder.CreateBox('rightArmU', { width: 0.25, height: 1.1, depth: 0.25 }, this.scene)
    rightArmU.parent = root
    rightArmU.position.set(0.65, 0.4, 0)
    rightArmU.material = armMat
    const rightArmL = MeshBuilder.CreateBox('rightArmL', { width: 0.25, height: 0.4, depth: 0.25 }, this.scene)
    rightArmL.parent = root
    rightArmL.position.set(0.65, -0.3, 0)
    rightArmL.material = armMat
    const rightHand = MeshBuilder.CreateBox('rightHand', { width: 0.3, height: 0.2, depth: 0.3 }, this.scene)
    rightHand.parent = root
    rightHand.position.set(0.65, -0.55, 0)
    rightHand.material = armMat

    const boneMat = new StandardMaterial('zombieBone', this.scene)
    boneMat.diffuseColor = new Color3(0.87, 0.87, 0.87)
    boneMat.emissiveColor = new Color3(0.4, 0.4, 0.4)
    const boneL = MeshBuilder.CreateCylinder('boneL', { height: 0.3, diameter: 0.16 }, this.scene)
    boneL.parent = root
    boneL.position.set(-0.65, 0.1, 0.15)
    boneL.material = boneMat
    const boneR = MeshBuilder.CreateCylinder('boneR', { height: 0.3, diameter: 0.16 }, this.scene)
    boneR.parent = root
    boneR.position.set(0.65, 0.1, 0.15)
    boneR.material = boneMat

    const legMat = new StandardMaterial('zombieLeg', this.scene)
    legMat.diffuseColor = new Color3(0.35, 0.5, 0.29)
    const leftLeg = MeshBuilder.CreateBox('leftLeg', { width: 0.3, height: 0.8, depth: 0.3 }, this.scene)
    leftLeg.parent = root
    leftLeg.position.set(-0.25, -1.1, 0)
    leftLeg.material = legMat
    const rightLeg = MeshBuilder.CreateBox('rightLeg', { width: 0.3, height: 0.8, depth: 0.3 }, this.scene)
    rightLeg.parent = root
    rightLeg.position.set(0.25, -1.1, 0)
    rightLeg.material = legMat

    const footMat = new StandardMaterial('zombieFoot', this.scene)
    footMat.diffuseColor = new Color3(0.29, 0.43, 0.23)
    const leftFoot = MeshBuilder.CreateBox('leftFoot', { width: 0.3, height: 0.2, depth: 0.5 }, this.scene)
    leftFoot.parent = root
    leftFoot.position.set(-0.25, -1.6, 0.1)
    leftFoot.material = footMat
    const rightFoot = MeshBuilder.CreateBox('rightFoot', { width: 0.3, height: 0.2, depth: 0.5 }, this.scene)
    rightFoot.parent = root
    rightFoot.position.set(0.25, -1.6, 0.1)
    rightFoot.material = footMat

    const woundMat = new StandardMaterial('zombieWound', this.scene)
    woundMat.diffuseColor = new Color3(0.55, 0, 0)
    woundMat.emissiveColor = new Color3(0.29, 0, 0)
    const wound = MeshBuilder.CreateSphere('wound', { diameter: 0.2 }, this.scene)
    wound.parent = root
    wound.position.set(0.2, 0.5, 0.32)
    wound.material = woundMat

    const hpBgMat = new StandardMaterial('hpBg', this.scene)
    hpBgMat.diffuseColor = new Color3(0, 0, 0)
    hpBgMat.alpha = 0.7
    const hpBg = MeshBuilder.CreateBox('hpBg', { width: 1.2, height: 0.12, depth: 0.12 }, this.scene)
    hpBg.parent = root
    hpBg.position.y = 2.2
    hpBg.material = hpBgMat

    const hpBarMat = new StandardMaterial('hpBar', this.scene)
    hpBarMat.diffuseColor = new Color3(0, 1, 0)
    hpBarMat.emissiveColor = new Color3(0, 0.5, 0)
    const hpBar = MeshBuilder.CreateBox('hpBar', { width: 1.2, height: 0.1, depth: 0.1 }, this.scene)
    hpBar.parent = root
    hpBar.position.y = 2.2
    hpBar.material = hpBarMat
    hpBar.name = `hpBar_${zombie.id}`

    return root
  }

  private createDeadZombieMesh(zombie: Zombie): AbstractMesh {
    const root = new Mesh(`zombie_dead_${zombie.id}`, this.scene)
    root.position.set(...zombie.position)
    root.rotation.x = Math.PI / 2

    const bodyMat = new StandardMaterial('deadBody', this.scene)
    bodyMat.diffuseColor = new Color3(0.16, 0.16, 0.16)
    const body = MeshBuilder.CreateBox('deadBody', { width: 0.8, height: 0.2, depth: 0.8 }, this.scene)
    body.parent = root
    body.material = bodyMat

    const bloodMat = new StandardMaterial('blood', this.scene)
    bloodMat.diffuseColor = new Color3(0.55, 0, 0)
    bloodMat.emissiveColor = new Color3(0.29, 0, 0)
    const blood = MeshBuilder.CreateDisc('blood', { radius: 0.5 }, this.scene)
    blood.parent = root
    blood.rotation.x = -Math.PI / 2
    blood.position.y = 0.01
    blood.material = bloodMat

    return root
  }

  private updateZombies(delta: number) {
    const { zombies, isPaused, isGameOver, health, setHealth } = useGameStore.getState()
    if (isPaused || isGameOver) return

    this.elapsedTime += delta

    zombies.forEach((zombie) => {
      let mesh = this.zombieMeshes.get(zombie.id)
      if (zombie.isDead) {
        if (mesh && !this.convertedToDead.has(zombie.id)) {
          const pos = mesh.position.clone()
          mesh.dispose()
          const deadMesh = this.createDeadZombieMesh(zombie)
          deadMesh.position.copyFrom(pos)
          this.zombieMeshes.set(zombie.id, deadMesh)
          this.convertedToDead.add(zombie.id)
          setTimeout(() => {
            deadMesh.dispose()
            this.zombieMeshes.delete(zombie.id)
            this.convertedToDead.delete(zombie.id)
          }, 2000)
        }
        return
      }

      if (!mesh) {
        mesh = this.createZombieMesh(zombie)
        this.zombieMeshes.set(zombie.id, mesh)
      }

      const zombiePos = new Vector3(...zombie.position)
      const dir = this.playerPosition.subtract(zombiePos).normalize()
      const speed = zombie.speed * delta
      zombiePos.addInPlace(dir.scale(speed))

      useGameStore.getState().updateZombie(zombie.id, {
        position: [zombiePos.x, zombiePos.y, zombiePos.z],
      })
      mesh.position.copyFrom(zombiePos)
      mesh.lookAt(this.playerPosition)

      const hpBar = mesh.getChildMeshes().find((m) => m.name.startsWith('hpBar_'))
      if (hpBar) {
        hpBar.setEnabled(zombie.health < zombie.maxHealth)
        hpBar.scaling.x = Math.max(0.01, zombie.health / zombie.maxHealth)
        if (zombie.health <= zombie.maxHealth * 0.5) {
          const mat = hpBar.material as StandardMaterial
          if (mat) {
            mat.diffuseColor = new Color3(1, 0, 0)
            mat.emissiveColor = new Color3(0.5, 0, 0)
          }
        }
      }

      const dist = Vector3.Distance(this.playerPosition, zombiePos)
      const zcfg = ZOMBIE_CONFIG
      if (dist < zcfg.ATTACK_RANGE) {
        if (this.elapsedTime - this.lastDamageTime >= zcfg.ATTACK_COOLDOWN) {
          const newHealth = Math.max(0, health - zcfg.ATTACK_DAMAGE)
          setHealth(newHealth)
          this.lastDamageTime = this.elapsedTime
          audioManager.playSound('playerHit', 0.6)
          if (newHealth <= 0) {
            useGameStore.getState().setGameOver(true)
          }
        }
      }

      const lastGroan = this.lastGroanTimes.get(zombie.id) ?? 0
      const hash = [...zombie.id].reduce((a, c) => a + c.charCodeAt(0), 0) % 1000 / 1000
      const groanCooldown = zcfg.GROAN_COOLDOWN_MIN + hash * (zcfg.GROAN_COOLDOWN_MAX - zcfg.GROAN_COOLDOWN_MIN)
      if (dist < zcfg.GROAN_RANGE && this.elapsedTime - lastGroan >= groanCooldown) {
        audioManager.playSound('zombieGroan', Math.max(0.1, 0.5 - dist / 30))
        this.lastGroanTimes.set(zombie.id, this.elapsedTime)
      }
    })
  }

  private spawnZombies(delta: number) {
    const { zombies, addZombie, wave, isPaused, isGameOver } = useGameStore.getState()
    if (isPaused || isGameOver) return

    if (wave !== this.lastWave) {
      this.lastWave = wave
      this.waveStartTimer = 0
    }

    const wcfg = WAVE_CONFIG
    this.waveStartTimer += delta
    const initCount = wcfg.INITIAL_SPAWN_COUNT
    if (zombies.length === 0 && this.waveStartTimer < (initCount + 1) * wcfg.INITIAL_SPAWN_INTERVAL) {
      const prevTimer = this.waveStartTimer - delta
      for (let i = 1; i <= initCount; i++) {
        const t = i * wcfg.INITIAL_SPAWN_INTERVAL
        if (prevTimer < t && this.waveStartTimer >= t) {
          const angle = (this.waveStartTimer * 1000) % 360 * (Math.PI / 180)
          const dist = wcfg.SPAWN_DISTANCE_MIN + ((this.waveStartTimer * 7) % 1) * (wcfg.SPAWN_DISTANCE_MAX - wcfg.SPAWN_DISTANCE_MIN)
          const x = this.playerPosition.x + Math.cos(angle) * dist
          const z = this.playerPosition.z + Math.sin(angle) * dist
          const stats = GameRules.createZombieStats(wave)
          const zombie: Zombie = {
            id: `zombie-${Date.now()}-${i}`,
            position: [x, 0.8, z],
            ...stats,
            isDead: false,
          }
          addZombie(zombie)
          break
        }
      }
    }

    this.spawnTimer += delta
    const spawnInterval = Math.max(
      wcfg.SPAWN_INTERVAL_BASE + wave * wcfg.SPAWN_INTERVAL_PER_WAVE,
      wcfg.SPAWN_INTERVAL_MIN
    )
    const maxZombies = wcfg.MAX_ZOMBIES_BASE + wave * wcfg.MAX_ZOMBIES_PER_WAVE
    const alive = zombies.filter((z) => !z.isDead).length
    if (this.spawnTimer >= spawnInterval && alive < maxZombies) {
      const angle = (this.spawnTimer * 13) % (Math.PI * 2)
      const dist = wcfg.SPAWN_DISTANCE_MIN + (this.spawnTimer * 17 % 1) * (wcfg.SPAWN_DISTANCE_MAX - wcfg.SPAWN_DISTANCE_MIN)
      const x = this.playerPosition.x + Math.cos(angle) * dist
      const z = this.playerPosition.z + Math.sin(angle) * dist
      const stats = GameRules.createZombieStats(wave)
      const zombie: Zombie = {
        id: `zombie-${Date.now()}-${Math.random()}`,
        position: [x, 0.8, z],
        ...stats,
        isDead: false,
      }
      addZombie(zombie)
      this.spawnTimer = 0
    }

    const aliveZombies = zombies.filter((z) => !z.isDead)
    if (aliveZombies.length === 0 && zombies.length > 0) {
      setTimeout(() => {
        useGameStore.getState().nextWave()
        this.spawnTimer = 0
      }, wcfg.WAVE_CLEAR_DELAY)
    }
  }

  private startGameLoop() {
    this.engine.runRenderLoop(() => {
      const { isPaused, isGameOver } = useGameStore.getState()
      const delta = this.engine.getDeltaTime() / 1000

      if (!isPaused && !isGameOver) {
        this.updatePlayer(delta)
        this.updateZombies(delta)
        this.spawnZombies(delta)
        this.updateWeapon(delta)
      }

      this.camera.position.copyFrom(this.playerPosition)
      this.scene.render()
    })
  }

  private updatePlayer(delta: number) {
    const { MOVE_SPEED, DAMPING, GRAVITY, JUMP_FORCE } = PLAYER_CONFIG

    this.velocity.x *= DAMPING
    this.velocity.z *= DAMPING
    this.velocity.y -= GRAVITY * delta

    const forward = this.camera.getDirection(Vector3.Forward())
    forward.y = 0
    forward.normalize()

    const right = Vector3.Cross(forward, Vector3.Up()).normalize()
    const moveDir = Vector3.Zero()

    if (this.moveForward) moveDir.addInPlace(forward)
    if (this.moveBackward) moveDir.subtractInPlace(forward)
    if (this.moveRight) moveDir.subtractInPlace(right)
    if (this.moveLeft) moveDir.addInPlace(right)

    moveDir.normalize()
    if (moveDir.length() > 0) {
      this.velocity.x += moveDir.x * MOVE_SPEED * delta
      this.velocity.z += moveDir.z * MOVE_SPEED * delta
    }

    const playerHeight = PLAYER_CONFIG.HEIGHT
    if (this.playerPosition.y <= playerHeight) {
      if (this.velocity.y < 0) this.velocity.y = 0
      this.playerPosition.y = playerHeight
      this.canJump = true
    }

    const newPos = this.playerPosition.add(this.velocity.scale(delta))

    for (const box of this.collisionBoxes) {
      if (checkCollision(newPos, this.playerRadius, box)) {
        const resolved = resolveCollision(newPos, this.playerRadius, box)
        newPos.copyFrom(resolved)
        const normal = resolved.subtract(this.playerPosition).normalize()
        if (normal.length() > 0) {
          const dot = Vector3.Dot(this.velocity, normal)
          if (dot < 0) {
            this.velocity.addInPlace(normal.scale(-dot))
          }
        }
      }
    }

    const mapSize = GameRules.getMapBoundary()
    newPos.x = Math.max(-mapSize, Math.min(mapSize, newPos.x))
    newPos.z = Math.max(-mapSize, Math.min(mapSize, newPos.z))

    this.playerPosition.copyFrom(newPos)
  }

  private updateWeapon(delta: number) {
    if (!this.weaponMesh) return
    if (this.recoil > 0) this.recoil = Math.max(0, this.recoil - delta * 2)

    const now = Date.now()
    if (this.muzzleFlashMesh && now > this.muzzleFlashEndTime) {
      this.muzzleFlashMesh.setEnabled(false)
    }

    this.weaponMesh.position.x = 0.35 + Math.sin(this.elapsedTime * 2) * 0.02 + this.recoil * 0.5
    this.weaponMesh.position.y = -0.35 + Math.sin(this.elapsedTime * 3) * 0.01 - this.recoil * 0.3
    this.weaponMesh.position.z = -0.6 + this.recoil * 0.2
    this.weaponMesh.rotation.z = Math.sin(this.elapsedTime * 2) * 0.05
    this.weaponMesh.rotation.y = Math.sin(this.elapsedTime * 1.5) * 0.02
  }

  dispose() {
    this.inputCleanup.forEach((fn) => fn())
    this.inputCleanup = []
    this.zombieMeshes.forEach((m) => m.dispose())
    this.zombieMeshes.clear()
    this.engine.dispose()
  }
}
