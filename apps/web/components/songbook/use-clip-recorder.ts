'use client'

import { useEffect, useRef, useState } from 'react'

export type ClipRecorderState =
  | { status: 'idle' }
  | { status: 'recording'; startedAt: number }
  | { status: 'error'; message: string }

type Rig = { recorder: MediaRecorder; stream: MediaStream }

/**
 * Records an audio clip from the microphone with the browser's own encoder
 * (webm/opus in Chrome and Firefox, mp4/aac in Safari). `stop` hands the clip
 * to `onClip` as a File ready to upload.
 */
export function useClipRecorder(args: { onClip: (file: File) => void }): {
  state: ClipRecorderState
  record: () => Promise<void>
  stop: () => void
} {
  const [state, setState] = useState<ClipRecorderState>({ status: 'idle' })
  const rigRef = useRef<Rig | null>(null)
  const onClipRef = useRef(args.onClip)
  onClipRef.current = args.onClip

  // Let go of the mic if the view closes mid-recording.
  useEffect(() => {
    return () => {
      const rig = rigRef.current
      rigRef.current = null
      if (!rig) return
      rig.recorder.ondataavailable = null
      rig.recorder.onstop = null
      if (rig.recorder.state !== 'inactive') rig.recorder.stop()
      for (const track of rig.stream.getTracks()) track.stop()
    }
  }, [])

  async function record(): Promise<void> {
    let stream: MediaStream
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    } catch {
      setState({
        status: 'error',
        message: 'Microphone blocked — allow it in your browser to record',
      })
      return
    }
    const recorder = new MediaRecorder(stream)
    const chunks: Blob[] = []
    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunks.push(e.data)
    }
    recorder.onstop = () => {
      for (const track of stream.getTracks()) track.stop()
      rigRef.current = null
      setState({ status: 'idle' })
      // Drop codec parameters: the upload route matches the bare type.
      const type = (recorder.mimeType || 'audio/webm').split(';')[0]
      const ext = type === 'audio/mp4' ? 'm4a' : 'webm'
      const blob = new Blob(chunks, { type })
      if (blob.size === 0) return
      onClipRef.current(
        new File([blob], `Recording ${clipTimestamp()}.${ext}`, { type }),
      )
    }
    rigRef.current = { recorder, stream }
    recorder.start()
    setState({ status: 'recording', startedAt: Date.now() })
  }

  function stop(): void {
    rigRef.current?.recorder.stop()
  }

  return { state, record, stop }
}

/** e.g. "Dec 13 4:05 PM". */
function clipTimestamp(): string {
  return new Date().toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}
