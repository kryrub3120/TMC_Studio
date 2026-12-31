import { FolderForm } from './FolderForm.js';
import { useTranslation } from './i18n.js';

interface CreateFolderModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreate: (name: string, color: string) => void;
}

export function CreateFolderModal({ isOpen, onClose, onCreate }: CreateFolderModalProps) {
  const { t } = useTranslation();
  if (!isOpen) return null;
  return <FolderForm title={t('folders.createTitle')} action={t('folders.create')} onClose={onClose} onSave={onCreate} />;
}
