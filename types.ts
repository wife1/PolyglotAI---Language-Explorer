
export interface Language {
  id: string;
  name: string;
  nativeName: string;
  flag: string; // Now using language abbreviation instead of emoji
}

export interface TranslationResult {
  translatedText: string;
  explanation?: string;
  culturalContext?: string;
  pronunciation?: string;
}

export enum AppTheme {
  LIGHT = 'light',
  DARK = 'dark'
}
