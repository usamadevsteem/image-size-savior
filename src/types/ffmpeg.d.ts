declare module '@ffmpeg/ffmpeg' {
  export class FFmpeg {
    on(event: string, callback: (data: any) => void): void;
    load(config?: {
      coreURL?: string;
      wasmURL?: string;
      workerURL?: string;
    }): Promise<void>;
    writeFile(name: string, data: Uint8Array): Promise<void>;
    exec(args: string[]): Promise<number>;
    readFile(name: string): Promise<Uint8Array>;
    terminate(): void;
  }
}

declare module '@ffmpeg/util' {
  export function toBlobURL(url: string, mimeType: string): Promise<string>;
  export function fetchFile(file: File | string): Promise<Uint8Array>;
}

declare module '@ffmpeg/core' {
  const core: any;
  export default core;
}

declare module '@ffmpeg/core-mt' {
  const core: any;
  export default core;
}
