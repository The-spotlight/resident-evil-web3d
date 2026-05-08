/**
 * 游戏配置 - 集中管理可调参数，便于扩展与平衡
 * 所有硬编码数值应迁移至此，并在 SIMPLIFICATION_BOUNDARY.md 中说明简化边界
 */

/** 地图与场景 */
export const MAP_CONFIG = {
  /** 可移动边界（与墙体碰撞盒一致） */
  BOUNDARY_SIZE: 24,
  /** 地面尺寸 */
  FLOOR_SIZE: 100,
  /** 墙体配置 [position, size] - 便于从数据驱动扩展关卡 */
  WALLS: [
    { position: [0, 2.5, -25] as [number, number, number], size: [50, 5, 1] as [number, number, number] },
    { position: [0, 2.5, 25] as [number, number, number], size: [50, 5, 1] as [number, number, number] },
    { position: [-25, 2.5, 0] as [number, number, number], size: [1, 5, 50] as [number, number, number] },
    { position: [25, 2.5, 0] as [number, number, number], size: [1, 5, 50] as [number, number, number] },
    { position: [-10, 2.5, -10] as [number, number, number], size: [1, 5, 15] as [number, number, number] },
    { position: [10, 2.5, 10] as [number, number, number], size: [1, 5, 15] as [number, number, number] },
    { position: [-5, 2.5, 5] as [number, number, number], size: [10, 5, 1] as [number, number, number] },
    { position: [5, 2.5, -5] as [number, number, number], size: [10, 5, 1] as [number, number, number] },
  ],
  /** 装饰柱体数量、半径范围（使用 seededRandom 保证稳定） */
  PILLAR_COUNT: 20,
  PILLAR_RADIUS_MIN: 20,
  PILLAR_RADIUS_MAX: 25,
  /** 障碍物配置 */
  OBSTACLE_SMALL_COUNT: 25,
  OBSTACLE_LARGE_COUNT: 8,
  OBSTACLE_SMALL_RADIUS: [8, 20] as [number, number],
  OBSTACLE_LARGE_RADIUS: [10, 18] as [number, number],
  /** [minSize, maxSize] for width/depth, [minHeight, maxHeight] for height */
  OBSTACLE_SMALL_SIZE: [0.6, 1.2] as [number, number],
  OBSTACLE_SMALL_HEIGHT: [0.6, 1.6] as [number, number],
  OBSTACLE_LARGE_SIZE: [1.2, 1.6] as [number, number],
} as const

/** 玩家 */
export const PLAYER_CONFIG = {
  HEIGHT: 1.6,
  MOVE_SPEED: 29,
  JUMP_FORCE: 6,
  GRAVITY: 9.8,
  DAMPING: 0.9,
  COLLISION_RADIUS: 0.5,
} as const

/** 武器与射击 */
export const WEAPON_CONFIG = {
  /** 弹匣容量 */
  MAGAZINE_SIZE: 30,
  /** 备弹总量（简化：无上限，R 键直接补满当前弹匣） */
  RESERVE_AMMO: 90,
  /** 单发伤害 */
  DAMAGE_PER_SHOT: 25,
  /** 射击间隔 ms */
  FIRE_RATE_MS: 200,
  /** 射线判定：与准心方向夹角阈值 (0~1, 1=完全对准) */
  HIT_ANGLE_THRESHOLD: 0.9,
  /** 有效射程 */
  MAX_RANGE: 50,
  /** 装弹耗时 ms（简化：无动画，仅阻止射击） */
  RELOAD_DURATION_MS: 1500,
} as const

/** 僵尸 */
export const ZOMBIE_CONFIG = {
  /** 基础生命 */
  BASE_HEALTH: 50,
  HEALTH_PER_WAVE: 10,
  /** 基础移速 */
  BASE_SPEED: 1,
  SPEED_PER_WAVE: 0.2,
  /** 玩家受击伤害 */
  ATTACK_DAMAGE: 10,
  /** 攻击冷却 s */
  ATTACK_COOLDOWN: 0.5,
  /** 攻击判定距离 */
  ATTACK_RANGE: 1.5,
  /** 呻吟音效距离 */
  GROAN_RANGE: 15,
  GROAN_COOLDOWN_MIN: 3,
  GROAN_COOLDOWN_MAX: 5,
  /** 击杀得分 */
  KILL_SCORE: 100,
} as const

