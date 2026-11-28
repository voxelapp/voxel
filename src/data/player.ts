import { create } from 'zustand'
import { useEffect, useState } from 'react'
import { TrackRec, uid } from '../shared/types'
import { sharedDb } from './repo'
import { useTimer } from './time'

// Local music: user audio files (stored in the local DB) plus generated ambient sounds (no audio assets, so no licensing).
export const AMBIENT = [
  { id: 'amb-brown', name: 'Brown noise', hint: 'Deep, steady focus' },
  { id: 'amb-rain', name: 'Soft rain', hint: 'Gentle patter' },
  { id: 'amb-ocean', name: 'Ocean swell', hint: 'Slow waves' },
  { id: 'amb-white', name: 'White noise', hint: 'Masks distractions' },
] as const
export type Cur = { kind: 'file'; id: string; name: string } | { kind: 'ambient'; id: string; name: string } | null

const audio: HTMLAudioElement = typeof Audio !== 'undefined' ? new Audio() : new Proxy({} as any, { get: () => () => {}, set: () => true }); audio.preload = 'auto'
let ctx: AudioContext | null = null, amb: { stop(): void; gain: GainNode } | null = null
const vol0 = +((globalThis as any).localStorage?.getItem('palace.vol') ?? '0.7')
let urlOf = ''

function noiseBuf(c: AudioContext, kind: 'white' | 'brown' | 'pink') {
  const n = c.sampleRate * 6, b = c.createBuffer(2, n, c.sampleRate)
  for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let last = 0, b0 = 0, b1 = 0, b2 = 0
    for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1
      if (kind === 'white') d[i] = w * .5
      else if (kind === 'brown') { last = (last + .02 * w) / 1.02; d[i] = last * 3.2 }
      else { b0 = .99765 * b0 + w * .099046; b1 = .963 * b1 + w * .2965164; b2 = .57 * b2 + w * 1.0526913; d[i] = (b0 + b1 + b2 + w * .1848) * .11 } }
    // crossfade the loop seam
    const f = Math.floor(c.sampleRate * .3); for (let i = 0; i < f; i++) { const t = i / f; d[i] = d[i] * t + d[n - f + i] * (1 - t) } }
  return b
}
function startAmbient(id: string, v: number) {
  ctx ??= new AudioContext(); void ctx.resume(); const c = ctx
  const gain = c.createGain(); gain.gain.value = 0; gain.connect(c.destination)
  const src = c.createBufferSource(); src.loop = true; const nodes: AudioNode[] = [src]
  let tail: AudioNode = src; let lfo: OscillatorNode | null = null
  if (id === 'amb-brown') src.buffer = noiseBuf(c, 'brown')
  else if (id === 'amb-white') { src.buffer = noiseBuf(c, 'white'); const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 7000; tail.connect(lp); tail = lp }
  else if (id === 'amb-rain') { src.buffer = noiseBuf(c, 'pink'); const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 900; const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 9000; tail.connect(hp); hp.connect(lp); tail = lp }
  else { src.buffer = noiseBuf(c, 'pink'); const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700; tail.connect(lp); tail = lp
    lfo = c.createOscillator(); lfo.frequency.value = .09; const depth = c.createGain(); depth.gain.value = .35; lfo.connect(depth); depth.connect(gain.gain); lfo.start() }
  tail.connect(gain); src.start()
  const base = id === 'amb-ocean' ? .55 : 1
  gain.gain.setTargetAtTime(v * base * (id === 'amb-brown' ? .8 : .6), c.currentTime, .6)
  return { gain, stop() { gain.gain.setTargetAtTime(0, c.currentTime, .25); setTimeout(() => { try { src.stop(); lfo?.stop() } catch {} gain.disconnect() }, 900) } }
}

