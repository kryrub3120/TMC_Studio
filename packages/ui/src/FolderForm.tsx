/** The name and the colour of a folder: a new one, or one being changed. */

import { useState, type FormEvent } from 'react';
import { Dialog } from './Dialog.js';
import { FolderColorPicker } from './FolderColorPicker.js';
import { INPUT, LABEL, PRIMARY } from './dialogStyles.js';
import { useTranslation } from './i18n.js';

interface FolderFormProps {
  title: string;
  action: string;
  name?: string;
  color?: string;
  onClose: () => void;
  onSave: (name: string, color: string) => void;
}

export function FolderForm({ title, action, name: before = '', color: colorBefore = '#3b82f6', onClose, onSave }: FolderFormProps) {
  const { t } = useTranslation();
  const [name, setName] = useState(before);
  const [color, setColor] = useState(colorBefore);
  const save = (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim()) return;
    onSave(name.trim(), color);
    onClose();
  };
  return (
    <Dialog title={title} hasInput onClose={onClose}>
      <form onSubmit={save} className="flex flex-col gap-5">
        <label className={LABEL}>
          {t('folders.name')}
          <input type="text" data-autofocus="" value={name} maxLength={100} placeholder={t('folders.placeholder')}
            onChange={(event) => setName(event.target.value)} className={`${INPUT} font-normal`} />
        </label>
        <div role="group" aria-labelledby="folder-color-label" className="flex flex-col gap-2">
          <span id="folder-color-label" className="text-sm font-semibold text-text">{t('folders.color')}</span>
          <FolderColorPicker currentColor={color} onSelectColor={setColor} />
        </div>
        <button type="submit" disabled={!name.trim()} className={PRIMARY}>{action}</button>
      </form>
    </Dialog>
  );
}
