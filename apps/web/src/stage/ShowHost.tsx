/** Opens the 2.5D show over the board; its code loads only when it is needed. */

import { lazy, Suspense, useCallback, useState } from 'react';
import { useEntitlements } from '../hooks/useEntitlements';
import { useBoardStore } from '../store';
import { usePlaybackStore } from '../store/usePlaybackStore';
import { useUIStore } from '../store/useUIStore';
import { buildShow } from './buildShow';

const AnimationShow = lazy(() => import('./AnimationShow'));

interface ShowHostProps {
  hiddenIds: ReadonlySet<string>;
  onSignIn: () => void;
  onSeePro: () => void;
}

export function ShowHost(props: ShowHostProps) {
  const open = usePlaybackStore((s) => s.isShowOpen);
  return open ? <OpenShow {...props} /> : null;
}

function OpenShow({ hiddenIds, onSignIn, onSeePro }: ShowHostProps) {
  // The show is a picture of the document at the moment it was opened.
  const [show] = useState(() => {
    const { document, currentStepIndex, elements } = useBoardStore.getState();
    const { layerVisibility, stepDuration } = useUIStore.getState();
    return buildShow({ document, currentStepIndex, elements, layers: layerVisibility, hiddenIds, stepDuration, mark: true });
  });
  const { can } = useEntitlements();
  const [name] = useState(() => useBoardStore.getState().document.name);
  // For a picture the show waits at the step the coach is looking at.
  const [still] = useState(() => (usePlaybackStore.getState().isStill ? useBoardStore.getState().currentStepIndex : undefined));
  const [loop] = useState(() => useUIStore.getState().isLooping);
  const close = useCallback(() => usePlaybackStore.getState().setShowOpen(false), []);
  return (
    <Suspense fallback={null}>
      <AnimationShow show={show} name={name} loop={loop} still={still} onClose={close}
        canSave={can('exportAnimation') === true} canSave25D={can('export25D') === true}
        onSignIn={() => { close(); onSignIn(); }} onSeePro={() => { close(); onSeePro(); }} />
    </Suspense>
  );
}
