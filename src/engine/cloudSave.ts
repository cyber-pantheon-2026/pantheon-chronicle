import { SaveState, ShopState, TownId } from '../types';
import { createEmptyShop, generateTownDungeons } from '../data/gameData';
import { createDefaultAlchemyIngredients, DAY_START_MINUTE } from './chronicleV2';

export const SAVE_STORAGE_KEY = 'cp-chronicle-save-v2';

export const DEFAULT_GOOGLE_CLIENT_ID =
  '963564688649-l5ts761tpkccsi848hvdqppch5mnv7qo.apps.googleusercontent.com';

const GIS_SCRIPT_URL = 'https://accounts.google.com/gsi/client';
const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.appdata';
const DRIVE_FILES_API = 'https://www.googleapis.com/drive/v3/files';
const DRIVE_UPLOAD_API = 'https://www.googleapis.com/upload/drive/v3/files';
export const DRIVE_SAVE_FILENAME = 'pantheon_chronicle_save.json';

interface GoogleTokenResponse {
  access_token?: string;
  error?: string;
  error_description?: string;
}

interface GoogleTokenClient {
  requestAccessToken: (config?: { prompt?: string }) => void;
}

interface GoogleAccountsOAuth2 {
  initTokenClient: (config: {
    client_id: string;
    scope: string;
    callback: (response: GoogleTokenResponse) => void;
    error_callback?: (err: { type?: string; message?: string }) => void;
  }) => GoogleTokenClient;
  revoke?: (token: string, done?: () => void) => void;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        oauth2?: GoogleAccountsOAuth2;
      };
    };
  }
}

export function normalizeSaveState(rawObj: unknown): SaveState | null {
  if (!rawObj || typeof rawObj !== 'object') return null;
  const parsed = rawObj as Partial<SaveState> & { location?: string };
  if (!parsed.apostle || !parsed.stats) return null;

  const rawLoc = String(parsed.location || 'home');
  const loc: SaveState['location'] =
    rawLoc === 'town' || rawLoc === 'town_map'
      ? 'town_map'
      : rawLoc === 'outskirts'
      ? 'outskirts'
      : 'home';
  const town: TownId = (parsed.town as TownId) || 'elven';
  const defaultHouses: Record<TownId, number> = {
    elven: 0,
    dwarven: 0,
    beastkin: 0,
    meadow: 0,
    frost: 0,
    imperial: 0,
  };
  defaultHouses[town] = parsed.houseTier ?? 1;
  const mergedHouses: Record<TownId, number> = {
    ...defaultHouses,
    ...(parsed.ownedHouses || {}),
  };

  const legacyShop: ShopState = {
    ...createEmptyShop(),
    ...(parsed.shop || {}),
    ownership: parsed.shop?.ownership ?? 'rent',
    recipesUnlocked: parsed.shop?.recipesUnlocked ?? ['star_latte', 'moon_parfait'],
    revenueLogs: Array.isArray(parsed.shop?.revenueLogs) ? parsed.shop!.revenueLogs : [],
  };
  const shopsByTown: Partial<Record<TownId, ShopState>> = { ...(parsed.shopsByTown || {}) };
  if (legacyShop.opened && !shopsByTown[town]) {
    shopsByTown[town] = legacyShop;
  }
  const activeTownShop = shopsByTown[town] || createEmptyShop();

  const baseDungeons = generateTownDungeons(2026);
  const mergedDungeons = {
    ...baseDungeons,
    ...(parsed.townDungeons || {}),
  };

  return {
    ...(parsed as SaveState),
    version: 5,
    currentMinute: typeof parsed.currentMinute === 'number' ? parsed.currentMinute : DAY_START_MINUTE,
    adventurerRegistered: parsed.adventurerRegistered ?? false,
    adventurerRank: parsed.adventurerRank ?? 'F',
    guildMerit: parsed.guildMerit ?? 0,
    alchemyIngredients: {
      ...createDefaultAlchemyIngredients(),
      ...(parsed.alchemyIngredients || {}),
    },
    alchemyExplored: Array.isArray(parsed.alchemyExplored) && parsed.alchemyExplored.length > 0
      ? parsed.alchemyExplored
      : [[0, 0]],
    brewedPotions: Array.isArray(parsed.brewedPotions) ? parsed.brewedPotions : [],
    caravanRunsCompleted: parsed.caravanRunsCompleted ?? 0,
    triggeredFameEvents: Array.isArray(parsed.triggeredFameEvents) ? parsed.triggeredFameEvents : [],
    completedNobleContracts: Array.isArray(parsed.completedNobleContracts) ? parsed.completedNobleContracts : [],
    dailyMerchantBought: parsed.dailyMerchantBought ?? {},
    dailyMerchantLocked: parsed.dailyMerchantLocked ?? {},
    bankDeposit: parsed.bankDeposit ?? 0,
    bankLoans: Array.isArray(parsed.bankLoans) ? parsed.bankLoans : [],
    joinedAlchemistGuild: parsed.joinedAlchemistGuild ?? false,
    joinedMerchantsGuild: parsed.joinedMerchantsGuild ?? false,
    manorHerbGardenLevel: parsed.manorHerbGardenLevel ?? 0,
    manorOrchardLevel: parsed.manorOrchardLevel ?? 0,
    logisticsWagonLevel: parsed.logisticsWagonLevel ?? 1,
    pendingShipments: Array.isArray(parsed.pendingShipments) ? parsed.pendingShipments : [],
    unlockedSalesNodes:
      Array.isArray(parsed.unlockedSalesNodes) && parsed.unlockedSalesNodes.length > 0
        ? parsed.unlockedSalesNodes
        : ['basic_bakery'],
    academyCoursesCompleted: Array.isArray(parsed.academyCoursesCompleted) ? parsed.academyCoursesCompleted : [],
    worldPhaseOverride: parsed.worldPhaseOverride ?? null,
    location: loc,
    ownedHouses: mergedHouses,
    hasCountryMap: parsed.hasCountryMap ?? false,
    hasWorldMap: parsed.hasWorldMap ?? false,
    drops: {
      slime_gel: parsed.drops?.slime_gel ?? 0,
      shadow_core: parsed.drops?.shadow_core ?? 0,
      golem_shard: parsed.drops?.golem_shard ?? 0,
      wyvern_scale: parsed.drops?.wyvern_scale ?? 0,
      astral_feather: parsed.drops?.astral_feather ?? 0,
    },
    equipped: parsed.equipped ?? { weapon: null, armor: null, accessory: null },
    shop: activeTownShop,
    shopsByTown,
    townDungeons: mergedDungeons,
    visitedTowns: Array.isArray(parsed.visitedTowns) && parsed.visitedTowns.length > 0 ? parsed.visitedTowns : [town],
    manorsByTown: parsed.manorsByTown ?? {},
    dailyBlessingDay: parsed.dailyBlessingDay ?? 0,
    fishCatchCount: parsed.fishCatchCount ?? 0,
    clearedRanks: Array.isArray(parsed.clearedRanks) ? parsed.clearedRanks : [],
    strollsCompleted: parsed.strollsCompleted ?? 0,
    wildernessExplored: parsed.wildernessExplored ?? 0,
    mainQuestIndex: parsed.mainQuestIndex ?? 0,
    acceptedSideQuests: Array.isArray(parsed.acceptedSideQuests) ? parsed.acceptedSideQuests : [],
    claimedSideQuests: Array.isArray(parsed.claimedSideQuests) ? parsed.claimedSideQuests : [],
  };
}

