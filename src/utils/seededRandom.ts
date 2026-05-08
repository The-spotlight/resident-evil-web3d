/**
 *  seededRandom - 确定性随机数，用于场景装饰等，避免重渲染导致抖动
 *  基于 Mulberry32
 */
export function createSeededRandom(seed: number) {
  return function seededRandom(): number {
    let t = (seed += 0x6d2b79f5)
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
