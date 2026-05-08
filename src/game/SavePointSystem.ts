/**
 * SavePointSystem - 打字机存档站系统
 * 管理存档点的网格和交互
 */
import { Scene, Mesh, MeshBuilder, StandardMaterial, Color3, Vector3 } from '@babylonjs/core'
import { SAVE_CONFIG } from '../config/gameConfig'

export class SavePointSystem {
  private scene: Scene
  private stationMeshes: Map<string, Mesh> = new Map()

  constructor(scene: Scene) {
    this.scene = scene
  }

  /**
   * 初始化存档站
   */
  initializeStations(): void {
    SAVE_CONFIG.STATIONS.forEach((station) => {
      this.createStationMesh(station)
    })
  }

  /**
   * 创建存档站网格（打字机造型）
   */
  private createStationMesh(station: { id: string; position: [number, number, number]; roomId: string }): void {
    const [x, y, z] = station.position

    // 打字机底座
    const base = MeshBuilder.CreateBox(
      `savepoint_base_${station.id}`,
      { width: 0.8, height: 0.1, depth: 0.6 },
      this.scene
    )
    base.position = new Vector3(x, y, z)

    const baseMat = new StandardMaterial(`mat_base_${station.id}`, this.scene)
    baseMat.diffuseColor = new Color3(0.2, 0.2, 0.2) // 深灰色
    base.material = baseMat

    // 打字机主体
    const body = MeshBuilder.CreateBox(
      `savepoint_body_${station.id}`,
      { width: 0.7, height: 0.3, depth: 0.5 },
      this.scene
    )
    body.position = new Vector3(x, y + 0.2, z)

    const bodyMat = new StandardMaterial(`mat_body_${station.id}`, this.scene)
    bodyMat.diffuseColor = new Color3(0.3, 0.3, 0.3) // 灰色
    body.material = bodyMat

    // 纸张（绿色发光丝带）
    const paper = MeshBuilder.CreateBox(
      `savepoint_paper_${station.id}`,
      { width: 0.4, height: 0.5, depth: 0.05 },
      this.scene
    )
    paper.position = new Vector3(x, y + 0.5, z - 0.2)

    const paperMat = new StandardMaterial(`mat_paper_${station.id}`, this.scene)
    paperMat.emissiveColor = new Color3(0, 1, 0) // 绿色发光
    paperMat.diffuseColor = new Color3(0.8, 1, 0.8)
    paper.material = paperMat

    // 将所有部件作为父子关系
    body.parent = base
    paper.parent = base

    this.stationMeshes.set(station.id, base)
  }

  /**
   * 获取玩家附近的存档站ID
   */
  getNearbyStation(playerPos: Vector3): string | null {
    const INTERACT_DISTANCE = SAVE_CONFIG.INTERACT_RADIUS

    for (const [stationId, mesh] of this.stationMeshes) {
      const dx = mesh.position.x - playerPos.x
      const dz = mesh.position.z - playerPos.z
      const dist = Math.sqrt(dx * dx + dz * dz)

      if (dist < INTERACT_DISTANCE) {
        return stationId
      }
    }

    return null
  }

  /**
   * 播放存档动画（纸张闪烁）
   */
  playAnimateStation(stationId: string): void {
    const base = this.stationMeshes.get(stationId)
    if (!base) return

    // 找到纸张子网格
    const paper = base.getChildMeshes().find((m) => m.name.includes('paper'))
    if (!paper) return

    const material = paper.material as StandardMaterial
    if (!material) return

    // 闪烁动画（通过改变发光强度）
    let flashCount = 0
    const flashInterval = setInterval(() => {
      if (flashCount % 2 === 0) {
        material.emissiveColor = new Color3(0, 1, 0)
      } else {
        material.emissiveColor = new Color3(0, 0.3, 0)
      }
      flashCount++

      if (flashCount >= 6) {
        clearInterval(flashInterval)
        material.emissiveColor = new Color3(0, 1, 0)
      }
    }, 200)
  }

  /**
   * 清理所有存档站网格
   */
  dispose(): void {
    this.stationMeshes.forEach((mesh) => mesh.dispose())
    this.stationMeshes.clear()
  }
}
