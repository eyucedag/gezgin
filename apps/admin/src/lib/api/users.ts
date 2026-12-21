/** User search, roles and account actions. */
import type { Database } from '@gezgin/shared/src/database.types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../supabase';
import { raise } from './common';

export type UserRow = Database['public']['Functions']['admin_find_users']['Returns'][number];

export function useFindUsers(query: string) {
  return useQuery({
    queryKey: ['users', query],
    queryFn: async (): Promise<UserRow[]> => {
      const { data, error } = await supabase.rpc('admin_find_users', { p_query: query });
      if (error) raise(error);
      return data ?? [];
    },
  });
}

export function useUserAction() {
  const qc = useQueryClient();
  return useMutation({
    meta: { toast: true },
    mutationFn: async (
      v: { kind: 'moderator'; userId: string; on: boolean } | { kind: 'verified'; userId: string; on: boolean; note: string } | { kind: 'reinstate'; userId: string },
    ) => {
      const { error } =
        v.kind === 'moderator'
          ? v.on
            ? await supabase.rpc('assign_role', { target_user: v.userId, new_role: 'moderator' })
            : await supabase.rpc('revoke_role', { target_user: v.userId, old_role: 'moderator' })
          : v.kind === 'verified'
            ? await supabase.rpc('mod_set_verified', { p_user: v.userId, p_verified: v.on, p_note: v.note })
            : await supabase.rpc('admin_reinstate_user', { p_user: v.userId });
      if (error) raise(error);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['users'] }),
  });
}
