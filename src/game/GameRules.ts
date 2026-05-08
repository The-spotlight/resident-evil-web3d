/**
 * GameRules - 集中游戏规则逻辑，减少 BabylonGame 与 store 的直接耦合
 * 便于扩展剧情/触发器/关卡
 */
import {
  MAP_CONFIG,
  PLAYER_CONFIG,
  WEAPON_CONFIG,
  ZOMBIE_CONFIG,
  WAVE_CONFIG,
  LEVEL_CONFIG,
  ITEM_CONFIG,
  INVENTORY_CONFIG,
  WEAPONS_CONFIG,
  AI_CONFIG,
  SAVE_CONFIG,
  MAP_UI_CONFIG,
} from '../config/gameConfig'
import type { Zombie, InventoryItem } from '../store/gameStore'

export const GameRules = {
  /** 地图边界 */
  getMapBoundary: () => MAP_CONFIG.BOUNDARY_SIZE,

  /** 墙体与碰撞数据 */
  getWalls: () => MAP_CONFIG.WALLS,

  /** 玩家参数 */
  getPlayerConfig: () => PLAYER_CONFIG,

  /** 武器参数 */
  getWeaponConfig: () => WEAPON_CONFIG,

  /** 僵尸参数 */
  getZombieConfig: () => ZOMBIE_CONFIG,

  /** 波次参数 */
  getWaveConfig: () => WAVE_CONFIG,

  /** 射击判定：是否命中目标 */
  checkHit(
    rayDir: { x: number; y: number; z: number },
    targetPos: { x: number; y: number; z: number },
    cameraPos: { x: number; y: number; z: number }
  ): boolean {
    const dx = targetPos.x - cameraPos.x
    const dy = targetPos.y - cameraPos.y
    const dz = targetPos.z - cameraPos.z
    const len = Math.sqrt(dx * dx + dy * dy + dz * dz)
    if (len <= 0 || len > WEAPON_CONFIG.MAX_RANGE) return false
    const dot =
      (rayDir.x * dx + rayDir.y * dy + rayDir.z * dz) / len
    return dot >= WEAPON_CONFIG.HIT_ANGLE_THRESHOLD
  },

  /** 计算僵尸属性（按波次） */
  createZombieStats(wave: number): { health: number; maxHealth: number; speed: number } {
    const health = ZOMBIE_CONFIG.BASE_HEALTH + wave * ZOMBIE_CONFIG.HEALTH_PER_WAVE
    const speed = ZOMBIE_CONFIG.BASE_SPEED + wave * ZOMBIE_CONFIG.SPEED_PER_WAVE
    return { health, maxHealth: health, speed }
  },

  /** 射击伤害 */
  getShotDamage: () => WEAPON_CONFIG.DAMAGE_PER_SHOT,

  /** 击杀得分 */
  getKillScore: () => ZOMBIE_CONFIG.KILL_SCORE,

  // --- 新增：关卡与房间 ---
  getLevelConfig: () => LEVEL_CONFIG,

  getRoomForPosition(pos: { x: number; z: number }): string {
    for (const room of LEVEL_CONFIG.ROOMS) {
      const [minX, , minZ] = room.bounds.min
      const [maxX, , maxZ] = room.bounds.max
      if (pos.x >= minX && pos.x <= maxX && pos.z >= minZ && pos.z <= maxZ) {
        return room.id
      }
    }
    return 'entrance_hall'
  },

  // --- 新增：物品系统 ---
  getItemConfig: () => ITEM_CONFIG,

  getInventoryConfig: () => INVENTORY_CONFIG,

  applyItemEffect(
    typeId: string,
    currentHealth: number,
    maxHealth: number
  ): { newHealth: number; consumed: boolean } {
    const itemType = ITEM_CONFIG.TYPES[typeId as keyof typeof ITEM_CONFIG.TYPES]
    if (!itemType || itemType.category !== 'consumable') {
      return { newHealth: currentHealth, consumed: false }
    }

    const healAmount = itemType.healAmount || 0
    const newHealth = Math.min(currentHealth + healAmount, maxHealth)
    return { newHealth, consumed: true }
  },

  // --- 新增：武器系统 ---
  getWeaponsConfig: () => WEAPONS_CONFIG,

  calculateWeaponDamage(weaponId: string): number {
    const weapon = WEAPONS_CONFIG[weaponId as keyof typeof WEAPONS_CONFIG]
    return weapon ? weapon.damage : 0
  },

  // --- 新增：门系统 ---
  canUnlockDoor(doorId: string, inventory: InventoryItem[]): boolean {
    const door = LEVEL_CONFIG.DOORS.find((d) => d.id === doorId)
    if (!door || !door.requiredKey) return true

    return inventory.some((item) => item.typeId === door.requiredKey)
  },

  // --- 新增：AI 系统 ---
  getAIConfig: () => AI_CONFIG,

  computeZombieAIState(
    zombiePos: { x: number; z: number },
    zombieForward: { x: number; z: number },
    playerPos: { x: number; z: number },
    lastHeardTime: number,
    lastSeenTime: number,
    now: number
  ): 'patrol' | 'alert' | 'chase' {
    const dx = playerPos.x - zombiePos.x
    const dz = playerPos.z - zombiePos.z
    const distSq = dx * dx + dz * dz

    // 视线检测
    if (distSq <= AI_CONFIG.SIGHT_RANGE * AI_CONFIG.SIGHT_RANGE) {
      const dist = Math.sqrt(distSq)
      const dirX = dx / dist
      const dirZ = dz / dist
      const dot = zombieForward.x * dirX + zombieForward.z * dirZ
      if (dot > 0.7) {
        return 'chase'
      }
    }

    // 听觉检测
    if (now - lastHeardTime < AI_CONFIG.ALERT_DURATION * 1000) {
      return 'alert'
    }

    // 视觉记忆
    if (now - lastSeenTime < AI_CONFIG.ALERT_DURATION * 1000) {
      return 'alert'
    }

    return 'patrol'
  },

  // --- 新增：存档系统 ---
  getSaveConfig: () => SAVE_CONFIG,

  // --- 新增：地图系统 ---
  getMapUIConfig: () => MAP_UI_CONFIG,
}
