import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import type { TowerSub } from './Towers'

const CAP = 14
const seen = new Map<string, number>()
export function mountTowers(el: HTMLElement, subs: TowerSub[], o: { onPick?: (id: string) => void; height: number; onLayout?: (xs: number[]) => void }) {
  const light = document.documentElement.dataset.theme === 'light'
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true })
  r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap
  r.domElement.style.cssText = 'width:100%;height:100%;display:block'
  el.appendChild(r.domElement)
  const sc = new THREE.Scene()
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 100)
  cam.position.set(10, 8.2, 10)
  sc.add(new THREE.HemisphereLight(0xcfd8ff, light ? 0xb8bccc : 0x14161c, light ? .9 : .35))
  const k = new THREE.DirectionalLight(0xffffff, light ? 2.2 : 2.8); k.position.set(6, 14, 4); k.castShadow = true
  k.shadow.mapSize.set(1024, 1024); k.shadow.radius = 6; k.shadow.bias = -0.0006; k.shadow.normalBias = 0.04
  Object.assign(k.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16 })
  sc.add(k)
  const rim = new THREE.DirectionalLight(0x8aa0ff, .9); rim.position.set(-8, 5, -6); sc.add(rim)
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.ShadowMaterial({ opacity: light ? .16 : .7 })); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; sc.add(fl)
  const g = new RoundedBoxGeometry(1.46, .78, 1.46, 4, .088)
  const eg = new THREE.EdgesGeometry(new THREE.BoxGeometry(1.46, .78, 1.46))
  const mats = (c?: string) => {
    const base = new THREE.Color(c || '#5a74ff')
    const hsl = { h: 0, s: 0, l: 0 }; base.getHSL(hsl)
    base.setHSL(hsl.h, Math.max(hsl.s, .75), light ? .55 : .64)
    return {
      solid: new THREE.MeshPhysicalMaterial({ color: base, emissive: base.clone().multiplyScalar(light ? .18 : .32), roughness: .24, metalness: .08, clearcoat: 1, clearcoatRoughness: .2 }),
      learn: new THREE.MeshPhysicalMaterial({ color: base.clone().lerp(new THREE.Color('#ffffff'), light ? .1 : .25), emissive: base.clone().multiplyScalar(.2), roughness: .3, transparent: true, opacity: .5 }),
    }
  }
  const eMat = new THREE.LineBasicMaterial({ color: light ? 0x6b7390 : 0x7d8aa6, transparent: true, opacity: .5 })
  const blocks: THREE.Group[] = [], cxs: number[] = []
  const n = subs.length, gap = 4.4
  let maxH = 1
  subs.forEach((s, i) => {
    const t = s.sections.flatMap(x => x.topics)
    const total = t.length, shown = Math.min(total, CAP), kk = total > CAP ? total / CAP : 1
    const d = Math.round(t.filter(x => x.s === 2).length / kk), l = Math.round(t.filter(x => x.s === 1).length / kk)
    const cx = (i - (n - 1) / 2) * gap * .72
    const mm = mats(s.color)
    maxH = Math.max(maxH, shown); cxs.push(cx)
    const prev = seen.get(s.id); seen.set(s.id, d + l)
    for (let j = 0; j < shown; j++) {
      const st = j < d ? 2 : j < d + l ? 1 : 0
      const grp = new THREE.Group(); grp.position.set(cx, .41 + j * .86, -cx)
      if (st) { const m = new THREE.Mesh(g, st === 2 ? mm.solid : mm.learn); m.castShadow = st === 2; m.receiveShadow = true; grp.add(m) }
      else grp.add(new THREE.LineSegments(eg, eMat))
      grp.userData = { i, j, base: grp.position.y, fresh: prev !== undefined && j >= prev && st > 0, still: prev !== undefined && (j < prev || st === 0), k: prev !== undefined ? Math.max(0, j - prev) : 0 }; sc.add(grp); blocks.push(grp)
    }
  })
  const resize = () => {
    const w = el.clientWidth || 300, h = el.clientHeight || o.height
    r.setSize(w, h, false)
    const half = (0.62 * maxH + 3.4) / 2
    const asp = w / h, s = Math.max(half, (n * gap * .72 + 2.2) / 2 / asp)
    Object.assign(cam, { left: -s * asp, right: s * asp, top: s, bottom: -s }); cam.updateProjectionMatrix()
    cam.lookAt(0, maxH * .47, 0); cam.updateMatrixWorld(); draw(performance.now())
    o.onLayout?.(cxs.map(cx => (new THREE.Vector3(cx, 0, -cx).project(cam).x + 1) / 2 * w))
  }
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
  const intro = performance.now()
  const draw = (t: number) => {
    const e = reduce ? 1 : Math.min(1, (t - intro) / 700)
    blocks.forEach(b => {
      const { i, j, base, fresh, still, k } = b.userData as { i: number; j: number; base: number; fresh: boolean; still: boolean; k: number }
      if (still) { b.position.y = base; b.visible = true; return }
      if (fresh) {
        const u = reduce ? 2 : (t - intro) / 520 - k * .12
        const dd = Math.min(1, Math.max(0, u)), ez = 1 - Math.pow(1 - dd, 3)
        b.position.y = base + (1 - ez) * 3.2
        const sq = u > 1 && u < 1.45 ? Math.sin((u - 1) / .45 * Math.PI) : 0
        b.scale.set(1 + .06 * sq, 1 - .16 * sq, 1 + .06 * sq)
        b.visible = u > 0
        return
      }
      const dl = Math.min(1, Math.max(0, (e * 1.6 - (i * .08 + j * .03))))
      const ease = 1 - Math.pow(1 - dl, 3)
      b.position.y = base + (1 - ease) * 3 + (reduce ? 0 : Math.sin(t / 1600 + i + j * .35) * .008 * (j + 1) * .4)
      b.visible = dl > 0
    })
    r.render(sc, cam)
  }
  let raf = 0, vis = true
  const loop = (t: number) => { draw(t); if (vis && !reduce) raf = requestAnimationFrame(loop) }
  const io = new IntersectionObserver(es => { vis = es[0].isIntersecting; cancelAnimationFrame(raf); if (vis) raf = requestAnimationFrame(loop) })
  io.observe(el)
  const ro = new ResizeObserver(resize); ro.observe(el)
  resize(); raf = requestAnimationFrame(loop)
  return () => { cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); r.dispose(); g.dispose(); eg.dispose(); r.domElement.remove() }
}
