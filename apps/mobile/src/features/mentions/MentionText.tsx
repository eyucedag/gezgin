import { splitHashtags } from '@gezgin/shared';
import { router } from 'expo-router';
import { Text, type TextProps } from '../../components/ui';
import { splitMentions } from './mentions';

type Part = { kind: 'text'; text: string } | { kind: 'mention'; text: string; username: string } | { kind: 'tag'; text: string; tag: string };

/** Mentions, and with `hashtags` also "#etiket" parts, of a text. */
export function textParts(text: string, hashtags: boolean): Part[] {
  return splitMentions(text).flatMap((p): Part[] => (p.kind === 'text' && hashtags ? splitHashtags(p.text) : [p]));
}

/** Text with tappable @mentions (open the person's profile) and, for posts, #tags (open the tag's posts). */
export function MentionText({ children, hashtags = false, ...rest }: Omit<TextProps, 'children'> & { children: string; hashtags?: boolean }) {
  const variant = rest.variant === 'bodyStrong' ? 'bodyStrong' : 'body';
  return (
    <Text {...rest}>
      {textParts(children, hashtags).map((p, i) =>
        p.kind === 'text' ? (
          p.text
        ) : p.kind === 'mention' ? (
          <Text
            key={i}
            tone="brand"
            variant={variant}
            accessibilityRole="link"
            onPress={() => router.push({ pathname: '/u/[username]', params: { username: p.username } })}
          >
            {p.text}
          </Text>
        ) : (
          <Text key={i} tone="brand" variant={variant} accessibilityRole="link" onPress={() => router.push({ pathname: '/tag/[tag]', params: { tag: p.tag } })}>
            {p.text}
          </Text>
        ),
      )}
    </Text>
  );
}
