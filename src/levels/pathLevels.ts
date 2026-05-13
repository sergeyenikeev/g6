import { prepareLevel as prepareBaseLevel, type LevelSource } from './levelDsl';
import { t } from '../localization/i18n';

const PRECISION_GOALS = {
  gentle: { extraArea: 5, extraPerimeter: 8 },
  shaped: { extraArea: 4, extraPerimeter: 6 },
  compact: { extraArea: 3, extraPerimeter: 5 },
  tight: { extraArea: 2, extraPerimeter: 4 },
  strict: { extraArea: 1, extraPerimeter: 3 },
  sharp: { extraArea: 0, extraPerimeter: 2 },
};

function prepareLevel(source: LevelSource) {
  return prepareBaseLevel({
    ...source,
    pressureHazardCount: source.pressureHazardCount ?? pressureHazardCountForDifficulty(source.difficulty),
    blockedNodeCount: source.blockedNodeCount ?? blockedNodeCountForDifficulty(source.difficulty),
    requiredNodeCount: Math.max(source.requiredNodeCount ?? 0, requiredNodeCountForDifficulty(source.difficulty)),
    requiredEdgeCount: source.requiredEdgeCount ?? requiredEdgeCountForDifficulty(source.difficulty),
  });
}

function blockedNodeCountForDifficulty(difficulty: number): number {
  if (difficulty < 11) {
    return 0;
  }
  if (difficulty < 17) {
    return 1;
  }
  if (difficulty < 25) {
    return 2;
  }
  return 3;
}

function pressureHazardCountForDifficulty(difficulty: number): number {
  if (difficulty < 5) {
    return 0;
  }
  if (difficulty < 9) {
    return 1;
  }
  if (difficulty < 13) {
    return 2;
  }
  if (difficulty < 19) {
    return 3;
  }
  if (difficulty < 27) {
    return 4;
  }
  return 5;
}

function requiredNodeCountForDifficulty(difficulty: number): number {
  if (difficulty < 9) {
    return 0;
  }
  if (difficulty < 13) {
    return 1;
  }
  if (difficulty < 19) {
    return 2;
  }
  if (difficulty < 27) {
    return 3;
  }
  return 4;
}

function requiredEdgeCountForDifficulty(difficulty: number): number {
  if (difficulty < 9) {
    return 0;
  }
  if (difficulty < 17) {
    return 1;
  }
  if (difficulty < 25) {
    return 2;
  }
  return 3;
}

