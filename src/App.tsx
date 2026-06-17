import { useProjectStore } from './store/useProjectStore';
import ProjectList from './components/ProjectList';
import ProjectEditor from './components/ProjectEditor';

export default function App() {
  const view = useProjectStore((s) => s.view);

  if (view === 'editor') return <ProjectEditor />;
  return <ProjectList />;
}
