import { useState } from 'react';
import { useProjectStore } from '../store/useProjectStore';

export default function ExportPanel() {
  const project = useProjectStore((s) => s.projects.find((p) => p.id === s.currentProjectId));
  const [exporting, setExporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusText, setStatusText] = useState('');
  const [error, setError] = useState('');
  const [outputPath, setOutputPath] = useState('');

  if (!project) return null;

  function getTotalDuration(): string {
    const p = project!;
    let total = 0;
    for (const clipId of p.timelineOrder) {
      const clip = p.clips.find((c) => c.id === clipId);
      if (clip) total += clip.trimEnd - clip.trimStart;
    }
    if (p.useTransition && p.transitionClipPath && p.timelineOrder.length > 1) {
      total += (p.timelineOrder.length - 1) * 1;
    }
    const m = Math.floor(total / 60);
    const s = Math.floor(total % 60);
    return `${m}:${s.toString().padStart(2, '0')}`;
  }

  async function handleExport() {
    const p = project!;
    setExporting(true);
    setProgress(0);
    setError('');
    setOutputPath('');

    const api = window.electronAPI;
    if (!api) {
      setError('La exportación requiere ejecutar la app en modo Electron.\nUsa: npm run electron:dev');
      setExporting(false);
      return;
    }

    setStatusText('Iniciando exportación...');

    const cleanup = api.onRenderProgress((data) => {
      setProgress(data.percent);
      setStatusText(data.message);
    });

    try {
      const clips = p.timelineOrder
        .map((clipId) => {
          const clip = p.clips.find((c) => c.id === clipId);
          if (!clip) return null;
          return {
            filePath: clip.originalPath || clip.filePath,
            trimStart: clip.trimStart,
            trimEnd: clip.trimEnd,
            title: clip.title,
          };
        })
        .filter(Boolean) as { filePath: string; trimStart: number; trimEnd: number; title: string }[];

      const rankingLines = p.ranking.map((r) => ({
        position: r.position,
        label: r.label,
        color: r.color,
      }));

      const result = await api.renderVideo({
        clips,
        transitionClipPath: p.originalTransitionPath || p.transitionClipPath,
        useTransition: p.useTransition,
        mainTitle: p.mainTitle,
        rankingLines,
      });

      if (result.success && result.outputPath) {
        setOutputPath(result.outputPath);
        setStatusText('Video exportado correctamente');
        setProgress(100);
      } else {
        setError(result.error || 'Error desconocido al exportar');
      }
    } catch (err: any) {
      setError(err.message || 'Error al exportar');
    } finally {
      cleanup();
      setExporting(false);
    }
  }

  const assignedCount = project.ranking.filter((r) => r.clipId).length;
  const ready = assignedCount > 0 && project.timelineOrder.length > 0;

  const isElectron = !!window.electronAPI;

  return (
    <div className="p-6 max-w-3xl">
      <h2 className="text-2xl font-semibold mb-6">Exportar Video</h2>

      {!isElectron && (
        <div className="bg-yellow-900/30 border border-yellow-700 rounded-lg p-4 text-sm text-yellow-300 mb-4">
          Estás en modo navegador. La exportación requiere Electron con FFmpeg instalado.{' '}
          <code className="bg-yellow-900/50 px-1 rounded">npm run electron:dev</code>
        </div>
      )}

      <div className="bg-gray-800 rounded-xl p-5 border border-gray-700 mb-6">
        <h3 className="text-lg font-medium mb-3">Resumen del Proyecto</h3>
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <span className="text-gray-400">Título:</span>
            <p className="text-white">{project.mainTitle || '(sin título)'}</p>
          </div>
          <div>
            <span className="text-gray-400">Posiciones:</span>
            <p className="text-white">TOP {project.rankingCount} ({assignedCount} asignadas)</p>
          </div>
          <div>
            <span className="text-gray-400">Clips en timeline:</span>
            <p className="text-white">{project.timelineOrder.length}</p>
          </div>
          <div>
            <span className="text-gray-400">Duración estimada:</span>
            <p className="text-white">{getTotalDuration()}</p>
          </div>
          <div>
            <span className="text-gray-400">Transición:</span>
            <p className="text-white">{project.useTransition ? 'Activada' : 'Desactivada'}</p>
          </div>
        </div>
      </div>

      {!ready && (
        <div className="bg-yellow-900/30 border border-yellow-700 rounded-lg p-4 text-sm text-yellow-300 mb-4">
          Asigna al menos un clip al ranking y ordénalos en la sección "Orden" antes de exportar.
        </div>
      )}

      {error && (
        <div className="bg-red-900/30 border border-red-700 rounded-lg p-4 text-sm text-red-300 mb-4 whitespace-pre-wrap">
          {error}
        </div>
      )}

      {outputPath && (
        <div className="bg-green-900/30 border border-green-700 rounded-lg p-4 text-sm text-green-300 mb-4">
          Guardado en: <span className="font-mono text-xs break-all">{outputPath}</span>
        </div>
      )}

      {(exporting || statusText) && !outputPath && (
        <div className="bg-gray-800 rounded-xl p-5 border border-gray-700 mb-4">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm text-gray-300">{statusText}</span>
            <span className="text-sm text-gray-400">{Math.round(progress)}%</span>
          </div>
          <div className="w-full bg-gray-700 rounded-full h-2">
            <div
              className="bg-blue-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}

      {!outputPath && (
        <button
          onClick={handleExport}
          disabled={!ready}
          className="px-6 py-3 bg-green-600 hover:bg-green-700 disabled:opacity-40 disabled:cursor-not-allowed rounded-lg font-medium transition-colors"
        >
          Exportar Video
        </button>
      )}
    </div>
  );
}
