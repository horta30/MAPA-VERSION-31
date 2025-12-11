// ============================================================================
// MAPA BOSQUE ABIERTO MTB V31 - APLICACIÓN PRINCIPAL
// ============================================================================
// Mejoras V31 - BUGS CRÍTICOS CORREGIDOS:
// 🐛 FIX: Ubicaciones únicas para cada ruta
// - Potrerito Molino Pichilo 2: ARAUCO → LOS CASTAÑOS
// - Los Alamos XC: ARAUCO → LOS ÁLAMOS
// - Pumones: CONSTITUCIÓN → PUMONES
// 🎯 RESULTADO: Cada ruta ahora tiene su ubicación única y KMZ correcto
//
// Mejoras V28 - UX MÓVIL OPTIMIZADA:
// 🎯 EXPERIENCIA MÓVIL RENOVADA:
// - Vista inicial: Zoom out mostrando TODAS las locaciones (puntos verdes)
// - Menú minimizado por defecto en móvil
// - Botón flotante superior atractivo con animación pulse
// - Overlay de bienvenida invitando a explorar
// - Click directo en puntos para ver ruta
// - Transición suave al abrir/cerrar menú
//
// Mejoras V27:
// - Brillo reducido íconos geometría
// - Diamantes negros con borde blanco
// - KMZ ultra brillantes en mapa
// ============================================================================

let map;
let trailsGeoJSON = null;
let selectedTrailId = null;
let showOnlySelected = false;
let allTrailFeatures = [];
let trailCache = new Map();
let isMobile = false;

const DIFFICULTY_LABELS = {
  'verde': 'FÁCIL',
  'azul': 'INTERMEDIO',
  'negro': 'DIFÍCIL'
};

// ============================================================================
// INICIALIZACIÓN
// ============================================================================

document.addEventListener('DOMContentLoaded', () => {
  detectMobile();
  initMap();
  setupEventListeners();
  setupMobileExperience();
});

function detectMobile() {
  isMobile = window.innerWidth <= 768;
  window.addEventListener('resize', () => {
    isMobile = window.innerWidth <= 768;
  });
}

function initMap() {
  // V31: Configuración inicial según dispositivo
  const initialZoom = isMobile ? 7.5 : 8;  // Más zoom out en móvil
  
  map = new maplibregl.Map({
    container: 'map',
    style: {
      version: 8,
      sources: {
        osm: {
          type: 'raster',
          tiles: [
            'https://a.tile.openstreetmap.org/{z}/{x}/{y}.png',
            'https://b.tile.openstreetmap.org/{z}/{x}/{y}.png',
            'https://c.tile.openstreetmap.org/{z}/{x}/{y}.png'
          ],
          tileSize: 256,
          attribution: '© OpenStreetMap contributors'
        }
      },
      layers: [
        {
          id: 'osm-base',
          type: 'raster',
          source: 'osm',
          minzoom: 0,
          maxzoom: 22
        }
      ]
    },
    center: [-73.3, -37.5],
    zoom: initialZoom,  // V31: Zoom inicial más amplio en móvil
    maxZoom: 18,
    minZoom: 5,
    attributionControl: true
  });

  map.addControl(
    new maplibregl.NavigationControl({
      showCompass: true,
      showZoom: true,
      visualizePitch: true
    }), 
    'top-right'
  );
  
  map.addControl(
    new maplibregl.ScaleControl({
      maxWidth: 100,
      unit: 'metric'
    }), 
    'bottom-right'
  );

  map.addControl(
    new maplibregl.GeolocateControl({
      positionOptions: {
        enableHighAccuracy: true
      },
      trackUserLocation: true,
      showUserHeading: true
    }),
    'top-right'
  );

  map.on('load', async () => {
    await loadKMZData();
    addTrailLayers();
    renderRutasList();
    updateHeaderStats();
    setupMapInteractions();
    
    // V28: Ajustar vista inicial en móvil para mostrar todas las locaciones
    if (isMobile) {
      setTimeout(() => {
        fitAllTrails();
      }, 500);
    }
  });
}

