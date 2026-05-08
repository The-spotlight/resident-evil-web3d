import { create } from 'zustand'
import { WEAPON_CONFIG, WEAPONS_CONFIG, INVENTORY_CONFIG } from '../config/gameConfig'

export interface Zombie {
  id: string
  position: [number, number, number]
  health: number
  maxHealth: number
  speed: number
  isDead: boolean
  aiState?: 'patrol' | 'alert' | 'chase'
  patrolIndex?: number
  lastHeardTime?: number
  lastSeenTime?: number
}

export interface InventoryItem {
  instanceId: string
  typeId: string
  quantity: number
}

export interface WorldItemState {
  id: string
  typeId: string
  quantity: number
  position: [number, number, number]
  collected: boolean
}

export interface DoorState {
  id: string
  isOpen: boolean
  isLocked: boolean
  requiredKey: string | null
}

export interface WeaponAmmoState {
  weaponId: string
  ammo: number
  reserveAmmo: number
  isReloading: boolean
}

export interface SaveData {
  playerPosition: [number, number, number]
  health: number
  inventory: InventoryItem[]
  activeWeaponId: string
  weaponAmmo: WeaponAmmoState[]
  doors: DoorState[]
  worldItems: WorldItemState[]
  wave: number
  score: number
  zombiesKilled: number
  timestamp: number
}

export interface GameState {
  // --- 现有字段（不变）---
  health: number
  maxHealth: number
  ammo: number
  maxAmmo: number
  reserveAmmo: number
  isReloading: boolean
  score: number
  zombies: Zombie[]
  isGameOver: boolean
  isPaused: boolean
  wave: number
  zombiesKilled: number

  // --- 新增：武器系统 ---
  activeWeaponId: string
  weaponAmmo: WeaponAmmoState[]

  // --- 新增：背包系统 ---
  inventory: InventoryItem[]

  // --- 新增：世界物品 ---
  worldItems: WorldItemState[]

  // --- 新增：门状态 ---
  doors: DoorState[]

  // --- 新增：地图 ---
  revealedCells: Set<string>
  currentRoomId: string

  // --- 新增：UI 状态 ---
  interactionPrompt: string | null
  isSaving: boolean
  showInventory: boolean
  showMap: boolean

  // --- 现有动作（不变）---
  setHealth: (health: number) => void
  setAmmo: (ammo: number) => void
  setReserveAmmo: (reserve: number) => void
  setIsReloading: (v: boolean) => void
  addScore: (points: number) => void
  addZombie: (zombie: Zombie) => void
  removeZombie: (id: string) => void
  updateZombie: (id: string, updates: Partial<Zombie>) => void
  setGameOver: (isOver: boolean) => void
  togglePause: () => void
  resetGame: () => void
  nextWave: () => void
  incrementKills: () => void

  // --- 新增：武器动作 ---
  setActiveWeapon: (weaponId: string) => void
  setWeaponAmmo: (weaponId: string, ammo: number) => void
  setWeaponReserve: (weaponId: string, reserve: number) => void
  setWeaponReloading: (weaponId: string, v: boolean) => void
  unlockWeapon: (weaponId: string) => void

  // --- 新增：背包动作 ---
  addToInventory: (typeId: string, quantity: number) => boolean
  removeFromInventory: (instanceId: string, quantity?: number) => void
  useItem: (instanceId: string) => void

  // --- 新增：世界物品动作 ---
  initWorldItems: (items: WorldItemState[]) => void
  collectWorldItem: (id: string) => void

  // --- 新增：门动作 ---
  initDoors: (doors: DoorState[]) => void
  unlockDoor: (id: string) => void
  openDoor: (id: string) => void

  // --- 新增：地图动作 ---
  revealMapArea: (worldX: number, worldZ: number, radius: number) => void
  setCurrentRoom: (id: string) => void

  // --- 新增：UI 动作 ---
  setInteractionPrompt: (msg: string | null) => void
  setIsSaving: (v: boolean) => void
  toggleInventory: () => void
  toggleMap: () => void

  // --- 新增：存档动作 ---
  saveGame: () => void
  loadGame: () => SaveData | null
  hasSave: () => boolean
}

