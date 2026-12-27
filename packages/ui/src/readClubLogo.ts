/** A file the coach picked as the badge of the club, made small enough for the account settings. */
const TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'];
export const LOGO_MAX_BYTES = 5 * 1024 * 1024;
/** Four times the space on the page, so that it prints sharp. */
const MAX_WIDTH = 520;
const MAX_HEIGHT = 172;

export type LogoProblem = 'type' | 'size' | 'read';

/** A vector badge is drawn as large as allowed; a picture is only made smaller. */
export function logoSize(width: number, height: number, vector: boolean): [number, number] {
  const scale = Math.min(MAX_WIDTH / width, MAX_HEIGHT / height, vector ? Number.POSITIVE_INFINITY : 1);
  return [Math.max(1, Math.round(width * scale)), Math.max(1, Math.round(height * scale))];
}

export function logoProblem(file: { type: string; size: number }): LogoProblem | undefined {
  if (!TYPES.includes(file.type)) return 'type';
  if (file.size > LOGO_MAX_BYTES) return 'size';
  return undefined;
}

export async function readClubLogo(file: File): Promise<{ data: string } | { problem: LogoProblem }> {
  const problem = logoProblem(file);
  if (problem) return { problem };
  const url = URL.createObjectURL(file);
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image();
      element.onload = () => resolve(element);
      element.onerror = () => reject(new Error('Image not loaded'));
      element.src = url;
    });
    const [width, height] = logoSize(image.naturalWidth || 300, image.naturalHeight || 300, file.type === 'image/svg+xml');
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    canvas.getContext('2d')!.drawImage(image, 0, 0, width, height);
    return { data: canvas.toDataURL('image/png') };
  } catch {
    return { problem: 'read' };
  } finally {
    URL.revokeObjectURL(url);
  }
}