// V28: Función para ajustar vista a todas las rutas
function fitAllTrails() {
  if (!allTrailFeatures || allTrailFeatures.length === 0) return;

  const bounds = new maplibregl.LngLatBounds();

  allTrailFeatures.forEach(feature => {
    const geom = feature.geometry;
    if (geom.type === 'LineString') {
      geom.coordinates.forEach(coord => bounds.extend(coord));
    } else if (geom.type === 'MultiLineString') {
      geom.coordinates.forEach(segment => {
        segment.forEach(coord => bounds.extend(coord));
      });
    }
  });

  map.fitBounds(bounds, {
    padding: {
      top: 100,
      bottom: 100,
      left: 50,
      right: 50
    },
    duration: 1500,
    maxZoom: 10  // V28: Zoom out para ver todas las locaciones
  });
}

// ============================================================================
// V28 - EXPERIENCIA MÓVIL
// ============================================================================

function setupMobileExperience() {
  // Botón flotante para abrir menú
  const menuTrigger = document.getElementById('mobile-menu-trigger');
  if (menuTrigger) {
    menuTrigger.addEventListener('click', toggleMobileMenu);
  }

  // Overlay de bienvenida
  const welcomeClose = document.getElementById('welcome-close');
  const welcomeOverlay = document.getElementById('welcome-overlay');
  
  if (welcomeClose && welcomeOverlay) {
    welcomeClose.addEventListener('click', () => {
      welcomeOverlay.classList.add('hidden');
      // Opcional: guardar en localStorage para no mostrar de nuevo
      localStorage.setItem('welcomeShown', 'true');
    });

    // Ocultar si ya se mostró antes
    if (localStorage.getItem('welcomeShown') === 'true') {
      welcomeOverlay.classList.add('hidden');
    }

    // Auto-ocultar después de 5 segundos
    setTimeout(() => {
      if (!welcomeOverlay.classList.contains('hidden')) {
        welcomeOverlay.classList.add('hidden');
      }
    }, 5000);
  }
}

function toggleMobileMenu() {
  const panel = document.getElementById('panel');
  if (!panel) return;

  const isMinimized = panel.classList.contains('minimized') || 
                      panel.classList.contains('minimized-mobile');

  if (isMinimized) {
    panel.classList.remove('minimized');
    panel.classList.remove('minimized-mobile');
  } else {
    panel.classList.add('minimized');
  }

  const panelToggle = document.getElementById('panel-toggle');
  if (panelToggle) {
    panelToggle.setAttribute('aria-expanded', !isMinimized);
  }
}

// ============================================================================
// CARGA Y PROCESAMIENTO DE DATOS
// ============================================================================

async function loadKMZData() {
  try {
    console.log('🚀 Iniciando carga de rutas V31 - Bosque Abierto MTB...');
    
    const loadPromises = TRAILS.map(async (trail) => {
      if (trailCache.has(trail.id)) {
        console.log(`✅ Ruta ${trail.id} ya en caché`);
        return trailCache.get(trail.id);
      }

      try {
        console.log(`📍 Cargando ${trail.name} (${trail.id})`);
        
        const response = await fetch(trail.kmz);
        if (!response.ok) {
          console.warn(`⚠️ No se pudo cargar KMZ para ${trail.name}`);
          return null;
        }

        const blob = await response.blob();
        const zip = await JSZip.loadAsync(blob);
        
        const kmlFile = Object.keys(zip.files).find(name => 
          name.toLowerCase().endsWith('.kml')
        );
        
        if (!kmlFile) {
          console.warn(`⚠️ No se encontró KML en ${trail.kmz}`);
          return null;
        }

        const kmlText = await zip.files[kmlFile].async('string');
        const parser = new DOMParser();
        const kmlDoc = parser.parseFromString(kmlText, 'text/xml');
        
        const features = extractAllGeometries(kmlDoc, trail);
        
        trailCache.set(trail.id, features);
        
        console.log(`✅ ${trail.name}: ${features.length} features`);
        return features;
      } catch (error) {
        console.error(`❌ Error procesando ${trail.name}:`, error);
        return null;
      }
    });

    const results = await Promise.all(loadPromises);
    allTrailFeatures = results.flat().filter(f => f !== null);

    trailsGeoJSON = {
      type: 'FeatureCollection',
      features: allTrailFeatures
    };

    map.addSource('trails', {
      type: 'geojson',
      data: trailsGeoJSON
    });

    console.log(`✅ V28: Cargadas ${allTrailFeatures.length} features de ${TRAILS.length} rutas`);
  } catch (error) {
    console.error('❌ Error fatal cargando rutas:', error);
  }
}

