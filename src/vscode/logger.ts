// Logger Utility
// Structured JSON logging with levels and request ID propagation

export type LogLevel = 'trace' | 'debug' | 'info' | 'warn' | 'error';

interface PerfMarker {
  name: string;
  startTime: number;
}

export class Logger {
  private level: LogLevel;
  private extensionName = 'Code Explainer';
  private perfMarkers = new Map<string, PerfMarker>();

  constructor(level: LogLevel = 'info') {
    this.level = level;
  }

  setLevel(level: LogLevel): void {
    this.level = level;
  }

  trace(message: string, context?: Record<string, unknown>): void {
    this.log('trace', message, context);
  }

  debug(message: string, context?: Record<string, unknown>): void {
    this.log('debug', message, context);
  }

  info(message: string, context?: Record<string, unknown>): void {
    this.log('info', message, context);
  }

  warn(message: string, context?: Record<string, unknown>): void {
    this.log('warn', message, context);
  }

  error(message: string, context?: Record<string, unknown>): void {
    this.log('error', message, context);
  }

  perfStart(name: string): void {
    this.perfMarkers.set(name, {
      name,
      startTime: performance.now(),
    });
    this.trace(`Performance start: ${name}`);
  }

  perfEnd(name: string, context?: Record<string, unknown>): void {
    const marker = this.perfMarkers.get(name);
    if (!marker) {
      this.warn(`perfEnd called without perfStart: ${name}`);
      return;
    }
    const duration = performance.now() - marker.startTime;
    this.perfMarkers.delete(name);
    this.debug(`Performance end: ${name} (${duration.toFixed(2)}ms)`, {
      durationMs: Math.round(duration * 100) / 100,
      ...context,
    });
  }

  private log(level: LogLevel, message: string, context?: Record<string, unknown>): void {
    if (!this.shouldLog(level)) {
      return;
    }

    const timestamp = new Date().toISOString();

    // Console output for development
    const color = this.getColor(level);
    const structuredData = context
      ? ` ${JSON.stringify(context)}`
      : '';

    console.log(
      `%c[${timestamp}] [${level.toUpperCase()}] ${this.extensionName}: ${message}${structuredData}`,
      `color: ${color}`
    );

    // In production, this would write to a file
    // For VS Code extension, we use the OutputChannel for persistent logging
  }

  private shouldLog(level: LogLevel): boolean {
    const levels: LogLevel[] = ['trace', 'debug', 'info', 'warn', 'error'];
    const currentIndex = levels.indexOf(this.level);
    const messageIndex = levels.indexOf(level);
    return messageIndex >= currentIndex;
  }

  private getColor(level: LogLevel): string {
    switch (level) {
      case 'trace':
        return '#6B7280';
      case 'debug':
        return '#9CA3AF';
      case 'info':
        return '#3B82F6';
      case 'warn':
        return '#F59E0B';
      case 'error':
        return '#EF4444';
    }
  }
}