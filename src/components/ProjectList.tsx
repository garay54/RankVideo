import { useState } from 'react';
import { useProjectStore } from '../store/useProjectStore';

export default function ProjectList() {
  const projects = useProjectStore((s) => s.projects);
  const createProject = useProjectStore((s) => s.createProject);
  const deleteProject = useProjectStore((s) => s.deleteProject);
  const openProject = useProjectStore((s) => s.openProject);

  const [showModal, setShowModal] = useState(false);
  const [name, setName] = useState('');
  const [rankingCount, setRankingCount] = useState(5);

  function handleCreate() {
    if (!name.trim()) return;
    createProject(name.trim(), rankingCount);
    setName('');
    setRankingCount(5);
    setShowModal(false);
  }

  return (
    <div className="min-h-screen p-8">
      <div className="max-w-4xl mx-auto">
        <header className="flex items-center justify-between mb-10">
          <div>
            <h1 className="text-4xl font-bold tracking-tight">RankVideo</h1>
            <p className="text-gray-400 mt-1">Editor de videos de ranking</p>
          </div>
          <button
            onClick={() => setShowModal(true)}
            className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 rounded-lg font-medium transition-colors"
          >
            + Nuevo Proyecto
          </button>
        </header>

        {projects.length === 0 ? (
          <div className="text-center py-20 text-gray-500">
            <p className="text-lg mb-2">No hay proyectos aún</p>
            <p>Crea uno para empezar a editar tus rankings</p>
          </div>
        ) : (
          <div className="grid gap-4">
            {projects
              .slice()
              .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
              .map((p) => (
                <div
                  key={p.id}
                  className="bg-gray-800 rounded-xl p-5 flex items-center justify-between hover:bg-gray-750 transition-colors border border-gray-700"
                >
                  <div className="min-w-0">
                    <h3 className="font-semibold text-lg truncate">{p.name}</h3>
                    <div className="text-sm text-gray-400 mt-1 flex gap-4">
                      <span>TOP {p.rankingCount}</span>
                      <span>{p.clips.length} clips</span>
                      <span>
                        {new Date(p.createdAt).toLocaleDateString('es-ES')}
                      </span>
                    </div>
                  </div>
                  <div className="flex gap-2 shrink-0 ml-4">
                    <button
                      onClick={() => openProject(p.id)}
                      className="px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg text-sm transition-colors"
                    >
                      Abrir
                    </button>
                    <button
                      onClick={() => {
                        if (confirm(`¿Eliminar "${p.name}"?`)) deleteProject(p.id);
                      }}
                      className="px-4 py-2 bg-gray-700 hover:bg-red-600 rounded-lg text-sm transition-colors"
                    >
                      Eliminar
                    </button>
                  </div>
                </div>
              ))}
          </div>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
          <div className="bg-gray-800 rounded-xl p-6 w-full max-w-md border border-gray-700">
            <h2 className="text-xl font-semibold mb-4">Nuevo Proyecto</h2>

            <label className="block text-sm text-gray-300 mb-1">Nombre del proyecto</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej: Top 5 Perros Graciosos"
              className="w-full px-3 py-2 bg-gray-700 rounded-lg border border-gray-600 focus:border-blue-500 outline-none mb-4"
              autoFocus
              onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
            />

            <label className="block text-sm text-gray-300 mb-1">
              Cantidad de posiciones (TOP N)
            </label>
            <input
              type="number"
              value={rankingCount}
              onChange={(e) => setRankingCount(Math.max(1, parseInt(e.target.value) || 1))}
              min={1}
              max={50}
              className="w-full px-3 py-2 bg-gray-700 rounded-lg border border-gray-600 focus:border-blue-500 outline-none mb-6"
            />

            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setShowModal(false)}
                className="px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg text-sm transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={handleCreate}
                disabled={!name.trim()}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg text-sm transition-colors"
              >
                Crear
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