function extractAllGeometries(kmlDoc, trail) {
  const features = [];
  const placemarks = kmlDoc.getElementsByTagName('Placemark');
  
  for (let i = 0; i < placemarks.length; i++) {
    const placemark = placemarks[i];
    
    const lineStrings = placemark.getElementsByTagName('LineString');
    for (let j = 0; j < lineStrings.length; j++) {
      const coordinates = extractCoordinates(lineStrings[j]);
      if (coordinates.length > 0) {
        features.push(createFeature(trail, coordinates, 'LineString'));
      }
    }
    
    const multiGeometries = placemark.getElementsByTagName('MultiGeometry');
    for (let j = 0; j < multiGeometries.length; j++) {
      const subLineStrings = multiGeometries[j].getElementsByTagName('LineString');
      const allCoords = [];
      for (let k = 0; k < subLineStrings.length; k++) {
        const coords = extractCoordinates(subLineStrings[k]);
        if (coords.length > 0) {
          allCoords.push(coords);
        }
      }
      if (allCoords.length > 0) {
        features.push(createFeature(trail, allCoords, 'MultiLineString'));
      }
    }
  }
  
  return features;
}

function extractCoordinates(lineString) {
  const coordsElement = lineString.getElementsByTagName('coordinates')[0];
  if (!coordsElement) return [];
  return parseCoordinatesText(coordsElement.textContent);
}

function parseCoordinatesText(text) {
  return text.trim()
    .split(/\s+/)
    .map(coord => {
      const parts = coord.split(',').map(Number);
      if (parts.length >= 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
        return parts.length === 3 ? parts : [parts[0], parts[1], 0];
      }
      return null;
    })
    .filter(coord => coord !== null);
}

function createFeature(trail, coordinates, geometryType) {
  return {
    type: 'Feature',
    geometry: {
      type: geometryType,
      coordinates: coordinates
    },
    properties: {
      id: trail.id,
      nombre: trail.name,
      type: trail.type,
      disciplina: trail.type,
      club: trail.club,
      dificultad: trail.difficulty,
      distancia_km: trail.distanceKm,
      desnivel_positivo: trail.ascent,
      desnivel_negativo: trail.descent,
      ubicacion: trail.location,
      region: trail.region || '',
      gpx: trail.gpx
    }
  };
}

// ============================================================================
// CAPAS DEL MAPA - V27 (sin cambios)
// ============================================================================

