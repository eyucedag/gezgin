import { useQuery } from '@tanstack/react-query';
import { requireSupabase } from '../../lib/supabase';

/** Storage use (MB) so the owner can watch the free-tier quota (1 GB). Admin-only RPC. */
export function useStorageUsage() {
  return useQuery({
    queryKey: ['admin', 'storage'],
    staleTime: 10 * 60_000,
    queryFn: async () => {
      const { data, error } = await requireSupabase().rpc('admin_storage_usage');
      if (error) throw error;
      const rows = data ?? [];
      const totalMb = rows.reduce((a, r) => a + Number(r.megabytes), 0);
      const videoMb = Number(rows.find((r) => r.bucket === 'post-videos')?.megabytes ?? 0);
      return { rows, totalMb, videoMb };
    },
  });
}
