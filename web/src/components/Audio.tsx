import { useEffect, useRef, useState } from 'react'
import { AudioLines, Pause, Play, Mic, Square, RotateCcw } from 'lucide-react'
import type { Exercise } from '../../../shared/domain'
import { ErrorNote, message, time } from '../lib'

function VoicePlayer({ script, review }: { script: string; review: boolean }) {
  const [playing, setPlaying] = useState(false)
  const [used, setUsed] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => () => window.speechSynthesis?.cancel(), [])
  function play() {
    if (!window.speechSynthesis)
      return setError('A síntese de voz exige um navegador compatível, como Chrome ou Edge.')
    const synth = window.speechSynthesis
    const voices = synth.getVoices().filter((v) => v.lang.startsWith('en'))
    const speakers = new Set<string>()
    const lines = script
      .split(/\n+/)
      .filter(Boolean)
      .flatMap((line) => {
        const match = line.match(/^([\p{L} .'-]{1,30}):\s+/u)
        if (match) speakers.add(match[1])
        const speaker = match ? [...speakers].indexOf(match[1]) : 0
        return line
          .slice(match?.[0].length || 0)
          .split(/(?<=[.!?])\s+/)
          .map((text) => ({ text, speaker }))
      })
    setPlaying(true)
    setError('')
    function read(i: number) {
      if (i === lines.length) {
        setPlaying(false)
        setUsed(true)
        return
      }
      const { text, speaker } = lines[i]
      const utterance = new SpeechSynthesisUtterance(text)
      const voice = voices[speaker % voices.length]
      utterance.lang = voice?.lang || 'en-GB'
      if (voice) utterance.voice = voice
      utterance.pitch = speaker % 2 ? 0.87 : 1
      utterance.rate = 0.95
      utterance.onend = () => read(i + 1)
      utterance.onerror = () => {
        setPlaying(false)
        setError('Não foi possível reproduzir. Verifique se há uma voz em inglês instalada ou use o Edge.')
      }
      synth.speak(utterance)
    }
    read(0)
  }
  return (
    <>
      <button className="secondary" disabled={playing || (used && !review)} onClick={play}>
        <Play size={17} />
        {playing ? 'Reproduzindo…' : used && !review ? 'Áudio concluído' : 'Ouvir áudio'}
      </button>
      <ErrorNote error={error} />
    </>
  )
}
export function ListeningAudio({ exercise, review = false }: { exercise: Exercise; review?: boolean }) {
  const ref = useRef<HTMLAudioElement>(null)
  const [playing, setPlaying] = useState(false)
  const [finished, setFinished] = useState(false)
  const [position, setPosition] = useState(0)
  const [length, setLength] = useState(0)
  const [error, setError] = useState('')
  return (
    <div className="stack player">
      <h3 className="row">
        <AudioLines size={21} />
        {review ? 'Ouça novamente' : 'Áudio do exercício'}
      </h3>
      {exercise.audio ? (
        review ? (
          <audio src={exercise.audio} controls preload="metadata" />
        ) : (
          <>
            <audio
              src={exercise.audio}
              ref={ref}
              preload="metadata"
              onLoadedMetadata={(e) => setLength(e.currentTarget.duration)}
              onTimeUpdate={(e) => setPosition(e.currentTarget.currentTime)}
              onPlay={() => setPlaying(true)}
              onPause={() => setPlaying(false)}
              onEnded={() => setFinished(true)}
            />
            <div className="row playback">
              <button
                className="primary round"
                aria-label={playing ? 'Pausar áudio' : 'Ouvir áudio'}
                disabled={finished}
                onClick={() =>
                  playing
                    ? ref.current?.pause()
                    : ref.current
                        ?.play()
                        .catch(() => setError('Não foi possível tocar o arquivo. Tente atualizar a página.'))
                }
              >
                {playing ? <Pause size={18} /> : <Play size={18} fill="currentColor" />}
              </button>
              <progress value={position} max={length || 1} />
              <small>
                {time(Math.floor(position))} / {time(Math.floor(length))}
              </small>
            </div>
            <ErrorNote error={error} />
          </>
        )
      ) : (
        <VoicePlayer script={exercise.speech || exercise.passage} review={review} />
      )}
      <small>
        Voz sintética em inglês.
        {!review &&
          (finished
            ? ' Áudio concluído.'
            : ' Uma reprodução durante o treino. Você poderá ouvir de novo na correção.')}
      </small>
    </div>
  )
}

// Downmix and resample on-device. The API and saved recordings always use 16-bit mono PCM.
async function encodeWav(blob: Blob) {
  const audio = new AudioContext()
  let decoded: AudioBuffer
  try {
    decoded = await audio.decodeAudioData(await blob.arrayBuffer())
  } finally {
    await audio.close()
  }
  if (decoded.duration < 0.5) throw new Error('A gravação é muito curta. Tente novamente.')
  const offline = new OfflineAudioContext(1, Math.min(Math.ceil(decoded.duration * 16000), 9600000), 16000)
  const source = offline.createBufferSource()
  source.buffer = decoded
  source.connect(offline.destination)
  source.start()
  const samples = (await offline.startRendering()).getChannelData(0)
  const view = new DataView(new ArrayBuffer(44 + 2 * samples.length))
  function write(i: number, s: string) {
    for (const c of s) view.setUint8(i++, c.charCodeAt(0))
  }
  write(0, 'RIFF')
  view.setUint32(4, view.byteLength - 8, true)
  write(8, 'WAVEfmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, 1, true)
  view.setUint32(24, 16000, true)
  view.setUint32(28, 32000, true)
  view.setUint16(32, 2, true)
  view.setUint16(34, 16, true)
  write(36, 'data')
  view.setUint32(40, samples.length * 2, true)
  samples.forEach((v, i) => view.setInt16(44 + i * 2, Math.min(1, Math.max(-1, v)) * 32767, true))
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error('Não foi possível salvar a gravação.'))
    reader.readAsDataURL(new Blob([view], { type: 'audio/wav' }))
  })
}
export function Recorder({
  response,
  change,
  active,
}: {
  response: string
  change: (v: string) => void
  active: (on: boolean) => void
}) {
  const recorder = useRef<MediaRecorder | null>(null)
  const [busy, setBusy] = useState(false)
  const [seconds, setSeconds] = useState(0)
  const [recording, setRecording] = useState(false)
  const [error, setError] = useState('')
  const mounted = useRef(true)
  useEffect(
    () => () => {
      mounted.current = false
      const current = recorder.current
      if (current?.state === 'recording') current.stop()
      current?.stream.getTracks().forEach((t) => t.stop())
    },
    [],
  )
  useEffect(() => {
    if (!recording) return
    const start = Date.now()
    const interval = setInterval(() => {
      const n = Math.floor((Date.now() - start) / 1000)
      setSeconds(n)
      if (n >= 600 && recorder.current?.state === 'recording') recorder.current.stop()
    }, 250)
    return () => clearInterval(interval)
  }, [recording])
  async function record() {
    setError('')
    setBusy(true)
    active(true)
    let stream: MediaStream | undefined
    try {
      if (!navigator.mediaDevices || !window.MediaRecorder)
        throw new Error('Use um navegador recente em localhost ou HTTPS para gravar.')
      stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      if (!mounted.current) {
        stream.getTracks().forEach((t) => t.stop())
        return
      }
      const rec = new MediaRecorder(stream)
      recorder.current = rec
      const chunks: Blob[] = []
      rec.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data)
      }
      rec.onstop = async () => {
        rec.stream.getTracks().forEach((t) => t.stop())
        if (!mounted.current) return
        setRecording(false)
        setBusy(true)
        try {
          change(await encodeWav(new Blob(chunks, { type: rec.mimeType })))
        } catch (e) {
          setError(message(e))
        } finally {
          setBusy(false)
          active(false)
        }
      }
      rec.start()
      setSeconds(0)
      setRecording(true)
    } catch (e) {
      stream?.getTracks().forEach((t) => t.stop())
      setError(
        e instanceof DOMException
          ? 'Microfone indisponível. Verifique a permissão de acesso e o dispositivo selecionado.'
          : message(e),
      )
      active(false)
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="recorder">
      <div className={'mic ' + (recording ? 'recording' : '')}>
        <Mic size={31} />
      </div>
      <h2>{recording ? time(seconds) : response ? 'Confira sua gravação' : 'Grave sua resposta'}</h2>
      {response && !recording && <audio controls src={response} />}
      <button
        disabled={busy}
        className={recording ? 'danger' : 'secondary'}
        onClick={() => (recording ? recorder.current?.stop() : record())}
      >
        {recording ? (
          <>
            <Square size={16} fill="currentColor" />
            Parar gravação
          </>
        ) : response ? (
          <>
            <RotateCcw size={17} />
            Gravar de novo
          </>
        ) : (
          <>
            <Mic size={18} />
            Iniciar gravação
          </>
        )}
      </button>
      <small>Até 10 minutos. O áudio é salvo no envio.</small>
      <ErrorNote error={error} />
    </div>
  )
}
