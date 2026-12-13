const FAVICON_FRAMES = [
  '/favicon-frames/0.png',
  '/favicon-frames/1.png',
  '/favicon-frames/2.png',
  '/favicon-frames/3.png',
]

const FRAME_DELAY_MS = 250

export function startAnimatedFavicon(): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

  // Pré-carrega os 4 quadros em cache para não piscar na aba
  for (const src of FAVICON_FRAMES) {
    const img = new Image()
    img.src = src
  }

  let frameIndex = 0
  let timerId: number | null = null

  const getFaviconLink = (): HTMLLinkElement => {
    const existing =
      document.querySelector<HTMLLinkElement>('#app-favicon') ??
      document.querySelector<HTMLLinkElement>('link[rel="icon"]')
    if (existing) return existing

    const link = document.createElement('link')
    link.id = 'app-favicon'
    link.rel = 'icon'
    document.head.appendChild(link)
    return link
  }

  const tick = () => {
    const link = getFaviconLink()
    link.type = 'image/png'
    link.href = FAVICON_FRAMES[frameIndex]
    frameIndex = (frameIndex + 1) % FAVICON_FRAMES.length
  }

  const start = () => {
    if (timerId !== null) return
    tick()
    timerId = window.setInterval(tick, FRAME_DELAY_MS)
  }

  const stop = () => {
    if (timerId === null) return
    window.clearInterval(timerId)
    timerId = null
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      stop()
    } else {
      start()
    }
  })

  if (!document.hidden) {
    start()
  }
}
