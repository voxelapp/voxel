// Desktop bridge for the Tauri shell. Defines the same window.slate surface the Electron shell
// exposes, so the UI has one code path.
const T = (window as any).__TAURI__

export const inTauri = !!T

export function winCtl() {
  const w = T?.window?.getCurrentWindow?.()
  return {
    min: () => w?.minimize(),
    max: () => w?.toggleMaximize(),
    close: () => w?.close(),
    fullscreen: (on: boolean) => w?.setFullscreen?.(on),
    isMax: () => w?.isMaximized?.() as Promise<boolean>,
    onResize: (f: () => void) => w?.onResized?.(f) as Promise<() => void>,
  }
}

function printHtml(html: string): Promise<{ ok: boolean; error?: string }> {
  return new Promise(res => {
    const f = document.createElement('iframe')
    f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;opacity:0'
    f.onload = () => {
      try { f.contentWindow!.focus(); f.contentWindow!.print(); res({ ok: true }) } catch (e) { res({ ok: false, error: String(e) }) }
      setTimeout(() => f.remove(), 60000)
    }
    document.body.appendChild(f)
    f.srcdoc = html
  })
}

if (inTauri && /Android/i.test(navigator.userAgent)) document.documentElement.classList.add('android')
if (inTauri && !(window as any).slate) {
  ;(window as any).slate = {
    frameless: !/Android/i.test(navigator.userAgent),
    tauri: true,
    chrome: () => {},
    pdf: (html: string) => printHtml(html),
    drive: {
      status: () => T.core.invoke('drive_status'),
      connect: () => T.core.invoke('drive_connect'),
      token: () => T.core.invoke('drive_token'),
      disconnect: () => T.core.invoke('drive_disconnect'),
    },
  }
}
