import { z } from 'zod';

/**
 * Validates a notification payload's deep link before navigating anywhere. Only two shapes are
 * ever accepted — a match or a team screen with a plausible-looking id — so a malformed or
 * malicious push payload can never route the app somewhere unexpected.
 */
const deepLinkSchema = z.union([
  z.object({ kind: z.literal('match'), id: z.string().min(1).max(100) }),
  z.object({ kind: z.literal('team'), id: z.string().min(1).max(100) }),
]);

export type ParsedDeepLink = z.infer<typeof deepLinkSchema>;

const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;

/** Accepts either `saudimatch://match/<id>` style URLs or a raw path like `/match/<id>`. */
export function parseNotificationDeepLink(rawUrl: unknown): ParsedDeepLink | null {
  if (typeof rawUrl !== 'string' || rawUrl.length === 0) return null;

  let path: string;
  try {
    path = rawUrl.includes('://') ? new URL(rawUrl).pathname : rawUrl;
  } catch {
    return null;
  }

  const segments = path.split('/').filter(Boolean);
  if (segments.length !== 2) return null;
  const [kind, id] = segments;
  if ((kind !== 'match' && kind !== 'team') || !ID_PATTERN.test(id)) return null;

  const result = deepLinkSchema.safeParse({ kind, id });
  return result.success ? result.data : null;
}

export function deepLinkToRoute(link: ParsedDeepLink): `/match/${string}` | `/team/${string}` {
  return link.kind === 'match' ? `/match/${link.id}` : `/team/${link.id}`;
}
