/** Automatic app error reports. */
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../supabase';
import { raise } from './common';

export type { ClientErrorRow } from '../clientErrors';

/** Automatic app error reports of the last `days` days (newest first, at most 1000). */
export function useClientErrors(days: number) {
  return useQuery({
    queryKey: ['client-errors', days],
    refetchInterval: 60_000,
    queryFn: async () => {
      const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
      const { data, error } = await supabase.from('client_errors').select('*').gte('created_at', since).order('created_at', { ascending: false }).limit(1000);
      if (error) raise(error);
      return data ?? [];
    },
  });
}
