import { router } from 'expo-router';
import { Text, type TextProps } from '../../components/ui';
import { splitMentions } from './mentions';

/** Text with tappable @mentions (open the person's profile). */
export function MentionText({ children, ...rest }: Omit<TextProps, 'children'> & { children: string }) {
  return (
    <Text {...rest}>
      {splitMentions(children).map((p, i) =>
        p.kind === 'text' ? (
          p.text
        ) : (
          <Text
            key={i}
            tone="brand"
            variant={rest.variant === 'bodyStrong' ? 'bodyStrong' : 'body'}
            accessibilityRole="link"
            onPress={() => router.push({ pathname: '/u/[username]', params: { username: p.username } })}
          >
            {p.text}
          </Text>
        ),
      )}
    </Text>
  );
}
