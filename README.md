# Avenir · Frontend

Plataforma web para gestionar **seguridad e higiene laboral**: relevamientos de riesgo, fichajes del personal y seguimiento de técnicos en el mapa. Es mi proyecto de tesina 2026 del Técnico Superior en Desarrollo de Software (ISAUI).

Este repositorio tiene el **frontend**. El backend (Spring Boot, Java) está en un repositorio privado.

## Qué hace

- **Relevamientos e IPER:** formularios guiados paso a paso para identificar peligros y evaluar riesgos.
- **Fichajes:** ingreso y egreso del personal, también **sin conexión**: los fichajes se guardan en el dispositivo y se envían solos cuando vuelve la señal.
- **Mapa en tiempo real:** ubicación de los técnicos activos con Leaflet y OpenStreetMap.
- **Gestión:** incidentes, capacitaciones, elementos de protección personal (EPP), vencimientos, documentos y firmas.
- **Usuarios y roles:** login con JWT contra la API y permisos por rol.
- **Estadísticas:** gráficos con Recharts.
- **Instalable (PWA)** y con panel de **accesibilidad** (contraste, tamaño de letra, foco visible). Medido con axe-core: 0 errores de contraste y de nombres accesibles en 28 pantallas.

## Tecnologías

React · TypeScript · Vite · React Router · Axios · Leaflet · Recharts · Vitest · ESLint

## Cómo correrlo

Necesitás Node.js 20.19 o superior (lo pide Vite 8).

```bash
npm install
npm run dev      # entorno de desarrollo
npm run build    # compila para producción
npm test         # pruebas con Vitest
```

La dirección del backend se configura con la variable `VITE_API_BASE_URL` en un archivo `.env`.

## Autor

**Alan Rodrigo Moreno** · Desarrollador Java Full Stack Junior
[Portafolio](https://moralan9.github.io) · [LinkedIn](https://www.linkedin.com/in/alan-rodrigo-moreno)
