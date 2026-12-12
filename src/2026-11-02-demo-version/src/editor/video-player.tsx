import { type RefObject, useEffect, useRef } from "react"

import { youtubeVideoId } from "./rich-text/media"

/** What interactive content needs from a player, whatever plays the video. */
export interface PlayerControls {
  play(): void
  pause(): void
  seek(seconds: number): void
}

interface PlayerProps {
  /** filled once the player can be controlled, emptied when it goes away */
  controls: RefObject<PlayerControls | null>
  /** current position, during playback and after seeks, several times a second */
  onTime: (seconds: number) => void
  onDuration: (seconds: number) => void
}

/** Plays YouTube links through YouTube's player and anything else as a video file. */
export function VideoPlayer({ src, ...props }: { src: string } & PlayerProps) {
  const youtubeId = youtubeVideoId(src)
  return youtubeId ? (
    <YouTubePlayer key={youtubeId} videoId={youtubeId} {...props} />
  ) : (
    <FilePlayer src={src} {...props} />
  )
}

function FilePlayer({ src, controls, onTime, onDuration }: { src: string } & PlayerProps) {
  return (
    <video
      ref={(video) => {
        controls.current = video && {
          play: () => void video.play().catch(() => {}),
          pause: () => video.pause(),
          seek: (seconds) => (video.currentTime = seconds),
        }
      }}
      className="video-player"
      src={src}
      controls
      playsInline
      preload="metadata"
      onLoadedMetadata={(event) => onDuration(event.currentTarget.duration)}
      onTimeUpdate={(event) => onTime(event.currentTarget.currentTime)}
    />
  )
}

/** YouTube reports no time events, so its position is polled at this interval. */
const POLL_MS = 250

function YouTubePlayer({
  videoId,
  controls,
  onTime,
  onDuration,
}: { videoId: string } & PlayerProps) {
  const host = useRef<HTMLDivElement>(null)
  const callbacks = useRef({ onTime, onDuration })
  callbacks.current = { onTime, onDuration }

  useEffect(() => {
    let player: YouTubePlayerInstance | undefined
    let timer: ReturnType<typeof setInterval> | undefined
    let closed = false

    loadYouTubeApi().then(
      (api) => {
        if (closed || !host.current) return
        // YouTube replaces this element with its iframe, so React must not own it
        const target = document.createElement("div")
        host.current.replaceChildren(target)
        const ready = new api.Player(target, {
          videoId,
          playerVars: { playsinline: 1, rel: 0 },
          events: {
            onReady: () => {
              player = ready
              controls.current = {
                play: () => ready.playVideo(),
                pause: () => ready.pauseVideo(),
                seek: (seconds) => ready.seekTo(seconds, true),
              }
              timer = setInterval(() => {
                callbacks.current.onDuration(ready.getDuration())
                callbacks.current.onTime(ready.getCurrentTime())
              }, POLL_MS)
            },
          },
        })
      },
      (error: unknown) => host.current?.replaceChildren(String(error)),
    )

    return () => {
      closed = true
      clearInterval(timer)
      player?.destroy()
      controls.current = null
    }
  }, [videoId, controls])

  return <div ref={host} className="video-player video-player--youtube" />
}

/** the part of the YouTube IFrame API used here */
interface YouTubeApi {
  Player: new (
    element: HTMLElement,
    options: {
      videoId: string
      playerVars: Record<string, number>
      events: { onReady: () => void }
    },
  ) => YouTubePlayerInstance
}

interface YouTubePlayerInstance {
  playVideo(): void
  pauseVideo(): void
  seekTo(seconds: number, allowSeekAhead: boolean): void
  getCurrentTime(): number
  getDuration(): number
  destroy(): void
}

declare global {
  interface Window {
    YT?: YouTubeApi
    onYouTubeIframeAPIReady?: () => void
  }
}

let youtubeApi: Promise<YouTubeApi> | undefined

/** Loads YouTube's script once; it announces itself through a global callback. */
function loadYouTubeApi() {
  youtubeApi ??= new Promise((resolve, reject) => {
    const previous = window.onYouTubeIframeAPIReady
    window.onYouTubeIframeAPIReady = () => {
      previous?.()
      if (window.YT) resolve(window.YT)
    }
    const script = document.createElement("script")
    script.src = "https://www.youtube.com/iframe_api"
    script.onerror = () => {
      youtubeApi = undefined
      reject(new Error("YouTube player could not be loaded."))
    }
    document.head.append(script)
  })
  return youtubeApi
}
