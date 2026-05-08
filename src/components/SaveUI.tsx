/**
 * SaveUI - 存档动画界面
 * 打字机ASCII艺术 + 闪烁光标效果
 */
import { useEffect } from 'react'
import { useGameStore } from '../store/gameStore'

export function SaveUI() {
  const { isSaving, setIsSaving } = useGameStore()

  useEffect(() => {
    if (isSaving) {
      // 2秒后自动关闭
      const timer = setTimeout(() => {
        setIsSaving(false)
      }, 2000)

      return () => clearTimeout(timer)
    }
  }, [isSaving, setIsSaving])

  if (!isSaving) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-90 pointer-events-auto">
      <div className="bg-gray-900 border-4 border-green-600 p-8 rounded-lg shadow-2xl">
        {/* 打字机ASCII艺术 */}
        <pre className="text-green-500 text-xs mb-6 font-mono leading-tight">
{`
    ___________________
   |  _______________  |
   | |               | |
   | |   SAVING...   | |
   | |_______________| |
   |___________________|
   |  ___   ___   ___  |
   | | _ | | _ | | _ | |
   | ||_|| ||_|| ||_|| |
   |  ___   ___   ___  |
   | | _ | | _ | | _ | |
   | ||_|| ||_|| ||_|| |
   |___________________|
`}
        </pre>

        {/* 存档状态文字 */}
        <div className="text-center">
          <div className="text-green-400 text-xl font-bold mb-2 animate-pulse">
            正在存档<span className="animate-blink">_</span>
          </div>
          <div className="text-gray-400 text-sm">
            Please do not turn off the power...
          </div>
        </div>

        {/* 进度条动画 */}
        <div className="mt-4 w-64 h-2 bg-gray-700 rounded overflow-hidden">
          <div className="h-full bg-green-500 animate-progress"></div>
        </div>
      </div>

      <style>{`
        @keyframes blink {
          0%, 50% { opacity: 1; }
          51%, 100% { opacity: 0; }
        }

        @keyframes progress {
          0% { width: 0%; }
          100% { width: 100%; }
        }

        .animate-blink {
          animation: blink 1s infinite;
        }

        .animate-progress {
          animation: progress 2s ease-in-out;
        }
      `}</style>
    </div>
  )
}
