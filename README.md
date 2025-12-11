# 🚵 Mapa Bosque Abierto MTB - Versión 31

## 🐛 Correcciones Críticas V31

### Bugs Corregidos:
1. **Ubicaciones duplicadas corregidas:**
   - `Potrerito Molino Pichilo 2`: ARAUCO → **LOS CASTAÑOS**
   - `Los Alamos XC`: ARAUCO → **LOS ÁLAMOS** 
   - `PUMONES`: CONSTITUCIÓN → **PUMONES**

2. **Problema resuelto:** 
   - Antes: Múltiples rutas en la misma ubicación causaban que al hacer click se cargara el KMZ incorrecto
   - Ahora: Cada ruta tiene su ubicación única y carga el KMZ correcto

### Rutas Verificadas:
✅ Todas las rutas ahora tienen:
- Ubicación única
- KMZ correcto asignado
- GPX correcto asignado
- Visualización independiente en el mapa

## 📋 Historial de Versiones

### V31 (Diciembre 2025)
- 🐛 **FIX CRÍTICO**: Ubicaciones únicas para todas las rutas
- ✅ Verificación completa de KMZ y GPX para cada ruta
- 🎯 Resolución de conflictos en Constitución y Arauco

### V29
- Corrección: "XCM PUTU PEDALES" → "XCM PUTÚ PEDALEA"
- Fix: Verificación de ubicaciones únicas para rutas en Constitución

### V28
- 📱 UX móvil optimizada
- 🗺️ Vista inicial zoom out mostrando todas las locaciones
- 🎨 Menú minimizado por defecto en móvil
- ✨ Botón flotante atractivo con animación pulse
- 🎯 Click directo en puntos para ver ruta
- 🌊 Transición suave al abrir/cerrar menú

### V27
- 🎨 Brillo reducido íconos geometría
- 💎 Diamantes negros con borde blanco
- ✨ KMZ ultra brillantes en mapa

## 🚀 Características Principales

### Rutas Incluidas (15 Totales)
- **XC (Cross Country)**: 7 rutas
- **DH (Downhill)**: 8 rutas

### Regiones Cubiertas
- Biobío
- Maule  
- La Araucanía
- Los Ríos
- Ñuble

## 🛠️ Tecnologías

- **MapLibre GL JS**: Visualización de mapas interactivos
- **JSZip**: Procesamiento de archivos KMZ
- **OpenStreetMap**: Capa base del mapa
- **Vanilla JavaScript**: Sin frameworks pesados

## 📦 Estructura del Proyecto

```
MAPA_VERSION_31/
├── index.html          # Página principal
├── css/
│   └── styles.css      # Estilos del mapa y UI
├── js/
│   └── app.js          # Lógica de la aplicación
├── data/
│   └── trails.js       # Base de datos de rutas (ACTUALIZADA V31)
├── kmz/                # Archivos KMZ de las rutas
├── gpx/                # Archivos GPX de las rutas
└── README.md           # Este archivo
```

## 🚀 Instalación

1. **Clonar o descargar** el repositorio
2. **Servir** los archivos con un servidor web local:
   ```bash
   # Opción 1: Python
   python -m http.server 8000
   
   # Opción 2: Node.js
   npx http-server
   
   # Opción 3: VS Code
   # Usar extensión "Live Server"
   ```
3. **Abrir** en navegador: `http://localhost:8000`

## 📱 Uso

### Desktop
- **Click** en tarjetas de rutas para ver detalles
- **Hover** sobre líneas del mapa para información rápida
- **Click** en líneas del mapa para seleccionar ruta
- **Botón "Ver solo esta ruta"** para modo enfoque

### Móvil
- **Vista inicial** muestra todos los puntos de ubicación
- **Menú minimizado** por defecto para mejor experiencia
- **Botón flotante** para abrir/cerrar panel de rutas
- **Click directo** en pins verdes para ver rutas

## 🎨 Niveles de Dificultad

- 🟢 **VERDE**: Fácil (principiantes)
- 🔵 **AZUL**: Intermedio (XC)
- ⚫ **NEGRO**: Difícil/Muy Exigente (DH)

## 📊 Estadísticas

- **15 rutas** mapeadas
- **~450 km** de senderos totales
- **5 regiones** de Chile cubiertas
- **13 clubs** representados

## 🤝 Contribuir

Para agregar nuevas rutas o reportar bugs:
1. Verificar que la **ubicación sea única**
2. Incluir archivos **KMZ y GPX**
3. Agregar entrada en `data/trails.js`
4. Probar que el KMZ se cargue correctamente

## 📧 Contacto

**Proyecto Bosque Abierto MTB**
- Desarrollado para la comunidad de mountain bike de Chile
- Mantiene vivo el espíritu del "Bosque Abierto"

## 📄 Licencia

Este proyecto está desarrollado para uso comunitario de los clubs de MTB de Chile.

---

**Versión 31** - Diciembre 2025
*Bugs corregidos, ubicaciones únicas, experiencia optimizada* 🚵✨
