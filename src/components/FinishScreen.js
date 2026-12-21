import { html } from 'htm/preact'
import { useState } from 'preact/hooks'
import { calculateIntensityAverages } from '../../functions/lib/intensity.js'

function formatDuration(secs) {
  const h = Math.floor(secs / 3600), m = Math.floor((secs % 3600) / 60), s = secs % 60
  return h > 0 ? `${h}h ${m}m ${s}s` : `${m}m ${s}s`
}

export default function FinishScreen({ sesionData, onSubmit, loading, error }) {
  const [comentario, setComentario] = useState('')
  const intensidades = calculateIntensityAverages(sesionData.ejerciciosEjecutados)

  return html`
    <div class="screen-padded">
      <header class="screen-header">
        <h2 class="screen-header-title">Finalizar sesión</h2>
      </header>

      <div class="finish-section">
        <p class="finish-label">Duración registrada</p>
        <p class="finish-duration">${formatDuration(sesionData.duracionTotalSeg)}</p>
      </div>

      <div class="finish-section">
        ${intensidades.length ? intensidades.map(item => html`
          <div class="intensity-average-row">
            <span class="finish-label">${item.tipo} real promedio</span>
            <span class="intensity-average-value">${String(item.valor).replace('.', ',')}</span>
          </div>
          <p class="msg-secondary">Calculado con ${item.cantidadSeries} ${item.cantidadSeries === 1 ? 'serie' : 'series'}.</p>
        `) : html`<p class="finish-label">Sin intensidad real para promediar.</p>`}
      </div>

      <div class="finish-section">
        <p class="finish-label">Comentario general del día</p>
        <textarea
          class="input-field"
          placeholder="Opcional"
          value=${comentario}
          onInput=${e => setComentario(e.target.value)}
          rows="3"
          style="margin-top:8px;resize:none"
        />
      </div>

      <div class="finish-section">
        <p class="finish-label">Resumen de ejercicios</p>
        <div style="margin-top:8px">
          ${sesionData.ejerciciosEjecutados.map(ej => html`
            <div class="summary-exercise-line">
              <strong>${ej.orden}. ${ej.nombre}</strong>
              ${ej.series.map(s => html`
                <p class="msg-secondary" style="margin:6px 0 0">
                  Serie ${s.numero}: ${s.reps} ${s.esDuracion ? 'seg' : 'reps'}
                  ${s.pesoKg != null ? ` · ${s.pesoKg} kg` : s.esPesoCorporal ? ' · peso corporal' : ''}
                  · ${s.rirReal != null ? `RIR ${String(s.rirReal).replace('.', ',')}` : s.rpeReal != null ? `RPE ${String(s.rpeReal).replace('.', ',')}` : 'intensidad sin registrar'}
                  · descanso ${s.descansoPrescritoSeg == null ? 'sin registrar' : formatDuration(s.descansoPrescritoSeg)}
                </p>
              `)}
            </div>
          `)}
        </div>
      </div>

      ${error && html`<p class="msg-error" style="margin-bottom:12px">${error}</p>`}

      <div class="screen-bottom">
        <button
          class="btn-primary"
          onClick=${() => onSubmit(comentario)}
          disabled=${loading}
        >${loading ? 'Enviando…' : 'Finalizar entrenamiento y enviar'}</button>
      </div>
    </div>
  `
}