function addTrailLayers() {
  if (!trailsGeoJSON || !map.getSource('trails')) return;

  // Shadow
  if (!map.getLayer('trails-shadow')) {
    map.addLayer({
      id: 'trails-shadow',
      type: 'line',
      source: 'trails',
      paint: {
        'line-width': ['interpolate', ['linear'], ['zoom'], 8, 6, 12, 8, 16, 10],
        'line-color': '#000000',
        'line-opacity': 0.5,
        'line-blur': 3
      },
      layout: { 'line-cap': 'round', 'line-join': 'round' }
    });
  }

  // Line
  if (!map.getLayer('trails-line')) {
    map.addLayer({
      id: 'trails-line',
      type: 'line',
      source: 'trails',
      paint: {
        'line-width': ['interpolate', ['linear'], ['zoom'], 8, 4, 12, 5, 16, 6],
        'line-color': [
          'case',
          ['==', ['get', 'dificultad'], 'negro'], '#18181b',
          ['==', ['get', 'dificultad'], 'azul'], '#3b82f6',
          '#22c55e'
        ],
        'line-opacity': 1
      },
      layout: { 'line-cap': 'round', 'line-join': 'round' }
    });
  }

  // Glow
  if (!map.getLayer('trails-glow')) {
    map.addLayer({
      id: 'trails-glow',
      type: 'line',
      source: 'trails',
      paint: {
        'line-width': ['interpolate', ['linear'], ['zoom'], 8, 10, 12, 14, 16, 18],
        'line-color': [
          'case',
          ['==', ['get', 'dificultad'], 'negro'], '#ffffff',
          ['==', ['get', 'dificultad'], 'azul'], '#60a5fa',
          '#4ade80'
        ],
        'line-opacity': 0.3,
        'line-blur': 4
      },
      layout: { 'line-cap': 'round', 'line-join': 'round' }
    });
  }

  // Selected
  if (!map.getLayer('trails-selected')) {
    map.addLayer({
      id: 'trails-selected',
      type: 'line',
      source: 'trails',
      paint: {
        'line-width': ['interpolate', ['linear'], ['zoom'], 8, 5, 12, 6, 16, 7],
        'line-color': '#00e5a0',
        'line-opacity': 0
      },
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      filter: ['==', ['get', 'id'], '']
    });
  }

  // Pins
  if (!map.getLayer('trails-pins-halo')) {
    const pinData = createPinPoints(TRAILS);
    
    map.addSource('trail-pins', { type: 'geojson', data: pinData });

    map.addLayer({
      id: 'trails-pins-halo',
      type: 'circle',
      source: 'trail-pins',
      paint: {
        'circle-radius': ['interpolate', ['linear'], ['zoom'], 8, 7.2, 12, 9.6, 16, 12],
        'circle-color': '#00e5a0',
        'circle-opacity': 0.3,
        'circle-blur': 0.5
      }
    });

    map.addLayer({
      id: 'trails-pins',
      type: 'circle',
      source: 'trail-pins',
      paint: {
        'circle-radius': ['interpolate', ['linear'], ['zoom'], 8, 4.8, 12, 6, 16, 7.2],
        'circle-color': '#00e5a0',
        'circle-stroke-width': 2,
        'circle-stroke-color': '#ffffff'
      }
    });
  }
}

function createPinPoints(trails) {
  const features = trails.map(trail => {
    const trailFeatures = allTrailFeatures.filter(f => f.properties.id === trail.id);
    if (trailFeatures.length === 0) return null;

    const firstFeature = trailFeatures[0];
    let coord;
    const geom = firstFeature.geometry;
    
    if (geom.type === 'LineString') {
      coord = geom.coordinates[0];
    } else if (geom.type === 'MultiLineString') {
      coord = geom.coordinates[0][0];
    } else {
      return null;
    }

    return {
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [coord[0], coord[1]] },
      properties: {
        id: trail.id,
        nombre: trail.name,
        type: trail.type,
        disciplina: trail.type,
        club: trail.club,
        dificultad: trail.difficulty,
        distancia_km: trail.distanceKm,
        desnivel_positivo: trail.ascent,
        desnivel_negativo: trail.descent,
        ubicacion: trail.location,
        gpx: trail.gpx
      }
    };
  }).filter(f => f !== null);

  return { type: 'FeatureCollection', features: features };
}

// ============================================================================
// RENDERIZADO Y UI (resto del código igual que V27)
// ============================================================================

function renderRutasList() {
  const list = document.getElementById('rutas-list');
  if (!list) return;

  list.innerHTML = '';

  TRAILS.forEach(trail => {
    const card = createRutaCard(trail);
    list.appendChild(card);
  });
}

function minimizePanelOnMobile() {
  if (isMobile) {
    const panel = document.getElementById('panel');
    if (panel && !panel.classList.contains('minimized')) {
      panel.classList.add('minimized');
    }
  }
}

