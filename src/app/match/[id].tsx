import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { EmptyState } from '@/components/EmptyState';
import { ErrorState } from '@/components/ErrorState';
import { FixtureEventRow } from '@/components/FixtureEventRow';
import { LoadingSkeleton } from '@/components/LoadingSkeleton';
import { MatchStatusBadge } from '@/components/MatchStatusBadge';
import { ScoreDisplay } from '@/components/ScoreDisplay';
import { StandingsTable } from '@/components/StandingsTable';
import { StatBar } from '@/components/StatBar';
import { TeamBadge } from '@/components/TeamBadge';
import { useFixtureDetails } from '@/hooks/useFixtureDetails';
import { useStandings } from '@/hooks/useStandings';
import { formatFullDate } from '@/lib/dateTime';
import { mockSeasonId } from '@/providers/football';
import { useAppTheme } from '@/theme/ThemeProvider';

type MatchTab = 'summary' | 'timeline' | 'lineups' | 'statistics' | 'table';

export default function MatchDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useAppTheme();
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const locale = i18n.language === 'en' ? 'en' : 'ar';
  const [tab, setTab] = useState<MatchTab>('summary');

  const fixture = useFixtureDetails(id ?? '');
  const standings = useStandings(mockSeasonId);

  if (fixture.isLoading) {
    return (
      <View style={{ flex: 1, backgroundColor: theme.colors.background, padding: 16, gap: 12 }}>
        <LoadingSkeleton height={80} />
        <LoadingSkeleton height={200} />
      </View>
    );
  }

  if (fixture.isError || !fixture.data) {
    return (
      <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
        <ErrorState onRetry={() => fixture.refetch()} />
      </View>
    );
  }

  const data = fixture.data;
  const tabs: { key: MatchTab; label: string }[] = [
    { key: 'summary', label: t('matchDetails.summary') },
    { key: 'timeline', label: t('matchDetails.timeline') },
    { key: 'lineups', label: t('matchDetails.lineups') },
    { key: 'statistics', label: t('matchDetails.statistics') },
    { key: 'table', label: t('matchDetails.table') },
  ];

  return (
    <ScrollView style={{ backgroundColor: theme.colors.background }} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <MatchStatusBadge status={data.status} minute={data.statusMinute} />
        <Text style={[theme.typography.caption, { color: theme.colors.textMuted, marginTop: 4 }]}>
          {formatFullDate(data.kickoffAt, locale)}
          {data.venue ? ` · ${locale === 'ar' ? data.venue.name.ar : data.venue.name.en}` : ''}
        </Text>

        <View style={styles.scoreRow}>
          <View style={styles.teamColumn}>
            <TeamBadge teamId={data.home.team.id} name={data.home.team.name} size="lg" locale={locale} />
            <Pressable onPress={() => router.push(`/team/${data.home.team.id}`)}>
              <Text style={[theme.typography.bodyStrong, { color: theme.colors.textPrimary, textAlign: 'center' }]}>
                {locale === 'ar' ? data.home.team.name.ar : data.home.team.name.en}
              </Text>
            </Pressable>
          </View>
          <ScoreDisplay
            status={data.status}
            kickoffAt={data.kickoffAt}
            homeScore={data.home.score}
            awayScore={data.away.score}
            locale={locale}
            size="large"
          />
          <View style={styles.teamColumn}>
            <TeamBadge teamId={data.away.team.id} name={data.away.team.name} size="lg" locale={locale} />
            <Pressable onPress={() => router.push(`/team/${data.away.team.id}`)}>
              <Text style={[theme.typography.bodyStrong, { color: theme.colors.textPrimary, textAlign: 'center' }]}>
                {locale === 'ar' ? data.away.team.name.ar : data.away.team.name.en}
              </Text>
            </Pressable>
          </View>
        </View>
      </View>

      <View style={[styles.tabBar, { borderColor: theme.colors.border }]}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {tabs.map((tabItem) => {
            const isSelected = tab === tabItem.key;
            return (
              <Pressable
                key={tabItem.key}
                onPress={() => setTab(tabItem.key)}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
                style={[styles.tabItem, isSelected && { borderColor: theme.colors.accent }]}
              >
                <Text
                  style={[
                    theme.typography.captionStrong,
                    { color: isSelected ? theme.colors.accent : theme.colors.textSecondary },
                  ]}
                >
                  {tabItem.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {tab === 'summary' ? (
        <View style={styles.tabContent}>
          {data.events.length === 0 ? (
            <EmptyState title={t('matchDetails.noEvents')} />
          ) : (
            data.events
              .filter((e) => ['goal', 'own_goal', 'penalty_goal', 'red_card'].includes(e.type))
              .map((event) => (
                <FixtureEventRow
                  key={event.id}
                  event={event}
                  isHomeTeam={event.teamId === data.home.team.id}
                  locale={locale}
                />
              ))
          )}
          {data.headToHead && data.headToHead.length > 0 ? (
            <View style={{ marginTop: 20 }}>
              <Text style={[theme.typography.title3, { color: theme.colors.textPrimary, marginBottom: 8 }]}>
                {t('matchDetails.headToHead')}
              </Text>
              {data.headToHead.map((h2h) => (
                <View key={h2h.fixtureId} style={styles.h2hRow}>
                  <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
                    {locale === 'ar' ? h2h.home.team.name.ar : h2h.home.team.name.en} {h2h.home.score}-{h2h.away.score}{' '}
                    {locale === 'ar' ? h2h.away.team.name.ar : h2h.away.team.name.en}
                  </Text>
                </View>
              ))}
            </View>
          ) : null}
        </View>
      ) : null}

      {tab === 'timeline' ? (
        <View style={styles.tabContent}>
          {data.events.length === 0 ? (
            <EmptyState title={t('matchDetails.noEvents')} />
          ) : (
            data.events.map((event) => (
              <FixtureEventRow
                key={event.id}
                event={event}
                isHomeTeam={event.teamId === data.home.team.id}
                locale={locale}
              />
            ))
          )}
        </View>
      ) : null}

      {tab === 'lineups' ? (
        <View style={styles.tabContent}>
          {!data.lineups ? (
            <EmptyState title={t('matchDetails.noLineups')} />
          ) : (
            data.lineups.map((lineup) => {
              const team = lineup.teamId === data.home.team.id ? data.home.team : data.away.team;
              return (
                <View key={lineup.teamId} style={{ marginBottom: 20 }}>
                  <View style={styles.lineupHeader}>
                    <TeamBadge teamId={team.id} name={team.name} size="sm" locale={locale} />
                    <Text style={[theme.typography.bodyStrong, { color: theme.colors.textPrimary }]}>
                      {locale === 'ar' ? team.name.ar : team.name.en}
                    </Text>
                    {lineup.formation ? (
                      <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>
                        {lineup.formation}
                      </Text>
                    ) : null}
                  </View>
                  <Text style={[theme.typography.captionStrong, { color: theme.colors.textSecondary, marginTop: 8 }]}>
                    {t('matchDetails.startingXI')}
                  </Text>
                  {lineup.starters.map((p) => (
                    <PlayerRow
                      key={p.player.id}
                      name={locale === 'ar' ? p.player.name.ar : p.player.name.en}
                      number={p.player.shirtNumber}
                      isCaptain={p.isCaptain}
                    />
                  ))}
                  <Text style={[theme.typography.captionStrong, { color: theme.colors.textSecondary, marginTop: 8 }]}>
                    {t('matchDetails.substitutes')}
                  </Text>
                  {lineup.substitutes.map((p) => (
                    <PlayerRow
                      key={p.player.id}
                      name={locale === 'ar' ? p.player.name.ar : p.player.name.en}
                      number={p.player.shirtNumber}
                      isCaptain={false}
                    />
                  ))}
                </View>
              );
            })
          )}
        </View>
      ) : null}

      {tab === 'statistics' ? (
        <View style={styles.tabContent}>
          {!data.statistics ? (
            <EmptyState title={t('matchDetails.noStats')} />
          ) : (
            <StatisticsPanel statistics={data.statistics} homeTeamId={data.home.team.id} t={t} />
          )}
        </View>
      ) : null}

      {tab === 'table' ? (
        <View style={styles.tabContent}>
          {standings.data ? (
            <StandingsTable
              rows={standings.data}
              competition={null}
              favoriteTeamIds={[data.home.team.id, data.away.team.id]}
              locale={locale}
              onPressTeam={(teamId) => router.push(`/team/${teamId}`)}
            />
          ) : (
            <LoadingSkeleton height={200} />
          )}
        </View>
      ) : null}
    </ScrollView>
  );
}

function PlayerRow({ name, number, isCaptain }: { name: string; number: number | null; isCaptain: boolean }) {
  const theme = useAppTheme();
  return (
    <View style={styles.playerRow}>
      <Text style={[theme.typography.caption, { color: theme.colors.textMuted, width: 24 }]}>{number ?? ''}</Text>
      <Text style={[theme.typography.body, { color: theme.colors.textPrimary }]}>
        {name}
        {isCaptain ? ' (C)' : ''}
      </Text>
    </View>
  );
}

function StatisticsPanel({
  statistics,
  homeTeamId,
  t,
}: {
  statistics: NonNullable<ReturnType<typeof useFixtureDetails>['data']>['statistics'];
  homeTeamId: string;
  t: (key: string) => string;
}) {
  const home = statistics?.find((s) => s.teamId === homeTeamId);
  const away = statistics?.find((s) => s.teamId !== homeTeamId);
  if (!home || !away) return null;

  const rows: { key: string; label: string; home: number | null; away: number | null }[] = [
    { key: 'possession', label: t('matchDetails.possession'), home: home.possessionPct, away: away.possessionPct },
    { key: 'shots', label: t('matchDetails.shots'), home: home.shotsTotal, away: away.shotsTotal },
    {
      key: 'shotsOnTarget',
      label: t('matchDetails.shotsOnTarget'),
      home: home.shotsOnTarget,
      away: away.shotsOnTarget,
    },
    { key: 'corners', label: t('matchDetails.corners'), home: home.corners, away: away.corners },
    { key: 'fouls', label: t('matchDetails.fouls'), home: home.fouls, away: away.fouls },
    { key: 'offsides', label: t('matchDetails.offsides'), home: home.offsides, away: away.offsides },
    { key: 'saves', label: t('matchDetails.saves'), home: home.saves, away: away.saves },
  ];

  return (
    <View>
      {rows
        .filter((row) => row.home != null && row.away != null)
        .map((row) => (
          <StatBar
            key={row.key}
            label={row.label}
            homeValue={row.home as number}
            awayValue={row.away as number}
            homeDisplay={row.key === 'possession' ? `${row.home}%` : undefined}
            awayDisplay={row.key === 'possession' ? `${row.away}%` : undefined}
          />
        ))}
    </View>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: 40 },
  header: { padding: 16, alignItems: 'center' },
  scoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 20,
    marginTop: 16,
    width: '100%',
  },
  teamColumn: { flex: 1, alignItems: 'center', gap: 8 },
  tabBar: { borderBottomWidth: StyleSheet.hairlineWidth, paddingHorizontal: 12 },
  tabItem: { paddingHorizontal: 12, paddingVertical: 12, borderBottomWidth: 2, borderColor: 'transparent' },
  tabContent: { padding: 16 },
  h2hRow: { paddingVertical: 4 },
  lineupHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  playerRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 6 },
});