export function loadLocalSave(): SaveState | null {
  try {
    const raw = localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return null;
    return normalizeSaveState(JSON.parse(raw));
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
    return normalizeSaveState(JSON.parse(text));
  } catch {
    return null;
  }
}

// ── Google Drive AppData Cloud Sync (GIS OAuth2 + drive.appdata) ─────

let gisLoadPromise: Promise<void> | null = null;

export function loadGisScript(): Promise<void> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.reject(new Error('Browser environment required for Google Sign-In.'));
  }
  if (window.google?.accounts?.oauth2) {
    return Promise.resolve();
  }
  if (gisLoadPromise) {
    return gisLoadPromise;
  }

  gisLoadPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${GIS_SCRIPT_URL}"]`);
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener(
        'error',
        () => {
          gisLoadPromise = null;
          reject(new Error('Failed to load Google Identity Services script.'));
        },
        { once: true }
      );
      return;
    }

    const script = document.createElement('script');
    script.src = GIS_SCRIPT_URL;
    script.async = true;
    script.defer = true;
    script.onload = () => {
      if (window.google?.accounts?.oauth2) {
        resolve();
      } else {
        gisLoadPromise = null;
        reject(new Error('Google OAuth2 client unavailable after script load.'));
      }
    };
    script.onerror = () => {
      gisLoadPromise = null;
      reject(new Error('Unable to load Google Identity Services. Check network or ad-blocker.'));
    };
    document.head.appendChild(script);
  });

  return gisLoadPromise;
}

export async function requestDriveToken(
  options?: { prompt?: '' | 'consent' | 'select_account' }
): Promise<string> {
  await loadGisScript();
  const oauth2 = window.google?.accounts?.oauth2;
  if (!oauth2) {
    throw new Error('Google OAuth2 client failed to initialize.');
  }

  return new Promise<string>((resolve, reject) => {
    try {
      const tokenClient = oauth2.initTokenClient({
        client_id: DEFAULT_GOOGLE_CLIENT_ID,
        scope: DRIVE_SCOPE,
        callback: (response) => {
          if (response.error) {
            reject(new Error(response.error_description || `Google OAuth error: ${response.error}`));
            return;
          }
          if (!response.access_token) {
            reject(new Error('No access token returned by Google OAuth.'));
            return;
          }
          resolve(response.access_token);
        },
        error_callback: (err) => {
          reject(new Error(err?.message || `Google Sign-In popup closed (${err?.type ?? 'cancelled'}).`));
        },
      });
      tokenClient.requestAccessToken({ prompt: options?.prompt ?? '' });
    } catch (err) {
      reject(err instanceof Error ? err : new Error('Failed to launch Google OAuth sign-in.'));
    }
  });
}

