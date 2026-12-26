import React, { useRef, useState } from 'react';
import { Cloud, Download, Upload, X } from 'lucide-react';
import { SaveState } from '../types';
import { Translations } from '../i18n';
import { exportSaveAsJson, parseImportedSaveFile } from '../engine/cloudSave';

interface CloudSaveModalProps {
  t: Translations;
  save: SaveState;
  onImport: (next: SaveState) => void;
  onClose: () => void;
}

export const CloudSaveModal: React.FC<CloudSaveModalProps> = ({ t, save, onImport, onClose }) => {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const parsed = await parseImportedSaveFile(file);
    e.target.value = '';
    if (parsed) {
      onImport(parsed);
      setNotice(t.cloudImportedMsg);
    }
  };

  return (
    <div className="modal-backdrop" data-testid="cloud-save-modal" onClick={onClose}>
      <div className="glass-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head-row">
          <h2 className="modal-title">{t.cloudTitle}</h2>
          <button type="button" className="btn-icon-close" onClick={onClose} aria-label={t.close}>
            <X size={18} />
          </button>
        </div>

        <p className="modal-desc">{t.cloudDesc}</p>

        <div className="cloud-actions">
          <button
            type="button"
            className="btn-gold-lg"
            onClick={() => {
              exportSaveAsJson(save);
              setNotice(t.cloudSavedMsg);
            }}
          >
            <Download size={16} />
            <span>{t.cloudExportJson}</span>
          </button>

          <input ref={fileRef} type="file" accept=".json" hidden onChange={handleImport} />
          <button type="button" className="btn-glass-lg" onClick={() => fileRef.current?.click()}>
            <Upload size={16} />
            <span>{t.cloudImportJson}</span>
          </button>

          <button
            type="button"
            className="btn-glass-lg"
            onClick={() => {
              exportSaveAsJson(save);
              setNotice(t.cloudDriveNote);
            }}
          >
            <Cloud size={16} />
            <span>{t.cloudDriveBtn}</span>
          </button>
        </div>

        <p className="modal-hint">{t.cloudDriveNote}</p>
        {notice && <div className="toast-inline">{notice}</div>}
      </div>
    </div>
  );
};
