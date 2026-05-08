/**
 * ZombieAI - 增强僵尸AI系统
 * 状态机：patrol（巡逻）→ alert（警觉）→ chase（追击）
 */
import { Vector3 } from '@babylonjs/core'
import { AI_CONFIG } from '../config/gameConfig'
import type { Zombie } from '../store/gameStore'

export interface AIUpdateResult {
  targetPos: Vector3
  speed: number
}

export class ZombieAI {
  /**
   * 通知僵尸听到枪声
   */
  notifyGunshot(zombies: Zombie[], playerPos: Vector3, now: number): void {
    zombies.forEach((zombie) => {
      if (zombie.isDead) return

      const [zx, , zz] = zombie.position
      const dx = playerPos.x - zx
      const dz = playerPos.z - zz
      const distSq = dx * dx + dz * dz

      // 在听觉范围内的僵尸进入警觉状态
      if (distSq <= AI_CONFIG.HEARING_RANGE * AI_CONFIG.HEARING_RANGE) {
        zombie.lastHeardTime = now
        if (zombie.aiState === 'patrol') {
          zombie.aiState = 'alert'
        }
      }
    })
  }

  /**
   * 更新单个僵尸的AI状态和目标位置
   */
  updateZombie(zombie: Zombie, playerPos: Vector3, delta: number, now: number): AIUpdateResult {
    if (zombie.isDead) {
      return { targetPos: new Vector3(zombie.position[0], zombie.position[1], zombie.position[2]), speed: 0 }
    }

    // 初始化AI状态
    if (!zombie.aiState) {
      zombie.aiState = 'patrol'
      zombie.patrolIndex = 0
      zombie.lastHeardTime = 0
      zombie.lastSeenTime = 0
    }

    const [zx, zy, zz] = zombie.position
    const zombiePos = new Vector3(zx, zy, zz)

    // 计算到玩家的距离和方向
    const dx = playerPos.x - zx
    const dz = playerPos.z - zz
    const distSq = dx * dx + dz * dz
    const dist = Math.sqrt(distSq)

    // 视线检测
    let canSeePlayer = false
    if (distSq <= AI_CONFIG.SIGHT_RANGE * AI_CONFIG.SIGHT_RANGE) {
      // 简化的视线检测：检查僵尸朝向与玩家方向的夹角
      const dirToPlayer = new Vector3(dx / dist, 0, dz / dist)
      const zombieForward = this.getZombieForward(zombie)
      const dot = Vector3.Dot(zombieForward, dirToPlayer)

      if (dot > 0.5) {
        // 视野内
        canSeePlayer = true
        zombie.lastSeenTime = now
      }
    }

    // 状态转换逻辑
    if (canSeePlayer) {
      zombie.aiState = 'chase'
    } else if (now - zombie.lastHeardTime! < AI_CONFIG.ALERT_DURATION * 1000) {
      if (zombie.aiState === 'patrol') {
        zombie.aiState = 'alert'
      }
    } else if (now - zombie.lastSeenTime! < AI_CONFIG.ALERT_DURATION * 1000) {
      if (zombie.aiState === 'patrol') {
        zombie.aiState = 'alert'
      }
    } else if (zombie.aiState !== 'patrol') {
      // 超时后回到巡逻
      zombie.aiState = 'patrol'
    }

    // 根据状态执行行为
    switch (zombie.aiState) {
      case 'patrol':
        return this.patrolBehavior(zombie, zombiePos, delta)
      case 'alert':
        return this.alertBehavior(zombie, zombiePos, playerPos, delta)
      case 'chase':
        return this.chaseBehavior(zombie, zombiePos, playerPos)
      default:
        return { targetPos: zombiePos, speed: 0 }
    }
  }

  /**
   * 巡逻行为：按预设路点循环移动
   */
  private patrolBehavior(zombie: Zombie, zombiePos: Vector3, delta: number): AIUpdateResult {
    const roomId = this.getRoomForZombie(zombie)
    const patrolPoints = AI_CONFIG.PATROL_ROUTES[roomId] || AI_CONFIG.PATROL_ROUTES.entrance_hall

    if (!zombie.patrolIndex) zombie.patrolIndex = 0

    const targetPoint = patrolPoints[zombie.patrolIndex % patrolPoints.length]
    const targetPos = new Vector3(targetPoint[0], zombiePos.y, targetPoint[1])

    // 检查是否到达路点
    const distToTarget = Vector3.Distance(zombiePos, targetPos)
    if (distToTarget < 1.0) {
      zombie.patrolIndex = (zombie.patrolIndex + 1) % patrolPoints.length
    }

    return { targetPos, speed: AI_CONFIG.PATROL_SPEED }
  }

  /**
   * 警觉行为：转向最后已知玩家位置，缓慢靠近
   */
  private alertBehavior(zombie: Zombie, zombiePos: Vector3, playerPos: Vector3, delta: number): AIUpdateResult {
    // 朝向最后听到/看到玩家的位置
    return { targetPos: playerPos, speed: AI_CONFIG.ALERT_SPEED }
  }

  /**
   * 追击行为：全速直线追击玩家
   */
  private chaseBehavior(zombie: Zombie, zombiePos: Vector3, playerPos: Vector3): AIUpdateResult {
    return { targetPos: playerPos, speed: AI_CONFIG.CHASE_SPEED }
  }

  /**
   * 获取僵尸朝向（简化：基于上一帧移动方向）
   */
  private getZombieForward(zombie: Zombie): Vector3 {
    // 简化实现：假设僵尸朝向Z轴正方向
    // 实际应该从僵尸的rotation计算
    return new Vector3(0, 0, 1)
  }

  /**
   * 获取僵尸所在房间
   */
  private getRoomForZombie(zombie: Zombie): string {
    const [x, , z] = zombie.position
    // 简化：根据位置判断房间
    if (x > 25) return 'library'
    if (x < -25) return 'dining_room'
    if (z > 25) return 'basement'
    if (z < -25) return 'garden'
    return 'entrance_hall'
  }
}