export function revokeDriveToken(accessToken: string): Promise<void> {
  return new Promise<void>((resolve) => {
    const revoke = window.google?.accounts?.oauth2?.revoke;
    if (!accessToken || !revoke) {
      resolve();
      return;
    }
    try {
      revoke(accessToken, () => resolve());
    } catch {
      resolve();
    }
  });
}

async function findCloudSaveFileId(accessToken: string): Promise<{ id: string; modifiedTime?: string } | null> {
  const query = encodeURIComponent(`name='${DRIVE_SAVE_FILENAME}' and trashed=false`);
  const url = `${DRIVE_FILES_API}?spaces=appDataFolder&fields=files(id,name,modifiedTime)&q=${query}&pageSize=5`;

  const response = await fetch(url, {
    method: 'GET',
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error('TOKEN_EXPIRED');
    }
    const detail = await response.text().catch(() => '');
    throw new Error(`Drive lookup failed (${response.status}): ${detail || response.statusText}`);
  }

  const data = (await response.json()) as {
    files?: Array<{ id?: string; modifiedTime?: string }>;
  };

  if (!data.files || data.files.length === 0) return null;

  const sorted = [...data.files].sort((a, b) =>
    (b.modifiedTime ?? '').localeCompare(a.modifiedTime ?? '')
  );
  const top = sorted[0];
  return top?.id ? { id: top.id, modifiedTime: top.modifiedTime } : null;
}

export async function uploadSaveToDrive(
  accessToken: string,
  save: SaveState
): Promise<{ fileId: string; syncedAt: number }> {
  const existing = await findCloudSaveFileId(accessToken);
  const syncedAt = Date.now();
  const payload = JSON.stringify({ ...save, updatedAt: syncedAt }, null, 2);

  if (existing) {
    const patchUrl = `${DRIVE_UPLOAD_API}/${encodeURIComponent(existing.id)}?uploadType=media`;
    const res = await fetch(patchUrl, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json; charset=UTF-8',
      },
      body: payload,
    });
    if (!res.ok) {
      if (res.status === 401) throw new Error('TOKEN_EXPIRED');
      const detail = await res.text().catch(() => '');
      throw new Error(`Drive upload failed (${res.status}): ${detail || res.statusText}`);
    }
    const updated = (await res.json()) as { id?: string };
    return { fileId: updated.id ?? existing.id, syncedAt };
  }

  const boundary = `pantheon_chronicle_boundary_${Date.now()}`;
  const metadata = JSON.stringify({
    name: DRIVE_SAVE_FILENAME,
    parents: ['appDataFolder'],
    mimeType: 'application/json',
  });

  const multipartBody = [
    `--${boundary}`,
    'Content-Type: application/json; charset=UTF-8',
    '',
    metadata,
    `--${boundary}`,
    'Content-Type: application/json; charset=UTF-8',
    '',
    payload,
    `--${boundary}--`,
  ].join('\r\n');

  const createRes = await fetch(`${DRIVE_UPLOAD_API}?uploadType=multipart&fields=id`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': `multipart/related; boundary=${boundary}`,
    },
    body: multipartBody,
  });

  if (!createRes.ok) {
    if (createRes.status === 401) throw new Error('TOKEN_EXPIRED');
    const detail = await createRes.text().catch(() => '');
    throw new Error(`Drive file creation failed (${createRes.status}): ${detail || createRes.statusText}`);
  }

  const created = (await createRes.json()) as { id?: string };
  if (!created.id) {
    throw new Error('Google Drive did not return a file ID after upload.');
  }
  return { fileId: created.id, syncedAt };
}

export async function downloadSaveFromDrive(
  accessToken: string
): Promise<{ save: SaveState | null; modifiedTime?: string }> {
  const existing = await findCloudSaveFileId(accessToken);
  if (!existing) {
    return { save: null };
  }

  const res = await fetch(`${DRIVE_FILES_API}/${encodeURIComponent(existing.id)}?alt=media`, {
    method: 'GET',
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!res.ok) {
    if (res.status === 401) throw new Error('TOKEN_EXPIRED');
    const detail = await res.text().catch(() => '');
    throw new Error(`Drive download failed (${res.status}): ${detail || res.statusText}`);
  }

  const rawText = await res.text();
  const parsed = normalizeSaveState(JSON.parse(rawText));
  if (!parsed) {
    throw new Error('Cloud save file is corrupted or incompatible.');
  }
  return { save: parsed, modifiedTime: existing.modifiedTime };
}
