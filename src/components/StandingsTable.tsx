import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { TeamBadge } from '@/components/TeamBadge';
import type { SupportedLocale } from '@/lib/dateTime';
import { useAppTheme } from '@/theme/ThemeProvider';
import type { Competition, StandingRow } from '@/providers/football/types';

interface StandingsTableProps {
  rows: StandingRow[];
  competition: Competition | null;
  favoriteTeamIds?: string[];
  locale: SupportedLocale;
  onPressTeam?: (teamId: string) => void;
}

const COLUMN_WIDTH = 40;
const TEAM_COLUMN_WIDTH = 150;

function zoneColorForPosition(competition: Competition | null, position: number): string | null {
  if (!competition) return null;
  const rule = competition.qualificationRules.find((r) => position >= r.from && position <= r.to);
  return rule?.color ?? null;
}

export function StandingsTable({ rows, competition, favoriteTeamIds = [], locale, onPressTeam }: StandingsTableProps) {
  const theme = useAppTheme();
  const { t } = useTranslation();

  return (
    <View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View>
          <View style={[styles.row, styles.headerRow, { borderColor: theme.colors.border }]}>
            <View style={[styles.zoneStripe, { backgroundColor: 'transparent' }]} />
            <Text style={[styles.posCell, theme.typography.captionStrong, { color: theme.colors.textSecondary }]}>
              #
            </Text>
            <Text
              style={[styles.teamHeaderCell, theme.typography.captionStrong, { color: theme.colors.textSecondary }]}
            >
              {t('standings.team')}
            </Text>
            {(['played', 'won', 'drawn', 'lost', 'goalDifference', 'points'] as const).map((key) => (
              <Text
                key={key}
                style={[styles.statCell, theme.typography.micro, { color: theme.colors.textSecondary }]}
                numberOfLines={1}
                maxFontSizeMultiplier={1}
              >
                {t(`standings.${key === 'goalDifference' ? 'goalDifference' : key}`)}
              </Text>
            ))}
          </View>

          {rows.map((row) => {
            const isFavorite = favoriteTeamIds.includes(row.team.id);
            const zoneColor = zoneColorForPosition(competition, row.position);
            const teamName = locale === 'ar' ? row.team.name.ar : row.team.name.en;
            return (
              <View
                key={row.team.id}
                accessibilityRole={onPressTeam ? 'button' : undefined}
                onTouchEnd={onPressTeam ? () => onPressTeam(row.team.id) : undefined}
                style={[
                  styles.row,
                  {
                    borderColor: theme.colors.border,
                    backgroundColor: isFavorite ? theme.colors.favoriteHighlight : 'transparent',
                  },
                ]}
              >
                <View style={[styles.zoneStripe, { backgroundColor: zoneColor ?? 'transparent' }]} />
                <Text style={[styles.posCell, theme.typography.captionStrong, { color: theme.colors.textPrimary }]}>
                  {row.position}
                </Text>
                <View style={styles.teamHeaderCell}>
                  <View style={styles.teamNameRow}>
                    <TeamBadge teamId={row.team.id} name={row.team.name} size="sm" locale={locale} />
                    <Text
                      style={[theme.typography.caption, { color: theme.colors.textPrimary, flexShrink: 1 }]}
                      numberOfLines={1}
                      maxFontSizeMultiplier={1.6}
                    >
                      {teamName}
                    </Text>
                  </View>
                </View>
                <Text style={[styles.statCell, theme.typography.caption, { color: theme.colors.textSecondary }]}>
                  {row.played}
                </Text>
                <Text style={[styles.statCell, theme.typography.caption, { color: theme.colors.textSecondary }]}>
                  {row.won}
                </Text>
                <Text style={[styles.statCell, theme.typography.caption, { color: theme.colors.textSecondary }]}>
                  {row.drawn}
                </Text>
                <Text style={[styles.statCell, theme.typography.caption, { color: theme.colors.textSecondary }]}>
                  {row.lost}
                </Text>
                <Text style={[styles.statCell, theme.typography.captionStrong, { color: theme.colors.textPrimary }]}>
                  {row.goalDifference > 0 ? `+${row.goalDifference}` : row.goalDifference}
                </Text>
                <Text style={[styles.statCell, theme.typography.captionStrong, { color: theme.colors.accent }]}>
                  {row.points}
                </Text>
              </View>
            );
          })}
        </View>
      </ScrollView>

      {competition && competition.qualificationRules.length > 0 ? (
        <View style={styles.legend}>
          {competition.qualificationRules.map((rule) => (
            <View key={`${rule.type}-${rule.from}`} style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: rule.color }]} />
              <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
                {locale === 'ar' ? rule.label.ar : rule.label.en}
              </Text>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    paddingVertical: 10,
  },
  headerRow: {
    borderBottomWidth: 1,
  },
  zoneStripe: {
    width: 4,
    alignSelf: 'stretch',
    borderRadius: 2,
    marginEnd: 6,
  },
  posCell: {
    width: 24,
    textAlign: 'center',
  },
  teamHeaderCell: {
    width: TEAM_COLUMN_WIDTH,
    justifyContent: 'center',
  },
  teamNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  statCell: {
    width: COLUMN_WIDTH,
    textAlign: 'center',
  },
  legend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    paddingTop: 12,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
});
