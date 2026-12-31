import { FolderForm } from './FolderForm.js';
import { useTranslation } from './i18n.js';

interface FolderOptionsModalProps {
  isOpen: boolean;
  folderName: string;
  folderColor: string;
  onClose: () => void;
  onSave: (name: string, color: string) => void;
}

export function FolderOptionsModal({ isOpen, folderName, folderColor, onClose, onSave }: FolderOptionsModalProps) {
  const { t } = useTranslation();
  if (!isOpen) return null;
  return (
    <FolderForm title={t('folders.optionsTitle')} action={t('folders.save')} name={folderName} color={folderColor}
      onClose={onClose} onSave={onSave} />
  );
}