/** 波次与生成 */
export const WAVE_CONFIG = {
  /** 每波初始生成数量 */
  INITIAL_SPAWN_COUNT: 3,
  INITIAL_SPAWN_INTERVAL: 1,
  /** 最大同时存活数 */
  MAX_ZOMBIES_BASE: 5,
  MAX_ZOMBIES_PER_WAVE: 2,
  /** 生成间隔 s（随波次缩短） */
  SPAWN_INTERVAL_BASE: 3,
  SPAWN_INTERVAL_PER_WAVE: -0.2,
  SPAWN_INTERVAL_MIN: 1,
  /** 生成距离玩家范围 */
  SPAWN_DISTANCE_MIN: 15,
  SPAWN_DISTANCE_MAX: 25,
  /** 波次间隔 s（全灭后进入下一波） */
  WAVE_CLEAR_DELAY: 2000,
} as const

/** 关卡与房间 */
export const LEVEL_CONFIG = {
  ROOMS: [
    {
      id: 'entrance_hall',
      name: '入口大厅',
      bounds: { min: [-25, 0, -25] as [number, number, number], max: [25, 5, 25] as [number, number, number] },
      ambientLight: 0.5,
      pointLights: [
        { pos: [0, 4, 0] as [number, number, number], intensity: 0.8 },
        { pos: [-15, 4, -15] as [number, number, number], intensity: 0.4 },
        { pos: [15, 4, 15] as [number, number, number], intensity: 0.4 },
      ],
    },
    {
      id: 'library',
      name: '图书馆',
      bounds: { min: [25, 0, -15] as [number, number, number], max: [50, 5, 15] as [number, number, number] },
      ambientLight: 0.2,
      pointLights: [
        { pos: [37, 4, 0] as [number, number, number], intensity: 0.3 },
      ],
    },
    {
      id: 'dining_room',
      name: '餐厅',
      bounds: { min: [-50, 0, -15] as [number, number, number], max: [-25, 5, 15] as [number, number, number] },
      ambientLight: 0.3,
      pointLights: [
        { pos: [-37, 4, 0] as [number, number, number], intensity: 0.5 },
      ],
    },
    {
      id: 'basement',
      name: '地下室',
      bounds: { min: [-15, -5, 25] as [number, number, number], max: [15, 0, 50] as [number, number, number] },
      ambientLight: 0.1,
      pointLights: [
        { pos: [0, -1, 37] as [number, number, number], intensity: 0.2 },
      ],
    },
    {
      id: 'garden',
      name: '花园',
      bounds: { min: [-25, 0, -50] as [number, number, number], max: [25, 5, -25] as [number, number, number] },
      ambientLight: 0.4,
      pointLights: [],
    },
  ],
  DOORS: [
    { id: 'door_library', position: [25, 2.5, 0] as [number, number, number], size: [1, 5, 4] as [number, number, number], requiredKey: 'library_key', name: '图书馆门' },
    { id: 'door_dining', position: [-25, 2.5, 0] as [number, number, number], size: [1, 5, 4] as [number, number, number], requiredKey: null, name: '餐厅门' },
    { id: 'door_basement', position: [0, 2.5, 25] as [number, number, number], size: [4, 5, 1] as [number, number, number], requiredKey: 'basement_key', name: '地下室门' },
    { id: 'door_garden', position: [0, 2.5, -25] as [number, number, number], size: [4, 5, 1] as [number, number, number], requiredKey: 'garden_key', name: '花园门' },
    { id: 'door_garden_back', position: [0, 2.5, -50] as [number, number, number], size: [4, 5, 1] as [number, number, number], requiredKey: null, name: '后门' },
  ],
} as const

