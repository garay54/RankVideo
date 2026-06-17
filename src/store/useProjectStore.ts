import { create } from 'zustand';
import { v4 as uuid } from 'uuid';
import type { Project, Clip, RankingSlot, View, EditorSection } from '../types';
import { DEFAULT_COLORS } from '../types';

interface ProjectStore {
  projects: Project[];
  currentProjectId: string | null;
  view: View;
  editorSection: EditorSection;

  createProject: (name: string, rankingCount: number) => void;
  deleteProject: (id: string) => void;
  openProject: (id: string) => void;
  closeProject: () => void;
  setEditorSection: (section: EditorSection) => void;

  updateProject: (partial: Partial<Project>) => void;

  addClip: (filePath: string, fileName: string, duration: number, originalPath?: string) => void;
  duplicateClip: (clipId: string) => void;
  removeClip: (clipId: string) => void;
  updateClip: (clipId: string, partial: Partial<Clip>) => void;

  setTransitionClip: (path: string, originalPath?: string) => void;
  removeTransitionClip: () => void;
  toggleTransition: () => void;

  assignClipToRanking: (position: number, clipId: string | null) => void;
  updateRankingSlot: (position: number, partial: Partial<RankingSlot>) => void;
  addRankingPosition: () => void;
  removeRankingPosition: () => void;

  moveTimelineItem: (fromIndex: number, toIndex: number) => void;

  getCurrentProject: () => Project | null;
}

const STORAGE_KEY = 'rankvideo-projects';

function loadProjects(): Project[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const projects: Project[] = JSON.parse(raw);
    // Strip clips with blob URLs (dead after page reload)
    for (const p of projects) {
      const validClips = p.clips.filter((c) => !c.filePath.startsWith('blob:'));
      if (validClips.length !== p.clips.length) {
        p.clips = validClips;
        if (p.transitionClipPath?.startsWith('blob:')) {
          p.transitionClipPath = undefined;
          p.originalTransitionPath = undefined;
          p.useTransition = false;
        }
        // Clean ranking references to removed clips
        for (const r of p.ranking) {
          if (r.clipId && !validClips.find((c) => c.id === r.clipId)) {
            r.clipId = null;
          }
        }
        // Clean timeline
        p.timelineOrder = p.timelineOrder.filter((id) =>
          validClips.find((c) => c.id === id)
        );
      }
    }
    return projects;
  } catch {
    return [];
  }
}

