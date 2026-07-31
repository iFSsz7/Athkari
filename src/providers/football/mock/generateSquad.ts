import type { RawPlayer } from '@/providers/football/schemas';
import {
  arabicFamilyNames,
  arabicGivenNames,
  foreignGivenFamilyNames,
  foreignNationalities,
} from '@/providers/football/mock/data/nameParts';
import { createSeededRandom, hashStringToSeed, pick, randomInt } from '@/providers/football/mock/prng';

const POSITIONS: { position: RawPlayer['position']; count: number }[] = [
  { position: 'GK', count: 3 },
  { position: 'DF', count: 7 },
  { position: 'MF', count: 7 },
  { position: 'FW', count: 4 },
];

/** Deterministic, fictional 21-player squad per team — see nameParts.ts for the disclaimer. */
export function generateSquad(teamId: string): RawPlayer[] {
  const rand = createSeededRandom(hashStringToSeed(`squad:${teamId}`));
  const players: RawPlayer[] = [];
  const usedNumbers = new Set<number>();

  const nextShirtNumber = () => {
    let n = randomInt(rand, 1, 30);
    while (usedNumbers.has(n)) n = randomInt(rand, 1, 30);
    usedNumbers.add(n);
    return n;
  };

  let index = 0;
  for (const group of POSITIONS) {
    for (let i = 0; i < group.count; i++) {
      const isForeign = index % 6 === 5; // roughly matches Saudi league foreign-player quotas
      let nameAr: string;
      let nameEn: string;
      let nationality: string;
      if (isForeign) {
        const [given, family] = pick(rand, foreignGivenFamilyNames);
        nameEn = `${given} ${family}`;
        nameAr = nameEn; // no transliteration authored for fictional foreign placeholders
        nationality = pick(rand, foreignNationalities);
      } else {
        const given = pick(rand, arabicGivenNames);
        const family = pick(rand, arabicFamilyNames);
        nameAr = `${given} ${family}`;
        nameEn = `${given} ${family}`;
        nationality = 'SA';
      }
      players.push({
        id: `${teamId}-player-${index + 1}`,
        name: { ar: nameAr, en: nameEn },
        position: group.position,
        shirt_number: nextShirtNumber(),
        nationality,
        photo_url: null,
      });
      index += 1;
    }
  }
  return players;
}
