export interface Project {
  id: string;
  name: string;
  mainTitle: string;
  rankingCount: number;
  transitionClipPath?: string;
  originalTransitionPath?: string;
  useTransition: boolean;
  clips: Clip[];
  ranking: RankingSlot[];
  timelineOrder: string[];
  createdAt: string;
}

export interface Clip {
  id: string;
  filePath: string;
  fileName: string;
  originalDuration: number;
  trimStart: number;
  trimEnd: number;
  title: string;
  originalPath?: string;
}

export interface RankingSlot {
  position: number;
  clipId: string | null;
  label: string;
  color: string;
}

export type View = 'list' | 'editor';

export type EditorSection = 'clips' | 'ranking' | 'timeline' | 'overlay' | 'export';

export const DEFAULT_COLORS = [
  '#FFD700',
  '#C0C0C0',
  '#CD7F32',
  '#4FC3F7',
  '#CE93D8',
  '#EF5350',
  '#66BB6A',
  '#FF9800',
  '#42A5F5',
  '#AB47BC',
];
