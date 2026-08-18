import React, { useEffect, useRef, useState } from 'react'
import { motion, useScroll, useSpring } from './motion'
import { BookOpen, ChevronDown, ChevronUp, Headphones, ImagePlus, Pause, Play, Sparkles, Trash2, Upload, Users, Volume2 } from 'lucide-react'

const members = [
  { name: 'Saray Michell', surname: 'Perez', initials: 'SP', role: 'Personaje 01', tilt: -3 },
  { name: 'Maria Alejandra', surname: 'Tatis', initials: 'MT', role: 'Personaje 02', tilt: 2 },
  { name: 'Esteban Andres', surname: 'Maury', initials: 'EM', role: 'Personaje 03', tilt: -2 },
]

const defaultTracks = [
  { id: 'scene-01', url: '/audio/01-saray-introduccion.ogg', speaker: 'Saray', title: 'Introducción' },
  { id: 'scene-02', url: '/audio/02-maria-definicion.ogg', speaker: 'Maria', title: 'Definición' },
  { id: 'scene-03', url: '/audio/03-esteban-caracteristicas.ogg', speaker: 'Esteban', title: 'Características' },
  { id: 'scene-04a', url: '/audio/04-maria-aplicacion.ogg', speaker: 'Maria', title: 'Aplicación' },
  { id: 'scene-04b', url: '/audio/05-esteban-aplicacion.ogg', speaker: 'Esteban', title: 'Aplicación' },
  { id: 'scene-05', url: '/audio/06-saray-importancia.ogg', speaker: 'Saray', title: 'Importancia profesional' },
  { id: 'scene-06a', url: '/audio/07-maria-reflexion.ogg', speaker: 'Maria', title: 'Reflexión' },
  { id: 'scene-06b', url: '/audio/08-esteban-reflexion.ogg', speaker: 'Esteban', title: 'Reflexión' },
  { id: 'scene-07a', url: '/audio/09-saray-conclusion.ogg', speaker: 'Saray', title: 'Conclusión' },
  { id: 'scene-07b', url: '/audio/10-maria-conclusion.ogg', speaker: 'Maria', title: 'Conclusión' },
  { id: 'scene-07c', url: '/audio/11-esteban-conclusion.ogg', speaker: 'Esteban', title: 'Conclusión y cierre' },
]

const getTrackName = track => track?.title || track?.file?.name.replace(/\.[^/.]+$/, '') || 'Pista'

const stars = Array.from({ length: 22 }, (_, i) => ({
  id: i,
  left: `${(i * 37 + 7) % 97}%`,
  top: `${(i * 53 + 11) % 92}%`,
  size: 8 + (i % 4) * 5,
  delay: (i % 7) * 0.45,
  duration: 3.2 + (i % 5) * 0.7,
}))

function FloatingStars() {
  return <div className="stars" aria-hidden="true">{stars.map(s => (
    <span key={s.id} style={{ left: s.left, top: s.top, width: s.size, height: s.size, animationDelay: `${s.delay}s`, animationDuration: `${s.duration}s` }}>✦</span>
  ))}</div>
}

function Waveform({ active }) {
  return <div className={`wave ${active ? 'active' : ''}`} aria-hidden="true">
    {Array.from({ length: 36 }, (_, i) => <i key={i} style={{ '--h': `${18 + ((i * 19) % 62)}%`, '--d': `${(i % 8) * -.09}s` }} />)}
  </div>
}

