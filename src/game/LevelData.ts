/**
 * LevelData - 洋馆关卡布局数据
 * 纯数据文件，提供房间墙体、门碰撞盒等几何信息
 */

export interface RoomMeshData {
  roomId: string
  walls: Array<{ position: [number, number, number]; size: [number, number, number] }>
  floor: { position: [number, number, number]; size: [number, number] }
  ceiling?: { position: [number, number, number]; size: [number, number] }
}

export interface DoorCollisionData {
  doorId: string
  position: [number, number, number]
  size: [number, number, number]
}

/**
 * 构建洋馆房间墙体数据
 * 布局：
 * - entrance_hall: 中央大厅 50x50
 * - library: 东翼 25x30
 * - dining_room: 西翼 25x30
 * - basement: 地下室 30x25
 * - garden: 南侧花园 50x25
 */
export function buildRoomMeshData(): RoomMeshData[] {
  return [
    // 入口大厅 (-25 to 25, -25 to 25)
    {
      roomId: 'entrance_hall',
      walls: [
        { position: [0, 2.5, -25], size: [50, 5, 1] }, // 北墙
        { position: [0, 2.5, 25], size: [50, 5, 1] },  // 南墙（有门）
        { position: [-25, 2.5, 0], size: [1, 5, 50] }, // 西墙（有门）
        { position: [25, 2.5, 0], size: [1, 5, 50] },  // 东墙（有门）
      ],
      floor: { position: [0, 0, 0], size: [50, 50] },
      ceiling: { position: [0, 5, 0], size: [50, 50] },
    },

    // 图书馆 (25 to 50, -15 to 15)
    {
      roomId: 'library',
      walls: [
        { position: [37.5, 2.5, -15], size: [25, 5, 1] }, // 北墙
        { position: [37.5, 2.5, 15], size: [25, 5, 1] },  // 南墙
        { position: [25, 2.5, 0], size: [1, 5, 30] },     // 西墙（有门）
        { position: [50, 2.5, 0], size: [1, 5, 30] },     // 东墙
        // 书架障碍（内部墙）
        { position: [35, 2, -8], size: [8, 4, 1] },
        { position: [35, 2, 8], size: [8, 4, 1] },
        { position: [42, 2, 0], size: [8, 4, 1] },
      ],
      floor: { position: [37.5, 0, 0], size: [25, 30] },
      ceiling: { position: [37.5, 5, 0], size: [25, 30] },
    },

    // 餐厅 (-50 to -25, -15 to 15)
    {
      roomId: 'dining_room',
      walls: [
        { position: [-37.5, 2.5, -15], size: [25, 5, 1] }, // 北墙
        { position: [-37.5, 2.5, 15], size: [25, 5, 1] },  // 南墙
        { position: [-25, 2.5, 0], size: [1, 5, 30] },     // 东墙（有门）
        { position: [-50, 2.5, 0], size: [1, 5, 30] },     // 西墙
        // 翻倒桌椅（内部障碍）
        { position: [-40, 1.5, -5], size: [6, 3, 3] },
        { position: [-35, 1.5, 5], size: [5, 3, 4] },
      ],
      floor: { position: [-37.5, 0, 0], size: [25, 30] },
      ceiling: { position: [-37.5, 5, 0], size: [25, 30] },
    },

    // 地下室 (-15 to 15, 25 to 50)
    {
      roomId: 'basement',
      walls: [
        { position: [0, -2.5, 25], size: [30, 5, 1] },    // 北墙（有门）
        { position: [0, -2.5, 50], size: [30, 5, 1] },    // 南墙
        { position: [-15, -2.5, 37.5], size: [1, 5, 25] }, // 西墙
        { position: [15, -2.5, 37.5], size: [1, 5, 25] },  // 东墙
        // 箱子堆
        { position: [-8, -3.5, 35], size: [4, 3, 4] },
        { position: [8, -3.5, 40], size: [5, 3, 5] },
      ],
      floor: { position: [0, -5, 37.5], size: [30, 25] },
      ceiling: { position: [0, 0, 37.5], size: [30, 25] },
    },

    // 花园 (-25 to 25, -50 to -25)
    {
      roomId: 'garden',
      walls: [
        { position: [0, 2.5, -25], size: [50, 5, 1] },    // 北墙（有门）
        { position: [0, 2.5, -50], size: [50, 5, 1] },    // 南墙（有后门）
        { position: [-25, 2.5, -37.5], size: [1, 5, 25] }, // 西墙
        { position: [25, 2.5, -37.5], size: [1, 5, 25] },  // 东墙
        // 花坛/树木障碍
        { position: [-15, 1.5, -35], size: [4, 3, 4] },
        { position: [15, 1.5, -40], size: [5, 3, 5] },
        { position: [0, 2, -30], size: [6, 4, 3] },
      ],
      floor: { position: [0, 0, -37.5], size: [50, 25] },
      // 花园无天花板（室外）
    },
  ]
}

/**
 * 构建门碰撞盒数据
 * 门在关闭时作为碰撞体，开启后移除
 */
export function buildDoorCollisionData(): DoorCollisionData[] {
  return [
    { doorId: 'door_library', position: [25, 2.5, 0], size: [1, 5, 4] },
    { doorId: 'door_dining', position: [-25, 2.5, 0], size: [1, 5, 4] },
    { doorId: 'door_basement', position: [0, 2.5, 25], size: [4, 5, 1] },
    { doorId: 'door_garden', position: [0, 2.5, -25], size: [4, 5, 1] },
    { doorId: 'door_garden_back', position: [0, 2.5, -50], size: [4, 5, 1] },
  ]
}

/**
 * 获取楼梯位置（用于视觉提示）
 */
export function getStairPositions(): Array<{ position: [number, number, number]; direction: 'up' | 'down' }> {
  return [
    { position: [0, 0, 22], direction: 'down' }, // 大厅通往地下室的楼梯
  ]
}
