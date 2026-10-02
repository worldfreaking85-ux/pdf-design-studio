/** Microphone capture → mono 16 kHz PCM, the format Whisper expects. */
import { VOICE_MAX_SECONDS, VOICE_SAMPLE_RATE } from '@shared/desktop'

export interface Recording {
  /** Stops and returns the audio. */
  stop: () => Promise<Float32Array>
  /** Stops and throws the audio away. */
  cancel: () => void
}

/** `onLimit` fires when the recording reaches VOICE_MAX_SECONDS. */
export async function startRecording(onLimit: () => void): Promise<Recording> {
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true }
  })
  const recorder = new MediaRecorder(stream)
  const chunks: Blob[] = []
  recorder.ondataavailable = (e) => {
    if (e.data.size) chunks.push(e.data)
  }
  recorder.start(250)
  const limit = setTimeout(onLimit, VOICE_MAX_SECONDS * 1000)

  const release = (): void => {
    clearTimeout(limit)
    for (const track of stream.getTracks()) track.stop()
  }

  return {
    stop: async () => {
      const blob = await new Promise<Blob>((resolve) => {
        const done = (): void => resolve(new Blob(chunks, { type: recorder.mimeType }))
        if (recorder.state === 'inactive') return done()
        recorder.onstop = done
        recorder.stop()
      })
      release()
      return toPcm(await blob.arrayBuffer())
    },
    cancel: () => {
      recorder.onstop = null
      if (recorder.state !== 'inactive') recorder.stop()
      release()
    }
  }
}

async function toPcm(data: ArrayBuffer): Promise<Float32Array> {
  const ctx = new AudioContext()
  let decoded: AudioBuffer
  try {
    decoded = await ctx.decodeAudioData(data)
  } finally {
    void ctx.close()
  }
  const frames = Math.max(1, Math.ceil(decoded.duration * VOICE_SAMPLE_RATE))
  const offline = new OfflineAudioContext(1, frames, VOICE_SAMPLE_RATE)
  const source = offline.createBufferSource()
  source.buffer = decoded
  source.connect(offline.destination)
  source.start()
  return (await offline.startRendering()).getChannelData(0)
}

/** True when the clip has no speech-level sound (Whisper invents text for silence). */
export function isSilent(pcm: Float32Array): boolean {
  let sum = 0
  let peak = 0
  for (let i = 0; i < pcm.length; i++) {
    const v = Math.abs(pcm[i]!)
    sum += v * v
    if (v > peak) peak = v
  }
  return pcm.length < VOICE_SAMPLE_RATE / 4 || (Math.sqrt(sum / pcm.length) < 0.004 && peak < 0.03)
}
