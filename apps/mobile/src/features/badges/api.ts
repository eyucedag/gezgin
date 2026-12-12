import { GOAL_METRICS, GOAL_PERIODS, GOAL_TARGET_MAX, type GoalMetric, type GoalPeriod } from '@gezgin/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { requireSupabase } from '../../lib/supabase';
import { useAuthStore } from '../auth/authStore';

export const badgeKeys = {
  metrics: (userId: string) => ['badges', 'metrics', userId] as const,
  goals: ['badges', 'goals'] as const,
};

const metricsSchema = z.object({
  journeys: z.coerce.number(),
  distance_km: z.coerce.number(),
  visited: z.coerce.number(),
  provinces: z.coerce.number(),
  reviews: z.coerce.number(),
  contributions: z.coerce.number(),
});
export type BadgeMetrics = z.infer<typeof metricsSchema>;

/** Counters behind the badges (null = hidden for this viewer, same rule as travel statistics). */
export function useBadgeMetrics(userId: string | undefined) {
  return useQuery({
    queryKey: badgeKeys.metrics(userId ?? ''),
    enabled: !!userId,
    queryFn: async (): Promise<BadgeMetrics | null> => {
      const { data, error } = await requireSupabase().rpc('profile_badge_metrics', { p_user: userId ?? '' });
      if (error) throw error;
      const row = data?.[0];
      return row ? metricsSchema.parse(row) : null;
    },
  });
}

const goalSchema = z.object({
  goal_id: z.string(),
  metric: z.enum(GOAL_METRICS),
  period: z.enum(GOAL_PERIODS),
  target: z.number(),
  progress: z.coerce.number(),
});
export type GoalProgress = z.infer<typeof goalSchema>;

export function useGoalProgress() {
  const userId = useAuthStore((s) => s.session?.user.id);
  return useQuery({
    queryKey: badgeKeys.goals,
    enabled: !!userId,
    queryFn: async (): Promise<GoalProgress[]> => {
      const { data, error } = await requireSupabase().rpc('my_goal_progress');
      if (error) throw error;
      return z.array(goalSchema).parse(data ?? []);
    },
  });
}

export function useSaveGoal() {
  const qc = useQueryClient();
  const userId = useAuthStore((s) => s.session?.user.id);
  return useMutation({
    mutationFn: async (g: { metric: GoalMetric; period: GoalPeriod; target: number }) => {
      if (!userId) throw new Error('not signed in');
      const target = Math.min(GOAL_TARGET_MAX, Math.max(1, Math.round(g.target)));
      const { error } = await requireSupabase()
        .from('user_goals')
        .upsert({ user_id: userId, metric: g.metric, period: g.period, target }, { onConflict: 'user_id,metric,period' });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: badgeKeys.goals }),
  });
}

export function useDeleteGoal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (goalId: string) => {
      const { error } = await requireSupabase().from('user_goals').delete().eq('id', goalId);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: badgeKeys.goals }),
  });
}
