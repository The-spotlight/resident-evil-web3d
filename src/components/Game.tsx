import { useEffect, useRef, useState } from 'react'
import { BabylonGame } from '../game/BabylonGame'
import { useGameStore } from '../store/gameStore'
import { InventoryUI } from './InventoryUI'
import { MapUI } from './MapUI'
import { SaveUI } from './SaveUI'
import { LEVEL_CONFIG, MAP_UI_CONFIG } from '../config/gameConfig'

function MiniMap() {
  const { revealedCells, currentRoomId, doors } = useGameStore()
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    ctx.fillStyle = '#000000'
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    const size = MAP_UI_CONFIG.MINIMAP_SIZE

    LEVEL_CONFIG.ROOMS.forEach((room) => {
      const [minX, , minZ] = room.bounds.min
      const [maxX, , maxZ] = room.bounds.max
      const x1 = ((minX + 50) / 100) * size
      const z1 = ((minZ + 50) / 100) * size
      const w = ((maxX - minX) / 100) * size
      const h = ((maxZ - minZ) / 100) * size

      const cellKey = `${Math.floor(((minX + maxX) / 2) / MAP_UI_CONFIG.CELL_SIZE)},${Math.floor(((minZ + maxZ) / 2) / MAP_UI_CONFIG.CELL_SIZE)}`
      const explored = revealedCells.has(cellKey)

      if (explored) {
        ctx.fillStyle = room.id === currentRoomId ? '#2a2a2a' : '#111111'
        ctx.fillRect(x1, z1, w, h)
        ctx.strokeStyle = '#444444'
        ctx.lineWidth = 1
        ctx.strokeRect(x1, z1, w, h)
      }
    })

    // 门
    LEVEL_CONFIG.DOORS.forEach((doorConfig) => {
      const doorState = doors.find((d) => d.id === doorConfig.id)
      if (!doorState) return
      const [x, , z] = doorConfig.position
      const cellKey = `${Math.floor(x / MAP_UI_CONFIG.CELL_SIZE)},${Math.floor(z / MAP_UI_CONFIG.CELL_SIZE)}`
      if (!revealedCells.has(cellKey)) return
      const cx = ((x + 50) / 100) * size
      const cz = ((z + 50) / 100) * size
      ctx.fillStyle = doorState.isOpen ? '#00ff00' : doorState.isLocked ? '#ff0000' : '#ffff00'
      ctx.fillRect(cx - 2, cz - 2, 4, 4)
    })

    // 玩家
    const curRoom = LEVEL_CONFIG.ROOMS.find((r) => r.id === currentRoomId)
    if (curRoom) {
      const [minX, , minZ] = curRoom.bounds.min
      const [maxX, , maxZ] = curRoom.bounds.max
      const px = (((minX + maxX) / 2 + 50) / 100) * size
      const pz = (((minZ + maxZ) / 2 + 50) / 100) * size
      ctx.fillStyle = '#ff4444'
      ctx.beginPath()
      ctx.arc(px, pz, 3, 0, Math.PI * 2)
      ctx.fill()
    }
  }, [revealedCells, currentRoomId, doors])

  return (
    <canvas
      ref={canvasRef}
      width={MAP_UI_CONFIG.MINIMAP_SIZE}
      height={MAP_UI_CONFIG.MINIMAP_SIZE}
      className="border border-gray-700 opacity-80"
    />
  )
}

