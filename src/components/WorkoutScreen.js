import { html } from 'htm/preact'
import { useState, useEffect, useRef, useCallback } from 'preact/hooks'
import { useElapsedSeconds, useCountdown, fmtHMS, fmtMS } from '../lib/timer.js'
import { scheduleBeepIn, beepNow, unlockAudio, vibrate } from '../lib/audio.js'
import { programmedRirValue } from '../lib/rir.js'

function firstIncomplete(ejercicios) {
  return ejercicios.findIndex(ej => !ej.series.every(s => s.completada))
}

function initEjercicios(workout) {
  return workout.ejercicios.map(ej => ({
    orden: ej.orden,
    nombre: ej.nombre,
    series: ej.seriesProgramadas.map(s => ({
      numero: s.numero,
      reps: typeof s.repeticionesProgramadas === 'string'
        ? (parseInt(s.repeticionesProgramadas) || 1)
        : (s.repeticionesProgramadas || 1),
      esDuracion: typeof s.repeticionesProgramadas === 'string' && /\b(?:seg|s)\b/i.test(s.repeticionesProgramadas),
      rpeProgramado: s.rpeProgramado,
      rirProgramado: s.rirProgramado ?? null,
      rpeReal: null,
      rirReal: programmedRirValue(s.rirProgramado),
      pesoKg: s.pesoSugeridoKg,
      esPesoCorporal: s.esPesoCorporal ?? (s.pesoSugeridoKg === null),
      sinPesoSugerido: s.pesoSugeridoKg == null && s.esPesoCorporal === false,
      descansoPrescritoSeg: s.descansoPrescritoSeg,
      // Comentario propio de cada serie; el de la planilla pre-carga la serie 1.
      comentario: s.comentarioSugerido || '',
      completada: false,
      completadoEn: null,
    })),
  }))
}

export function restoreEjercicios(workout, savedEjercicios) {
  if (!savedEjercicios) return initEjercicios(workout)
  return savedEjercicios.map(ej => ({
    ...ej,
    series: ej.series.map(s => ({
      ...s,
      rirReal: s.rirReal == null ? programmedRirValue(s.rirProgramado) : s.rirReal,
    })),
  }))
}

function validIntensity(serie, isSeason2027) {
  const value = isSeason2027 ? serie.rirReal : serie.rpeReal
  if (isSeason2027 && value == null && programmedRirValue(serie.rirProgramado) == null) return true
  return Number.isFinite(value) && value >= (isSeason2027 ? 0 : 1) && value <= 10
}

// Steppers de reps/intensidad/peso, compartidos por la serie activa y la edición
// de una serie ya completada. Componente estable (definido fuera del render) para
// que el textarea hermano no pierda foco entre tipeos.
function OptionalNumberInput({ value, onChange, label, placeholder = 'Sin sugerencia' }) {
  const [raw, setRaw] = useState(value == null ? '' : String(value).replace('.', ','))
  return html`<input class="input-field serie-number-input" type="text" inputmode="decimal"
    aria-label=${label} placeholder=${placeholder} value=${raw}
    onInput=${e => {
      const next = e.target.value
      setRaw(next)
      const parsed = Number(next.replace(',', '.'))
      onChange(next.trim() === '' || !Number.isFinite(parsed) || parsed < 0 ? null : parsed)
    }} />`
}

function SerieSteppers({ serie, onReps, onPeso, onIntensity, isSeason2027 }) {
  return html`
    <div class="serie-field">
      <span class="serie-field-label">${serie.esDuracion ? 'Segundos' : 'Repeticiones'}</span>
      <div class="stepper">
        <button type="button" class="stepper-btn"
          onClick=${() => onReps(Math.max(1, serie.reps - 1))}>−</button>
        <span class="stepper-value">${serie.reps}</span>
        <button type="button" class="stepper-btn"
          onClick=${() => onReps(serie.reps + 1)}>+</button>
      </div>
    </div>

    ${serie.rpeProgramado != null && html`
      <div class="serie-field">
        <span class="serie-field-label">Intensidad</span>
        <span class="serie-field-value">RPE @${serie.rpeProgramado}</span>
      </div>
    `}
    ${serie.rirProgramado && html`
      <div class="serie-field">
        <span class="serie-field-label">Intensidad</span>
        <span class="serie-field-value">${serie.rirProgramado}</span>
      </div>
    `}

    <div class="serie-field">
      <span class="serie-field-label">${isSeason2027 ? 'RIR real' : 'RPE real'}</span>
      <${OptionalNumberInput}
        value=${isSeason2027 ? serie.rirReal : serie.rpeReal}
        onChange=${onIntensity}
        label=${isSeason2027 ? 'RIR real de esta serie' : 'RPE real de esta serie'}
        placeholder=${isSeason2027 ? '0–10' : '1–10'} />
    </div>

    <div class="serie-field">
      <span class="serie-field-label">${serie.esPesoCorporal ? 'Peso' : serie.sinPesoSugerido ? 'Peso usado (kg)' : 'Peso sugerido'}</span>
      ${serie.esPesoCorporal
        ? html`<span class="serie-field-value">peso corporal</span>`
        : serie.sinPesoSugerido
          ? html`<${OptionalNumberInput} value=${serie.pesoKg} onChange=${onPeso}
              label="Peso usado en kilos" />`
        : html`
          <div class="stepper">
            <button type="button" class="stepper-btn"
              onClick=${() => onPeso(Math.max(0, (serie.pesoKg || 0) - 2.5))}>−</button>
            <span class="stepper-value">${serie.pesoKg ?? 0} kg</span>
            <button type="button" class="stepper-btn"
              onClick=${() => onPeso((serie.pesoKg || 0) + 2.5)}>+</button>
          </div>
        `}
    </div>
  `
}