function createRutaCard(trail) {
  const card = document.createElement('div');
  card.className = 'ruta-card';
  card.dataset.id = trail.id;

  const desnivelText = formatDesnivelMejorado(trail.ascent, trail.descent);
  
  let difficultyIcon = '';
  let difficultyText = '';
  let geometryIcon = '';
  
  if (trail.type === 'XC') {
    difficultyIcon = '<span class="difficulty-icon xc-icon">■</span>';
    difficultyText = 'INTERMEDIO';
    geometryIcon = '<span class="geometry-icon xc-geometry">■</span>';
  } else if (trail.type === 'DH') {
    difficultyIcon = '<span class="difficulty-icon dh-icon">◆◆</span>';
    difficultyText = trail.difficulty === 'negro' ? 'MUY EXIGENTE' : 'EXIGENTE';
    geometryIcon = '<span class="geometry-icon dh-geometry">◆◆</span>';
  }

  card.innerHTML = `
    <div class="ruta-card-header">
      <h3 class="ruta-title">${escapeHtml(trail.name)}</h3>
    </div>
    
    <div class="ruta-card-body">
      <div class="ruta-detail-row">
        <span class="detail-label">Club / Comuna</span>
        <span class="detail-value">${escapeHtml(trail.club)} · ${escapeHtml(trail.location)}</span>
      </div>
      
      <div class="ruta-detail-row">
        <span class="detail-label">Especialidad</span>
        <div class="specialty-container">
          ${geometryIcon}
          <span class="detail-value specialty-badge specialty-${trail.type.toLowerCase()}">${trail.type}</span>
        </div>
      </div>
      
      <div class="ruta-detail-row">
        <span class="detail-label">Dificultad</span>
        <div class="detail-value difficulty-badge">
          ${difficultyIcon}
          <span class="difficulty-text">${difficultyText}</span>
        </div>
      </div>
      
      <div class="ruta-stats-grid">
        <div class="stat-box">
          <span class="stat-label">DISTANCIA</span>
          <span class="stat-value">${trail.distanceKm.toFixed(2)} km</span>
        </div>
        <div class="stat-box">
          <span class="stat-label">DESNIVEL</span>
          <span class="stat-value">${desnivelText}</span>
        </div>
      </div>
    </div>
  `;

  card.addEventListener('click', () => {
    selectTrail(trail.id);
    centerOnTrail(trail.id);
    minimizePanelOnMobile();
  });

  return card;
}

