# RankVideo

Desktop editor for producing **TOP N ranking videos** with reusable projects, timeline editing, text overlays, media import, and FFmpeg-based export.

Editor de escritorio para producir **videos de ranking TOP N** con proyectos reutilizables, edición de línea de tiempo, textos superpuestos, importación de contenido y exportación mediante FFmpeg.

![RankVideo interface](docs/rankvideo-preview.png)

## Highlights / Características

- Electron desktop application with a React interface.
- Ranking, timeline, project and text-overlay editors.
- Local video import and export workflow.
- Shared application state with Zustand.
- Cross-platform packaging configuration for Windows, Linux and macOS.

---

- Aplicación de escritorio Electron con interfaz React.
- Editores de ranking, línea de tiempo, proyectos y textos.
- Flujo local de importación y exportación de video.
- Estado compartido mediante Zustand.
- Configuración de empaquetado para Windows, Linux y macOS.

## Stack / Tecnologías

Electron · React · TypeScript · Vite · Zustand · Tailwind CSS · FFmpeg

## Requirements / Requisitos

- Node.js 20 or newer.
- npm 10 or newer.
- FFmpeg available to the application export process.

## Development / Desarrollo

```bash
npm install
npm run electron:dev
```

Run static validation and a production build:

```bash
npm run typecheck
npm run build
```

Create an installer/package for the current platform:

```bash
npm run electron:build
```

## Project status / Estado

Functional prototype under active development. The repository publishes source code only; generated builds and installers are intentionally excluded.

Prototipo funcional en desarrollo activo. El repositorio publica únicamente el código fuente; los builds e instaladores generados se excluyen deliberadamente.

## License / Licencia

[MIT](LICENSE)

