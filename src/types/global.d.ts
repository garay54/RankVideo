export {};

declare global {
  interface Window {
    electronAPI?: {
      openVideoDialog: () => Promise<string[] | null>;
      openTransitionDialog: () => Promise<string | null>;
      saveFileDialog: () => Promise<string | null>;
      readFileAsBlobUrl: (filePath: string) => Promise<string | null>;
      renderVideo: (options: {
        clips: { filePath: string; trimStart: number; trimEnd: number; title: string }[];
        transitionClipPath?: string;
        useTransition: boolean;
        mainTitle: string;
        rankingLines: { position: number; label: string; color: string }[];
      }) => Promise<{ success: boolean; outputPath?: string; error?: string }>;
      onRenderProgress: (
        callback: (data: { percent: number; message: string }) => void
      ) => () => void;
    };
  }
}
