import { BUDGET_CATEGORIES, type BudgetCategory } from '@gezgin/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { requireSupabase } from '../../lib/supabase';
import { routeKeys } from './api';

export type BudgetItem = { id: string; category: BudgetCategory; title: string; amount: number; stop_name: string | null };

/**
 * Turkish: "1.250,50", "1250.5", "1 250" → number. English: "1,250.50", "1250.5" → number.
 * null when not a valid non-negative amount.
 */
export function parseAmount(input: string, language = 'tr'): number | null {
  let s = input.replace(/[\s₺]/g, '');
  if (s === '') return null;
  if (language !== 'tr') s = /^\d{1,3}(,\d{3})+(\.\d+)?$/.test(s) ? s.replace(/,/g, '') : s.replace(',', '.');
  else if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return null;
  const n = Number(s);
  return n <= 10_000_000 ? n : null;
}

export type BudgetSummary = { total: number; byCategory: { category: BudgetCategory; amount: number }[]; perPerson: number | null };

export function summarize(items: BudgetItem[], people: number | null | undefined): BudgetSummary {
  const total = items.reduce((a, i) => a + i.amount, 0);
  const byCategory = BUDGET_CATEGORIES.map((category) => ({ category, amount: items.filter((i) => i.category === category).reduce((a, i) => a + i.amount, 0) })).filter(
    (c) => c.amount > 0,
  );
  return { total, byCategory, perPerson: people && people > 1 ? total / people : null };
}

const key = (routeId: string) => ['route-budget', routeId] as const;

export function useBudget(routeId: string) {
  return useQuery({
    queryKey: key(routeId),
    queryFn: async (): Promise<BudgetItem[]> => {
      const { data, error } = await requireSupabase()
        .from('route_budget_items')
        .select('id, category, title, amount, stop_name')
        .eq('route_id', routeId)
        .order('created_at');
      if (error) throw error;
      return (data ?? []).map((r) => ({ ...r, amount: Number(r.amount) }));
    },
  });
}

export function useBudgetActions(routeId: string) {
  const qc = useQueryClient();
  const refresh = () => qc.invalidateQueries({ queryKey: key(routeId) });
  const save = useMutation({
    mutationFn: async (v: { id: string | null; category: BudgetCategory; title: string; amount: number; stopName: string | null }) => {
      // A new item has no id; the RPC takes null (generated types cannot express a nullable argument).
      const args = { p_id: v.id, p_route: routeId, p_category: v.category, p_title: v.title, p_amount: v.amount, p_stop_name: v.stopName ?? '' };
      const { error } = await requireSupabase().rpc('save_route_budget_item', args as typeof args & { p_id: string });
      if (error) throw error;
    },
    onSettled: refresh,
  });
  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await requireSupabase().rpc('delete_route_budget_item', { p_id: id });
      if (error) throw error;
    },
    onSettled: refresh,
  });
  const setPeople = useMutation({
    mutationFn: async (count: number | null) => {
      const args = { p_route: routeId, p_count: count };
      const { error } = await requireSupabase().rpc('set_route_people', args as typeof args & { p_count: number });
      if (error) throw error;
    },
    onSettled: () => qc.invalidateQueries({ queryKey: routeKeys.one(routeId) }),
  });
  return { save, remove, setPeople };
}
