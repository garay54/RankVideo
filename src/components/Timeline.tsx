import { useProjectStore } from '../store/useProjectStore';

export default function Timeline() {
  const project = useProjectStore((s) => s.projects.find((p) => p.id === s.currentProjectId));
  const moveTimelineItem = useProjectStore((s) => s.moveTimelineItem);

  if (!project) return null;

  function moveUp(index: number) {
    if (index > 0) moveTimelineItem(index, index - 1);
  }

  function moveDown(index: number) {
    const p = project!;
    if (index < p.timelineOrder.length - 1) moveTimelineItem(index, index + 1);
  }

  function getRankingPosition(clipId: string): number | null {
    const p = project!;
    const slot = p.ranking.find((r) => r.clipId === clipId);
    return slot ? slot.position : null;
  }

  if (project.timelineOrder.length === 0) {
    return (
      <div className="p-6 max-w-3xl">
        <h2 className="text-2xl font-semibold mb-6">Orden del Video</h2>
        <p className="text-gray-500">
          Asigna clips a posiciones del ranking primero. Luego podrás ordenarlos aquí.
        </p>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-3xl">
      <h2 className="text-2xl font-semibold mb-2">Orden de Aparición</h2>
      <p className="text-gray-400 text-sm mb-6">
        Arrastra o usa los botones para definir en qué orden aparecen los clips en el video final.
      </p>

      <div className="space-y-2">
        {project.timelineOrder.map((clipId, index) => {
          const clip = project.clips.find((c) => c.id === clipId);
          const pos = getRankingPosition(clipId);
          if (!clip) return null;

          return (
            <div
              key={clipId}
              className="bg-gray-800 rounded-lg p-4 border border-gray-700 flex items-center gap-4"
            >
              <div className="text-gray-500 text-lg font-mono w-8 text-center">
                {index + 1}
              </div>

              <div className="flex-1 min-w-0">
                <p className="font-medium truncate">{clip.fileName}</p>
                <p className="text-sm text-gray-400">
                  {clip.title || 'Sin título'}
                </p>
              </div>

              <div className="px-3 py-1 bg-gray-700 rounded-full text-xs font-medium">
                TOP {pos ?? '?'}
              </div>

              <div className="flex flex-col gap-1">
                <button
                  onClick={() => moveUp(index)}
                  disabled={index === 0}
                  className="px-2 py-0.5 bg-gray-700 hover:bg-gray-600 disabled:opacity-30 rounded text-xs transition-colors"
                >
                  ▲
                </button>
                <button
                  onClick={() => moveDown(index)}
                  disabled={index === project.timelineOrder.length - 1}
                  className="px-2 py-0.5 bg-gray-700 hover:bg-gray-600 disabled:opacity-30 rounded text-xs transition-colors"
                >
                  ▼
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