function MediaStudio() {
  const [tracks, setTracks] = useState(defaultTracks)
  const [currentIndex, setCurrentIndex] = useState(0)
  const [cover, setCover] = useState('/portada-podcast.jpg')
  const [playing, setPlaying] = useState(false)
  const [progress, setProgress] = useState(0)
  const mediaRef = useRef(null)
  const trackUrlsRef = useRef([])
  const coverUrlRef = useRef(null)
  const continueRef = useRef(false)

  const currentTrack = tracks[currentIndex]
  const nextTrack = tracks[currentIndex + 1]

  useEffect(() => () => {
    trackUrlsRef.current.forEach(url => URL.revokeObjectURL(url))
    if (coverUrlRef.current) URL.revokeObjectURL(coverUrlRef.current)
  }, [])

  const chooseTracks = (event) => {
    const files = Array.from(event.target.files || [])
    if (!files.length) return
    trackUrlsRef.current.forEach(url => URL.revokeObjectURL(url))
    const ordered = files
      .sort((a, b) => a.name.localeCompare(b.name, 'es', { numeric: true }))
      .map((file, index) => ({ id: `${file.name}-${file.lastModified}-${index}`, file, title: file.name.replace(/\.[^/.]+$/, ''), url: URL.createObjectURL(file) }))
    trackUrlsRef.current = ordered.map(track => track.url)
    setTracks(ordered)
    setCurrentIndex(0)
    setPlaying(false)
    setProgress(0)
    continueRef.current = false
    event.target.value = ''
  }

  const chooseCover = (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    if (coverUrlRef.current) URL.revokeObjectURL(coverUrlRef.current)
    const url = URL.createObjectURL(file)
    coverUrlRef.current = url
    setCover(url)
  }

  const toggle = () => {
    const el = mediaRef.current
    if (!el) return
    if (el.paused) {
      continueRef.current = true
      el.play()
    } else {
      continueRef.current = false
      el.pause()
    }
  }

  const seek = (event) => {
    const el = mediaRef.current
    if (!el?.duration) return
    const next = Number(event.target.value)
    el.currentTime = (next / 100) * el.duration
    setProgress(next)
  }

  const playTrack = (index) => {
    continueRef.current = playing
    setCurrentIndex(index)
    setProgress(0)
  }

  const moveTrack = (index, direction) => {
    const destination = index + direction
    if (destination < 0 || destination >= tracks.length) return
    const wasPlaying = playing
    mediaRef.current?.pause()
    continueRef.current = false
    setTracks(previous => {
      const reordered = [...previous]
      ;[reordered[index], reordered[destination]] = [reordered[destination], reordered[index]]
      return reordered
    })
    if (currentIndex === index) setCurrentIndex(destination)
    else if (currentIndex === destination) setCurrentIndex(index)
    setProgress(0)
    setPlaying(false)
    if (wasPlaying) continueRef.current = false
  }

  const removeTrack = (index) => {
    mediaRef.current?.pause()
    const removed = tracks[index]
    if (removed?.url.startsWith('blob:')) URL.revokeObjectURL(removed.url)
    setTracks(previous => previous.filter((_, trackIndex) => trackIndex !== index))
    setCurrentIndex(previous => Math.max(0, previous > index ? previous - 1 : Math.min(previous, tracks.length - 2)))
    setPlaying(false)
    setProgress(0)
    continueRef.current = false
  }

  const handleEnded = () => {
    if (currentIndex < tracks.length - 1) {
      continueRef.current = true
      setProgress(0)
      setCurrentIndex(index => index + 1)
    } else {
      continueRef.current = false
      setPlaying(false)
      setProgress(100)
    }
  }

  const continuePlayback = () => {
    if (continueRef.current && mediaRef.current?.paused) {
      mediaRef.current.play().catch(() => setPlaying(false))
    }
  }

  return (
    <motion.section className="studio" id="episodio" initial={{ opacity: 0, y: 70 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-120px' }} transition={{ duration: .8 }}>
      <div className="section-label"><span>03</span> Podcast completo</div>
      <div className="studio-grid">
        <div className="studio-copy">
          <span className="eyebrow"><Sparkles size={15} /> DALE PLAY</span>
          <h2>Tres voces.<br /><em>Una exposición.</em></h2>
          <p>Carga todos los audios del equipo. Puedes organizarlos aquí y el reproductor pasará de una intervención a la siguiente automáticamente.</p>
          <label className="upload-primary">
            <Upload size={19} />
            <span>{tracks.length ? 'Cambiar audios' : 'Cargar todos los audios'}</span>
            <input type="file" accept="audio/*" multiple onChange={chooseTracks} />
          </label>
          <small>Selecciona varios MP3, WAV o M4A al mismo tiempo.</small>
          {tracks.length > 0 && <div className="sequence-note"><strong>{tracks.length} pistas listas</strong><span>Usa las flechas para ajustar el orden del guion.</span></div>}
        </div>

        <div className="player-card playlist-player">
          <div className="player-top">
            <div className="live-dot" />
            <span>PODCAST</span>
            <span className="episode">COMUNICACIÓN II</span>
          </div>

          {!currentTrack && <div className="empty-player"><Headphones size={50} strokeWidth={1.5} /><strong>La secuencia aparecerá aquí</strong><span>Carga los audios para comenzar</span></div>}

          {currentTrack && <>
            <audio key={currentTrack.id} ref={mediaRef} src={currentTrack.url} preload="auto" onCanPlay={continuePlayback} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={handleEnded} onTimeUpdate={e => setProgress(e.currentTarget.duration ? e.currentTarget.currentTime / e.currentTarget.duration * 100 : 0)} />
            {nextTrack && <audio className="audio-preloader" src={nextTrack.url} preload="auto" aria-hidden="true" />}
            <div className="cover-wrap">
              {cover ? <img src={cover} alt="Portada del podcast" /> : <label className="cover-placeholder"><ImagePlus size={34} /><span>Añadir portada</span><input type="file" accept="image/*" onChange={chooseCover} /></label>}
              <span className="orbit-text">EXPOSICIÓN · PODCAST · </span>
            </div>
            <div className="track-info"><small>PISTA {currentIndex + 1} DE {tracks.length} · {currentTrack.speaker || 'PODCAST'}</small><strong>{getTrackName(currentTrack)}</strong></div>
            <Waveform active={playing} />
            <div className="track-list" aria-label="Orden de reproducción">{tracks.map((track, index) => (
              <div className={`track-row ${index === currentIndex ? 'current' : ''}`} key={track.id}>
                <button className="track-select" onClick={() => playTrack(index)} aria-label={`Ir a ${getTrackName(track)}`}><span>{String(index + 1).padStart(2, '0')}</span><strong>{track.speaker ? `${track.speaker} · ` : ''}{getTrackName(track)}</strong></button>
                <div className="track-actions">
                  <button onClick={() => moveTrack(index, -1)} disabled={index === 0} aria-label="Subir pista"><ChevronUp /></button>
                  <button onClick={() => moveTrack(index, 1)} disabled={index === tracks.length - 1} aria-label="Bajar pista"><ChevronDown /></button>
                  <button onClick={() => removeTrack(index)} aria-label="Eliminar pista"><Trash2 /></button>
                </div>
              </div>
            ))}</div>
          </>}

          {currentTrack && <div className="controls">
            <button onClick={toggle} aria-label={playing ? 'Pausar' : 'Reproducir'}>{playing ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}</button>
            <input type="range" min="0" max="100" value={progress} onChange={seek} aria-label="Progreso" style={{ '--progress': `${progress}%` }} />
            <Volume2 size={18} />
          </div>}
        </div>
      </div>
    </motion.section>
  )
}

function App() {
  const { scrollYProgress } = useScroll()
  const scaleX = useSpring(scrollYProgress, { stiffness: 100, damping: 25 })

  return <main>
    <motion.div className="scroll-progress" style={{ scaleX }} />
    <FloatingStars />
    <nav>
      <a className="brand" href="#inicio"><span>✦</span> VOCES QUE EXPONEN</a>
      <div><a href="#equipo">Equipo</a><a href="#tema">Tema</a><a href="#episodio">Podcast</a></div>
    </nav>

    <header className="hero" id="inicio">
      <motion.div className="hero-pill" initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .2 }}>COMUNICACIÓN II · 2026</motion.div>
      <motion.p className="hello" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: .4 }}>ACTIVIDAD 1 · COMUNICACIÓN ORAL ACADÉMICA</motion.p>
      <motion.h1 initial={{ opacity: 0, y: 35 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .9 }}>
        Bienvenidos<br /><span>Voces que Exponen</span>
      </motion.h1>
      <motion.p className="intro" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .7 }}>La exposición como tipo de comunicación oral académica:<br />investigar, organizar y comunicar con claridad.</motion.p>
      <motion.a href="#equipo" className="hero-button" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1 }} whileHover={{ scale: 1.04 }} whileTap={{ scale: .97 }}>Conoce nuestras voces <span>↓</span></motion.a>
      <div className="hero-orb orb-one" /><div className="hero-orb orb-two" />
      <div className="scroll-note"><span>DESLIZA PARA DESCUBRIR</span><i /></div>
    </header>

    <section className="team" id="equipo">
      <div className="section-label"><span>01</span> Las voces detrás del proyecto</div>
      <motion.div className="team-heading" initial={{ opacity: 0, y: 40 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
        <h2>Tres estudiantes.<br /><em>Un solo propósito.</em></h2>
        <p>Compartir lo que sabemos de forma clara también hace parte de nuestra formación profesional.</p>
      </motion.div>
      <div className="member-grid">{members.map((member, index) => (
        <motion.article className="member-card" key={member.name} initial={{ opacity: 0, y: 60, rotate: member.tilt }} whileInView={{ opacity: 1, y: 0, rotate: member.tilt }} whileHover={{ y: -12, rotate: 0 }} viewport={{ once: true }} transition={{ delay: index * .1, type: 'spring' }}>
          <span className="member-no">0{index + 1}</span>
          <div className="avatar">{member.initials}<span>✦</span></div>
          <h3>{member.name}<br /><em>{member.surname || ' '}</em></h3>
          <p>{member.role}</p>
        </motion.article>
      ))}</div>
    </section>

    <section className="topic" id="tema">
      <div className="section-label"><span>02</span> El tema central</div>
      <motion.div className="topic-heading" initial={{ opacity: 0, y: 40 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
        <span className="eyebrow"><BookOpen size={15} /> COMUNICACIÓN ACADÉMICA</span>
        <h2>Exponer no es solo hablar.<br /><em>Es hacer comprensible una idea.</em></h2>
        <p>Una exposición nace de la investigación y la preparación previa. Su propósito es informar a una audiencia mediante ideas organizadas, dominio del tema y una comunicación oral clara.</p>
      </motion.div>
      <div className="topic-grid">
        {[['01', 'Investigar', 'Comprender el tema antes de comunicarlo.'], ['02', 'Organizar', 'Dar un orden lógico y claro a la información.'], ['03', 'Exponer', 'Transmitir las ideas con seguridad y precisión.'], ['04', 'Conectar', 'Tener en cuenta al profesor y a los compañeros.']].map((item, index) => (
          <motion.article key={item[1]} initial={{ opacity: 0, y: 35 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: index * .1 }}>
            <span>{item[0]}</span><h3>{item[1]}</h3><p>{item[2]}</p>
          </motion.article>
        ))}
      </div>
      <div className="topic-quote"><Users size={28} /><p>“Comunicar nuestros conocimientos también hace parte de nuestra formación profesional.”</p></div>
    </section>

    <MediaStudio />

    <footer>
      <motion.div initial={{ scale: .8, opacity: 0 }} whileInView={{ scale: 1, opacity: 1 }} viewport={{ once: true }}><span>✦</span><h2>Gracias por<br /><em>escucharnos.</em></h2></motion.div>
      <p>Investigar, preparar y compartir: así construimos conocimiento.</p>
      <small>COMUNICACIÓN II · 2026</small>
    </footer>
  </main>
}

export default App