function DescansoField({ serie, onChange }) {
  return html`
    <div class="serie-field">
      <span class="serie-field-label">Descanso (min)</span>
      <${OptionalNumberInput} value=${serie.descansoPrescritoSeg == null ? null : serie.descansoPrescritoSeg / 60}
        onChange=${minutes => onChange(minutes == null ? null : Math.round(minutes * 60))}
        label="Descanso de esta serie en minutos" />
    </div>
  `
}

export default function WorkoutScreen({ workout, inicioISO, savedEjercicios, onDone, onSave, onLogout }) {
  const [ejercicios, setEjercicios] = useState(() => restoreEjercicios(workout, savedEjercicios))
  // Clave `${ejIdx}-${serieIdx}` de la serie completada que se está reeditando, o null.
  const [editKey, setEditKey] = useState(null)
  const [selectedEjIdx, setSelectedEjIdx] = useState(() => {
    const base = restoreEjercicios(workout, savedEjercicios)
    const idx = firstIncomplete(base)
    return idx >= 0 ? idx : 0
  })
  const [rest, setRest] = useState(null)
  const [serieError, setSerieError] = useState(null)
  const isSeason2027 = workout.mesociclo?.startsWith('Temporada 2027')
  const [showExitConfirm, setShowExitConfirm] = useState(false)
  const closeExitConfirm = useCallback(() => setShowExitConfirm(false), [])
  const wakeLockRef = useRef(null)
  const activeSerieRef = useRef(null)

  function scrollActiveIntoView() {
    setTimeout(() => {
      activeSerieRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }, 50)
  }
  const elapsed = useElapsedSeconds(inicioISO)

  // Wake lock
  useEffect(() => {
    const acquire = async () => {
      try { wakeLockRef.current = await navigator.wakeLock.request('screen') } catch {}
    }
    acquire()
    const onVisible = () => { if (!document.hidden && !wakeLockRef.current) acquire() }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      wakeLockRef.current?.release()
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [])

  // Persistir tras cada cambio
  useEffect(() => { onSave?.(ejercicios) }, [ejercicios])

  // Auto-avanzar al ejercicio incompleto de menor índice cuando el seleccionado termina
  useEffect(() => {
    const sel = ejercicios[selectedEjIdx]
    if (sel && sel.series.every(s => s.completada)) {
      const next = firstIncomplete(ejercicios)
      if (next >= 0) setSelectedEjIdx(next)
    }
  }, [ejercicios])

  const allDone = firstIncomplete(ejercicios) === -1

  function updateSerie(ejIdx, serieIdx, updates) {
    setEjercicios(prev => prev.map((ej, ei) =>
      ei !== ejIdx ? ej : {
        ...ej,
        series: ej.series.map((s, si) => si !== serieIdx ? s : { ...s, ...updates }),
      }
    ))
  }

  function handleSerieDone(ejIdx, serieIdx) {
    const ej = ejercicios[ejIdx]
    const serie = ej.series[serieIdx]
    const minimum = isSeason2027 ? 0 : 1
    if (!validIntensity(serie, isSeason2027)) {
      setSerieError(`Ingresa ${isSeason2027 ? 'RIR' : 'RPE'} real entre ${minimum} y 10 antes de completar la serie.`)
      return
    }
    setSerieError(null)
    unlockAudio()
    const desc = serie.descansoPrescritoSeg

    const last = {
      ejercicio: ej.nombre,
      numero: serie.numero,
      reps: serie.reps,
      pesoKg: serie.esPesoCorporal ? null : serie.pesoKg,
      esPesoCorporal: serie.esPesoCorporal,
    }

    let next = null
    const nextSerieSameEj = ej.series.find((s, i) => i > serieIdx && !s.completada)
    if (nextSerieSameEj) {
      next = {
        ejercicio: ej.nombre,
        numero: nextSerieSameEj.numero,
        reps: nextSerieSameEj.reps,
        pesoKg: nextSerieSameEj.esPesoCorporal ? null : nextSerieSameEj.pesoKg,
        esPesoCorporal: nextSerieSameEj.esPesoCorporal,
      }
    } else {
      for (let i = 0; i < ejercicios.length; i++) {
        if (i === ejIdx) continue
        const pending = ejercicios[i].series.find(s => !s.completada)
        if (pending) {
          next = {
            ejercicio: ejercicios[i].nombre,
            numero: pending.numero,
            reps: pending.reps,
            pesoKg: pending.esPesoCorporal ? null : pending.pesoKg,
            esPesoCorporal: pending.esPesoCorporal,
          }
          break
        }
      }
    }

    updateSerie(ejIdx, serieIdx, { completada: true, completadoEn: new Date().toISOString() })
    if (desc > 0) setRest({ secs: desc, key: `${ejIdx}-${serieIdx}`, last, next })
  }

  function finishEditing(serie) {
    const minimum = isSeason2027 ? 0 : 1
    if (!validIntensity(serie, isSeason2027)) {
      setSerieError(`Ingresa ${isSeason2027 ? 'RIR' : 'RPE'} real entre ${minimum} y 10.`)
      return
    }
    setSerieError(null)
    setEditKey(null)
  }

  function handleFinish() {
    for (let ejIdx = 0; ejIdx < ejercicios.length; ejIdx++) {
      const serieIdx = ejercicios[ejIdx].series.findIndex(s => !validIntensity(s, isSeason2027))
      if (serieIdx >= 0) {
        setSelectedEjIdx(ejIdx)
        setEditKey(`${ejIdx}-${serieIdx}`)
        setSerieError(`Registra el ${isSeason2027 ? 'RIR' : 'RPE'} real de esta serie antes de finalizar.`)
        return
      }
    }
    onDone(ejercicios.map(ej => ({
      orden: ej.orden,
      nombre: ej.nombre,
      series: ej.series.map(s => ({
        numero: s.numero,
        reps: s.reps,
        rpeProgramado: s.rpeProgramado,
        rirProgramado: s.rirProgramado,
        rpeReal: s.rpeReal,
        rirReal: s.rirReal,
        esDuracion: s.esDuracion,
        pesoKg: s.esPesoCorporal ? null : s.pesoKg,
        esPesoCorporal: s.esPesoCorporal,
        descansoPrescritoSeg: s.descansoPrescritoSeg,
        comentario: s.comentario || '',
        completadoEn: s.completadoEn || new Date().toISOString(),
      })),
    })))
  }

  return html`
    <div class="screen-workout">
      <header class="workout-header">
        <span class="workout-timer">${fmtHMS(elapsed)}</span>
        <span class="workout-header-day">Día ${workout.diaNumero} - ${workout.diaNombre}</span>
        <button class="btn-ghost small" onClick=${() => setShowExitConfirm(true)}>Salir</button>
      </header>

      <div class="workout-content">
        ${ejercicios.map((ej, ejIdx) => {
          const isSelected = ejIdx === selectedEjIdx
          const isDone = ej.series.every(s => s.completada)
          const isIncomplete = !isDone && !isSelected
          const activeSerieIdx = isSelected ? ej.series.findIndex(s => !s.completada) : -1

          return html`
            <div
              class="exercise-card ${isSelected ? 'active' : ''} ${isDone ? 'done' : ''}"
              style=${isIncomplete ? 'cursor:pointer' : ''}
              onClick=${isIncomplete ? () => setSelectedEjIdx(ejIdx) : undefined}
            >
              <div class="exercise-card-header">
                <span class="exercise-num">${ej.orden}.</span>
                <span class="exercise-name">${ej.nombre}</span>
                ${isDone
                  ? html`<span class="exercise-done-check">✓</span>`
                  : isIncomplete
                    ? html`<span class="exercise-jump-hint">Toca para ir aquí</span>`
                    : null
                }
              </div>

              ${(isSelected || isDone) && html`
                <div class="series-list">
                  ${ej.series.map((serie, serieIdx) => {
                    const isActiveSerie = isSelected && serieIdx === activeSerieIdx
                    const isEditing = serie.completada && !isActiveSerie && editKey === `${ejIdx}-${serieIdx}`
                    return html`
                      <div class="serie-row ${serie.completada ? 'done' : ''} ${isActiveSerie ? 'active' : ''}" ref=${isActiveSerie ? activeSerieRef : null}>
                        ${isActiveSerie ? html`
                          <div class="serie-active-block">
                            <div class="serie-active-header">
                              <span class="serie-active-title">Serie ${serie.numero}</span>
                              <span class="serie-active-total">de ${ej.series.length}</span>
                            </div>

                            <${SerieSteppers}
                              serie=${serie}
                              isSeason2027=${isSeason2027}
                              onReps=${reps => updateSerie(ejIdx, serieIdx, { reps })}
                              onPeso=${pesoKg => updateSerie(ejIdx, serieIdx, { pesoKg })}
                              onIntensity=${value => updateSerie(ejIdx, serieIdx, isSeason2027 ? { rirReal: value } : { rpeReal: value })}
                            />

                            <${DescansoField} serie=${serie}
                              onChange=${descansoPrescritoSeg => updateSerie(ejIdx, serieIdx, { descansoPrescritoSeg })} />

                            <textarea
                              class="input-field"
                              placeholder="Comentario de la serie (opcional)"
                              value=${serie.comentario}
                              onInput=${e => updateSerie(ejIdx, serieIdx, { comentario: e.target.value })}
                              rows="2"
                              style="resize:none"
                            />

                            ${serieError && html`<p class="msg-error" role="alert">${serieError}</p>`}

                            <button
                              type="button"
                              class="btn-primary"
                              style="margin-top:8px"
                              onClick=${() => handleSerieDone(ejIdx, serieIdx)}
                            >Serie completada</button>
                          </div>
                        ` : isEditing ? html`
                          <div class="serie-active-block">
                            <div class="serie-active-header">
                              <span class="serie-active-title">Serie ${serie.numero}</span>
                              <span class="serie-active-total">de ${ej.series.length}</span>
                            </div>

                            <${SerieSteppers}
                              serie=${serie}
                              isSeason2027=${isSeason2027}
                              onReps=${reps => updateSerie(ejIdx, serieIdx, { reps })}
                              onPeso=${pesoKg => updateSerie(ejIdx, serieIdx, { pesoKg })}
                              onIntensity=${value => updateSerie(ejIdx, serieIdx, isSeason2027 ? { rirReal: value } : { rpeReal: value })}
                            />

                            <${DescansoField} serie=${serie}
                              onChange=${descansoPrescritoSeg => updateSerie(ejIdx, serieIdx, { descansoPrescritoSeg })} />

                            <textarea
                              class="input-field"
                              placeholder="Comentario de la serie (opcional)"
                              value=${serie.comentario}
                              onInput=${e => updateSerie(ejIdx, serieIdx, { comentario: e.target.value })}
                              rows="2"
                              style="resize:none"
                            />

                            ${serieError && html`<p class="msg-error" role="alert">${serieError}</p>`}

                            <button
                              type="button"
                              class="btn-secondary"
                              style="margin-top:8px"
                              onClick=${() => finishEditing(serie)}
                            >Listo</button>
                          </div>
                        ` : html`
                          <span class="serie-label">Serie ${serie.numero}</span>
                          ${serie.completada ? html`
                            <span class="serie-done-data">
                              ${serie.reps} ${serie.esDuracion ? 'segundos' : 'repeticiones'}
                              ${serie.rpeReal != null ? html` <span class="rpe-badge">RPE ${String(serie.rpeReal).replace('.', ',')}</span>` : ''}
                              ${serie.rirReal != null ? html` <span class="rpe-badge">RIR ${String(serie.rirReal).replace('.', ',')}</span>` : ''}
                              ${!serie.esPesoCorporal && serie.pesoKg != null ? html` · ${serie.pesoKg} kg` : ''}
                              ${serie.esPesoCorporal ? html` · peso corporal` : ''}
                              · descanso ${serie.descansoPrescritoSeg == null ? 'sin registrar' : fmtMS(serie.descansoPrescritoSeg)}
                            </span>
                            <span class="serie-check">✓</span>
                            <button type="button" class="btn-ghost small serie-edit-btn"
                              onClick=${() => { setSerieError(null); setEditKey(`${ejIdx}-${serieIdx}`) }}>Editar</button>
                          ` : html`
                            <span class="serie-pending-data">
                              ${serie.reps} ${serie.esDuracion ? 'segundos' : 'repeticiones'}
                              ${serie.rpeProgramado != null ? ` RPE @${serie.rpeProgramado}` : ''}
                              ${serie.rirProgramado ? ` ${serie.rirProgramado}` : ''}
                              ${!serie.esPesoCorporal && serie.pesoKg != null ? ` · ${serie.pesoKg} kg` : ''}
                            </span>
                          `}
                          ${serie.comentario ? html`<span class="serie-comment">${serie.comentario}</span>` : ''}
                        `}
                      </div>
                    `
                  })}

                </div>
              `}
            </div>
          `
        })}

        ${allDone && html`
          <button class="btn-primary" style="margin-top:24px;flex-shrink:0" onClick=${handleFinish}>
            Finalizar sesión
          </button>
        `}

        <div style="height:32px"></div>
      </div>

      ${rest && html`
        <${RestOverlay}
          key=${rest.key}
          secs=${rest.secs}
          last=${rest.last}
          next=${rest.next}
          onClose=${() => { setRest(null); scrollActiveIntoView() }}
        />
      `}

      ${showExitConfirm && html`
        <${ExitConfirmation}
          onCancel=${closeExitConfirm}
          onConfirm=${onLogout}
        />
      `}
    </div>
  `
}

function ExitConfirmation({ onCancel, onConfirm }) {
  const continueButtonRef = useRef(null)

  useEffect(() => {
    continueButtonRef.current?.focus()

    const handleKeyDown = event => {
      if (event.key === 'Escape') onCancel()
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [onCancel])

  return html`
    <div class="confirm-overlay" role="presentation">
      <div
        class="confirm-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="exit-confirm-title"
        aria-describedby="exit-confirm-description"
      >
        <h2 id="exit-confirm-title">¿Salir del entrenamiento?</h2>
        <p id="exit-confirm-description">
          Si sales ahora, se perderá todo el progreso de esta sesión.
        </p>
        <div class="confirm-actions">
          <button ref=${continueButtonRef} class="btn-primary" onClick=${onCancel}>
            Continuar entrenando
          </button>
          <button class="btn-danger" onClick=${onConfirm}>
            Salir y perder progreso
          </button>
        </div>
      </div>
    </div>
  `
}

function RestOverlay({ secs, last, next, onClose }) {
  const cd = useCountdown(secs)
  const firedRef = useRef(false)

  // Pre-agenda el beep con Web Audio cada vez que cambia endAt (resume/+30s/skip).
  // En pausa (endAt = null) se cancela hasta que se reanude.
  useEffect(() => {
    if (cd.endAt == null) return
    const remaining = Math.max(0, (cd.endAt - Date.now()) / 1000)
    if (remaining <= 0) return
    const cancel = scheduleBeepIn(remaining)
    return cancel
  }, [cd.endAt])

  // Vibración (solo Android) y respaldo de beep cuando el timer llega a 0
  // mientras la app está visible. Se dispara una sola vez.
  useEffect(() => {
    if (cd.done && !firedRef.current) {
      firedRef.current = true
      vibrate()
      if (!document.hidden) beepNow()
    }
  }, [cd.done])

  const serieLine = (s) => {
    const peso = s.pesoKg != null ? `${s.pesoKg} kg` : s.esPesoCorporal ? 'peso corporal' : 'peso sin registrar'
    return `Serie ${s.numero}: ${s.reps} reps · ${peso}`
  }

  return html`
    <div class="rest-overlay">
      ${last ? html`
        <div class="rest-context rest-context-last">
          <p class="rest-context-label">Última serie</p>
          <p class="rest-context-ej">${last.ejercicio}</p>
          <p class="rest-context-detail">${serieLine(last)}</p>
        </div>
      ` : html`<div></div>`}

      <div class="rest-center">
        <p class="rest-title">Descanso</p>
        <div class="rest-timer ${cd.done ? 'blink' : ''}">${fmtMS(cd.secs)}</div>
        <div class="rest-actions">
          <button class="btn-secondary" onClick=${() => cd.add(30)}>+30s</button>
          <button class="btn-secondary" onClick=${cd.paused ? cd.resume : cd.pause}>
            ${cd.paused ? 'Reanudar' : 'Pausa'}
          </button>
          <button class="btn-secondary" onClick=${onClose}>Terminar</button>
        </div>
      </div>

      ${next ? html`
        <div class="rest-context rest-context-next">
          <p class="rest-context-label">Siguiente</p>
          <p class="rest-context-ej">${next.ejercicio}</p>
          <p class="rest-context-detail">${serieLine(next)}</p>
        </div>
      ` : html`
        <div class="rest-context rest-context-next">
          <p class="rest-context-label">Siguiente</p>
          <p class="rest-context-detail">Última serie del día</p>
        </div>
      `}
    </div>
  `
}
