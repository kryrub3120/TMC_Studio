/**
 * The open squad and club, live: the database announces what changed and this
 * reads it again. In the open project one person draws; the others watch.
 */
import { useEffect } from 'react';
import { isSupabaseEnabled, supabase } from '../../lib/supabase';
import { takeEditing } from '../../lib/club';
import { fieldAnnouncer, openLive } from '../../lib/liveChannel';
import { deviceId } from '../../lib/sharedProject';
import { useBoardStore } from '../../store';
import { useAuthStore } from '../../store/useAuthStore';
import { activeSquad, useClubStore } from '../../store/useClubStore';
import { useLiveStore } from '../../store/useLiveStore';
import { reloadSquad } from '../../store/squadSync';

/** The lease on drawing lasts a minute. */
const RENEW_MS = 20_000;

export function useLive() {
  const userId = useAuthStore((s) => (s.isAuthenticated ? s.user?.id : undefined));
  const orgId = useClubStore((s) => s.club?.id);
  const squadId = useClubStore((s) => activeSquad(s)?.id);
  const projectId = useBoardStore((s) => s.cloudProjectId);
  // Plans are written field by field, by everybody at once: no one holds them.
  const drawn = useBoardStore((s) => s.cloudProjects.some((p) =>
    p.id === s.cloudProjectId && Boolean(p.organization_id) && p.document.projectType !== 'session'));

  useEffect(() => {
    if (!userId || !orgId || !isSupabaseEnabled() || !supabase) return;
    const client = supabase;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const project = ({ payload }: { payload: { id: string } }) => {
      if (payload.id === useBoardStore.getState().cloudProjectId) void useBoardStore.getState().refreshFromCloud();
      clearTimeout(timer);
      timer = setTimeout(() => void useBoardStore.getState().fetchCloudProjects(), 500);
    };
    const editing = ({ payload }: { payload: { id: string; user: string; device: string; until: string } }) => {
      if (payload.id !== useBoardStore.getState().cloudProjectId) return;
      if (payload.user === userId && payload.device === deviceId()) useLiveStore.getState().draw();
      else if (Date.parse(payload.until) > Date.now()) useLiveStore.getState().watch(payload.id, payload.user);
    };
    const squad = ({ payload }: { payload: { by: string | null } }) => {
      if (payload.by !== userId) void reloadSquad();
    };
    const listen = (topic: string) =>
      client.channel(topic, { config: { private: true, presence: { key: deviceId() } } })
        .on('broadcast', { event: 'project' }, project)
        .on('broadcast', { event: 'editing' }, editing)
        .on('broadcast', { event: 'squad' }, squad);
    // Back after a break: what changed meanwhile was announced to nobody here.
    const catchUp = () => {
      void useBoardStore.getState().refreshFromCloud();
      void useBoardStore.getState().fetchCloudProjects();
    };
    const org = openLive(client, () => listen(`org:${orgId}`), catchUp);
    // Who is writing where: the field is theirs until they leave it.
    const staff = squadId ? openLive(client, () => {
      const channel = listen(`squad:${squadId}`);
      return channel.on('presence', { event: 'sync' }, () => {
        const busy: Record<string, string> = {};
        for (const [device, entries] of Object.entries(channel.presenceState<{ field: string; user: string }>())) {
          const last = entries[entries.length - 1];
          if (device !== deviceId() && last?.field) busy[last.field] = last.user;
        }
        useLiveStore.setState({ busy });
      });
    }, () => {
      writing.forget();
      catchUp();
      void reloadSquad();
    }) : undefined;
    const writing = fieldAnnouncer((name) => void (name
      ? staff?.current()?.track({ field: name, user: userId })
      : staff?.current()?.untrack()));
    const field = (event: Event) => (event.target as HTMLElement).dataset?.planField;
    const enter = (event: FocusEvent) => {
      const name = field(event);
      if (name) writing.want(name);
    };
    const leave = (event: FocusEvent) => {
      if (field(event)) writing.want(null);
    };
    document.addEventListener('focusin', enter);
    document.addEventListener('focusout', leave);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('focusin', enter);
      document.removeEventListener('focusout', leave);
      useLiveStore.setState({ busy: {} });
      writing.stop();
      org.close();
      staff?.close();
    };
  }, [userId, orgId, squadId]);

  // The first one to open a club board or drill draws it.
  useEffect(() => {
    useLiveStore.getState().draw();
    if (!userId || !projectId || !drawn) return;
    const take = async () => {
      if (document.hidden || useLiveStore.getState().watching) return;
      const who = await takeEditing(projectId, deviceId());
      if (who && who !== userId && useBoardStore.getState().cloudProjectId === projectId) {
        useLiveStore.getState().watch(projectId, who);
      }
    };
    void take();
    const timer = setInterval(() => void take(), RENEW_MS);
    return () => clearInterval(timer);
  }, [userId, projectId, drawn]);
}