export default function Game() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const gameRef = useRef<BabylonGame | null>(null)
  const [pointerLocked, setPointerLocked] = useState(false)

  const { isPaused, isGameOver, toggleInventory, toggleMap } = useGameStore()

  useEffect(() => {
    const checkLock = () => setPointerLocked(document.pointerLockElement === canvasRef.current)
    document.addEventListener('pointerlockchange', checkLock)
    return () => document.removeEventListener('pointerlockchange', checkLock)
  }, [])

  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        useGameStore.getState().togglePause()
      }
      if (e.key === 'Tab') {
        e.preventDefault()
        toggleInventory()
      }
      if (e.key === 'm' || e.key === 'M') {
        toggleMap()
      }
    }
    window.addEventListener('keydown', handleKeyPress)
    return () => window.removeEventListener('keydown', handleKeyPress)
  }, [toggleInventory, toggleMap])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const game = new BabylonGame(canvas)
    gameRef.current = game
    return () => {
      game.dispose()
      gameRef.current = null
    }
  }, [])

  return (
    <div className="w-screen h-screen relative">
      <canvas
        ref={canvasRef}
        className="w-full h-full block bg-[#0d0d0f]"
        style={{ touchAction: 'none' }}
      />
      <UIOverlay />
      <InventoryUI />
      <MapUI />
      <SaveUI />
      {!pointerLocked && !isGameOver && (
        <div className="absolute inset-0 flex items-center justify-center z-20 pointer-events-none">
          <div className="bg-black/70 px-6 py-4 rounded-lg border border-amber-500 text-amber-200 text-lg">
            点击画面以锁定鼠标指针
          </div>
        </div>
      )}
      {isPaused && !isGameOver && (
        <div className="absolute inset-0 bg-black bg-opacity-80 flex items-center justify-center z-50">
          <div className="text-center">
            <h2 className="text-4xl font-bold text-glow mb-8">游戏暂停</h2>
            <p className="text-gray-400 mb-2 text-sm">TAB = 背包 | M = 地图 | F = 交互</p>
            <button
              onClick={() => useGameStore.getState().togglePause()}
              className="px-8 py-4 bg-red-600 hover:bg-red-700 rounded-lg text-xl font-bold transition-colors border-glow"
            >
              继续游戏
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

function UIOverlay() {
  const {
    health, maxHealth, ammo, maxAmmo, reserveAmmo, isReloading,
    score, wave, zombiesKilled, isGameOver,
    activeWeaponId, weaponAmmo, interactionPrompt, currentRoomId,
  } = useGameStore()

  const activeWeapon = weaponAmmo.find((w) => w.weaponId === activeWeaponId)
  const weaponName = activeWeaponId === 'pistol' ? '手枪' : '霰弹枪'

  return (
    <div className="absolute inset-0 pointer-events-none z-10">
      {/* 顶部：生命值 + 武器弹药 */}
      <div className="absolute top-4 left-4 right-4 flex justify-between items-start">
        <div className="bg-black bg-opacity-70 p-4 rounded-lg border border-red-600 border-glow">
          <div className="text-sm text-gray-300 mb-2">生命值</div>
          <div className="w-48 h-5 bg-gray-800 rounded-full overflow-hidden border border-gray-700">
            <div
              className="h-full bg-gradient-to-r from-red-600 to-red-400 transition-all duration-500"
              style={{ width: `${Math.max(0, Math.min(100, (health / maxHealth) * 100))}%` }}
            />
          </div>
          <div className="text-xs text-gray-400 mt-1">{Math.ceil(health)} / {maxHealth}</div>
        </div>

        <div className="bg-black bg-opacity-70 p-4 rounded-lg border border-red-600 border-glow text-right">
          <div className="text-sm text-gray-300 mb-1">{weaponName}</div>
          <div className="text-2xl font-bold text-red-500">
            {activeWeapon?.ammo ?? ammo} / {activeWeapon?.reserveAmmo ?? reserveAmmo}
          </div>
          {(activeWeapon?.isReloading || isReloading) && (
            <div className="text-amber-400 text-xs mt-1">装弹中...</div>
          )}
          <div className="text-xs text-gray-500 mt-1">1=手枪 2=霰弹枪</div>
        </div>
      </div>

      {/* 顶部中央：交互提示 */}
      {interactionPrompt && (
        <div className="absolute top-1/3 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
          <div className="bg-black bg-opacity-80 px-6 py-3 rounded-lg border border-yellow-500 text-yellow-300 text-lg font-bold">
            {interactionPrompt}
          </div>
        </div>
      )}

      {/* 准心 */}
      <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
        <div className="w-4 h-4 relative">
          <div className="absolute top-1/2 left-0 w-2 h-0.5 bg-red-500 transform -translate-y-1/2" />
          <div className="absolute top-1/2 right-0 w-2 h-0.5 bg-red-500 transform -translate-y-1/2" />
          <div className="absolute top-0 left-1/2 w-0.5 h-2 bg-red-500 transform -translate-x-1/2" />
          <div className="absolute bottom-0 left-1/2 w-0.5 h-2 bg-red-500 transform -translate-x-1/2" />
        </div>
      </div>

      {/* 底部左：得分 + 波次 */}
      <div className="absolute bottom-4 left-4 flex gap-3">
        <div className="bg-black bg-opacity-70 p-3 rounded-lg border border-red-600 border-glow">
          <div className="text-xs text-gray-300">得分</div>
          <div className="text-2xl font-bold text-red-500">{score.toLocaleString()}</div>
        </div>
        <div className="bg-black bg-opacity-70 p-3 rounded-lg border border-red-600 border-glow">
          <div className="text-xs text-gray-300">波次</div>
          <div className="text-xl font-bold text-red-500">第 {wave} 波</div>
          <div className="text-xs text-gray-400">击杀: {zombiesKilled}</div>
        </div>
        <div className="bg-black bg-opacity-70 p-3 rounded-lg border border-gray-600">
          <div className="text-xs text-gray-400">{currentRoomId.replace('_', ' ')}</div>
          <div className="text-xs text-gray-500 mt-1">TAB=背包 M=地图</div>
        </div>
      </div>

      {/* 底部右：小地图 */}
      <div className="absolute bottom-4 right-4">
        <MiniMap />
      </div>

      {/* 游戏结束 */}
      {isGameOver && (
        <div className="absolute inset-0 bg-black bg-opacity-90 flex items-center justify-center z-50 pointer-events-auto">
          <div className="text-center">
            <h1 className="text-6xl font-bold text-glow mb-4">游戏结束</h1>
            <div className="text-2xl mb-8 space-y-2">
              <div>最终得分: <span className="text-red-500">{score.toLocaleString()}</span></div>
              <div>击杀数: <span className="text-red-500">{zombiesKilled}</span></div>
              <div>波次: <span className="text-red-500">{wave}</span></div>
            </div>
            <button
              onClick={() => {
                useGameStore.getState().resetGame()
                window.location.reload()
              }}
              className="px-8 py-4 bg-red-600 hover:bg-red-700 rounded-lg text-xl font-bold transition-colors border-glow"
            >
              重新开始
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
