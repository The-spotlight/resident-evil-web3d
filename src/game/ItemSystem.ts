/**
 * ItemSystem - 世界物品拾取系统
 * 管理场景中可拾取物品的网格、动画和交互
 */
import { Scene, Mesh, MeshBuilder, StandardMaterial, Color3, Vector3 } from '@babylonjs/core'
import { ITEM_CONFIG } from '../config/gameConfig'
import type { WorldItemState } from '../store/gameStore'

export class ItemSystem {
  private scene: Scene
  private itemMeshes: Map<string, Mesh> = new Map()
  private floatTime = 0

  constructor(scene: Scene) {
    this.scene = scene
  }

  /**
   * 初始化世界物品网格
   */
  initializeItems(worldItems: WorldItemState[]): void {
    worldItems.forEach((item) => {
      if (!item.collected) {
        this.createItemMesh(item)
      }
    })
  }

  /**
   * 创建单个物品网格
   */
  private createItemMesh(item: WorldItemState): void {
    const itemType = ITEM_CONFIG.TYPES[item.typeId as keyof typeof ITEM_CONFIG.TYPES]
    if (!itemType) return

    const [x, y, z] = item.position
    let mesh: Mesh

    // 根据物品类型创建不同形状
    switch (itemType.category) {
      case 'key':
        // 钥匙：小金色盒子
        mesh = MeshBuilder.CreateBox(`item_${item.id}`, { size: 0.3 }, this.scene)
        break
      case 'consumable':
        // 草药：球体
        mesh = MeshBuilder.CreateSphere(`item_${item.id}`, { diameter: 0.4 }, this.scene)
        break
      case 'ammo':
        // 弹药：扁平盒子
        mesh = MeshBuilder.CreateBox(`item_${item.id}`, { width: 0.4, height: 0.2, depth: 0.3 }, this.scene)
        break
      case 'weapon':
        // 武器：长方体
        mesh = MeshBuilder.CreateBox(`item_${item.id}`, { width: 0.8, height: 0.3, depth: 0.2 }, this.scene)
        break
      default:
        mesh = MeshBuilder.CreateBox(`item_${item.id}`, { size: 0.4 }, this.scene)
    }

    mesh.position = new Vector3(x, y, z)

    // 材质和颜色
    const material = new StandardMaterial(`mat_${item.id}`, this.scene)
    material.emissiveColor = this.getItemColor(itemType.icon)
    material.diffuseColor = this.getItemColor(itemType.icon)
    mesh.material = material

    // 添加发光效果
    mesh.enableEdgesRendering()
    mesh.edgesWidth = 4.0
    mesh.edgesColor = new Color4(1, 1, 1, 0.8)

    this.itemMeshes.set(item.id, mesh)
  }

  /**
   * 根据图标颜色返回 Color3
   */
  private getItemColor(icon: string): Color3 {
    switch (icon) {
      case 'gold':
        return new Color3(1, 0.84, 0) // 金色
      case 'green':
        return new Color3(0, 1, 0) // 绿色
      case 'red':
        return new Color3(1, 0, 0) // 红色
      case 'purple':
        return new Color3(0.8, 0, 1) // 紫色
      case 'orange':
        return new Color3(1, 0.5, 0) // 橙色
      case 'gray':
        return new Color3(0.5, 0.5, 0.5) // 灰色
      case 'silver':
        return new Color3(0.75, 0.75, 0.75) // 银色
      default:
        return new Color3(1, 1, 1) // 白色
    }
  }

  /**
   * 更新物品动画（漂浮效果）
   * 返回玩家附近的物品ID（在拾取半径内）
   */
  update(delta: number, playerPos: Vector3): string | null {
    this.floatTime += delta

    let nearestItemId: string | null = null
    let nearestDist = ITEM_CONFIG.PICKUP_RADIUS

    this.itemMeshes.forEach((mesh, itemId) => {
      // 漂浮动画
      const baseY = mesh.position.y
      const floatOffset = Math.sin(this.floatTime * 2 + parseFloat(itemId.slice(-3))) * 0.15
      mesh.position.y = baseY + floatOffset

      // 旋转动画
      mesh.rotation.y += delta * 0.5

      // 检测玩家距离
      const dx = mesh.position.x - playerPos.x
      const dz = mesh.position.z - playerPos.z
      const dist = Math.sqrt(dx * dx + dz * dz)

      if (dist < nearestDist) {
        nearestDist = dist
        nearestItemId = itemId
      }
    })

    return nearestItemId
  }

  /**
   * 拾取物品（销毁网格）
   */
  collectItem(itemId: string): void {
    const mesh = this.itemMeshes.get(itemId)
    if (mesh) {
      mesh.dispose()
      this.itemMeshes.delete(itemId)
    }
  }

  /**
   * 清理所有物品网格
   */
  dispose(): void {
    this.itemMeshes.forEach((mesh) => mesh.dispose())
    this.itemMeshes.clear()
  }
}
