import type { IParser } from './interfaces';

// ParserRegistry maintains a mapping of languages to parser instances
export class ParserRegistry {
  private parsers = new Map<string, IParser>();

  // Register a parser for a specific language
  register(language: string, parser: IParser): void {
    this.parsers.set(language.toLowerCase(), parser);
  }

  // Get the parser for a specific language
  getParser(language: string): IParser | undefined {
    return this.parsers.get(language.toLowerCase());
  }

  // Get all registered languages
  getLanguages(): string[] {
    return Array.from(this.parsers.keys());
  }
}