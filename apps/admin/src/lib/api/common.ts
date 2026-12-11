/** Shared helpers, admin roles and the audit log. */
import type { Database } from '@gezgin/shared/src/database.types';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../supabase';

export type Tables = Database['public']['Tables'];

export const raise = (error: unknown): never => {
  throw error;
};

export function useRoles(userId: string | undefined) {
  return useQuery({
    queryKey: ['roles', userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase.from('user_roles').select('role').eq('user_id', userId ?? '');
      if (error) raise(error);
      return (data ?? []).map((r) => r.role);
    },
  });
}

export function useLogs() {
  return useQuery({
    queryKey: ['logs'],
    queryFn: async () => {
      const { data, error } = await supabase.from('moderation_logs').select('*').order('created_at', { ascending: false }).limit(200);
      if (error) raise(error);
      return data ?? [];
    },
  });
}

export const errorMessage = (e: unknown): string => {
  const err = e as { code?: string; message?: string } | null;
  if (err?.code === '42501') return 'Bu işlem için yetkin yok.';
  if (err?.code === 'P0409') return 'Bu başvuruyu başka bir yönetici inceliyor.';
  if (err?.code === '23514') return 'Geçersiz işlem (not gerekiyor ya da kayıt artık beklemiyor).';
  return 'Bir hata oluştu. Tekrar dene.';
};