export const PATH_LEVELS = [
  prepareLevel({
    id: 'p01',
    title: t('levels.p01.title'),
    difficulty: 1,
    hint: t('levels.p01.hint'),
    mask: [
      '.........',
      '..bb.....',
      '..##..r..',
      '.........',
      '.........',
      '.........',
    ],
  }),
  prepareLevel({
    id: 'p02',
    title: t('levels.p02.title'),
    difficulty: 2,
    hint: t('levels.p02.hint'),
    mask: [
      '.........',
      '.r.......',
      '..b##....',
      '...##....',
      '.........',
      '.........',
    ],
  }),
  prepareLevel({
    id: 'p03',
    title: t('levels.p03.title'),
    difficulty: 3,
    hint: t('levels.p03.hint'),
    mask: [
      '.........',
      '..bb.....',
      '..###.r..',
      '.........',
      '.........',
      '.........',
    ],
  }),
  prepareLevel({
    id: 'p04',
    title: t('levels.p04.title'),
    difficulty: 4,
    mask: [
      '.........',
      '..bbb....',
      '..#......',
      '.r.......',
      '.........',
      '.........',
    ],
  }),
  prepareLevel({
    id: 'p05',
    title: t('levels.p05.title'),
    difficulty: 5,
    mask: [
      '.........',
      '.r.......',
      '..b##....',
      '..#......',
      '..##.....',
      '.........',
    ],
  }),
  prepareLevel({
    id: 'p06',
    title: t('levels.p06.title'),
    difficulty: 6,
    precisionGoal: PRECISION_GOALS.gentle,
    mask: [
      '.........',
      '..b#.....',
      '...##....',
      '....b#...',
      '......r..',
      '.........',
    ],
    walls: ['7,1>7,2'],
  }),
  prepareLevel({
    id: 'p07',
    title: t('levels.p07.title'),
    difficulty: 7,
    precisionGoal: PRECISION_GOALS.gentle,
    mask: [
      '.........',
      '..bbb....',
      '..###..r.',
      '....#....',
      '.........',
      '.........',
    ],
    walls: ['6,1>6,2'],
  }),
  prepareLevel({
    id: 'p08',
    title: t('levels.p08.title'),
    difficulty: 8,
    precisionGoal: PRECISION_GOALS.gentle,
    mask: [
      '.........',
      '..bb.....',
      '...#.....',
      '..###.r..',
      '.........',
      '.........',
    ],
    walls: ['6,1>6,2'],
  }),
  prepareLevel({
    id: 'p09',
    title: t('levels.p09.title'),
    difficulty: 9,
    precisionGoal: PRECISION_GOALS.shaped,
    mask: [
      '.........',
      '..b##....',
      '..#......',
      '..###....',
      '......r..',
      '.........',
    ],
    walls: ['6,1>6,2'],
  }),
  prepareLevel({
    id: 'p10',
    title: t('levels.p10.title'),
    difficulty: 10,
    precisionGoal: PRECISION_GOALS.shaped,
    mask: [
      '..........',
      '..bb......',
      '...##.....',
      '....##..r.',
      '..........',
      '..........',
    ],
    walls: ['7,2>7,3'],
  }),
  prepareLevel({
    id: 'p11',
    title: t('levels.p11.title'),
    difficulty: 11,
    precisionGoal: PRECISION_GOALS.shaped,
    mask: [
      '..........',
      '..b##.....',
      '..###.....',
      '....#...r.',
      '..........',
      '..........',
    ],
    walls: ['6,1>6,2'],
  }),
  prepareLevel({
    id: 'p12',
    title: t('levels.p12.title'),
    difficulty: 12,
    precisionGoal: PRECISION_GOALS.shaped,
    mask: [
      '..........',
      '...b#.....',
      '..###.....',
      '..#.....r.',
      '..........',
      '..........',
    ],
    walls: ['6,1>6,2'],
  }),
  prepareLevel({
    id: 'p13',
    title: t('levels.p13.title'),
    difficulty: 13,
    hint: t('levels.p13.hint'),
    precisionGoal: PRECISION_GOALS.compact,
    requiredNodeCount: 1,
    mask: [
      '..........',
      '..bbb.....',
      '..##....r.',
      '...#......',
      '...#......',
      '..........',
    ],
  }),
  prepareLevel({
    id: 'p14',
    title: t('levels.p14.title'),
    difficulty: 14,
    precisionGoal: PRECISION_GOALS.compact,
    requiredNodeCount: 1,
    mask: [
      '..........',
      '.r........',
      '..b##.....',
      '....##....',
      '.....#....',
      '..........',
    ],
  }),
  prepareLevel({
    id: 'p15',
    title: t('levels.p15.title'),
    difficulty: 15,
    precisionGoal: PRECISION_GOALS.compact,
    requiredNodeCount: 1,
    mask: [
      '..........',
      '..b##.....',
      '..#.......',
      '..###...r.',
      '..........',
      '..........',
    ],
  }),
  prepareLevel({
    id: 'p16',
    title: t('levels.p16.title'),
    difficulty: 16,
    precisionGoal: PRECISION_GOALS.compact,
    requiredNodeCount: 1,
    mask: [
      '..........',
      '..bb#.....',
      '....#.....',
      '..###...r.',
      '..........',
      '..........',
    ],
  }),
  prepareLevel({
    id: 'p17',
    title: t('levels.p17.title'),
    difficulty: 17,
    precisionGoal: PRECISION_GOALS.compact,
    requiredNodeCount: 1,
    mask: [
      '..........',
      '..b#......',
      '..##......',
      '...##.....',
      '....b#..r.',
      '..........',
    ],
  }),
  prepareLevel({
    id: 'p18',
    title: t('levels.p18.title'),
    difficulty: 18,
    precisionGoal: PRECISION_GOALS.compact,
    requiredNodeCount: 1,
    mask: [
      '..........',
      '..bbb.....',
      '....#.....',
      '....#...r.',
      '....#.....',
      '..........',
    ],
  }),
  prepareLevel({
    id: 'p19',
    title: t('levels.p19.title'),
    difficulty: 19,
    hint: t('levels.p19.hint'),
    precisionGoal: PRECISION_GOALS.tight,
    requiredNodeCount: 2,
    mask: [
      '..........',
      '..bb......',
      '..##...r..',
      '..........',
      '..........',
      '..........',
    ],
    walls: ['6,1>6,2', '6,2>6,3'],
  }),
  prepareLevel({
    id: 'p20',
    title: t('levels.p20.title'),
    difficulty: 20,
    precisionGoal: PRECISION_GOALS.tight,
    requiredNodeCount: 2,
    mask: [
      '..........',
      '..b##.....',
      '..###.....',
      '......r...',
      '..........',
      '..........',
    ],
    walls: ['5,1>6,1', '5,3>6,3'],
  }),
  prepareLevel({
    id: 'p21',
    title: t('levels.p21.title'),
    difficulty: 21,
    precisionGoal: PRECISION_GOALS.tight,
    requiredNodeCount: 2,
    mask: [
      '..........',
      '...bb.....',
      '...##.....',
      '..r.......',
      '..........',
      '..........',
    ],
    walls: ['2,1>2,2', '2,2>2,3'],
  }),
  prepareLevel({
    id: 'p22',
    title: t('levels.p22.title'),
    difficulty: 22,
    precisionGoal: PRECISION_GOALS.tight,
    requiredNodeCount: 2,
    mask: [
      '..........',
      '..b##.....',
      '..#.......',
      '..###..r..',
      '..........',
      '..........',
    ],
    walls: ['6,2>7,2', '7,2>8,2'],
  }),
  prepareLevel({
    id: 'p23',
    title: t('levels.p23.title'),
    difficulty: 23,
    precisionGoal: PRECISION_GOALS.tight,
    requiredNodeCount: 2,
    mask: [
      '..........',
      '..bbb.....',
      '..##......',
      '..#....r..',
      '..........',
      '..........',
    ],
    walls: ['6,0>6,1', '6,1>6,2', '6,2>6,3'],
  }),
  prepareLevel({
    id: 'p24',
    title: t('levels.p24.title'),
    difficulty: 24,
    precisionGoal: PRECISION_GOALS.tight,
    requiredNodeCount: 2,
    mask: [
      '..........',
      '...bb.....',
      '..####....',
      '..###...r.',
      '..........',
      '..........',
    ],
    walls: ['7,1>7,2', '7,2>7,3'],
  }),
  prepareLevel({
    id: 'p25',
    title: t('levels.p25.title'),
    difficulty: 25,
    precisionGoal: PRECISION_GOALS.strict,
    requiredNodeCount: 2,
    mask: [
      '..........',
      '..b###....',
      '..###.....',
      '......r...',
      '..........',
      '..........',
    ],
    walls: ['5,3>6,3', '6,3>7,3'],
  }),
  prepareLevel({
    id: 'p26',
    title: t('levels.p26.title'),
    difficulty: 26,
    precisionGoal: PRECISION_GOALS.strict,
    requiredNodeCount: 2,
    mask: [
      '..........',
      '..bb......',
      '...#......',
      '..###.....',
      '.r........',
      '..........',
    ],
    walls: ['6,1>6,2', '7,2>7,3'],
  }),
  prepareLevel({
    id: 'p27',
    title: t('levels.p27.title'),
    difficulty: 27,
    hint: t('levels.p27.hint'),
    precisionGoal: PRECISION_GOALS.strict,
    requiredNodeCount: 3,
    mask: [
      '...........',
      '..bbb......',
      '....##.....',
      '....##..r..',
      '...........',
      '...........',
    ],
    walls: ['7,0>7,1', '7,1>7,2', '7,2>7,3'],
  }),
  prepareLevel({
    id: 'p28',
    title: t('levels.p28.title'),
    difficulty: 28,
    precisionGoal: PRECISION_GOALS.strict,
    requiredNodeCount: 3,
    mask: [
      '...........',
      '..b###.....',
      '..#........',
      '..###...r..',
      '...........',
      '...........',
    ],
    walls: ['6,2>7,2', '7,2>8,2'],
  }),
  prepareLevel({
    id: 'p29',
    title: t('levels.p29.title'),
    difficulty: 29,
    precisionGoal: PRECISION_GOALS.strict,
    requiredNodeCount: 3,
    mask: [
      '...........',
      '....bb.....',
      '....##.....',
      '..r.##.....',
      '...........',
      '...........',
    ],
    walls: ['2,1>2,2', '2,2>2,3', '2,3>2,4'],
  }),
  prepareLevel({
    id: 'p30',
    title: t('levels.p30.title'),
    difficulty: 30,
    precisionGoal: PRECISION_GOALS.strict,
    requiredNodeCount: 3,
    mask: [
      '...........',
      '..b##......',
      '....##.....',
      '.....##.r..',
      '...........',
      '...........',
    ],
    walls: ['7,1>8,1', '7,2>8,2'],
  }),
  prepareLevel({
    id: 'p31',
    title: t('levels.p31.title'),
    difficulty: 31,
    precisionGoal: PRECISION_GOALS.sharp,
    requiredNodeCount: 3,
    mask: [
      '...........',
      '....b......',
      '..####.....',
      '....#...r..',
      '....#......',
      '...........',
    ],
    walls: ['6,3>7,3', '7,3>8,3'],
  }),
  prepareLevel({
    id: 'p32',
    title: t('levels.p32.title'),
    difficulty: 32,
    precisionGoal: PRECISION_GOALS.sharp,
    requiredNodeCount: 3,
    mask: [
      '...........',
      '..bb#......',
      '....#......',
      '..###...r..',
      '...........',
      '...........',
    ],
    walls: ['5,0>5,1', '6,1>6,2', '7,2>7,3'],
  }),
  prepareLevel({
    id: 'p33',
    title: t('levels.p33.title'),
    difficulty: 33,
    precisionGoal: PRECISION_GOALS.sharp,
    requiredNodeCount: 3,
    mask: [
      '...........',
      '...bbb.....',
      '...###.....',
      '.r..#......',
      '...##......',
      '...........',
    ],
    walls: ['1,2>2,2', '1,3>2,3', '1,4>2,4'],
  }),
  prepareLevel({
    id: 'p34',
    title: t('levels.p34.title'),
    difficulty: 34,
    precisionGoal: PRECISION_GOALS.sharp,
    requiredNodeCount: 3,
    mask: [
      '...........',
      '..bbb......',
      '..###......',
      '....##..r..',
      '...........',
      '...........',
    ],
    walls: ['8,1>8,2', '8,2>8,3', '8,3>8,4'],
  }),
  prepareLevel({
    id: 'p35',
    title: t('levels.p35.title'),
    difficulty: 35,
    precisionGoal: PRECISION_GOALS.sharp,
    requiredNodeCount: 3,
    mask: [
      '...........',
      '..bb##.....',
      '..####.....',
      '....#...r..',
      '....#......',
      '...........',
    ],
    walls: ['6,0>7,0', '6,4>7,4'],
  }),
  prepareLevel({
    id: 'p36',
    title: t('levels.p36.title'),
    difficulty: 36,
    precisionGoal: PRECISION_GOALS.sharp,
    requiredNodeCount: 3,
    mask: [
      '...........',
      '..bbb......',
      '..####.....',
      '..#........',
      '..###..r...',
      '...........',
    ],
    walls: ['7,1>8,1', '8,1>9,1', '7,4>8,4'],
  }),
] as const;
