import { localeTag } from '../../lib/i18n';
import { isTravelStyleChoice } from '@gezgin/shared';
import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Pressable, ScrollView, View } from 'react-native';
import { Compass, UserRound, Wrench } from 'lucide-react-native';
import { Button, InlineMessage, SectionCard, Text } from '../../components/ui';
import { errorKey } from '../../lib/errors';
import { useTheme } from '../../theme';
import { PLACE_FOCUS_ZOOM, useMapFocus } from '../map/focusStore';
import { categoryColor } from '../map/markers';
import { CatalogIcon } from '../places/CatalogIcon';
import { useMyPlaces } from '../places/interactions';
import { Composer } from '../posts/Composer';
import { PostCard } from '../posts/PostCard';
import { useProfilePosts, useProfileVisitedPlaces } from '../posts/api';
import { useMyProfile } from '../profile/api';
import { TravelStatsView } from '../stats/TravelStatsView';
import { SkillCards } from './SkillCards';
import { useProfileSkills, useTravelStats, type ProfileView } from './api';

type Tab = 'posts' | 'visited' | 'saved' | 'stats' | 'about';

/** Profile tabs: posts (with the share box on my own profile), visited places, saved places (mine only), statistics, about. */
export function ProfileTabs({ view }: { view: ProfileView }) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const [tab, setTab] = useState<Tab>('posts');
  // The statistics tab is offered only when the server returns them (hidden by the owner → no tab for others).
  const stats = useTravelStats(view.can_see ? view.id : undefined);
  const me = useMyProfile();
  if (!view.can_see) return null;
  const showStats = view.is_me || !!stats.data;
  const tabs: Tab[] = [...(view.is_me ? (['posts', 'visited', 'saved'] as const) : (['posts', 'visited'] as const)), ...(showStats ? (['stats'] as const) : []), 'about'];
  return (
    <View style={{ gap: t.spacing.md }}>
      {/* Slim underlined tabs, scrollable sideways. */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} accessibilityRole="tablist" style={{ borderBottomWidth: 1, borderBottomColor: t.colors.border }}>
        {tabs.map((k) => (
          <Pressable
            key={k}
            accessibilityRole="tab"
            accessibilityState={{ selected: tab === k }}
            onPress={() => setTab(k)}
            style={{ paddingHorizontal: t.spacing.sm, paddingVertical: t.spacing.xs, borderBottomWidth: 2, borderBottomColor: tab === k ? t.colors.accent : 'transparent' }}
          >
            <Text variant="label" tone={tab === k ? 'primary' : 'secondary'}>
              {tr(`profile.tabs.${k}`)}
            </Text>
          </Pressable>
        ))}
      </ScrollView>
      {tab === 'posts' ? <PostsTab view={view} /> : null}
      {tab === 'visited' ? <VisitedTab userId={view.id} /> : null}
      {tab === 'saved' && view.is_me ? <SavedTab /> : null}
      {tab === 'stats' && showStats ? <TravelStatsView userId={view.id} isMe={view.is_me} hiddenForOthers={me.data?.show_travel_stats === false} /> : null}
      {tab === 'about' ? <AboutTab view={view} /> : null}
    </View>
  );
}

function PostsTab({ view }: { view: ProfileView }) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const posts = useProfilePosts(view.id);
  const all = posts.data?.pages.flat() ?? [];
  return (
    <View style={{ gap: t.spacing.sm }}>
      {view.is_me ? <Composer /> : null}
      {posts.isPending ? <ActivityIndicator color={t.colors.primary} /> : null}
      {posts.isError ? <InlineMessage tone="danger" text={tr(errorKey(posts.error))} /> : null}
      {posts.isSuccess && all.length === 0 ? <Text tone="secondary">{tr(view.is_me ? 'posts.emptyMine' : 'posts.empty')}</Text> : null}
      {all.map((p) => (
        <PostCard key={p.id} post={p} />
      ))}
      {posts.hasNextPage ? (
        <Button label={tr('posts.more')} variant="ghost" loading={posts.isFetchingNextPage} onPress={() => void posts.fetchNextPage()} />
      ) : null}
    </View>
  );
}

