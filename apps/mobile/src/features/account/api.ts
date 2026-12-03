import { useMutation } from '@tanstack/react-query';
import { File, Paths } from 'expo-file-system';
import { Share } from 'react-native';
import { unregisterThisDevice } from '../push/push';
import { requireSupabase } from '../../lib/supabase';

/** Builds my data as a JSON file and hands it to the system viewer (share/save from there). */
export function useExportMyData() {
  return useMutation({
    mutationFn: async () => {
      const { data, error } = await requireSupabase().rpc('export_my_data');
      if (error) throw error;
      const text = JSON.stringify(data, null, 2);
      const day = new Date().toISOString().slice(0, 10);
      try {
        const file = new File(Paths.cache, `gezgin-verilerim-${day}.json`);
        file.create({ overwrite: true });
        file.write(text);
        await File.preview(file, { mimeType: 'application/json' });
      } catch {
        // No viewer for JSON (or preview unsupported): share as text instead.
        await Share.share({ message: text });
      }
    },
  });
}

/** Deletes my account on the server (files, photos, Auth user), then clears the local session. */
export function useDeleteAccount() {
  return useMutation({
    mutationFn: async () => {
      const sb = requireSupabase();
      const { data, error } = await sb.functions.invoke('delete-account', { body: { confirm: 'DELETE' } });
      if (error) throw error;
      if (!(data as { deleted?: boolean } | null)?.deleted) throw new Error('delete_failed');
      // The Auth user is gone (its push tokens with it): only local state remains to clear.
      await unregisterThisDevice().catch(() => undefined);
      await sb.auth.signOut({ scope: 'local' });
    },
  });
}
