/** App settings (limits and thresholds). */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../supabase';
import { raise } from './common';

export function useSettings() {
  return useQuery({
    queryKey: ['settings'],
    queryFn: async () => {
      const { data, error } = await supabase.from('app_settings').select('key, value, updated_at').order('key');
      if (error) raise(error);
      return data ?? [];
    },
  });
}

export function useSetSetting() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (v: { key: string; value: number }) => {
      const { error } = await supabase.rpc('admin_set_setting', { p_key: v.key, p_value: v.value });
      if (error) raise(error);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['settings'] }),
  });
}