function PlaceRows({ items }: { items: { id: string; name: string; category: string; subcategory: string; lng: number; lat: number }[] }) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const focus = useMapFocus((s) => s.focus);
  return (
    <View style={{ gap: t.spacing.xs }}>
      {items.map((p) => (
        <Pressable
          key={p.id}
          accessibilityRole="button"
          accessibilityHint={tr('myPlaces.openOnMap')}
          onPress={() => {
            focus({ center: [p.lng, p.lat], zoom: PLACE_FOCUS_ZOOM, placeId: p.id });
            router.navigate('/');
          }}
          style={{ flexDirection: 'row', alignItems: 'center', gap: t.spacing.sm, minHeight: 56, paddingLeft: t.spacing.xs, borderLeftWidth: 4, borderLeftColor: categoryColor(p.category) }}
        >
          <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: categoryColor(p.category), alignItems: 'center', justifyContent: 'center' }}>
            <CatalogIcon subcategory={p.subcategory} size={16} color="#FFFFFF" />
          </View>
          <View style={{ flex: 1 }}>
            <Text variant="bodyStrong" numberOfLines={1}>
              {p.name}
            </Text>
            <Text variant="caption" style={{ color: categoryColor(p.category) }}>
              {tr(`subcategories.${p.subcategory}`)}
            </Text>
          </View>
        </Pressable>
      ))}
    </View>
  );
}

function VisitedTab({ userId }: { userId: string }) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const list = useProfileVisitedPlaces(userId);
  if (list.isPending) return <ActivityIndicator color={t.colors.primary} />;
  if (list.isError) return <InlineMessage tone="danger" text={tr(errorKey(list.error))} />;
  if (list.data.length === 0) return <Text tone="secondary">{tr('myPlaces.visitedEmpty')}</Text>;
  return <PlaceRows items={list.data} />;
}

function SavedTab() {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const list = useMyPlaces('saved');
  if (list.isPending) return <ActivityIndicator color={t.colors.primary} />;
  if (list.isError) return <InlineMessage tone="danger" text={tr(errorKey(list.error))} />;
  if (list.data.length === 0) return <Text tone="secondary">{tr('myPlaces.savedEmpty')}</Text>;
  return (
    <View style={{ gap: t.spacing.xs }}>
      <Text variant="caption" tone="secondary">
        {tr('profile.savedPrivate')}
      </Text>
      <PlaceRows items={list.data} />
    </View>
  );
}

function Tags({ title, items }: { title: string; items: string[] }) {
  const t = useTheme();
  if (items.length === 0) return null;
  return (
    <View style={{ gap: t.spacing.xs }}>
      <Text variant="label" tone="secondary">
        {title}
      </Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: t.spacing.xs }}>
        {items.map((label) => (
          <View key={label} style={{ borderRadius: t.radius.chip, borderWidth: 1, borderColor: t.colors.border, paddingHorizontal: t.spacing.sm, paddingVertical: t.spacing.xxs }}>
            <Text variant="caption">{label}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

function AboutTab({ view }: { view: ProfileView }) {
  const t = useTheme();
  const { t: tr, i18n } = useTranslation();
  const skills = useProfileSkills(view.id);
  const joined = new Intl.DateTimeFormat(localeTag(i18n.language), { month: 'long', year: 'numeric' }).format(new Date(view.created_at));
  return (
    <View style={{ gap: t.spacing.sm }}>
      <SectionCard icon={UserRound} tint={0} title={tr('profile.tabs.about')}>
        <Text tone={view.bio ? 'primary' : 'secondary'}>{view.bio || tr('profile.noBio')}</Text>
      </SectionCard>
      <SectionCard icon={Compass} tint={1} title={tr('profile.fields.travelStyles')}>
        <Tags title={tr('profile.fields.travelStyles')} items={(view.travel_styles ?? []).filter(isTravelStyleChoice).map((s) => tr(`travelStyles.${s}`))} />
        <Tags title={tr('profile.fields.languages')} items={(view.languages ?? []).map((s) => tr(`languages.${s}`))} />
        <Tags title={tr('profile.fields.interests')} items={(view.interests ?? []).map((s) => tr(`interests.${s}`))} />
      </SectionCard>
      {skills.data && skills.data.skills.length + skills.data.custom_skills.length > 0 ? (
        <SectionCard icon={Wrench} tint={2} title={tr('profile.skillsTitle')}>
          <SkillCards skills={skills.data} />
        </SectionCard>
      ) : null}
      <Text variant="caption" tone="secondary">
        {tr('profile.joined', { date: joined })}
      </Text>
    </View>
  );
}