/** 物品配置 */
export const ITEM_CONFIG = {
  TYPES: {
    ammo_pistol: { name: '手枪弹药', category: 'ammo', quantity: 15, icon: 'gray' },
    ammo_shotgun: { name: '霰弹枪弹药', category: 'ammo', quantity: 8, icon: 'orange' },
    herb_green: { name: '绿草药', category: 'consumable', healAmount: 30, icon: 'green' },
    herb_red: { name: '红草药', category: 'consumable', healAmount: 50, icon: 'red' },
    herb_mixed: { name: '混合草药', category: 'consumable', healAmount: 100, icon: 'purple' },
    library_key: { name: '图书馆钥匙', category: 'key', icon: 'gold' },
    basement_key: { name: '地下室钥匙', category: 'key', icon: 'gold' },
    garden_key: { name: '花园钥匙', category: 'key', icon: 'gold' },
    weapon_shotgun: { name: '霰弹枪', category: 'weapon', icon: 'silver' },
  },
  WORLD_ITEMS: [
    { id: 'item_001', typeId: 'ammo_pistol', position: [10, 1, 10] as [number, number, number], roomId: 'entrance_hall' },
    { id: 'item_002', typeId: 'herb_green', position: [-10, 1, -10] as [number, number, number], roomId: 'entrance_hall' },
    { id: 'item_003', typeId: 'library_key', position: [-37, 1, 5] as [number, number, number], roomId: 'dining_room' },
    { id: 'item_004', typeId: 'ammo_pistol', position: [37, 1, -8] as [number, number, number], roomId: 'library' },
    { id: 'item_005', typeId: 'weapon_shotgun', position: [40, 1, 8] as [number, number, number], roomId: 'library' },
    { id: 'item_006', typeId: 'basement_key', position: [37, 1, 0] as [number, number, number], roomId: 'library' },
    { id: 'item_007', typeId: 'herb_red', position: [-40, 1, 8] as [number, number, number], roomId: 'dining_room' },
    { id: 'item_008', typeId: 'ammo_shotgun', position: [0, -4, 40] as [number, number, number], roomId: 'basement' },
    { id: 'item_009', typeId: 'garden_key', position: [8, -4, 37] as [number, number, number], roomId: 'basement' },
    { id: 'item_010', typeId: 'herb_mixed', position: [-8, -4, 40] as [number, number, number], roomId: 'basement' },
    { id: 'item_011', typeId: 'ammo_pistol', position: [15, 1, -37] as [number, number, number], roomId: 'garden' },
    { id: 'item_012', typeId: 'herb_green', position: [-15, 1, -37] as [number, number, number], roomId: 'garden' },
  ],
  PICKUP_RADIUS: 1.8,
  INTERACT_KEY: 'f',
} as const

/** 背包配置 */
export const INVENTORY_CONFIG = {
  MAX_SLOTS: 8,
  HERB_GREEN_HEAL: 30,
  HERB_RED_HEAL: 50,
  HERB_MIXED_HEAL: 100,
} as const

/** 多武器配置 */
export const WEAPONS_CONFIG = {
  pistol: {
    id: 'pistol',
    name: '手枪',
    magazineSize: 15,
    reserveAmmo: 90,
    damage: 25,
    fireRateMs: 200,
    reloadDurationMs: 1500,
    maxRange: 50,
    hitAngleThreshold: 0.9,
    ammoTypeId: 'ammo_pistol',
  },
  shotgun: {
    id: 'shotgun',
    name: '霰弹枪',
    magazineSize: 8,
    reserveAmmo: 40,
    damage: 15,
    pelletsPerShot: 8,
    spreadAngle: 0.1,
    fireRateMs: 800,
    reloadDurationMs: 2500,
    maxRange: 30,
    hitAngleThreshold: 0.85,
    ammoTypeId: 'ammo_shotgun',
  },
} as const

/** AI 配置 */
export const AI_CONFIG = {
  PATROL_SPEED: 0.5,
  ALERT_SPEED: 0.8,
  CHASE_SPEED: 1.5,
  HEARING_RANGE: 20,
  SIGHT_RANGE: 15,
  SIGHT_ANGLE: 0.7,
  ALERT_DURATION: 5000,
  WAYPOINT_WAIT_TIME: 2000,
  PATROL_ROUTES: {
    entrance_hall: [
      [10, 0, 10] as [number, number, number],
      [-10, 0, 10] as [number, number, number],
      [-10, 0, -10] as [number, number, number],
      [10, 0, -10] as [number, number, number],
    ],
    library: [
      [30, 0, 0] as [number, number, number],
      [45, 0, 10] as [number, number, number],
      [45, 0, -10] as [number, number, number],
    ],
    dining_room: [
      [-30, 0, 0] as [number, number, number],
      [-45, 0, 10] as [number, number, number],
      [-45, 0, -10] as [number, number, number],
    ],
    basement: [
      [0, -4, 30] as [number, number, number],
      [10, -4, 45] as [number, number, number],
      [-10, -4, 45] as [number, number, number],
    ],
    garden: [
      [0, 0, -30] as [number, number, number],
      [15, 0, -40] as [number, number, number],
      [-15, 0, -40] as [number, number, number],
    ],
  },
} as const

/** 存档点配置 */
export const SAVE_CONFIG = {
  STATIONS: [
    { id: 'save_entrance', position: [-20, 1, -20] as [number, number, number], roomId: 'entrance_hall' },
    { id: 'save_basement', position: [-10, -4, 30] as [number, number, number], roomId: 'basement' },
  ],
  INTERACT_RADIUS: 2.0,
  SAVE_KEY: 'resident_evil_save_data',
} as const

/** 地图UI配置 */
export const MAP_UI_CONFIG = {
  CELL_SIZE: 2,
  REVEAL_RADIUS: 8,
  MINIMAP_SIZE: 180,
  FULLMAP_SIZE: 600,
} as const
