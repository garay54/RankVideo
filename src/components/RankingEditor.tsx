import { useProjectStore } from '../store/useProjectStore';
import { DEFAULT_COLORS } from '../types';

export default function RankingEditor() {
  const project = useProjectStore((s) => s.projects.find((p) => p.id === s.currentProjectId));
  const assignClipToRanking = useProjectStore((s) => s.assignClipToRanking);
  const updateRankingSlot = useProjectStore((s) => s.updateRankingSlot);
  const addRankingPosition = useProjectStore((s) => s.addRankingPosition);
  const removeRankingPosition = useProjectStore((s) => s.removeRankingPosition);
  const updateProject = useProjectStore((s) => s.updateProject);

  if (!project) return null;

  function getUnassignedClips(position: number) {
    const p = project!;
    const assignedIds = p.ranking
      .filter((r) => r.position !== position && r.clipId !== null)
      .map((r) => r.clipId);
    return p.clips.filter((c) => !assignedIds.includes(c.id));
  }

  return (
    <div className="p-6 max-w-3xl">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-semibold">Asignar Ranking</h2>
        <div className="flex gap-2">
          <button
            onClick={removeRankingPosition}
            disabled={project.rankingCount <= 1}
            className="px-3 py-1.5 bg-gray-700 hover:bg-gray-600 disabled:opacity-40 rounded-lg text-sm transition-colors"
          >
            − Quitar posición
          </button>
          <button
            onClick={addRankingPosition}
            className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 rounded-lg text-sm transition-colors"
          >
            + Agregar posición
          </button>
        </div>
      </div>

      <div className="space-y-4">
        {project.ranking.map((slot) => {
          const assignedClip = project.clips.find((c) => c.id === slot.clipId);
          const available = getUnassignedClips(slot.position);

          return (
            <div
              key={slot.position}
              className="bg-gray-800 rounded-xl p-5 border border-gray-700"
            >
              <div className="flex items-center gap-4 mb-3">
                <div className="text-2xl font-bold text-gray-400 w-16">
                  TOP {slot.position}
                </div>

                <select
                  value={slot.clipId || ''}
                  onChange={(e) =>
                    assignClipToRanking(slot.position, e.target.value || null)
                  }
                  className="flex-1 px-3 py-2 bg-gray-700 rounded-lg border border-gray-600 focus:border-blue-500 outline-none text-sm"
                >
                  <option value="">— Sin asignar —</option>
                  {available.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.fileName}
                    </option>
                  ))}
                  {assignedClip && (
                    <option value={assignedClip.id}>
                      {assignedClip.fileName} (asignado)
                    </option>
                  )}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-gray-400 mb-1">
                    Label (texto junto al TOP)
                  </label>
                  <input
                    type="text"
                    value={slot.label}
                    onChange={(e) =>
                      updateRankingSlot(slot.position, { label: e.target.value })
                    }
                    placeholder={`Ej: El más gracioso`}
                    className="w-full px-3 py-2 bg-gray-700 rounded-lg border border-gray-600 focus:border-blue-500 outline-none text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs text-gray-400 mb-1">
                    Color del texto
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={slot.color}
                      onChange={(e) =>
                        updateRankingSlot(slot.position, { color: e.target.value })
                      }
                      className="w-9 h-9 rounded cursor-pointer border border-gray-600 bg-transparent"
                    />
                    <div className="flex gap-1">
                      {DEFAULT_COLORS.map((c) => (
                        <button
                          key={c}
                          onClick={() =>
                            updateRankingSlot(slot.position, { color: c })
                          }
                          className={`w-6 h-6 rounded-full border-2 transition-colors ${
                            slot.color === c ? 'border-white' : 'border-transparent'
                          }`}
                          style={{ backgroundColor: c }}
                          title={c}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
