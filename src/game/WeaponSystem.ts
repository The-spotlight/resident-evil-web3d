/**
 * WeaponSystem - 多武器管理系统
 * 管理手枪、霰弹枪等武器的切换、射击、装弹
 */
import { Scene, Mesh, MeshBuilder, StandardMaterial, Color3, Vector3, Camera } from '@babylonjs/core'
import { WEAPONS_CONFIG } from '../config/gameConfig'
import type { Zombie } from '../store/gameStore'

export class WeaponSystem {
  private scene: Scene
  private camera: Camera
  private weaponMeshes: Map<string, Mesh> = new Map()
  private currentWeaponMesh: Mesh | null = null
  private recoilOffset = 0
  private swayTime = 0

  constructor(scene: Scene, camera: Camera) {
    this.scene = scene
    this.camera = camera
    this.initializeWeapons()
  }

  /**
   * 初始化所有武器网格（默认只有手枪）
   */
  private initializeWeapons(): void {
    // 手枪
    const pistol = this.createPistolMesh()
    this.weaponMeshes.set('pistol', pistol)
    this.currentWeaponMesh = pistol
    pistol.isVisible = true
  }

  /**
   * 创建手枪网格
   */
  private createPistolMesh(): Mesh {
    const pistol = MeshBuilder.CreateBox('weapon_pistol', { width: 0.15, height: 0.25, depth: 0.4 }, this.scene)
    pistol.parent = this.camera

    // 位置：右下角
    pistol.position = new Vector3(0.3, -0.3, 0.5)

    const material = new StandardMaterial('mat_pistol', this.scene)
    material.diffuseColor = new Color3(0.2, 0.2, 0.2) // 深灰色
    material.specularColor = new Color3(0.5, 0.5, 0.5)
    pistol.material = material

    pistol.isVisible = false
    return pistol
  }

  /**
   * 创建霰弹枪网格
   */
  private createShotgunMesh(): Mesh {
    const shotgun = MeshBuilder.CreateBox('weapon_shotgun', { width: 0.2, height: 0.3, depth: 0.8 }, this.scene)
    shotgun.parent = this.camera

    // 位置：右下角
    shotgun.position = new Vector3(0.3, -0.3, 0.6)

    const material = new StandardMaterial('mat_shotgun', this.scene)
    material.diffuseColor = new Color3(0.3, 0.25, 0.2) // 棕色
    material.specularColor = new Color3(0.4, 0.4, 0.4)
    shotgun.material = material

    shotgun.isVisible = false
    return shotgun
  }

  /**
   * 解锁武器（拾取时调用）
   */
  unlockWeapon(weaponId: string): void {
    if (this.weaponMeshes.has(weaponId)) return

    if (weaponId === 'shotgun') {
      const shotgun = this.createShotgunMesh()
      this.weaponMeshes.set('shotgun', shotgun)
    }
  }

  /**
   * 切换武器
   */
  switchWeapon(weaponId: string): void {
    if (!this.weaponMeshes.has(weaponId)) return

    // 隐藏当前武器
    if (this.currentWeaponMesh) {
      this.currentWeaponMesh.isVisible = false
    }

    // 显示新武器
    const newWeapon = this.weaponMeshes.get(weaponId)
    if (newWeapon) {
      newWeapon.isVisible = true
      this.currentWeaponMesh = newWeapon
    }
  }

  /**
   * 射击（返回命中的僵尸ID列表）
   */
  shoot(
    weaponId: string,
    rayDir: Vector3,
    cameraPos: Vector3,
    zombies: Zombie[]
  ): string[] {
    const weaponConfig = WEAPONS_CONFIG[weaponId as keyof typeof WEAPONS_CONFIG]
    if (!weaponConfig) return []

    const hitZombies: string[] = []

    if (weaponId === 'shotgun') {
      // 霰弹枪：多弹丸散射
      const pelletsPerShot = weaponConfig.pelletsPerShot || 8
      const spreadAngle = weaponConfig.spreadAngle || 0.1

      for (let i = 0; i < pelletsPerShot; i++) {
        // 为每个弹丸添加随机散射
        const spreadX = (Math.random() - 0.5) * spreadAngle
        const spreadY = (Math.random() - 0.5) * spreadAngle
        const pelletDir = new Vector3(
          rayDir.x + spreadX,
          rayDir.y + spreadY,
          rayDir.z
        ).normalize()

        const hitId = this.checkSingleRayHit(pelletDir, cameraPos, zombies, weaponConfig)
        if (hitId && !hitZombies.includes(hitId)) {
          hitZombies.push(hitId)
        }
      }
    } else {
      // 手枪：单发精确射击
      const hitId = this.checkSingleRayHit(rayDir, cameraPos, zombies, weaponConfig)
      if (hitId) {
        hitZombies.push(hitId)
      }
    }

    // 触发后坐力
    this.recoilOffset = 0.15

    return hitZombies
  }

  /**
   * 单条射线命中检测
   */
  private checkSingleRayHit(
    rayDir: Vector3,
    cameraPos: Vector3,
    zombies: Zombie[],
    weaponConfig: any
  ): string | null {
    for (const zombie of zombies) {
      if (zombie.isDead) continue

      const [zx, zy, zz] = zombie.position
      const dx = zx - cameraPos.x
      const dy = zy - cameraPos.y
      const dz = zz - cameraPos.z
      const len = Math.sqrt(dx * dx + dy * dy + dz * dz)

      if (len <= 0 || len > weaponConfig.maxRange) continue

      const dot = (rayDir.x * dx + rayDir.y * dy + rayDir.z * dz) / len
      if (dot >= weaponConfig.hitAngleThreshold) {
        return zombie.id
      }
    }

    return null
  }

  /**
   * 更新武器动画（后坐力、晃动）
   */
  updateAnimation(delta: number, elapsedTime: number): void {
    if (!this.currentWeaponMesh) return

    // 后坐力恢复
    if (this.recoilOffset > 0) {
      this.recoilOffset -= delta * 0.8
      if (this.recoilOffset < 0) this.recoilOffset = 0
    }

    // 武器晃动（行走时）
    this.swayTime += delta
    const swayX = Math.sin(this.swayTime * 3) * 0.01
    const swayY = Math.cos(this.swayTime * 6) * 0.005

    // 应用动画
    const basePos = this.currentWeaponMesh.name.includes('shotgun')
      ? new Vector3(0.3, -0.3, 0.6)
      : new Vector3(0.3, -0.3, 0.5)

    this.currentWeaponMesh.position = new Vector3(
      basePos.x + swayX,
      basePos.y + swayY,
      basePos.z - this.recoilOffset
    )
  }

  /**
   * 获取当前武器配置
   */
  getCurrentWeaponConfig(weaponId: string) {
    return WEAPONS_CONFIG[weaponId as keyof typeof WEAPONS_CONFIG]
  }

  /**
   * 清理所有武器网格
   */
  dispose(): void {
    this.weaponMeshes.forEach((mesh) => mesh.dispose())
    this.weaponMeshes.clear()
  }
}
