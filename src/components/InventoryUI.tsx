/**
 * InventoryUI - 背包界面（经典生化危机风格）
 * Tab键打开/关闭，8格网格布局
 */
import { useEffect, useState } from 'react'
import { useGameStore } from '../store/gameStore'
import { ITEM_CONFIG, INVENTORY_CONFIG } from '../config/gameConfig'

export function InventoryUI() {
  const { inventory, showInventory, toggleInventory, useItem } = useGameStore()
  const [selectedIndex, setSelectedIndex] = useState(0)

  useEffect(() => {
    if (!showInventory) return

    const handleKeyDown = (e: KeyboardEvent) => {
      switch (e.key) {
        case 'ArrowUp':
          e.preventDefault()
          setSelectedIndex((prev) => Math.max(0, prev - 4))
          break
        case 'ArrowDown':
          e.preventDefault()
          setSelectedIndex((prev) => Math.min(INVENTORY_CONFIG.MAX_SLOTS - 1, prev + 4))
          break
        case 'ArrowLeft':
          e.preventDefault()
          setSelectedIndex((prev) => Math.max(0, prev - 1))
          break
        case 'ArrowRight':
          e.preventDefault()
          setSelectedIndex((prev) => Math.min(INVENTORY_CONFIG.MAX_SLOTS - 1, prev + 1))
          break
        case 'Enter':
          e.preventDefault()
          if (inventory[selectedIndex]) {
            useItem(inventory[selectedIndex].instanceId)
          }
          break
        case 'Tab':
        case 'Escape':
          e.preventDefault()
          toggleInventory()
          break
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [showInventory, selectedIndex, inventory, toggleInventory, useItem])

  if (!showInventory) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-80 pointer-events-auto">
      <div className="bg-gray-900 border-4 border-yellow-600 p-6 rounded-lg shadow-2xl" style={{ width: '600px' }}>
        {/* 标题 */}
        <div className="text-yellow-500 text-2xl font-bold mb-4 text-center tracking-wider">
          INVENTORY
        </div>

        {/* 8格网格 (4x2) */}
        <div className="grid grid-cols-4 gap-3 mb-4">
          {Array.from({ length: INVENTORY_CONFIG.MAX_SLOTS }).map((_, index) => {
            const item = inventory[index]
            const isSelected = index === selectedIndex

            return (
              <div
                key={index}
                className={`
                  relative aspect-square border-2 flex flex-col items-center justify-center
                  ${isSelected ? 'border-yellow-400 bg-yellow-900 bg-opacity-30' : 'border-gray-600 bg-gray-800'}
                  ${item ? 'cursor-pointer hover:border-yellow-500' : ''}
                `}
                onClick={() => {
                  setSelectedIndex(index)
                  if (item) useItem(item.instanceId)
                }}
              >
                {item ? (
                  <>
                    {/* 物品图标（彩色方块） */}
                    <div
                      className="w-12 h-12 rounded mb-1"
                      style={{
                        backgroundColor: getItemColorHex(item.typeId),
                        boxShadow: `0 0 10px ${getItemColorHex(item.typeId)}`,
                      }}
                    />
                    {/* 物品名称 */}
                    <div className="text-white text-xs text-center px-1 truncate w-full">
                      {getItemName(item.typeId)}
                    </div>
                    {/* 数量 */}
                    {item.quantity > 1 && (
                      <div className="absolute top-1 right-1 bg-black bg-opacity-70 text-white text-xs px-1 rounded">
                        x{item.quantity}
                      </div>
                    )}
                  </>
                ) : (
                  <div className="text-gray-600 text-sm">Empty</div>
                )}
              </div>
            )
          })}
        </div>

        {/* 物品详情 */}
        <div className="border-t-2 border-gray-700 pt-3">
          {inventory[selectedIndex] ? (
            <div className="text-gray-300 text-sm">
              <div className="text-yellow-400 font-bold mb-1">
                {getItemName(inventory[selectedIndex].typeId)}
              </div>
              <div>{getItemDescription(inventory[selectedIndex].typeId)}</div>
              <div className="mt-2 text-gray-400 text-xs">
                Press ENTER to use | Arrow keys to navigate
              </div>
            </div>
          ) : (
            <div className="text-gray-500 text-sm">
              No item selected
            </div>
          )}
        </div>

        {/* 关闭提示 */}
        <div className="text-center text-gray-400 text-xs mt-4">
          Press TAB or ESC to close
        </div>
      </div>
    </div>
  )
}

function getItemName(typeId: string): string {
  const itemType = ITEM_CONFIG.TYPES[typeId as keyof typeof ITEM_CONFIG.TYPES]
  return itemType?.name || typeId
}

function getItemDescription(typeId: string): string {
  const itemType = ITEM_CONFIG.TYPES[typeId as keyof typeof ITEM_CONFIG.TYPES]
  if (!itemType) return ''

  switch (itemType.category) {
    case 'consumable':
      return `Restores ${itemType.healAmount} HP`
    case 'ammo':
      return `${itemType.quantity} rounds`
    case 'key':
      return 'Used to unlock doors'
    case 'weapon':
      return 'Equip this weapon'
    default:
      return ''
  }
}

function getItemColorHex(typeId: string): string {
  const itemType = ITEM_CONFIG.TYPES[typeId as keyof typeof ITEM_CONFIG.TYPES]
  if (!itemType) return '#ffffff'

  switch (itemType.icon) {
    case 'gold':
      return '#FFD700'
    case 'green':
      return '#00FF00'
    case 'red':
      return '#FF0000'
    case 'purple':
      return '#CC00FF'
    case 'orange':
      return '#FF8800'
    case 'gray':
      return '#808080'
    case 'silver':
      return '#C0C0C0'
    default:
      return '#FFFFFF'
  }
}
