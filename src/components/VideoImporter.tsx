import { useState, useRef, useEffect } from 'react';
import { useProjectStore } from '../store/useProjectStore';

function formatTime(s: number): string {
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${sec.toString().padStart(2, '0')}`;
}

function toVideoSrc(filePath: string): string {
  if (filePath.startsWith('blob:') || filePath.startsWith('http') || filePath.startsWith('file:')) return filePath;
  return 'file://' + filePath.replace(/\\/g, '/');
}

// Keep File references alive so Chrome doesn't release the blob data
const fileCache = new Map<string, File>();

function getDurationFromUrl(url: string): Promise<number> {
  return new Promise((resolve) => {
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.onloadedmetadata = () => resolve(video.duration);
    video.onerror = () => resolve(0);
    video.src = url;
  });
}

function getDurationFromPath(filePath: string): Promise<number> {
  return getDurationFromUrl(toVideoSrc(filePath));
}

export default function VideoImporter() {
  const project = useProjectStore((s) => s.projects.find((p) => p.id === s.currentProjectId));
  const addClip = useProjectStore((s) => s.addClip);
  const duplicateClip = useProjectStore((s) => s.duplicateClip);
  const removeClip = useProjectStore((s) => s.removeClip);
  const updateClip = useProjectStore((s) => s.updateClip);
  const setTransitionClip = useProjectStore((s) => s.setTransitionClip);
  const removeTransitionClip = useProjectStore((s) => s.removeTransitionClip);
  const toggleTransition = useProjectStore((s) => s.toggleTransition);

  const [selectedClipId, setSelectedClipId] = useState<string | null>(null);
  const [trimmingClipId, setTrimmingClipId] = useState<string | null>(null);
  const [trimStart, setTrimStart] = useState(0);
  const [trimEnd, setTrimEnd] = useState(0);
  const [videoHeight, setVideoHeight] = useState(300);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [showLogs, setShowLogs] = useState(false);
  const [logs, setLogs] = useState<string[]>([]);

  const videoRef = useRef<HTMLVideoElement>(null);
  const seekBarRef = useRef<HTMLDivElement>(null);

  function addLog(msg: string) {
    const ts = new Date().toLocaleTimeString();
    setLogs((prev) => [...prev.slice(-99), `[${ts}] ${msg}`]);
  }

  const selectedClip = project?.clips.find((c) => c.id === selectedClipId);
  const trimmingClip = project?.clips.find((c) => c.id === trimmingClipId);
  const displayClip = trimmingClip || selectedClip;

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const onTime = () => setCurrentTime(video.currentTime);
    const onDur = () => {
      setDuration(video.duration || displayClip?.originalDuration || 0);
      addLog(`Video cargado: ${video.duration}s | src: ${video.src?.substring(0, 60)}...`);
    };
    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);
    const onErr = () => {
      addLog(`ERROR video: code=${video.error?.code} msg="${video.error?.message}" src=${video.src?.substring(0, 60)}...`);
    };
    video.addEventListener('timeupdate', onTime);
    video.addEventListener('loadedmetadata', onDur);
    video.addEventListener('play', onPlay);
    video.addEventListener('pause', onPause);
    video.addEventListener('error', onErr);
    return () => {
      video.removeEventListener('timeupdate', onTime);
      video.removeEventListener('loadedmetadata', onDur);
      video.removeEventListener('play', onPlay);
      video.removeEventListener('pause', onPause);
      video.removeEventListener('error', onErr);
    };
  }, [displayClip?.id]);

  if (!project) return null;

  // Sync trim state when trimming clip changes
  useEffect(() => {
    const clip = trimmingClip || selectedClip;
    if (clip) {
      setTrimStart(clip.trimStart);
      setTrimEnd(clip.trimEnd);
    }
  }, [trimmingClipId, selectedClipId, selectedClip?.trimStart, selectedClip?.trimEnd]);

  function selectClip(clipId: string) {
    setSelectedClipId(clipId);
    setTrimmingClipId(null);
    const clip = project?.clips.find((c) => c.id === clipId);
    addLog(`Seleccionado: ${clip?.fileName || clipId} | src: ${clip?.filePath?.substring(0, 60)}...`);
  }

  function startTrimming(clipId: string) {
    setTrimmingClipId(clipId);
    setSelectedClipId(clipId);
  }

  function cancelTrimming() {
    setTrimmingClipId(null);
  }

  function saveTrim() {
    if (trimmingClip) {
      updateClip(trimmingClip.id, { trimStart, trimEnd });
      setTrimmingClipId(null);
    }
  }

  function previewTrim() {
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = trimStart;
    video.play();
    const checkEnd = () => {
      if (video.currentTime >= trimEnd) {
        video.pause();
        video.removeEventListener('timeupdate', checkEnd);
      }
    };
    video.addEventListener('timeupdate', checkEnd);
  }

  function seekTo(e: MouseEvent | React.MouseEvent) {
    const bar = seekBarRef.current;
    const video = videoRef.current;
    if (!bar || !video) return;
    const rect = bar.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    video.currentTime = ratio * (duration || video.duration || 0);
  }

  function handleSeekStart(e: React.MouseEvent) {
    setIsDragging(true);
    seekTo(e);
  }

  useEffect(() => {
    if (!isDragging) return;
    const handleMove = (e: MouseEvent) => seekTo(e);
    const handleUp = () => setIsDragging(false);
    window.addEventListener('mousemove', handleMove);
    window.addEventListener('mouseup', handleUp);
    return () => {
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('mouseup', handleUp);
    };
  }, [isDragging, duration]);

  function togglePlay() {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) video.play();
    else video.pause();
  }

  async function handleImportVideos() {
    addLog('Importando videos...');
    if (window.electronAPI) {
      addLog('Modo Electron detectado');
      const paths = await window.electronAPI.openVideoDialog();
      if (paths) {
        addLog(`Seleccionados ${paths.length} archivo(s)`);
        for (const fp of paths) {
          addLog(`Leyendo: ${fp}`);
          const fileName = fp.split(/[/\\]/).pop() || 'video';
          const blobUrl = await window.electronAPI.readFileAsBlobUrl(fp);
          if (!blobUrl) {
            addLog(`ERROR: No se pudo crear blob para ${fp}`);
            continue;
          }
          addLog(`Blob creado: ${blobUrl.substring(0, 50)}...`);
          const dur = await getDurationFromUrl(blobUrl);
          addLog(`Duration: ${dur}s`);
          addClip(blobUrl, fileName, dur, fp);
        }
      } else {
        addLog('Importacion cancelada');
      }
    } else {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'video/*';
      input.multiple = true;
      input.onchange = async () => {
        if (input.files) {
          for (const file of Array.from(input.files)) {
            const url = URL.createObjectURL(file);
            fileCache.set(url, file);
            const dur = await getDurationFromUrl(url);
            addClip(url, file.name, dur);
          }
        }
      };
      input.click();
    }
  }

  async function handleImportTransition() {
    if (window.electronAPI) {
      const path = await window.electronAPI.openTransitionDialog();
      if (path) {
        const blobUrl = await window.electronAPI.readFileAsBlobUrl(path);
        if (blobUrl) setTransitionClip(blobUrl, path);
      }
    } else {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'video/*';
      input.onchange = () => {
        if (input.files?.[0]) {
          const url = URL.createObjectURL(input.files[0]);
          fileCache.set(url, input.files[0]);
          setTransitionClip(url);
        }
      };
      input.click();
    }
  }

  return (
    <div className="flex h-[calc(100vh-0px)]">
      {/* LEFT: Clip list */}
      <div className="w-2/5 border-r border-gray-700 p-4 overflow-auto">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold">Clips ({project.clips.length})</h2>
        </div>

        <button
          onClick={handleImportVideos}
          className="w-full mb-4 px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg text-sm transition-colors"
        >
          + Importar Videos
        </button>

        {project.clips.length === 0 ? (
          <p className="text-gray-500 text-sm text-center py-8">
            No hay clips. Importa videos para empezar.
          </p>
        ) : (
          <div className="space-y-2">
            {project.clips.map((clip) => (
              <div
                key={clip.id}
                onClick={() => selectClip(clip.id)}
                className={`bg-gray-800 rounded-lg p-3 border cursor-pointer transition-colors ${
                  selectedClipId === clip.id
                    ? 'border-blue-500 bg-gray-750'
                    : 'border-gray-700 hover:border-gray-600'
                }`}
              >
                <p className="font-medium text-sm truncate">{clip.fileName}</p>
                <p className="text-xs text-gray-400 mt-0.5">
                  {formatTime(clip.trimStart)} – {formatTime(clip.trimEnd)}{' '}
                  <span className="text-gray-600">/ {formatTime(clip.originalDuration)}</span>
                </p>
                {clip.title && (
                  <p className="text-xs text-blue-400 mt-0.5 truncate">{clip.title}</p>
                )}

                <div className="flex gap-1.5 mt-2" onClick={(e) => e.stopPropagation()}>
                  <button
                    onClick={() => startTrimming(clip.id)}
                    className={`px-2.5 py-1 rounded text-xs transition-colors ${
                      trimmingClipId === clip.id
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-700 hover:bg-gray-600 text-gray-300'
                    }`}
                  >
                    Recortar
                  </button>
                  <button
                    onClick={() => duplicateClip(clip.id)}
                    className="px-2.5 py-1 bg-gray-700 hover:bg-gray-600 rounded text-xs text-gray-300 transition-colors"
                  >
                    Duplicar
                  </button>
                  <button
                    onClick={() => {
                      if (confirm(`¿Quitar "${clip.fileName}"?`)) {
                        if (selectedClipId === clip.id) setSelectedClipId(null);
                        if (trimmingClipId === clip.id) setTrimmingClipId(null);
                        removeClip(clip.id);
                      }
                    }}
                    className="px-2.5 py-1 bg-gray-700 hover:bg-red-600 rounded text-xs text-gray-300 transition-colors"
                  >
                    Quitar
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Transition section */}
        <div className="border-t border-gray-700 pt-4 mt-4">
          <h3 className="text-sm font-medium mb-2">Clip de Transición</h3>
          {project.transitionClipPath ? (
            <div className="bg-gray-800 rounded-lg p-3 border border-gray-700">
              <p className="text-xs truncate mb-2">
                {project.transitionClipPath.split(/[/\\]/).pop()}
              </p>
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={project.useTransition}
                    onChange={toggleTransition}
                    className="w-3.5 h-3.5 rounded accent-blue-600"
                  />
                  <span className="text-xs text-gray-400">Usar</span>
                </label>
                <button
                  onClick={removeTransitionClip}
                  className="px-2 py-1 bg-gray-700 hover:bg-red-600 rounded text-xs transition-colors"
                >
                  Quitar
                </button>
              </div>
            </div>
          ) : (
            <button
              onClick={handleImportTransition}
              className="px-3 py-1.5 bg-gray-700 hover:bg-gray-600 rounded text-xs transition-colors"
            >
              + Importar Transición
            </button>
          )}
        </div>
      </div>

      {/* RIGHT: Video preview + trim controls */}
      <div className="flex-1 overflow-auto bg-gray-900">
        {displayClip ? (
          <div className="p-4 space-y-3">
            {/* Resize slider */}
            <div className="flex items-center gap-2">
              <span className="text-xs text-gray-500">Tamaño:</span>
              <input
                type="range"
                min={150}
                max={600}
                step={10}
                value={videoHeight}
                onChange={(e) => setVideoHeight(parseInt(e.target.value))}
                className="flex-1 h-1 accent-gray-500"
              />
              <span className="text-xs text-gray-500 w-8">{videoHeight}px</span>
            </div>

            {/* Video */}
            <div className="bg-black rounded-lg overflow-hidden w-full flex items-center justify-center" style={{ height: videoHeight }}>
              <video
                key={displayClip.id}
                ref={videoRef}
                src={toVideoSrc(displayClip.filePath)}
                className="max-w-full max-h-full object-contain"
                preload="auto"
                playsInline
                onError={(e) => {
                  const v = e.currentTarget;
                  console.error('Video load error:', v.error?.code, v.error?.message, v.src);
                }}
              />
            </div>

            {/* Seek bar + time */}
            <div className="space-y-1">
              <div
                ref={seekBarRef}
                onMouseDown={handleSeekStart}
                className="relative h-2 bg-gray-700 rounded-full cursor-pointer group"
              >
                <div
                  className="absolute h-full bg-blue-500 rounded-full"
                  style={{ width: `${duration > 0 ? (currentTime / duration) * 100 : 0}%` }}
                />
                <div
                  className="absolute top-1/2 -translate-y-1/2 w-3.5 h-3.5 bg-blue-400 rounded-full opacity-0 group-hover:opacity-100 transition-opacity shadow-md"
                  style={{ left: `calc(${duration > 0 ? (currentTime / duration) * 100 : 0}% - 7px)` }}
                />
              </div>
              <div className="flex items-center justify-between text-xs text-gray-400">
                <div className="flex items-center gap-2">
                  <button onClick={togglePlay} className="hover:text-white transition-colors">
                    {isPlaying ? '⏸' : '▶'}
                  </button>
                  <span>{formatTime(currentTime)}</span>
                </div>
                <span>{formatTime(duration || displayClip.originalDuration)}</span>
              </div>
            </div>

            {/* Clip info + trim toggle */}
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-medium text-sm truncate">{displayClip.fileName}</h3>
              </div>
              {trimmingClipId ? (
                <div className="flex gap-2">
                  <button onClick={cancelTrimming} className="px-3 py-1.5 bg-gray-700 hover:bg-gray-600 rounded text-xs transition-colors">Cancelar</button>
                  <button onClick={saveTrim} className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 rounded text-xs transition-colors">Guardar Recorte</button>
                </div>
              ) : (
                <button onClick={() => startTrimming(displayClip.id)} className="px-3 py-1.5 bg-gray-700 hover:bg-gray-600 rounded text-xs transition-colors">Recortar</button>
              )}
            </div>

            {/* Trim controls */}
            <div className={`space-y-3 transition-opacity ${trimmingClipId ? 'opacity-100' : 'opacity-60 pointer-events-none'}`}>
              <div className="flex justify-between text-xs text-gray-400">
                <span>Inicio: {formatTime(trimStart)}</span>
                <span>Fin: {formatTime(trimEnd)}</span>
              </div>
              <div className="relative h-2 bg-gray-700 rounded">
                <div
                  className="absolute h-full bg-blue-600/30 rounded"
                  style={{
                    left: `${((trimStart) / displayClip.originalDuration) * 100}%`,
                    width: `${((trimEnd - trimStart) / displayClip.originalDuration) * 100}%`,
                  }}
                />
              </div>
              <input type="range" min={0} max={displayClip.originalDuration} step={0.1} value={trimStart} onChange={(e) => setTrimStart(Math.min(parseFloat(e.target.value), trimEnd - 0.1))} className="w-full accent-blue-600" />
              <input type="range" min={0} max={displayClip.originalDuration} step={0.1} value={trimEnd} onChange={(e) => setTrimEnd(Math.max(parseFloat(e.target.value), trimStart + 0.1))} className="w-full accent-red-500" />
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-gray-400 mb-1">Inicio (seg)</label>
                  <input type="number" min={0} max={displayClip.originalDuration} step={0.1} value={trimStart} onChange={(e) => setTrimStart(Math.min(parseFloat(e.target.value) || 0, trimEnd - 0.1))} className="w-full px-2 py-1.5 bg-gray-700 rounded border border-gray-600 focus:border-blue-500 outline-none text-xs" />
                </div>
                <div>
                  <label className="block text-xs text-gray-400 mb-1">Fin (seg)</label>
                  <input type="number" min={0} max={displayClip.originalDuration} step={0.1} value={trimEnd} onChange={(e) => setTrimEnd(Math.max(parseFloat(e.target.value) || 0.1, trimStart + 0.1))} className="w-full px-2 py-1.5 bg-gray-700 rounded border border-gray-600 focus:border-blue-500 outline-none text-xs" />
                </div>
              </div>
              <button onClick={previewTrim} className="w-full px-3 py-2 bg-gray-700 hover:bg-gray-600 rounded text-sm transition-colors">▶ Previsualizar Recorte</button>
            </div>
          </div>
        ) : (
          <div className="h-full flex items-center justify-center text-gray-600">
            <div className="text-center">
              <p className="text-4xl mb-2">🎬</p>
              <p className="text-sm">Selecciona un clip para previsualizar</p>
            </div>
          </div>
        )}

        {/* Debug log panel */}
        <div className="border-t border-gray-700 mt-auto">
          <button
            onClick={() => setShowLogs(!showLogs)}
            className="w-full px-4 py-1.5 text-xs text-gray-500 hover:text-gray-300 hover:bg-gray-800 transition-colors flex items-center justify-between"
          >
            <span>Logs ({logs.length})</span>
            <span>{showLogs ? '▲' : '▼'}</span>
          </button>
          {showLogs && (
            <div className="max-h-40 overflow-auto bg-gray-950 px-3 py-2 font-mono text-[11px] leading-relaxed space-y-0.5">
              {logs.length === 0 ? (
                <span className="text-gray-600">Sin eventos</span>
              ) : (
                logs.map((l, i) => (
                  <div
                    key={i}
                    className={`${l.includes('ERROR') ? 'text-red-400' : l.includes('cargado') ? 'text-green-400' : 'text-gray-400'}`}
                  >
                    {l}
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
