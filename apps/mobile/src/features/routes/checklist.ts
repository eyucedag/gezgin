import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { requireSupabase } from '../../lib/supabase';

export type ChecklistItem = { id: string; text: string; done: boolean; position: number };

const key = (routeId: string) => ['route-checklist', routeId] as const;

export function useChecklist(routeId: string) {
  return useQuery({
    queryKey: key(routeId),
    queryFn: async (): Promise<ChecklistItem[]> => {
      const { data, error } = await requireSupabase()
        .from('route_checklist_items')
        .select('id, text, done, position')
        .eq('route_id', routeId)
        .order('position');
      if (error) throw error;
      return data ?? [];
    },
  });
}

/** Add, check / uncheck and delete; checking updates the list at once (optimistic). */
export function useChecklistActions(routeId: string) {
  const qc = useQueryClient();
  const refresh = () => qc.invalidateQueries({ queryKey: key(routeId) });
  const add = useMutation({
    mutationFn: async (text: string) => {
      const { error } = await requireSupabase().rpc('add_route_checklist_item', { p_route: routeId, p_text: text });
      if (error) throw error;
    },
    onSettled: refresh,
  });
  const toggle = useMutation({
    mutationFn: async (v: { id: string; done: boolean }) => {
      const { error } = await requireSupabase().rpc('set_route_checklist_item', { p_id: v.id, p_done: v.done });
      if (error) throw error;
    },
    onMutate: (v) => {
      qc.setQueryData<ChecklistItem[]>(key(routeId), (old) => old?.map((i) => (i.id === v.id ? { ...i, done: v.done } : i)));
    },
    onSettled: refresh,
  });
  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await requireSupabase().rpc('delete_route_checklist_item', { p_id: id });
      if (error) throw error;
    },
    onMutate: (id) => {
      qc.setQueryData<ChecklistItem[]>(key(routeId), (old) => old?.filter((i) => i.id !== id));
    },
    onSettled: refresh,
  });
  return { add, toggle, remove };
}
