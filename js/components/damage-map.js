// ============================================================================
// Interactive & Printable 5-View Vehicle Damage Map SVG
// ============================================================================
import { escapeHtml } from '../utils.js';

export function detectViewFromCoords(x, y) {
  if (y < 145) {
    return x < 310 ? 'Lateral esquerda (motorista)' : 'Lateral direita (passageiro)';
  }
  if (y < 290) {
    return 'Vista superior';
  }
  return x < 310 ? 'Dianteira' : 'Traseira';
}

export function renderDamageMapSVG(markers = [], { interactive = false, svgId = 'damage-map-svg' } = {}) {
  const markersMarkup = (markers || [])
    .map((m, idx) => {
      const num = idx + 1;
      const x = Number(m.x) || 50;
      const y = Number(m.y) || 50;
      return `
        <g class="${interactive ? 'damage-marker' : ''}" data-marker-idx="${idx}" transform="translate(${x}, ${y})">
          <circle r="11" fill="#DC2626" stroke="#FFFFFF" stroke-width="2"></circle>
          <text text-anchor="middle" dy="4" fill="#FFFFFF" font-size="11" font-weight="700" font-family="sans-serif">${num}</text>
        </g>
      `;
    })
    .join('');

  return `
    <svg id="${escapeHtml(svgId)}" viewBox="0 0 620 415" xmlns="http://www.w3.org/2000/svg" style="max-width:100%;height:auto;background:#FFFFFF;">
      <!-- 1. Lateral esquerda (motorista) -->
      <g transform="translate(20, 12)" stroke="#111827" stroke-width="1.8" fill="none" stroke-linejoin="round">
        <path d="M18 76 L26 48 L72 44 L106 18 L184 18 L224 44 L264 50 L268 76 L252 76 A20 20 0 0 0 212 76 L92 76 A20 20 0 0 0 52 76 Z" fill="#F8FAFC"/>
        <path d="M84 44 L110 24 L145 24 L145 44 Z" fill="#FFFFFF"/>
        <path d="M151 24 L182 24 L212 44 L151 44 Z" fill="#FFFFFF"/>
        <line x1="148" y1="44" x2="148" y2="75" stroke-width="1.2"/>
        <circle cx="72" cy="76" r="17" fill="#FFFFFF"/>
        <circle cx="72" cy="76" r="9"/>
        <circle cx="232" cy="76" r="17" fill="#FFFFFF"/>
        <circle cx="232" cy="76" r="9"/>
        <text x="142" y="114" text-anchor="middle" stroke="none" fill="#111827" font-size="11.5" font-family="sans-serif">Lateral esquerda (motorista)</text>
      </g>

      <!-- 2. Lateral direita (passageiro) -->
      <g transform="translate(325, 12)" stroke="#111827" stroke-width="1.8" fill="none" stroke-linejoin="round">
        <path d="M258 76 L250 48 L204 44 L170 18 L92 18 L52 44 L12 50 L8 76 L24 76 A20 20 0 0 1 64 76 L184 76 A20 20 0 0 1 224 76 Z" fill="#F8FAFC"/>
        <path d="M192 44 L166 24 L131 24 L131 44 Z" fill="#FFFFFF"/>
        <path d="M125 24 L94 24 L64 44 L125 44 Z" fill="#FFFFFF"/>
        <line x1="128" y1="44" x2="128" y2="75" stroke-width="1.2"/>
        <circle cx="44" cy="76" r="17" fill="#FFFFFF"/>
        <circle cx="44" cy="76" r="9"/>
        <circle cx="204" cy="76" r="17" fill="#FFFFFF"/>
        <circle cx="204" cy="76" r="9"/>
        <text x="135" y="114" text-anchor="middle" stroke="none" fill="#111827" font-size="11.5" font-family="sans-serif">Lateral direita (passageiro)</text>
      </g>

      <!-- 3. Vista superior (frente à esquerda) -->
      <g transform="translate(185, 152)" stroke="#111827" stroke-width="1.8" fill="none" stroke-linejoin="round">
        <rect x="8" y="12" width="234" height="94" rx="26" fill="#F8FAFC"/>
        <!-- Espelhos -->
        <rect x="78" y="4" width="14" height="8" rx="2" fill="#FFFFFF"/>
        <rect x="78" y="106" width="14" height="8" rx="2" fill="#FFFFFF"/>
        <!-- Para-brisa e vidro traseiro -->
        <path d="M74 22 L100 28 L100 90 L74 96 Z" fill="#FFFFFF"/>
        <path d="M174 28 L196 22 L196 96 L174 90 Z" fill="#FFFFFF"/>
        <rect x="100" y="28" width="74" height="62" fill="#FFFFFF"/>
        <text x="42" y="63" text-anchor="middle" stroke="none" fill="#111827" font-size="11" font-family="sans-serif">capô</text>
        <text x="137" y="63" text-anchor="middle" stroke="none" fill="#111827" font-size="11" font-family="sans-serif">teto</text>
        <text x="218" y="63" text-anchor="middle" stroke="none" fill="#111827" font-size="11" font-family="sans-serif">tampa</text>
        <text x="125" y="128" text-anchor="middle" stroke="none" fill="#111827" font-size="11.5" font-family="sans-serif">Vista superior (frente à esquerda)</text>
      </g>

      <!-- 4. Dianteira -->
      <g transform="translate(100, 298)" stroke="#111827" stroke-width="1.8" fill="none" stroke-linejoin="round">
        <path d="M26 42 L44 10 L116 10 L134 42 Z" fill="#FFFFFF"/>
        <rect x="12" y="40" width="136" height="44" rx="10" fill="#F8FAFC"/>
        <rect x="20" y="48" width="26" height="12" rx="3" fill="#FFFFFF"/>
        <rect x="114" y="48" width="26" height="12" rx="3" fill="#FFFFFF"/>
        <rect x="56" y="54" width="48" height="14" rx="2" fill="#FFFFFF"/>
        <rect x="22" y="84" width="22" height="10" rx="2" fill="#FFFFFF"/>
        <rect x="116" y="84" width="22" height="10" rx="2" fill="#FFFFFF"/>
        <text x="80" y="110" text-anchor="middle" stroke="none" fill="#111827" font-size="11.5" font-family="sans-serif">Dianteira</text>
      </g>

      <!-- 5. Traseira -->
      <g transform="translate(360, 298)" stroke="#111827" stroke-width="1.8" fill="none" stroke-linejoin="round">
        <path d="M26 42 L44 10 L116 10 L134 42 Z" fill="#FFFFFF"/>
        <rect x="12" y="40" width="136" height="44" rx="10" fill="#F8FAFC"/>
        <rect x="20" y="48" width="26" height="12" rx="3" fill="#FFFFFF"/>
        <rect x="114" y="48" width="26" height="12" rx="3" fill="#FFFFFF"/>
        <rect x="56" y="54" width="48" height="14" rx="2" fill="#FFFFFF"/>
        <rect x="22" y="84" width="22" height="10" rx="2" fill="#FFFFFF"/>
        <rect x="116" y="84" width="22" height="10" rx="2" fill="#FFFFFF"/>
        <text x="80" y="110" text-anchor="middle" stroke="none" fill="#111827" font-size="11.5" font-family="sans-serif">Traseira</text>
      </g>

      <!-- Numbered Damage Markers -->
      <g id="${escapeHtml(svgId)}-markers">
        ${markersMarkup}
      </g>
    </svg>
  `;
}

