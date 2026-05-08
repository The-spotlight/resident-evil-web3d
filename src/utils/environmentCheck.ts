/**
 * 运行时环境检测 - 提供 UI 层兜底与可恢复策略
 */

export type WebGLStatus = 'ok' | 'unsupported' | 'failed'

export function checkWebGL(): WebGLStatus {
  if (typeof document === 'undefined') return 'unsupported'
  try {
    const canvas = document.createElement('canvas')
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl')
    return gl ? 'ok' : 'unsupported'
  } catch {
    return 'failed'
  }
}

export function checkPointerLock(): boolean {
  return typeof document !== 'undefined' && 'requestPointerLock' in document.body
}

export function requestPointerLock(element: HTMLElement): Promise<void> {
  return new Promise((resolve, reject) => {
    if (!checkPointerLock()) {
      reject(new Error('PointerLock not supported'))
      return
    }
    const onSuccess = () => {
      element.removeEventListener('pointerlockerror', onError)
      resolve()
    }
    const onError = () => {
      element.removeEventListener('pointerlockchange', onSuccess)
      reject(new Error('PointerLock request failed'))
    }
    element.addEventListener('pointerlockchange', onSuccess, { once: true })
    element.addEventListener('pointerlockerror', onError, { once: true })
    element.requestPointerLock?.()
  })
}
