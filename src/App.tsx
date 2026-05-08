import { useState, useEffect } from 'react'
import Game from './components/Game'
import { useGameStore } from './store/gameStore'
import { audioManager } from './utils/audio'
import { checkWebGL } from './utils/environmentCheck'

type EnvStatus = 'ok' | 'webgl_fail' | null

function App() {
  const [gameStarted, setGameStarted] = useState(false)
  const [envStatus, setEnvStatus] = useState<EnvStatus>(null)
  const [audioStatus, setAudioStatus] = useState<'ok' | 'warn' | null>(null)
  const { resetGame } = useGameStore()

  useEffect(() => {
    const gl = checkWebGL()
    setEnvStatus(gl === 'ok' ? 'ok' : 'webgl_fail')
  }, [])

  useEffect(() => {
    const unsub = audioManager.onStatusChange((s) => {
      setAudioStatus(s === 'ok' ? 'ok' : 'warn')
    })
    return unsub
  }, [])

  useEffect(() => {
    const initAudio = () => audioManager.init()
    audioManager.init()
    window.addEventListener('click', initAudio, { once: true })
    window.addEventListener('keydown', initAudio, { once: true })
    return () => {
      window.removeEventListener('click', initAudio)
      window.removeEventListener('keydown', initAudio)
    }
  }, [])

  const startGame = () => {
    if (envStatus !== 'ok') return
    resetGame()
    setGameStarted(true)
    audioManager.init()
  }

  if (envStatus === 'webgl_fail') {
    return (
      <div className="w-screen h-screen bg-gradient-to-br from-gray-900 via-red-900 to-black flex items-center justify-center">
        <div className="text-center max-w-xl mx-auto p-8">
          <h1 className="text-4xl font-bold text-red-400 mb-4">无法启动游戏</h1>
          <p className="text-gray-300 mb-4">
            当前浏览器不支持 WebGL 或 WebGL 已被禁用。请尝试：
          </p>
          <ul className="text-left text-gray-400 space-y-2 mb-6">
            <li>• 使用 Chrome、Firefox、Edge 等现代浏览器</li>
            <li>• 在浏览器设置中启用硬件加速</li>
            <li>• 更新显卡驱动</li>
          </ul>
          <button
            onClick={() => window.location.reload()}
            className="px-6 py-3 bg-red-600 hover:bg-red-700 rounded-lg font-bold"
          >
            重新检测
          </button>
        </div>
      </div>
    )
  }

  if (!gameStarted) {
    return (
      <div className="w-screen h-screen bg-gradient-to-br from-gray-900 via-red-900 to-black flex items-center justify-center">
        <div className="text-center space-y-8">
          <h1 className="text-7xl font-bold text-glow mb-4" style={{ fontFamily: 'Creepster, cursive' }}>
            生化危机
          </h1>
          <p className="text-2xl text-gray-300 mb-2">Resident Evil Web3D</p>
          {audioStatus === 'warn' && (
            <div className="bg-amber-900/50 border border-amber-600 rounded-lg px-4 py-2 text-amber-200 text-sm max-w-md mx-auto">
              音频可能不可用，游戏可继续游玩
            </div>
          )}
          <div className="space-y-4 mt-12">
            <div className="bg-black bg-opacity-70 p-6 rounded-lg border border-red-600 border-glow max-w-2xl mx-auto">
              <h2 className="text-xl font-bold mb-4 text-red-400">游戏说明</h2>
              <div className="text-left space-y-2 text-gray-300">
                <p>• <strong className="text-white">WASD</strong> - 移动</p>
                <p>• <strong className="text-white">鼠标</strong> - 瞄准</p>
                <p>• <strong className="text-white">左键</strong> - 射击</p>
                <p>• <strong className="text-white">R</strong> - 重新装弹</p>
                <p>• <strong className="text-white">ESC</strong> - 暂停</p>
                <p className="mt-4 text-red-400">⚠️ 点击开始后，请点击画面以锁定鼠标指针</p>
              </div>
            </div>
            <button
              onClick={startGame}
              className="px-12 py-6 bg-red-600 hover:bg-red-700 rounded-lg text-3xl font-bold transition-all duration-300 border-glow transform hover:scale-105"
            >
              开始游戏
            </button>
          </div>
        </div>
      </div>
    )
  }

  return <Game />
}

export default App