export function bindDamageMapEvents(svgEl, markers, { onAdd, onMove }) {
  if (!svgEl) return;

  let draggingIdx = null;
  let moved = false;

  const getSvgCoords = (evt) => {
    const rect = svgEl.getBoundingClientRect();
    const clientX = evt.touches ? evt.touches[0].clientX : evt.clientX;
    const clientY = evt.touches ? evt.touches[0].clientY : evt.clientY;
    const x = Math.round(((clientX - rect.left) / rect.width) * 620);
    const y = Math.round(((clientY - rect.top) / rect.height) * 415);
    return {
      x: Math.max(12, Math.min(608, x)),
      y: Math.max(12, Math.min(403, y))
    };
  };

  svgEl.addEventListener('pointerdown', (e) => {
    const markerGroup = e.target.closest('[data-marker-idx]');
    if (markerGroup) {
      draggingIdx = parseInt(markerGroup.dataset.markerIdx, 10);
      moved = false;
      svgEl.setPointerCapture(e.pointerId);
      e.preventDefault();
    }
  });

  svgEl.addEventListener('pointermove', (e) => {
    if (draggingIdx === null) return;
    moved = true;
    const { x, y } = getSvgCoords(e);
    const markerGroup = svgEl.querySelector(`[data-marker-idx="${draggingIdx}"]`);
    if (markerGroup) {
      markerGroup.setAttribute('transform', `translate(${x}, ${y})`);
    }
    if (markers[draggingIdx]) {
      markers[draggingIdx].x = x;
      markers[draggingIdx].y = y;
    }
  });

  svgEl.addEventListener('pointerup', (e) => {
    if (draggingIdx !== null) {
      const idx = draggingIdx;
      draggingIdx = null;
      if (moved && typeof onMove === 'function') {
        onMove(idx, markers[idx]);
      }
      return;
    }
    const { x, y } = getSvgCoords(e);
    if (typeof onAdd === 'function') {
      onAdd({
        x,
        y,
        local: detectViewFromCoords(x, y),
        codigo: 'R',
        descricao: '',
        foto: ''
      });
    }
  });
}