interface P {
  tracks: TrackRec[]; cur: Cur; playing: boolean; time: number; dur: number; vol: number
  load(): Promise<void>; addTracks(f: File[]): Promise<void>; removeTrack(id: string): Promise<void>
  playTrack(id: string): Promise<void>; playAmbient(id: string): void; stop(): void; toggle(): void; next(): void; prev(): void; seek(t: number): void; setVol(v: number): void
}
export const usePlayer = create<P>((set, get) => ({
  tracks: [], cur: null, playing: false, time: 0, dur: 0, vol: vol0,
  async load() { set({ tracks: (await sharedDb.tracks.toArray()).sort((a, b) => a.createdAt - b.createdAt) }) },
  async addTracks(files) {
    for (const f of files) { if (!f.type.startsWith('audio/') && !/\.(mp3|wav|ogg|m4a|flac|aac|opus)$/i.test(f.name)) continue
      await sharedDb.tracks.add({ id: uid(), name: f.name.replace(/\.[^.]+$/, ''), mime: f.type || 'audio/mpeg', size: f.size, blob: f, createdAt: Date.now() }) }
    await get().load()
  },
  async removeTrack(id) { if (get().cur?.id === id) { audio.pause(); set({ cur: null, playing: false }) } await sharedDb.tracks.delete(id); await get().load() },
  async playTrack(id) {
    const t = get().tracks.find(x => x.id === id) ?? (await sharedDb.tracks.get(id)); if (!t) return
    amb?.stop(); amb = null
    if (urlOf) URL.revokeObjectURL(urlOf); urlOf = URL.createObjectURL(t.blob); audio.src = urlOf; audio.volume = get().vol
    set({ cur: { kind: 'file', id, name: t.name }, time: 0, dur: 0 }); try { await audio.play() } catch { set({ playing: false }) }
    if ('mediaSession' in navigator) navigator.mediaSession.metadata = new MediaMetadata({ title: t.name })
  },
  playAmbient(id) {
    const a = AMBIENT.find(x => x.id === id)!; audio.pause(); amb?.stop()
    amb = startAmbient(id, get().vol); set({ cur: { kind: 'ambient', id, name: a.name }, playing: true, time: 0, dur: 0 })
    if ('mediaSession' in navigator) navigator.mediaSession.metadata = new MediaMetadata({ title: a.name, artist: 'Ambient' })
  },
  stop() { audio.pause(); amb?.stop(); amb = null; set({ cur: null, playing: false, time: 0 }) },
  toggle() {
    const { cur, playing } = get(); if (!cur) { const f = get().tracks[0]; if (f) void get().playTrack(f.id); else get().playAmbient('amb-rain'); return }
    if (cur.kind === 'file') { if (playing) audio.pause(); else void audio.play() }
    else if (playing) { amb?.stop(); amb = null; set({ playing: false }) } else get().playAmbient(cur.id)
  },
  next() { const { tracks, cur } = get(); if (!tracks.length) return; const i = cur?.kind === 'file' ? tracks.findIndex(t => t.id === cur.id) : -1; void get().playTrack(tracks[(i + 1) % tracks.length].id) },
  prev() { const { tracks, cur } = get(); if (!tracks.length) return; if (audio.currentTime > 3) { audio.currentTime = 0; return } const i = cur?.kind === 'file' ? tracks.findIndex(t => t.id === cur.id) : 0; void get().playTrack(tracks[(i - 1 + tracks.length) % tracks.length].id) },
  seek(t) { if (get().cur?.kind === 'file') { audio.currentTime = t; set({ time: t }) } },
  setVol(v) { localStorage.setItem('palace.vol', String(v)); audio.volume = v; if (amb && ctx) amb.gain.gain.setTargetAtTime(v * .6, ctx.currentTime, .1); set({ vol: v }) },
}))
audio.addEventListener('play', () => usePlayer.setState({ playing: true }))
audio.addEventListener('pause', () => { if (usePlayer.getState().cur?.kind === 'file') usePlayer.setState({ playing: false }) })
audio.addEventListener('timeupdate', () => usePlayer.setState({ time: audio.currentTime, dur: isFinite(audio.duration) ? audio.duration : 0 }))
audio.addEventListener('loadedmetadata', () => usePlayer.setState({ dur: isFinite(audio.duration) ? audio.duration : 0 }))
audio.addEventListener('ended', () => usePlayer.getState().next())
if ('mediaSession' in navigator) {
  const m = navigator.mediaSession
  m.setActionHandler('play', () => usePlayer.getState().toggle()); m.setActionHandler('pause', () => usePlayer.getState().toggle())
  m.setActionHandler('nexttrack', () => usePlayer.getState().next()); m.setActionHandler('previoustrack', () => usePlayer.getState().prev())
}
export const mmss = (s: number) => { s = Math.max(0, Math.floor(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') }
export function usePlayerInit() { const load = usePlayer(s => s.load); useEffect(() => { load(); const f = () => load(); window.addEventListener('palace-tracks', f); return () => window.removeEventListener('palace-tracks', f) }, []) }

export const SOUND_KEY = 'slate.focus-sound'
/** Sound follows the focus session: starts with it, ends with it. 'none' = silence. */
export function useFocusSound() {
  useEffect(() => {
    let was = !!useTimer.getState().active
    return useTimer.subscribe(s => {
      const on = !!s.active; if (on === was) return; was = on
      if (!on) { usePlayer.getState().stop(); return }
      const v = localStorage.getItem(SOUND_KEY) || 'none'; const pl = usePlayer.getState()
      if (v.startsWith('amb-')) pl.playAmbient(v as any); else if (v !== 'none') void pl.playTrack(v)
    })
  }, [])
}
