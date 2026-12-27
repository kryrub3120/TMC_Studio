import { useClubStore } from '../../store/useClubStore';
import { useLiveStore } from '../../store/useLiveStore';

/** A plan field somebody else is writing in: its name for `data-plan-field` and who has it. */
export function useFieldLock(date: string | undefined) {
  const busy = useLiveStore((s) => s.busy);
  const people = useClubStore((s) => s.people);
  return (key: string) => {
    const field = `${date ?? ''}:${key}`;
    const user = busy[field];
    return { field, who: user ? people[user] ?? '…' : undefined };
  };
}
