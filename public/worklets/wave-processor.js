/**
 * K-rate parameter updates via port; continuous phase integration for stable audio.
 */
class WaveProcessor extends AudioWorkletProcessor {
  constructor() {
    super()
    this.frequency = 440
    this.amplitude = 0.25
    this.phaseOffset = 0
    /** see WAVE_TYPE_MAX in app */
    this.waveType = 0
    this._phase = 0

    this.port.onmessage = (e) => {
      const d = e.data
      if (typeof d.frequency === 'number') this.frequency = Math.max(20, Math.min(20000, d.frequency))
      if (typeof d.amplitude === 'number') this.amplitude = Math.max(0, Math.min(1, d.amplitude))
      if (typeof d.phaseOffset === 'number') this.phaseOffset = d.phaseOffset
      if (typeof d.waveType === 'number') {
        const t = Math.floor(d.waveType)
        this.waveType = Math.max(0, Math.min(9, t))
      }
    }
  }

  /** @param {number} w angle in radians */
  sample(w) {
    const s = Math.sin(w)
    switch (this.waveType) {
      case 1:
        return s >= 0 ? 1 : -1
      case 2: {
        const x = (w / (2 * Math.PI)) % 1
        return 2 * x - 1
      }
      case 3: {
        const x = (w / (2 * Math.PI)) % 1
        return x < 0.5 ? 4 * x - 1 : 3 - 4 * x
      }
      case 4: {
        const u = (w / (2 * Math.PI)) % 1
        return u < 0.25 ? 1 : -1
      }
      case 5:
        return 2 * Math.abs(s) - 1
      case 6:
        return 2 * Math.max(0, s) - 1
      case 7:
        return Math.tanh(2.2 * s)
      case 8:
        return s * s * s
      case 9:
        return (
          (s + 0.5 * Math.sin(2 * w) + 0.25 * Math.sin(3 * w) + 0.125 * Math.sin(4 * w)) / 1.875
        )
      default:
        return s
    }
  }

  process(_inputs, outputs) {
    const out = outputs[0][0]
    const dt = 1 / sampleRate
    for (let i = 0; i < out.length; i++) {
      this._phase += 2 * Math.PI * this.frequency * dt
      if (this._phase > 1e7) this._phase = this._phase % (2 * Math.PI)
      const w = this._phase + this.phaseOffset
      out[i] = this.sample(w) * this.amplitude
    }
    return true
  }
}

registerProcessor('wave-processor', WaveProcessor)