function saveProjects(projects: Project[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
}

function createDefaultRanking(count: number): RankingSlot[] {
  return Array.from({ length: count }, (_, i) => ({
    position: i + 1,
    clipId: null,
    label: '',
    color: DEFAULT_COLORS[i % DEFAULT_COLORS.length],
  }));
}

export const useProjectStore = create<ProjectStore>((set, get) => ({
  projects: loadProjects(),
  currentProjectId: null,
  view: 'list',
  editorSection: 'clips',

  createProject: (name, rankingCount) => {
    const project: Project = {
      id: uuid(),
      name,
      mainTitle: '',
      rankingCount,
      useTransition: false,
      clips: [],
      ranking: createDefaultRanking(rankingCount),
      timelineOrder: [],
      createdAt: new Date().toISOString(),
    };
    set((state) => {
      const updated = [...state.projects, project];
      saveProjects(updated);
      return { projects: updated, currentProjectId: project.id, view: 'editor' };
    });
  },

  deleteProject: (id) => {
    set((state) => {
      const updated = state.projects.filter((p) => p.id !== id);
      saveProjects(updated);
      return {
        projects: updated,
        currentProjectId: state.currentProjectId === id ? null : state.currentProjectId,
        view: state.currentProjectId === id ? 'list' : state.view,
      };
    });
  },

  openProject: (id) => set({ currentProjectId: id, view: 'editor', editorSection: 'clips' }),

  closeProject: () => set({ currentProjectId: null, view: 'list' }),

  setEditorSection: (section) => set({ editorSection: section }),

  updateProject: (partial) => {
    set((state) => {
      if (!state.currentProjectId) return state;
      const updated = state.projects.map((p) =>
        p.id === state.currentProjectId ? { ...p, ...partial } : p
      );
      saveProjects(updated);
      return { projects: updated };
    });
  },

  addClip: (filePath, fileName, duration, originalPath) => {
    const clip: Clip = {
      id: uuid(),
      filePath,
      fileName,
      originalDuration: duration,
      trimStart: 0,
      trimEnd: duration,
      title: '',
      originalPath,
    };
    set((state) => {
      if (!state.currentProjectId) return state;
      const updated = state.projects.map((p) =>
        p.id === state.currentProjectId
          ? { ...p, clips: [...p.clips, clip] }
          : p
      );
      saveProjects(updated);
      return { projects: updated };
    });
  },

  duplicateClip: (clipId) => {
    set((state) => {
      if (!state.currentProjectId) return state;
      const updated = state.projects.map((p) => {
        if (p.id !== state.currentProjectId) return p;
        const original = p.clips.find((c) => c.id === clipId);
        if (!original) return p;
        const copy: Clip = {
          ...original,
          id: uuid(),
          fileName: `${original.fileName.replace(/\.[^.]+$/, '')} (copia).${original.fileName.split('.').pop()}`,
        };
        return { ...p, clips: [...p.clips, copy] };
      });
      saveProjects(updated);
      return { projects: updated };
    });
  },

  removeClip: (clipId) => {
    set((state) => {
      if (!state.currentProjectId) return state;
      const updated = state.projects.map((p) => {
        if (p.id !== state.currentProjectId) return p;
        return {
          ...p,
          clips: p.clips.filter((c) => c.id !== clipId),
          ranking: p.ranking.map((r) =>
            r.clipId === clipId ? { ...r, clipId: null } : r
          ),
          timelineOrder: p.timelineOrder.filter((id) => id !== clipId),
        };
      });
      saveProjects(updated);
      return { projects: updated };
    });
  },

  updateClip: (clipId, partial) => {
    set((state) => {
      if (!state.currentProjectId) return state;
      const updated = state.projects.map((p) => {
        if (p.id !== state.currentProjectId) return p;
        return {
          ...p,
          clips: p.clips.map((c) => (c.id === clipId ? { ...c, ...partial } : c)),
        };
      });
      saveProjects(updated);
      return { projects: updated };
    });
  },

  setTransitionClip: (path, originalPath) => {
    set((state) => {
      if (!state.currentProjectId) return state;
      const updated = state.projects.map((p) =>
        p.id === state.currentProjectId
          ? { ...p, transitionClipPath: path, originalTransitionPath: originalPath, useTransition: true }
          : p
      );
      saveProjects(updated);
      return { projects: updated };
    });
  },

  removeTransitionClip: () => {
    set((state) => {
      if (!state.currentProjectId) return state;
      const updated = state.projects.map((p) =>
        p.id === state.currentProjectId
          ? { ...p, transitionClipPath: undefined, originalTransitionPath: undefined, useTransition: false }
          : p
      );
      saveProjects(updated);
      return { projects: updated };
    });
  },

  toggleTransition: () => {
    set((state) => {
      if (!state.currentProjectId) return state;
      const updated = state.projects.map((p) =>
        p.id === state.currentProjectId
          ? { ...p, useTransition: !p.useTransition }
          : p
      );
      saveProjects(updated);
      return { projects: updated };
    });
  },

  assignClipToRanking: (position, clipId) => {
    set((state) => {
      if (!state.currentProjectId) return state;

      const updated = state.projects.map((p) => {
        if (p.id !== state.currentProjectId) return p;

        const newRanking = p.ranking.map((r) => {
          if (r.position === position) {
            return { ...r, clipId };
          }
          if (clipId !== null && r.clipId === clipId) {
            return { ...r, clipId: null };
          }
          return r;
        });

        const assignedIds = newRanking
          .filter((r) => r.clipId !== null)
          .map((r) => r.clipId as string);

        const newTimeline = p.timelineOrder.filter((id) => assignedIds.includes(id));

        if (clipId !== null && !newTimeline.includes(clipId)) {
          newTimeline.push(clipId);
        }

        return { ...p, ranking: newRanking, timelineOrder: newTimeline };
      });

      saveProjects(updated);
      return { projects: updated };
    });
  },

  updateRankingSlot: (position, partial) => {
    set((state) => {
      if (!state.currentProjectId) return state;
      const updated = state.projects.map((p) => {
        if (p.id !== state.currentProjectId) return p;
        return {
          ...p,
          ranking: p.ranking.map((r) =>
            r.position === position ? { ...r, ...partial } : r
          ),
        };
      });
      saveProjects(updated);
      return { projects: updated };
    });
  },

  addRankingPosition: () => {
    set((state) => {
      if (!state.currentProjectId) return state;
      const updated = state.projects.map((p) => {
        if (p.id !== state.currentProjectId) return p;
        const newPos = p.rankingCount + 1;
        return {
          ...p,
          rankingCount: newPos,
          ranking: [
            ...p.ranking,
            {
              position: newPos,
              clipId: null,
              label: '',
              color: DEFAULT_COLORS[(newPos - 1) % DEFAULT_COLORS.length],
            },
          ],
        };
      });
      saveProjects(updated);
      return { projects: updated };
    });
  },

  removeRankingPosition: () => {
    set((state) => {
      if (!state.currentProjectId) return state;
      const updated = state.projects.map((p) => {
        if (p.id !== state.currentProjectId) return p;
        if (p.rankingCount <= 1) return p;
        const newCount = p.rankingCount - 1;
        const newRanking = p.ranking
          .filter((r) => r.position <= newCount)
          .map((r, i) => ({ ...r, position: i + 1 }));
        const removedClipId = p.ranking.find((r) => r.position === p.rankingCount)?.clipId;
        const newTimeline = p.timelineOrder.filter((id) => id !== removedClipId);
        return {
          ...p,
          rankingCount: newCount,
          ranking: newRanking,
          timelineOrder: newTimeline,
        };
      });
      saveProjects(updated);
      return { projects: updated };
    });
  },

  moveTimelineItem: (fromIndex, toIndex) => {
    set((state) => {
      if (!state.currentProjectId) return state;
      const updated = state.projects.map((p) => {
        if (p.id !== state.currentProjectId) return p;
        const newOrder = [...p.timelineOrder];
        const [item] = newOrder.splice(fromIndex, 1);
        newOrder.splice(toIndex, 0, item);
        return { ...p, timelineOrder: newOrder };
      });
      saveProjects(updated);
      return { projects: updated };
    });
  },

  getCurrentProject: () => {
    const { projects, currentProjectId } = get();
    return projects.find((p) => p.id === currentProjectId) ?? null;
  },
}));
