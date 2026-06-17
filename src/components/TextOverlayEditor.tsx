import { useProjectStore } from '../store/useProjectStore';

export default function TextOverlayEditor() {
  const project = useProjectStore((s) => s.projects.find((p) => p.id === s.currentProjectId));
  const updateProject = useProjectStore((s) => s.updateProject);
  const updateClip = useProjectStore((s) => s.updateClip);

  if (!project) return null;

  return (
    <div className="p-6 max-w-3xl">
      <h2 className="text-2xl font-semibold mb-6">Textos y Overlays</h2>

      {/* Main title */}
      <div className="bg-gray-800 rounded-xl p-5 border border-gray-700 mb-6">
        <h3 className="text-lg font-medium mb-3">Título Principal</h3>
        <p className="text-sm text-gray-400 mb-3">
          Aparece centrado en la parte superior del video durante todo el ranking.
        </p>
        <input
          type="text"
          value={project.mainTitle}
          onChange={(e) => updateProject({ mainTitle: e.target.value })}
          placeholder="Ej: TOP 5 PERROS GRACIOSOS"
          className="w-full px-3 py-2 bg-gray-700 rounded-lg border border-gray-600 focus:border-blue-500 outline-none"
        />
      </div>

      {/* Ranking preview */}
      <div className="bg-gray-800 rounded-xl p-5 border border-gray-700 mb-6">
        <h3 className="text-lg font-medium mb-3">Ranking (vista previa)</h3>
        <p className="text-sm text-gray-400 mb-4">
          Así se verá el listado de posiciones sobre el video (alineado a la izquierda).
        </p>

        <div className="bg-gray-900 rounded-lg p-4 space-y-1 max-w-xs">
          {project.mainTitle && (
            <p className="text-center font-bold text-sm text-white mb-2">
              {project.mainTitle}
            </p>
          )}
          {project.ranking.map((slot) => (
            <p
              key={slot.position}
              className="text-sm font-medium flex items-center gap-2"
            >
              <span className="font-bold" style={{ color: slot.color }}>
                TOP {slot.position}:
              </span>
              <span className="text-gray-300">
                {slot.label || `(posición ${slot.position})`}
              </span>
            </p>
          ))}
          {project.ranking.every((r) => !r.label) && (
            <p className="text-xs text-gray-500 italic">
              Asigna labels en la sección Ranking
            </p>
          )}
        </div>
      </div>

      {/* Clip titles */}
      <div className="bg-gray-800 rounded-xl p-5 border border-gray-700">
        <h3 className="text-lg font-medium mb-3">Títulos por Clip</h3>
        <p className="text-sm text-gray-400 mb-4">
          Cada clip puede tener un título que aparece superpuesto cuando se reproduce.
        </p>

        {project.clips.length === 0 ? (
          <p className="text-gray-500 text-sm">No hay clips. Importa videos primero.</p>
        ) : (
          <div className="space-y-3">
            {project.clips.map((clip) => (
              <div key={clip.id} className="flex items-center gap-3">
                <span className="text-sm text-gray-400 w-32 truncate">
                  {clip.fileName}
                </span>
                <input
                  type="text"
                  value={clip.title}
                  onChange={(e) => updateClip(clip.id, { title: e.target.value })}
                  placeholder="Título que aparece en el video"
                  className="flex-1 px-3 py-2 bg-gray-700 rounded-lg border border-gray-600 focus:border-blue-500 outline-none text-sm"
                />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
