import { z } from 'zod';

/**
 * Placeholder remote config. No real remote-config service is wired up yet — this returns a
 * static default so the splash/init flow (README.md, PRD.md §7) has a real seam to load feature
 * flags/kill-switches from later (e.g. a Supabase Edge Function or a config table) without
 * changing the app-init contract.
 */
const remoteConfigSchema = z.object({
  minimumSupportedBuild: z.number().int().nonnegative().default(1),
  maintenanceMode: z.boolean().default(false),
  featureFlags: z
    .object({
      liveActivities: z.boolean().default(false),
    })
    .default({ liveActivities: false }),
});

export type RemoteConfig = z.infer<typeof remoteConfigSchema>;

const DEFAULT_REMOTE_CONFIG: RemoteConfig = remoteConfigSchema.parse({});

export async function loadRemoteConfig(): Promise<RemoteConfig> {
  // No network call today — this resolves immediately with defaults. Swap for a real fetch
  // (Supabase Edge Function / config table) once one exists, keeping the same return contract.
  return DEFAULT_REMOTE_CONFIG;
}
