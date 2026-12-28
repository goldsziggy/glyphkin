declare module '*.mjs' {
  export function inspectAudioFile(filePath: string): {
    codec: string;
    channels: number;
    sampleRate: number;
    sizeKb: number;
    lufs: number | null;
  };
  export function attachMultiplayerServer(
    httpServer: import('node:http').Server,
    options?: {
      policyMode?: 'lan_only' | 'same_network';
      trustProxy?: boolean;
      trustedHops?: number;
      testIpHeader?: string | null;
    }
  ): {
    wss: unknown;
    rooms: Map<string, unknown>;
    handleHttpRequest: (
      req: import('node:http').IncomingMessage,
      res: import('node:http').ServerResponse
    ) => boolean;
    close: () => void;
  };
}

declare module 'ws' {
  import type { EventEmitter } from 'node:events';
  class WebSocket extends EventEmitter {
    constructor(address: string, options?: { headers?: Record<string, string> });
    send(data: string | Buffer): void;
    close(): void;
  }
  export default WebSocket;
}
