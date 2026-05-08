/**
 * MapUI - 全屏地图界面
 * M键打开/关闭，Canvas渲染，战争迷雾效果
 */
import { useEffect, useRef } from 'react'
import { useGameStore } from '../store/gameStore'
import { LEVEL_CONFIG, MAP_UI_CONFIG } from '../config/gameConfig'

export function MapUI() {
  const { showMap, toggleMap, revealedCells, currentRoomId, doors, worldItems } = useGameStore()
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    if (!showMap) return

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'm' || e.key === 'M' || e.key === 'Escape') {
        e.preventDefault()
        toggleMap()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [showMap, toggleMap])

  useEffect(() => {
    if (!showMap || !canvasRef.current) return

    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    // 清空画布
    ctx.fillStyle = '#000000'
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    // 绘制房间
    LEVEL_CONFIG.ROOMS.forEach((room) => {
      const [minX, , minZ] = room.bounds.min
      const [maxX, , maxZ] = room.bounds.max

      // 转换世界坐标到画布坐标
      const x1 = worldToCanvas(minX, canvas.width)
      const z1 = worldToCanvas(minZ, canvas.height)
      const x2 = worldToCanvas(maxX, canvas.width)
      const z2 = worldToCanvas(maxZ, canvas.height)

      const width = x2 - x1
      const height = z2 - z1

      // 检查房间是否被探索
      const isExplored = isRoomExplored(room.id, revealedCells)

      if (isExplored) {
        // 已探索：灰色房间轮廓
        ctx.fillStyle = room.id === currentRoomId ? '#333333' : '#1a1a1a'
        ctx.fillRect(x1, z1, width, height)

        ctx.strokeStyle = room.id === currentRoomId ? '#666666' : '#444444'
        ctx.lineWidth = 2
        ctx.strokeRect(x1, z1, width, height)

        // 房间名称
        ctx.fillStyle = '#888888'
        ctx.font = '14px monospace'
        ctx.textAlign = 'center'
        ctx.fillText(room.name, x1 + width / 2, z1 + height / 2)
      } else {
        // 未探索：黑色
        ctx.fillStyle = '#000000'
        ctx.fillRect(x1, z1, width, height)
      }
    })

    // 绘制门
    LEVEL_CONFIG.DOORS.forEach((doorConfig) => {
      const doorState = doors.find((d) => d.id === doorConfig.id)
      if (!doorState) return

      const [x, , z] = doorConfig.position
      const canvasX = worldToCanvas(x, canvas.width)
      const canvasZ = worldToCanvas(z, canvas.height)

      // 检查门附近是否被探索
      const cellKey = `${Math.floor(x / MAP_UI_CONFIG.CELL_SIZE)},${Math.floor(z / MAP_UI_CONFIG.CELL_SIZE)}`
      if (!revealedCells.has(cellKey)) return

      // 门状态颜色
      let color = '#ff0000' // 红色=上锁
      if (doorState.isOpen) {
        color = '#00ff00' // 绿色=开启
      } else if (!doorState.isLocked) {
        color = '#ffff00' // 黄色=已解锁
      }

      ctx.fillStyle = color
      ctx.fillRect(canvasX - 4, canvasZ - 4, 8, 8)
    })

    // 绘制物品（仅已探索区域）
    worldItems.forEach((item) => {
      if (item.collected) return

      const [x, , z] = item.position
      const cellKey = `${Math.floor(x / MAP_UI_CONFIG.CELL_SIZE)},${Math.floor(z / MAP_UI_CONFIG.CELL_SIZE)}`
      if (!revealedCells.has(cellKey)) return

      const canvasX = worldToCanvas(x, canvas.width)
      const canvasZ = worldToCanvas(z, canvas.height)

      ctx.fillStyle = '#00ffff' // 青色小点
      ctx.beginPath()
      ctx.arc(canvasX, canvasZ, 3, 0, Math.PI * 2)
      ctx.fill()
    })

    // 绘制玩家位置（红色圆点）
    // 注意：需要从BabylonGame传入玩家位置，这里暂时使用当前房间中心
    const currentRoom = LEVEL_CONFIG.ROOMS.find((r) => r.id === currentRoomId)
    if (currentRoom) {
      const [minX, , minZ] = currentRoom.bounds.min
      const [maxX, , maxZ] = currentRoom.bounds.max
      const playerX = (minX + maxX) / 2
      const playerZ = (minZ + maxZ) / 2

      const canvasX = worldToCanvas(playerX, canvas.width)
      const canvasZ = worldToCanvas(playerZ, canvas.height)

      ctx.fillStyle = '#ff0000'
      ctx.beginPath()
      ctx.arc(canvasX, canvasZ, 6, 0, Math.PI * 2)
      ctx.fill()

      // 方向箭头（简化：指向上方）
      ctx.strokeStyle = '#ff0000'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(canvasX, canvasZ)
      ctx.lineTo(canvasX, canvasZ - 15)
      ctx.stroke()
    }
  }, [showMap, revealedCells, currentRoomId, doors, worldItems])

  if (!showMap) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-90 pointer-events-auto">
      <div className="bg-gray-900 border-4 border-yellow-600 p-6 rounded-lg shadow-2xl">
        {/* 标题 */}
        <div className="text-yellow-500 text-2xl font-bold mb-4 text-center tracking-wider">
          MAP
        </div>

        {/* Canvas地图 */}
        <canvas
          ref={canvasRef}
          width={600}
          height={600}
          className="border-2 border-gray-700"
        />

        {/* 图例 */}
        <div className="mt-4 grid grid-cols-2 gap-2 text-sm text-gray-300">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-red-500"></div>
            <span>Player</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-cyan-500"></div>
            <span>Item</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-green-500"></div>
            <span>Door (Open)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-yellow-500"></div>
            <span>Door (Unlocked)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-red-600"></div>
            <span>Door (Locked)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-black border border-gray-600"></div>
            <span>Unexplored</span>
          </div>
        </div>

        {/* 关闭提示 */}
        <div className="text-center text-gray-400 text-xs mt-4">
          Press M or ESC to close
        </div>
      </div>
    </div>
  )
}

/**
 * 世界坐标转换为画布坐标
 */
function worldToCanvas(worldCoord: number, canvasSize: number): number {
  // 世界坐标范围：-50 到 50
  // 画布坐标范围：0 到 canvasSize
  const normalized = (worldCoord + 50) / 100
  return normalized * canvasSize
}

/**
 * 检查房间是否被探索
 */
function isRoomExplored(roomId: string, revealedCells: Set<string>): boolean {
  const room = LEVEL_CONFIG.ROOMS.find((r) => r.id === roomId)
  if (!room) return false

  const [minX, , minZ] = room.bounds.min
  const [maxX, , maxZ] = room.bounds.max

  // 检查房间中心是否被探索
  const centerX = (minX + maxX) / 2
  const centerZ = (minZ + maxZ) / 2
  const cellKey = `${Math.floor(centerX / MAP_UI_CONFIG.CELL_SIZE)},${Math.floor(centerZ / MAP_UI_CONFIG.CELL_SIZE)}`

  return revealedCells.has(cellKey)
}
