export type Risk = 'none' | 'ambiguous' | 'clear';

export function classify(text: string): Risk {
  const lower = text.toLowerCase();
  if (lower.includes('kill myself') || lower.includes('suicide')) {
    return 'clear';
  }
  return 'none';
}
