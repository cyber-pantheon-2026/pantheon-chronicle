import React, { useRef, useState } from 'react';
import {
  CheckCircle2,
  Cloud,
  CloudDownload,
  CloudUpload,
  Download,
  Loader2,
  LogOut,
  Upload,
  X,
} from 'lucide-react';
import { Locale, SaveState } from '../types';
import { Translations } from '../i18n';
import {
  DRIVE_SAVE_FILENAME,
  downloadSaveFromDrive,
  exportSaveAsJson,
  parseImportedSaveFile,
  requestDriveToken,
  revokeDriveToken,
  uploadSaveToDrive,
} from '../engine/cloudSave';

interface CloudSaveModalProps {
  t: Translations;
  locale: Locale;
  save: SaveState;
  onImport: (next: SaveState) => void;
  onClose: () => void;
}

const SYNC_TIME_KEY = 'cp-chronicle-last-drive-sync';

export const CloudSaveModal: React.FC<CloudSaveModalProps> = ({
  t,
  locale,
  save,
  onImport,
  onClose,
}) => {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [driveToken, setDriveToken] = useState<string | null>(null);
  const [busy, setBusy] = useState<'upload' | 'restore' | null>(null);
  const [notice, setNotice] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(() => {
    try {
      return localStorage.getItem(SYNC_TIME_KEY);
    } catch {
      return null;
    }
  });

  const copy =
    locale === 'en'
      ? {
          title: 'Google Drive Cloud Save',
          desc: `Back up and restore your adventure privately in your Google Drive AppData folder (${DRIVE_SAVE_FILENAME}). This game cannot access any of your other Drive files.`,
          connected: 'Connected to Google Drive',
          disconnected: 'Not signed in — will prompt Google Sign-In on sync',
          disconnectBtn: 'Disconnect',
          uploadBtn: 'Upload Backup to Google Drive',
          restoreBtn: 'Restore Save from Google Drive',
          uploading: 'Uploading to Google Drive...',
          restoring: 'Restoring from Google Drive...',
          lastSync: 'Last synced',
          uploadOk: 'Successfully backed up to Google Drive!',
          restoreOk: 'Restored latest save from Google Drive!',
          noCloudSave: 'No Pantheon Chronicle backup was found in your Google Drive AppData folder yet.',
          localHeading: 'Local JSON Backup (Optional)',
          localExport: 'Export Local .json',
          localImport: 'Import Local .json',
          localExported: 'Local JSON backup file downloaded.',
          localImported: 'Local JSON save imported!',
          localInvalid: 'Invalid save JSON file.',
        }
      : locale === 'ja'
      ? {
          title: 'Google Drive クラウドセーブ',
          desc: `冒険データを個人の Google Drive 専用 AppData フォルダ（${DRIVE_SAVE_FILENAME}）へ安全にバックアップ・復元します。他のファイルへは一切アクセスしません。`,
          connected: 'Google Drive に接続済み',
          disconnected: '未接続（同期時に Google サインイン画面が開きます）',
          disconnectBtn: '接続解除',
          uploadBtn: 'Google Drive へバックアップをアップロード',
          restoreBtn: 'Google Drive からセーブデータを復元',
          uploading: 'Google Drive へアップロード中...',
          restoring: 'Google Drive から復元中...',
          lastSync: '最終同期',
          uploadOk: 'Google Drive へのクラウドバックアップが完了しました！',
          restoreOk: 'Google Drive から最新のセーブデータを復元しました！',
          noCloudSave: 'Google Drive にまだ『星界神殿クロニクル』のバックアップが見つかりません。',
          localHeading: 'ローカル JSON バックアップ（任意）',
          localExport: 'ローカル .json 書き出し',
          localImport: 'ローカル .json 読み込み',
          localExported: 'ローカル JSON ファイルをダウンロードしました。',
          localImported: 'ローカル JSON セーブを読み込みました！',
          localInvalid: '無効なセーブファイルです。',
        }
      : {
          title: 'Google Drive 雲端存檔',
          desc: `將冒險進度私密備份至您個人 Google Drive 隱藏應用程式資料夾（${DRIVE_SAVE_FILENAME}），本遊戲完全無法存取您的其他雲端檔案。`,
          connected: '已連線至 Google Drive',
          disconnected: '尚未登入（點擊下方按鈕將開啟 Google 授權視窗）',
          disconnectBtn: '中斷連線',
          uploadBtn: '上傳備份至 Google Drive',
          restoreBtn: '從 Google Drive 還原存檔',
          uploading: '正在上傳至 Google Drive...',
          restoring: '正在從 Google Drive 讀取備份...',
          lastSync: '上次同步時間',
          uploadOk: '已成功上傳備份至 Google Drive！',
          restoreOk: '已從 Google Drive 還原最新冒險進度！',
          noCloudSave: '您的 Google Drive 尚未找到《神殿編年史》的雲端備份紀錄。',
          localHeading: '本機 JSON 備份（選用）',
          localExport: '匯出本機 .json 檔',
          localImport: '匯入本機 .json 檔',
          localExported: '已下載本機 JSON 備份檔。',
          localImported: '已成功匯入本機 JSON 存檔！',
          localInvalid: '存檔格式錯誤，無法匯入。',
        };

  const ensureToken = async (forcePrompt = false): Promise<string> => {
    if (driveToken && !forcePrompt) return driveToken;
    const token = await requestDriveToken({ prompt: forcePrompt ? 'consent' : '' });
    setDriveToken(token);
    return token;
  };

  const handleDriveUpload = async () => {
    setBusy('upload');
    setNotice(null);
    try {
      let token = await ensureToken(false);
      let result: { fileId: string; syncedAt: number };
      try {
        result = await uploadSaveToDrive(token, save);
      } catch (err) {
        if (err instanceof Error && err.message === 'TOKEN_EXPIRED') {
          token = await ensureToken(true);
          result = await uploadSaveToDrive(token, save);
        } else {
          throw err;
        }
      }
      const formatted = new Date(result.syncedAt).toLocaleString();
      setLastSyncedAt(formatted);
      try {
        localStorage.setItem(SYNC_TIME_KEY, formatted);
      } catch {
        // ignore
      }
      setNotice({ kind: 'ok', text: `${copy.uploadOk} (${formatted})` });
    } catch (err) {
      setNotice({
        kind: 'err',
        text: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setBusy(null);
    }
  };

  const handleDriveRestore = async () => {
    setBusy('restore');
    setNotice(null);
    try {
      let token = await ensureToken(false);
      let result: { save: SaveState | null; modifiedTime?: string };
      try {
        result = await downloadSaveFromDrive(token);
      } catch (err) {
        if (err instanceof Error && err.message === 'TOKEN_EXPIRED') {
          token = await ensureToken(true);
          result = await downloadSaveFromDrive(token);
        } else {
          throw err;
        }
      }

      if (!result.save) {
        setNotice({ kind: 'err', text: copy.noCloudSave });
        return;
      }

      onImport(result.save);
      const syncedStr = result.modifiedTime
        ? new Date(result.modifiedTime).toLocaleString()
        : new Date().toLocaleString();
      setLastSyncedAt(syncedStr);
      setNotice({ kind: 'ok', text: `${copy.restoreOk} (${syncedStr})` });
    } catch (err) {
      setNotice({
        kind: 'err',
        text: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setBusy(null);
    }
  };

  const handleDisconnect = async () => {
    if (driveToken) {
      await revokeDriveToken(driveToken);
      setDriveToken(null);
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const parsed = await parseImportedSaveFile(file);
    e.target.value = '';
    if (parsed) {
      onImport(parsed);
      setNotice({ kind: 'ok', text: copy.localImported });
    } else {
      setNotice({ kind: 'err', text: copy.localInvalid });
    }
  };

  return (
    <div className="modal-backdrop" data-testid="cloud-save-modal" onClick={onClose}>
      <div className="glass-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head-row">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Cloud size={20} color="#e7c278" />
            <h2 className="modal-title">{copy.title}</h2>
          </div>
          <button type="button" className="btn-icon-close" onClick={onClose} aria-label={t.close}>
            <X size={18} />
          </button>
        </div>

        <p className="modal-desc">{copy.desc}</p>

        {/* Connection status row */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.5rem',
            padding: '0.55rem 0.75rem',
            borderRadius: '8px',
            border: '1px solid var(--rule)',
            background: driveToken ? 'rgba(16, 185, 129, 0.14)' : 'rgba(255, 255, 255, 0.04)',
            marginBottom: '0.85rem',
            fontSize: '0.82rem',
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
            <CheckCircle2 size={14} color={driveToken ? '#34d399' : '#a78bfa'} />
            <span>{driveToken ? copy.connected : copy.disconnected}</span>
          </span>
          {driveToken && (
            <button type="button" className="btn-glass-sm" onClick={handleDisconnect}>
              <LogOut size={13} />
              <span>{copy.disconnectBtn}</span>
            </button>
          )}
        </div>

        {/* Primary Google Drive AppData Actions */}
        <div className="cloud-actions">
          <button
            type="button"
            className="btn-gold-lg"
            data-testid="drive-upload-btn"
            disabled={busy !== null}
            onClick={handleDriveUpload}
          >
            {busy === 'upload' ? <Loader2 size={16} className="spin" /> : <CloudUpload size={16} />}
            <span>{busy === 'upload' ? copy.uploading : copy.uploadBtn}</span>
          </button>

          <button
            type="button"
            className="btn-glass-lg"
            data-testid="drive-restore-btn"
            disabled={busy !== null}
            onClick={handleDriveRestore}
          >
            {busy === 'restore' ? <Loader2 size={16} className="spin" /> : <CloudDownload size={16} />}
            <span>{busy === 'restore' ? copy.restoring : copy.restoreBtn}</span>
          </button>
        </div>

        {lastSyncedAt && (
          <p className="modal-hint" style={{ marginTop: '0.6rem', marginBottom: 0 }}>
            {copy.lastSync}: {lastSyncedAt}
          </p>
        )}

        {notice && (
          <div
            className="toast-inline"
            style={
              notice.kind === 'err'
                ? { borderColor: 'rgba(248, 113, 113, 0.6)', color: '#fecaca' }
                : undefined
            }
          >
            {notice.text}
          </div>
        )}

        {/* Secondary Local JSON Fallback Section */}
        <div
          style={{
            marginTop: '1.1rem',
            paddingTop: '0.9rem',
            borderTop: '1px solid var(--rule)',
          }}
        >
          <p className="modal-hint" style={{ marginTop: 0, marginBottom: '0.55rem' }}>
            {copy.localHeading}
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.55rem' }}>
            <button
              type="button"
              className="btn-glass-sm"
              data-testid="local-export-json-btn"
              onClick={() => {
                exportSaveAsJson(save);
                setNotice({ kind: 'ok', text: copy.localExported });
              }}
            >
              <Download size={14} />
              <span>{copy.localExport}</span>
            </button>

            <input ref={fileRef} type="file" accept=".json" hidden onChange={handleImportFile} />
            <button
              type="button"
              className="btn-glass-sm"
              data-testid="local-import-json-btn"
              onClick={() => fileRef.current?.click()}
            >
              <Upload size={14} />
              <span>{copy.localImport}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
