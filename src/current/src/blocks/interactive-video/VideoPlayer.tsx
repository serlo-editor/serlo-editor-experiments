import { useCallback, useEffect, useRef, type RefObject } from "react"

export interface PlayerControls {
  play(): void
  pause(): void
  seek(seconds: number): void
}

type PlayerProps = {
  src: string
  controls: RefObject<PlayerControls | null>
  /** Where a player that is still loading starts. Afterwards, use `controls.seek`. */
  start?: number
  onTime(seconds: number): void
  onDuration(seconds: number): void
  onPlay(): void
}

export function youtubeVideoId(src: string): string | undefined {
  try {
    const url = new URL(src)
    const host = url.hostname.toLowerCase().replace(/^www\./, "")
    let id: string | null | undefined
    if (host === "youtu.be") {
      id = url.pathname.slice(1)
    } else if (
      host === "youtube.com" ||
      host === "m.youtube.com" ||
      host === "youtube-nocookie.com"
    ) {
      id =
        url.pathname === "/watch"
          ? url.searchParams.get("v")
          : url.pathname.match(/^\/(?:embed|shorts)\/([^/]+)/)?.[1]
    }
    return id && /^[\w-]{11}$/.test(id) ? id : undefined
  } catch {
    return undefined
  }
}

export function VideoPlayer({ src, ...props }: PlayerProps) {
  const id = youtubeVideoId(src)
  return id ? <YouTubePlayer key={id} id={id} {...props} /> : <FilePlayer src={src} {...props} />
}

function FilePlayer({ src, controls, onTime, onDuration, onPlay }: PlayerProps) {
  const setVideo = useCallback(
    (video: HTMLVideoElement | null) => {
      controls.current = video && {
        play: () => {
          void video.play().catch(() => {})
        },
        pause: () => video.pause(),
        seek: (time) => {
          video.currentTime = time
        },
      }
    },
    [controls],
  )
  return (
    <video
      ref={setVideo}
      src={src}
      controls
      playsInline
      preload="metadata"
      onLoadedMetadata={(event) => onDuration(event.currentTarget.duration)}
      onTimeUpdate={(event) => onTime(event.currentTarget.currentTime)}
      onSeeking={(event) => onTime(event.currentTarget.currentTime)}
      onPlay={onPlay}
    />
  )
}

interface YouTubeInstance {
  playVideo(): void
  pauseVideo(): void
  seekTo(seconds: number, ahead: boolean): void
  getCurrentTime(): number
  getDuration(): number
  getPlayerState(): number
  destroy(): void
}
interface YouTubeApi {
  Player: new (
    target: HTMLElement,
    options: {
      videoId: string
      playerVars: { playsinline: number; rel: number; start: number }
      events: { onReady(): void }
    },
  ) => YouTubeInstance
}
declare global {
  interface Window {
    YT?: YouTubeApi
    onYouTubeIframeAPIReady?: () => void
  }
}
let apiPromise: Promise<YouTubeApi> | undefined
function loadApi() {
  if (apiPromise) return apiPromise
  const { promise, resolve, reject } = Promise.withResolvers<YouTubeApi>()
  apiPromise = promise
  if (window.YT) {
    resolve(window.YT)
    return promise
  }
  const previous = window.onYouTubeIframeAPIReady
  window.onYouTubeIframeAPIReady = () => {
    previous?.()
    if (window.YT) resolve(window.YT)
  }
  const script = document.createElement("script")
  script.src = "https://www.youtube.com/iframe_api"
  script.onerror = () => {
    apiPromise = undefined
    reject(new Error("YouTube konnte nicht geladen werden."))
  }
  document.head.append(script)
  return promise
}

function YouTubePlayer({
  id,
  controls,
  start = 0,
  onTime,
  onDuration,
  onPlay,
}: Omit<PlayerProps, "src"> & { id: string }) {
  const host = useRef<HTMLDivElement>(null)
  const latest = useRef({ start, onTime, onDuration, onPlay })
  latest.current = { start, onTime, onDuration, onPlay }
  useEffect(() => {
    let closed = false
    let player: YouTubeInstance | undefined
    let timer: ReturnType<typeof setInterval> | undefined
    loadApi().then(
      (api) => {
        if (closed || !host.current) return
        const target = document.createElement("div")
        host.current.replaceChildren(target)
        const ready = new api.Player(target, {
          videoId: id,
          playerVars: { playsinline: 1, rel: 0, start: Math.floor(latest.current.start) },
          events: {
            onReady: () => {
              if (closed) {
                ready.destroy()
                return
              }
              player = ready
              controls.current = {
                play: () => ready.playVideo(),
                pause: () => ready.pauseVideo(),
                seek: (seconds) => ready.seekTo(seconds, true),
              }
              let wasPlaying = false
              timer = setInterval(() => {
                const playing = ready.getPlayerState() === 1
                if (playing && !wasPlaying) latest.current.onPlay()
                wasPlaying = playing
                latest.current.onDuration(ready.getDuration())
                latest.current.onTime(ready.getCurrentTime())
              }, 250)
            },
          },
        })
      },
      (error: unknown) => {
        if (!closed) host.current?.replaceChildren(String(error))
      },
    )
    return () => {
      closed = true
      clearInterval(timer)
      player?.destroy()
      controls.current = null
    }
  }, [id, controls])
  return <div ref={host} className="youtubePlayer" aria-label="YouTube-Video" />
}
