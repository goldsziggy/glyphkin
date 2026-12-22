declare module '*.mjs' {
  export function inspectAudioFile(filePath: string): {
    codec: string;
    channels: number;
    sampleRate: number;
    sizeKb: number;
    lufs: number | null;
  };
}
