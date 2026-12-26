import { SaveState } from '../types';

export const SAVE_STORAGE_KEY = 'cp-chronicle-save-v2';

export function loadLocalSave(): SaveState | null {
  try {
    const raw = localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SaveState> & { location?: string };
    if (!parsed || typeof parsed !== 'object' || !parsed.apostle || !parsed.stats) return null;
    const rawLoc = String(parsed.location || 'home');
    const loc: SaveState['location'] =
      rawLoc === 'town' || rawLoc === 'town_map'
        ? 'town_map'
        : rawLoc === 'outskirts'
        ? 'outskirts'
        : 'home';
    return {
      ...(parsed as SaveState),
      location: loc,
      strollsCompleted: parsed.strollsCompleted ?? 0,
      wildernessExplored: parsed.wildernessExplored ?? 0,
      mainQuestIndex: parsed.mainQuestIndex ?? 0,
      acceptedSideQuests: Array.isArray(parsed.acceptedSideQuests) ? parsed.acceptedSideQuests : [],
      claimedSideQuests: Array.isArray(parsed.claimedSideQuests) ? parsed.claimedSideQuests : [],
    };
  } catch {
    return null;
  }
}

export function persistLocalSave(save: SaveState): void {
  try {
    localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify({ ...save, updatedAt: Date.now() }));
  } catch {
    // ignore quota errors
  }
}

export function clearLocalSave(): void {
  try {
    localStorage.removeItem(SAVE_STORAGE_KEY);
  } catch {
    // ignore
  }
}

export function exportSaveAsJson(save: SaveState): void {
  const blob = new Blob([JSON.stringify(save, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `pantheon-chronicle-day${save.day}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function parseImportedSaveFile(file: File): Promise<SaveState | null> {
  try {
    const text = await file.text();
    const parsed = JSON.parse(text) as SaveState;
    if (!parsed || !parsed.apostle || !parsed.stats) return null;
    return parsed;
  } catch {
    return null;
  }
}