function selectTrail(trailId) {
  selectedTrailId = trailId;

  document.querySelectorAll('.ruta-card').forEach(card => {
    card.classList.toggle('active', card.dataset.id === trailId);
  });

  if (map && map.getLayer('trails-selected')) {
    map.setFilter('trails-selected', ['==', ['get', 'id'], trailId]);
    map.setPaintProperty('trails-selected', 'line-opacity', 1);
  }

  const card = document.querySelector(`.ruta-card[data-id="${trailId}"]`);
  if (card) {
    card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  updateFocusToggle();
}

function centerOnTrail(trailId) {
  if (!trailsGeoJSON || !map) return;

  const features = allTrailFeatures.filter(f => f.properties.id === trailId);
  if (features.length === 0) return;

  const bounds = new maplibregl.LngLatBounds();

  features.forEach(feature => {
    const geom = feature.geometry;
    if (geom.type === 'LineString') {
      geom.coordinates.forEach(coord => bounds.extend(coord));
    } else if (geom.type === 'MultiLineString') {
      geom.coordinates.forEach(segment => {
        segment.forEach(coord => bounds.extend(coord));
      });
    }
  });

  map.fitBounds(bounds, {
    padding: { top: 120, bottom: 120, left: 120, right: 120 },
    duration: 2000,
    maxZoom: 13.5,
    easing: (t) => t * (2 - t)
  });
}

function updateFocusToggle() {
  const btn = document.getElementById('focus-toggle');
  if (!btn) return;

  if (!selectedTrailId) {
    btn.classList.add('hidden');
    return;
  }

  btn.classList.remove('hidden');
  btn.innerHTML = showOnlySelected 
    ? '<span>←</span> Volver al mapa completo'
    : '<span>🔍</span> Ver solo esta ruta';
}

function toggleFocusMode() {
  if (!map || !selectedTrailId) return;

  if (showOnlySelected) {
    ['trails-line', 'trails-shadow', 'trails-glow', 'trails-pins', 'trails-pins-halo'].forEach(layer => {
      if (map.getLayer(layer)) map.setFilter(layer, ['all']);
    });
    showOnlySelected = false;
  } else {
    ['trails-line', 'trails-shadow', 'trails-glow', 'trails-pins', 'trails-pins-halo'].forEach(layer => {
      if (map.getLayer(layer)) map.setFilter(layer, ['==', ['get', 'id'], selectedTrailId]);
    });
    showOnlySelected = true;
  }

  updateFocusToggle();
}

function setupMapInteractions() {
  map.on('click', 'trails-line', (e) => {
    if (e.features.length > 0) {
      const feature = e.features[0];
      selectTrail(feature.properties.id);
      showPopup(e, feature);
    }
  });

  map.on('mouseenter', 'trails-line', () => {
    map.getCanvas().style.cursor = 'pointer';
  });

  map.on('mouseleave', 'trails-line', () => {
    map.getCanvas().style.cursor = '';
  });

  map.on('click', 'trails-pins', (e) => {
    if (e.features.length > 0) {
      const feature = e.features[0];
      selectTrail(feature.properties.id);
      centerOnTrail(feature.properties.id);
    }
  });
}

function showPopup(e, feature) {
  const props = feature.properties;
  const desnivelText = formatDesnivelMejorado(props.desnivel_positivo, props.desnivel_negativo);
  
  const popupHTML = `
    <div class="popup-content">
      <h3>${escapeHtml(props.nombre)}</h3>
      <div class="popup-info">
        <strong>${props.club}</strong> · ${props.ubicacion}
      </div>
      <div class="popup-stats">
        <span>${props.distancia_km} km</span>
        <span>${props.type}</span>
      </div>
      ${props.gpx ? `
        <button class="btn-download-gpx" onclick="downloadGPX('${props.gpx}', '${escapeHtml(props.nombre)}')">
          📥 Descargar GPX
        </button>
      ` : ''}
    </div>
  `;

  new maplibregl.Popup()
    .setLngLat(e.lngLat)
    .setHTML(popupHTML)
    .addTo(map);
}

function setupEventListeners() {
  const panelToggle = document.getElementById('panel-toggle');
  if (panelToggle) {
    panelToggle.addEventListener('click', () => {
      const panel = document.getElementById('panel');
      if (panel) {
        panel.classList.toggle('minimized');
        const isMinimized = panel.classList.contains('minimized');
        panelToggle.setAttribute('aria-expanded', !isMinimized);
      }
    });
  }

  const focusToggle = document.getElementById('focus-toggle');
  if (focusToggle) {
    focusToggle.addEventListener('click', toggleFocusMode);
  }
}

function downloadGPX(gpxPath, trailName) {
  fetch(gpxPath)
    .then(response => response.blob())
    .then(blob => {
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${trailName.replace(/[^a-z0-9]/gi, '_').toLowerCase()}.gpx`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    })
    .catch(error => {
      console.error('Error descargando GPX:', error);
      alert('Error al descargar el archivo GPX');
    });
}

function updateHeaderStats() {
  const count = document.getElementById('ruta-count');
  if (count) {
    const stats = getTotalStats();
    count.textContent = `${stats.trails} rutas · ${stats.kilometers} km`;
  }
}

function formatDesnivelMejorado(ascent, descent) {
  if (!ascent && !descent) return 'N/A';
  if (ascent && descent) return `+${ascent}m/-${descent}m`;
  if (ascent) return `+${ascent}m`;
  if (descent) return `-${descent}m`;
  return 'N/A';
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}
