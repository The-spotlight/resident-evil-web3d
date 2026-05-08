export type AudioStatus = 'ok' | 'unsupported' | 'failed' | 'suspended'

class AudioManager {
  private audioContext: AudioContext | null = null
  private sounds: Map<string, AudioBuffer> = new Map()
  private isMuted = false
  private initialized = false
  private _status: AudioStatus = 'ok'
  private listeners: Set<(status: AudioStatus) => void> = new Set()

  get status(): AudioStatus {
    return this._status
  }

  onStatusChange(cb: (status: AudioStatus) => void): () => void {
    this.listeners.add(cb)
    cb(this._status)
    return () => this.listeners.delete(cb)
  }

  private setStatus(s: AudioStatus) {
    if (this._status !== s) {
      this._status = s
      this.listeners.forEach((cb) => cb(s))
    }
  }

  init(): boolean {
    if (this.initialized) return this._status === 'ok'

    try {
      if (typeof window === 'undefined') {
        this.setStatus('unsupported')
        return false
      }
      const Ctx = window.AudioContext || (window as any).webkitAudioContext
      if (!Ctx) {
        this.setStatus('unsupported')
        return false
      }
      this.audioContext = new Ctx()
      this.loadSounds()
      this.initialized = true
      this.setStatus('ok')
      return true
    } catch (e) {
      this.setStatus('failed')
      return false
    }
  }

  private ensureInitialized() {
    if (!this.initialized && typeof window !== 'undefined') {
      try {
        const Ctx = window.AudioContext || (window as any).webkitAudioContext
        if (Ctx) {
          this.audioContext = new Ctx()
          this.loadSounds()
          this.initialized = true
          this.setStatus('ok')
        } else {
          this.setStatus('unsupported')
        }
      } catch {
        this.setStatus('failed')
      }
    }
  }

  private loadSounds() {
    if (!this.audioContext) return

    const soundFiles = {
      shoot: this.generateShootSound(),
      reload: this.generateReloadSound(),
      zombieGroan: this.generateZombieGroan(),
      zombieDeath: this.generateZombieDeath(),
      playerHit: this.generatePlayerHit(),
    }

    Object.entries(soundFiles).forEach(([name, buffer]) => {
      if (buffer) this.sounds.set(name, buffer)
    })
    this.loadBackgroundMusic()
  }

  private generateShootSound(): AudioBuffer | null {
    if (!this.audioContext) return null
    const sr = this.audioContext.sampleRate
    const buf = this.audioContext.createBuffer(1, sr * 0.1, sr)
    const d = buf.getChannelData(0)
    for (let i = 0; i < buf.length; i++) {
      const t = i / sr
      const n = (Math.random() * 2 - 1) * 0.3
      const a = Math.exp(-t * 50) * 0.8
      const tone = Math.sin(t * 2000 * Math.PI) * a * 0.2
      d[i] = (n + tone) * a
    }
    return buf
  }

  private generateReloadSound(): AudioBuffer | null {
    if (!this.audioContext) return null
    const sr = this.audioContext.sampleRate
    const buf = this.audioContext.createBuffer(1, sr * 0.3, sr)
    const d = buf.getChannelData(0)
    for (let i = 0; i < buf.length; i++) {
      const t = i / sr
      const click = Math.sin(t * 3000 * Math.PI) * Math.exp(-t * 10) * 0.3
      const n = (Math.random() * 2 - 1) * 0.1 * Math.exp(-t * 5)
      d[i] = click + n
    }
    return buf
  }

  private generateZombieGroan(): AudioBuffer | null {
    if (!this.audioContext) return null
    const sr = this.audioContext.sampleRate
    const buf = this.audioContext.createBuffer(1, sr * 1, sr)
    const d = buf.getChannelData(0)
    for (let i = 0; i < buf.length; i++) {
      const t = i / sr
      const f = 80 + Math.sin(t * 2) * 20
      const w = Math.sin(t * f * Math.PI * 2)
      const env = Math.sin(t * Math.PI) * 0.4
      const n = (Math.random() * 2 - 1) * 0.1
      d[i] = (w + n) * env
    }
    return buf
  }

  private generateZombieDeath(): AudioBuffer | null {
    if (!this.audioContext) return null
    const sr = this.audioContext.sampleRate
    const buf = this.audioContext.createBuffer(1, sr * 0.5, sr)
    const d = buf.getChannelData(0)
    for (let i = 0; i < buf.length; i++) {
      const t = i / sr
      const f = 200 * (1 - t * 0.5)
      const w = Math.sin(t * f * Math.PI * 2) * Math.exp(-t * 5)
      const n = (Math.random() * 2 - 1) * 0.3 * Math.exp(-t * 3)
      d[i] = (w + n) * 0.5
    }
    return buf
  }

  private generatePlayerHit(): AudioBuffer | null {
    if (!this.audioContext) return null
    const sr = this.audioContext.sampleRate
    const buf = this.audioContext.createBuffer(1, sr * 0.2, sr)
    const d = buf.getChannelData(0)
    for (let i = 0; i < buf.length; i++) {
      const t = i / sr
      const imp = Math.exp(-t * 30) * 0.6
      const lf = Math.sin(t * 100 * Math.PI) * imp * 0.3
      const n = (Math.random() * 2 - 1) * imp * 0.2
      d[i] = (lf + n) * imp
    }
    return buf
  }

  private loadBackgroundMusic() {
    if (!this.audioContext) return
    const osc = this.audioContext.createOscillator()
    const gain = this.audioContext.createGain()
    const filter = this.audioContext.createBiquadFilter()
    osc.type = 'sawtooth'
    osc.frequency.value = 60
    filter.type = 'lowpass'
    filter.frequency.value = 200
    gain.gain.value = 0.05
    osc.connect(filter)
    filter.connect(gain)
    gain.connect(this.audioContext.destination)
    osc.start()
    osc.stop(this.audioContext.currentTime + 999999)
  }

  playSound(name: string, volume = 0.5) {
    if (this.isMuted) return
    this.ensureInitialized()
    if (!this.audioContext) return
    if (this.audioContext.state === 'suspended') {
      this.audioContext.resume().then(() => this.setStatus('ok')).catch(() => this.setStatus('suspended'))
    }
    const buf = this.sounds.get(name)
    if (!buf) return
    try {
      const src = this.audioContext.createBufferSource()
      const g = this.audioContext.createGain()
      src.buffer = buf
      g.gain.value = volume
      src.connect(g)
      g.connect(this.audioContext.destination)
      src.start(0)
    } catch {
      this.setStatus('failed')
    }
  }

  setMuted(muted: boolean) {
    this.isMuted = muted
  }

  getMuted(): boolean {
    return this.isMuted
  }
}

export const audioManager = new AudioManager()
