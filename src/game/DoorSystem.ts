/**
 * DoorSystem - 钥匙门系统
 * 管理门的网格、碰撞、开启动画
 */
import { Scene, Mesh, MeshBuilder, StandardMaterial, Color3, Vector3, Animation } from '@babylonjs/core'
import { LEVEL_CONFIG } from '../config/gameConfig'
import type { DoorState } from '../store/gameStore'
import type { CollisionBox } from '../utils/collision'
import { createCollisionBox } from '../utils/collision'

export class DoorSystem {
  private scene: Scene
  private doorMeshes: Map<string, Mesh> = new Map()
  private lockMeshes: Map<string, Mesh> = new Map()
  private doorCollisionBoxes: Map<string, CollisionBox> = new Map()

  constructor(scene: Scene) {
    this.scene = scene
  }

  /**
   * 初始化所有门
   */
  initializeDoors(doors: DoorState[]): void {
    LEVEL_CONFIG.DOORS.forEach((doorConfig) => {
      const doorState = doors.find((d) => d.id === doorConfig.id)
      if (!doorState) return

      this.createDoorMesh(doorConfig, doorState)
    })
  }

  /**
   * 创建门网格
   */
  private createDoorMesh(
    doorConfig: { id: string; position: [number, number, number]; size: [number, number, number]; requiredKey: string | null; name: string },
    doorState: DoorState
  ): void {
    const [x, y, z] = doorConfig.position
    const [width, height, depth] = doorConfig.size

    // 创建门网格
    const door = MeshBuilder.CreateBox(
      `door_${doorConfig.id}`,
      { width, height, depth },
      this.scene
    )
    door.position = new Vector3(x, y, z)

    // 门材质
    const material = new StandardMaterial(`mat_door_${doorConfig.id}`, this.scene)
    material.diffuseColor = new Color3(0.4, 0.3, 0.2) // 棕色木门
    material.specularColor = new Color3(0.1, 0.1, 0.1)
    door.material = material

    this.doorMeshes.set(doorConfig.id, door)

    // 如果门上锁，创建锁图标
    if (doorState.isLocked && doorConfig.requiredKey) {
      const lock = MeshBuilder.CreateSphere(
        `lock_${doorConfig.id}`,
        { diameter: 0.3 },
        this.scene
      )

      // 锁的位置在门的中心偏右
      const lockOffset = width > depth ? new Vector3(width * 0.3, 0, 0) : new Vector3(0, 0, depth * 0.3)
      lock.position = new Vector3(x, y, z).add(lockOffset)

      const lockMat = new StandardMaterial(`mat_lock_${doorConfig.id}`, this.scene)
      lockMat.emissiveColor = new Color3(1, 0, 0) // 红色发光
      lockMat.diffuseColor = new Color3(0.8, 0, 0)
      lock.material = lockMat

      this.lockMeshes.set(doorConfig.id, lock)
    }

    // 创建碰撞盒（如果门未开启）
    if (!doorState.isOpen) {
      const collisionBox = createCollisionBox(
        new Vector3(x, y, z),
        new Vector3(width, height, depth)
      )
      this.doorCollisionBoxes.set(doorConfig.id, collisionBox)
    }
  }

  /**
   * 获取玩家附近的门ID
   */
  getNearbyDoor(playerPos: Vector3): string | null {
    const INTERACT_DISTANCE = 2.0

    for (const [doorId, mesh] of this.doorMeshes) {
      const dx = mesh.position.x - playerPos.x
      const dz = mesh.position.z - playerPos.z
      const dist = Math.sqrt(dx * dx + dz * dz)

      if (dist < INTERACT_DISTANCE) {
        return doorId
      }
    }

    return null
  }

  /**
   * 开启门（带动画）
   */
  openDoor(doorId: string): void {
    const door = this.doorMeshes.get(doorId)
    if (!door) return

    // 移除碰撞盒
    this.doorCollisionBoxes.delete(doorId)

    // 移除锁图标
    const lock = this.lockMeshes.get(doorId)
    if (lock) {
      lock.dispose()
      this.lockMeshes.delete(doorId)
    }

    // 门向上滑动动画
    const startY = door.position.y
    const endY = startY + 5

    const slideAnimation = new Animation(
      `slide_${doorId}`,
      'position.y',
      30,
      Animation.ANIMATIONTYPE_FLOAT,
      Animation.ANIMATIONLOOPMODE_CONSTANT
    )

    slideAnimation.setKeys([
      { frame: 0, value: startY },
      { frame: 15, value: endY },
    ])

    door.animations = [slideAnimation]
    this.scene.beginAnimation(door, 0, 15, false, 1, () => {
      // 动画完成后隐藏门
      door.isVisible = false
    })

    // TODO: 播放门开启音效
  }

  /**
   * 解锁门（移除锁图标，但不开启）
   */
  unlockDoor(doorId: string): void {
    const lock = this.lockMeshes.get(doorId)
    if (lock) {
      // 锁变为绿色表示已解锁
      const material = lock.material as StandardMaterial
      if (material) {
        material.emissiveColor = new Color3(0, 1, 0) // 绿色
        material.diffuseColor = new Color3(0, 0.8, 0)
      }
    }
  }

  /**
   * 获取所有未开启门的碰撞盒
   */
  getActiveCollisionBoxes(): CollisionBox[] {
    return Array.from(this.doorCollisionBoxes.values())
  }

  /**
   * 清理所有门网格
   */
  dispose(): void {
    this.doorMeshes.forEach((mesh) => mesh.dispose())
    this.lockMeshes.forEach((mesh) => mesh.dispose())
    this.doorMeshes.clear()
    this.lockMeshes.clear()
    this.doorCollisionBoxes.clear()
  }
}
