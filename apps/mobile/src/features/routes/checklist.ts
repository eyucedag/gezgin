import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { requireSupabase } from '../../lib/supabase';

export type ChecklistItem = { id: string; text: string; done: boolean; position: number; list_id: string | null };
export type Checklist = { id: string; title: string; position: number; items: ChecklistItem[] };

const key = (routeId: string) => ['route-checklist', routeId] as const;

/** Pure: lists in order, each with its items in order. */
export function groupChecklists(lists: readonly Omit<Checklist, 'items'>[], items: readonly ChecklistItem[]): Checklist[] {
  return [...lists]
    .sort((a, b) => a.position - b.position)
    .map((l) => ({ ...l, items: items.filter((i) => i.list_id === l.id).sort((a, b) => a.position - b.position) }));
}

/** A route's checklists with their items. */
export function useChecklists(routeId: string) {
  return useQuery({
    queryKey: key(routeId),
    queryFn: async (): Promise<Checklist[]> => {
      const sb = requireSupabase();
      const [lists, items] = await Promise.all([
        sb.from('route_checklists').select('id, title, position').eq('route_id', routeId),
        sb.from('route_checklist_items').select('id, text, done, position, list_id').eq('route_id', routeId),
      ]);
      if (lists.error) throw lists.error;
      if (items.error) throw items.error;
      return groupChecklists(lists.data ?? [], items.data ?? []);
    },
  });
}

/** Lists: add, rename, delete. Items: add, edit, check / uncheck (optimistic), delete (optimistic). */
export function useChecklistActions(routeId: string) {
  const qc = useQueryClient();
  const refresh = () => qc.invalidateQueries({ queryKey: key(routeId) });
  const patchItems = (fn: (i: ChecklistItem[]) => ChecklistItem[]) =>
    qc.setQueryData<Checklist[]>(key(routeId), (old) => old?.map((l) => ({ ...l, items: fn(l.items) })));
  const ok = ({ error }: { error: unknown }) => {
    if (error) throw error;
  };
  const sb = () => requireSupabase();
  const addList = useMutation({ mutationFn: async (title: string) => ok(await sb().rpc('add_route_checklist', { p_route: routeId, p_title: title })), onSettled: refresh });
  const renameList = useMutation({ mutationFn: async (v: { id: string; title: string }) => ok(await sb().rpc('rename_route_checklist', { p_id: v.id, p_title: v.title })), onSettled: refresh });
  const removeList = useMutation({ mutationFn: async (id: string) => ok(await sb().rpc('delete_route_checklist', { p_id: id })), onSettled: refresh });
  const add = useMutation({ mutationFn: async (v: { listId: string; text: string }) => ok(await sb().rpc('add_route_checklist_list_item', { p_list: v.listId, p_text: v.text })), onSettled: refresh });
  const edit = useMutation({
    mutationFn: async (v: { id: string; text: string }) => ok(await sb().rpc('edit_route_checklist_item', { p_id: v.id, p_text: v.text })),
    onMutate: (v) => patchItems((items) => items.map((i) => (i.id === v.id ? { ...i, text: v.text.trim() } : i))),
    onSettled: refresh,
  });
  const toggle = useMutation({
    mutationFn: async (v: { id: string; done: boolean }) => ok(await sb().rpc('set_route_checklist_item', { p_id: v.id, p_done: v.done })),
    onMutate: (v) => patchItems((items) => items.map((i) => (i.id === v.id ? { ...i, done: v.done } : i))),
    onSettled: refresh,
  });
  const remove = useMutation({
    mutationFn: async (id: string) => ok(await sb().rpc('delete_route_checklist_item', { p_id: id })),
    onMutate: (id) => patchItems((items) => items.filter((i) => i.id !== id)),
    onSettled: refresh,
  });
  return { addList, renameList, removeList, add, edit, toggle, remove };
}
