import { useProjectStore } from '../store/useProjectStore';
import type { EditorSection } from '../types';
import VideoImporter from './VideoImporter';
import RankingEditor from './RankingEditor';
import Timeline from './Timeline';
import TextOverlayEditor from './TextOverlayEditor';
import ExportPanel from './ExportPanel';

const SECTIONS: { key: EditorSection; label: string; icon: string }[] = [
  { key: 'clips', label: 'Clips', icon: '🎬' },
  { key: 'ranking', label: 'Ranking', icon: '🏆' },
  { key: 'timeline', label: 'Orden', icon: '📋' },
  { key: 'overlay', label: 'Textos', icon: 'T' },
  { key: 'export', label: 'Exportar', icon: '📦' },
];

export default function ProjectEditor() {
  const project = useProjectStore((s) => s.projects.find((p) => p.id === s.currentProjectId));
  const closeProject = useProjectStore((s) => s.closeProject);
  const editorSection = useProjectStore((s) => s.editorSection);
  const setEditorSection = useProjectStore((s) => s.setEditorSection);

  if (!project) return null;

  return (
    <div className="min-h-screen flex">
      <aside className="w-56 bg-gray-800 border-r border-gray-700 flex flex-col shrink-0">
        <div className="p-4 border-b border-gray-700">
          <button
            onClick={closeProject}
            className="text-gray-400 hover:text-white text-sm transition-colors"
          >
            ← Volver a proyectos
          </button>
          <h2 className="font-semibold mt-2 truncate" title={project.name}>
            {project.name}
          </h2>
          <p className="text-xs text-gray-400">TOP {project.rankingCount}</p>
        </div>

        <nav className="flex-1 p-2 space-y-1">
          {SECTIONS.map((s) => (
            <button
              key={s.key}
              onClick={() => setEditorSection(s.key)}
              className={`w-full text-left px-3 py-2.5 rounded-lg text-sm transition-colors flex items-center gap-3 ${
                editorSection === s.key
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-300 hover:bg-gray-700'
              }`}
            >
              <span className="text-base">{s.icon}</span>
              {s.label}
            </button>
          ))}
        </nav>
      </aside>

      <main className="flex-1 overflow-auto">
        {editorSection === 'clips' && <VideoImporter />}
        {editorSection === 'ranking' && <RankingEditor />}
        {editorSection === 'timeline' && <Timeline />}
        {editorSection === 'overlay' && <TextOverlayEditor />}
        {editorSection === 'export' && <ExportPanel />}
      </main>
    </div>
  );
}
