declare module 'node:child_process' {
  export interface ExecFileOptions {
    shell?: boolean
    windowsHide?: boolean
    timeout?: number
    maxBuffer?: number
    cwd?: string
    env?: Record<string, string | undefined>
  }

  export type ExecFileCallback = (
    error: (Error & { stdout?: string; stderr?: string; code?: number | string }) | null,
    stdout: string,
    stderr: string,
  ) => void

  export function execFile(
    file: string,
    args: readonly string[],
    options: ExecFileOptions,
    callback: ExecFileCallback,
  ): void
}

declare module 'node:fs' {
  const fsDefault: {
    existsSync(targetPath: string): boolean
  }
  export default fsDefault
}

declare module 'node:path' {
  const pathDefault: {
    join(...segments: string[]): string
    resolve(...segments: string[]): string
    dirname(targetPath: string): string
    basename(targetPath: string, suffix?: string): string
    extname(targetPath: string): string
  }
  export default pathDefault
}

declare module 'node:url' {
  export function fileURLToPath(url: string | URL): string
}