const magSize = WEAPON_CONFIG.MAGAZINE_SIZE
const reserve = WEAPON_CONFIG.RESERVE_AMMO

const initialWeaponAmmo: WeaponAmmoState[] = [
  { weaponId: 'pistol', ammo: WEAPONS_CONFIG.pistol.magazineSize, reserveAmmo: WEAPONS_CONFIG.pistol.reserveAmmo, isReloading: false },
]

const initialState = {
  health: 100,
  maxHealth: 100,
  ammo: magSize,
  maxAmmo: magSize,
  reserveAmmo: reserve,
  isReloading: false,
  score: 0,
  zombies: [] as Zombie[],
  isGameOver: false,
  isPaused: false,
  wave: 1,
  zombiesKilled: 0,
  activeWeaponId: 'pistol',
  weaponAmmo: initialWeaponAmmo,
  inventory: [] as InventoryItem[],
  worldItems: [] as WorldItemState[],
  doors: [] as DoorState[],
  revealedCells: new Set<string>(),
  currentRoomId: 'entrance_hall',
  interactionPrompt: null as string | null,
  isSaving: false,
  showInventory: false,
  showMap: false,
}

const SAVE_KEY = 're_save_v1'

export const useGameStore = create<GameState>((set, get) => ({
  ...initialState,

  // --- 现有动作 ---
  setHealth: (health) => set({ health: Math.max(0, Math.min(health, 100)) }),
  setAmmo: (ammo) => set((state) => ({ ammo: Math.max(0, Math.min(ammo, state.maxAmmo)) })),
  setReserveAmmo: (reserveAmmo) => set({ reserveAmmo: Math.max(0, reserveAmmo) }),
  setIsReloading: (isReloading) => set({ isReloading }),
  addScore: (points) => set((state) => ({ score: state.score + points })),
  addZombie: (zombie) => set((state) => ({ zombies: [...state.zombies, zombie] })),
  removeZombie: (id) => set((state) => ({ zombies: state.zombies.filter((z) => z.id !== id) })),
  updateZombie: (id, updates) =>
    set((state) => ({
      zombies: state.zombies.map((z) => (z.id === id ? { ...z, ...updates } : z)),
    })),
  setGameOver: (isOver) => set({ isGameOver: isOver }),
  togglePause: () => set((state) => ({ isPaused: !state.isPaused })),
  resetGame: () => set({ ...initialState, revealedCells: new Set<string>(), weaponAmmo: initialWeaponAmmo }),
  nextWave: () => set((state) => ({ wave: state.wave + 1 })),
  incrementKills: () => set((state) => ({ zombiesKilled: state.zombiesKilled + 1 })),

  // --- 武器动作 ---
  setActiveWeapon: (weaponId) => set({ activeWeaponId: weaponId }),

  setWeaponAmmo: (weaponId, ammo) =>
    set((state) => ({
      weaponAmmo: state.weaponAmmo.map((w) =>
        w.weaponId === weaponId ? { ...w, ammo: Math.max(0, ammo) } : w
      ),
    })),

  setWeaponReserve: (weaponId, reserve) =>
    set((state) => ({
      weaponAmmo: state.weaponAmmo.map((w) =>
        w.weaponId === weaponId ? { ...w, reserveAmmo: Math.max(0, reserve) } : w
      ),
    })),

  setWeaponReloading: (weaponId, v) =>
    set((state) => ({
      weaponAmmo: state.weaponAmmo.map((w) =>
        w.weaponId === weaponId ? { ...w, isReloading: v } : w
      ),
    })),

  unlockWeapon: (weaponId) =>
    set((state) => {
      const already = state.weaponAmmo.find((w) => w.weaponId === weaponId)
      if (already) return {}
      const cfg = (WEAPONS_CONFIG as Record<string, { magazineSize: number; reserveAmmo: number }>)[weaponId]
      if (!cfg) return {}
      return {
        weaponAmmo: [
          ...state.weaponAmmo,
          { weaponId, ammo: cfg.magazineSize, reserveAmmo: cfg.reserveAmmo, isReloading: false },
        ],
      }
    }),

  // --- 背包动作 ---
  addToInventory: (typeId, quantity) => {
    const state = get()
    if (state.inventory.length >= INVENTORY_CONFIG.MAX_SLOTS) return false
    const instanceId = `${typeId}_${Date.now()}_${Math.random().toString(36).slice(2)}`
    set((s) => ({ inventory: [...s.inventory, { instanceId, typeId, quantity }] }))
    return true
  },

  removeFromInventory: (instanceId, quantity) =>
    set((state) => {
      if (quantity === undefined) {
        return { inventory: state.inventory.filter((i) => i.instanceId !== instanceId) }
      }
      return {
        inventory: state.inventory
          .map((i) => (i.instanceId === instanceId ? { ...i, quantity: i.quantity - quantity } : i))
          .filter((i) => i.quantity > 0),
      }
    }),

  useItem: (instanceId) => {
    const state = get()
    const item = state.inventory.find((i) => i.instanceId === instanceId)
    if (!item) return
    const healMap: Record<string, number> = {
      herb_green: INVENTORY_CONFIG.HERB_GREEN_HEAL,
      herb_red: INVENTORY_CONFIG.HERB_RED_HEAL,
      herb_mixed: INVENTORY_CONFIG.HERB_MIXED_HEAL,
    }
    if (healMap[item.typeId] !== undefined) {
      const newHealth = Math.min(state.health + healMap[item.typeId], state.maxHealth)
      set({ health: newHealth })
      get().removeFromInventory(instanceId)
    }
  },

  // --- 世界物品动作 ---
  initWorldItems: (items) => set({ worldItems: items }),

  collectWorldItem: (id) =>
    set((state) => ({
      worldItems: state.worldItems.map((i) => (i.id === id ? { ...i, collected: true } : i)),
    })),

  // --- 门动作 ---
  initDoors: (doors) => set({ doors }),

  unlockDoor: (id) =>
    set((state) => ({
      doors: state.doors.map((d) => (d.id === id ? { ...d, isLocked: false } : d)),
    })),

  openDoor: (id) =>
    set((state) => ({
      doors: state.doors.map((d) => (d.id === id ? { ...d, isOpen: true } : d)),
    })),

  // --- 地图动作 ---
  revealMapArea: (worldX, worldZ, radius) =>
    set((state) => {
      const cellSize = 4
      const newCells = new Set(state.revealedCells)
      const r = Math.ceil(radius / cellSize)
      const cx = Math.round(worldX / cellSize)
      const cz = Math.round(worldZ / cellSize)
      for (let dx = -r; dx <= r; dx++) {
        for (let dz = -r; dz <= r; dz++) {
          if (dx * dx + dz * dz <= r * r) {
            newCells.add(`${cx + dx},${cz + dz}`)
          }
        }
      }
      return { revealedCells: newCells }
    }),

  setCurrentRoom: (id) => set({ currentRoomId: id }),

  // --- UI 动作 ---
  setInteractionPrompt: (msg) => set({ interactionPrompt: msg }),
  setIsSaving: (v) => set({ isSaving: v }),
  toggleInventory: () => set((state) => ({ showInventory: !state.showInventory, showMap: false })),
  toggleMap: () => set((state) => ({ showMap: !state.showMap, showInventory: false })),

  // --- 存档动作 ---
  saveGame: () => {
    const state = get()
    const data: SaveData = {
      playerPosition: [0, 1.6, 0],
      health: state.health,
      inventory: state.inventory,
      activeWeaponId: state.activeWeaponId,
      weaponAmmo: state.weaponAmmo,
      doors: state.doors,
      worldItems: state.worldItems,
      wave: state.wave,
      score: state.score,
      zombiesKilled: state.zombiesKilled,
      timestamp: Date.now(),
    }
    localStorage.setItem(SAVE_KEY, JSON.stringify(data))
  },

  loadGame: () => {
    try {
      const raw = localStorage.getItem(SAVE_KEY)
      if (!raw) return null
      return JSON.parse(raw) as SaveData
    } catch {
      return null
    }
  },

  hasSave: () => localStorage.getItem(SAVE_KEY) !== null,
}))
