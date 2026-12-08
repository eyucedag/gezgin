import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { splitDate } from '../../components/ui/DateField';
import { requireSupabase } from '../../lib/supabase';
import { useAuthStore } from '../auth/authStore';

const maintenanceSchema = z.object({ id: z.uuid(), done_on: z.string(), note: z.string() });
export const equipmentSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  notes: z.string(),
  next_maintenance_on: z.string().nullable(),
  equipment_maintenance: z.array(maintenanceSchema),
});
export type Equipment = z.infer<typeof equipmentSchema>;
export type Maintenance = z.infer<typeof maintenanceSchema>;

const KEY = ['equipment'] as const;
const SELECT = 'id, name, notes, next_maintenance_on, equipment_maintenance(id, done_on, note)';

/** "GG.AA.YYYY" ↔ "YYYY-MM-DD" (empty → null). */
export function toIso(display: string): string | null {
  const p = splitDate(display);
  return p ? `${p.y}-${String(p.m).padStart(2, '0')}-${String(p.d).padStart(2, '0')}` : null;
}
export function fromIso(iso: string | null): string {
  const m = iso ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso) : null;
  return m ? `${m[3]}.${m[2]}.${m[1]}` : '';
}

/** Days until the next maintenance (negative = overdue), null without a date. */
export function daysUntil(iso: string | null, today: Date = new Date()): number | null {
  if (!iso) return null;
  const [y, m, d] = iso.split('-').map(Number);
  const a = Date.UTC(y ?? 0, (m ?? 1) - 1, d ?? 1);
  const b = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.round((a - b) / 86_400_000);
}

/** My equipment, alphabetical; the maintenance log newest first. */
export function useEquipment() {
  const userId = useAuthStore((s) => s.session?.user.id);
  return useQuery({
    queryKey: KEY,
    enabled: userId !== undefined,
    queryFn: async () => {
      const { data, error } = await requireSupabase().from('equipment').select(SELECT).order('name');
      if (error) throw error;
      return z
        .array(equipmentSchema)
        .parse(data ?? [])
        .map((e) => ({ ...e, equipment_maintenance: [...e.equipment_maintenance].sort((a, b) => b.done_on.localeCompare(a.done_on)) }))
        .sort((a, b) => a.name.localeCompare(b.name, 'tr-TR'));
    },
  });
}

export function useEquipmentActions() {
  const qc = useQueryClient();
  const done = () => qc.invalidateQueries({ queryKey: KEY });
  const sb = () => requireSupabase();
  const ok = (r: { error: unknown }) => {
    if (r.error) throw r.error;
  };
  return {
    save: useMutation({
      mutationFn: async (e: { id?: string; name: string; notes: string; nextOn: string | null }) => {
        const row = { name: e.name.trim(), notes: e.notes.trim(), next_maintenance_on: e.nextOn };
        if (e.id) {
          ok(await sb().from('equipment').update(row).eq('id', e.id));
          return e.id;
        }
        const r = await sb().from('equipment').insert(row).select('id').single();
        ok(r);
        return r.data?.id ?? null;
      },
      onSettled: done,
    }),
    remove: useMutation({
      mutationFn: async (id: string) => ok(await sb().from('equipment').delete().eq('id', id)),
      onSettled: done,
    }),
    addMaintenance: useMutation({
      mutationFn: async (m: { equipmentId: string; doneOn: string; note: string }) =>
        ok(await sb().from('equipment_maintenance').insert({ equipment_id: m.equipmentId, done_on: m.doneOn, note: m.note.trim() })),
      onSettled: done,
    }),
    removeMaintenance: useMutation({
      mutationFn: async (id: string) => ok(await sb().from('equipment_maintenance').delete().eq('id', id)),
      onSettled: done,
    }),
  };
}
