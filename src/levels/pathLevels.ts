import { prepareLevel as prepareBaseLevel, type LevelSource } from './levelDsl';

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
    title: 'Первый срез',
    difficulty: 1,
    hint: 'Оставьте обе синие точки внутри.',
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
    title: 'Сдвиг',
    difficulty: 2,
    hint: 'Контур может быть ступенчатым.',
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
    title: 'Тройка',
    difficulty: 3,
    hint: 'Захватите всю синюю группу.',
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
    title: 'Угол',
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
    title: 'Крюк',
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
    title: 'Лестница',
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
    title: 'Полка',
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
    title: 'Дуга',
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
    title: 'Поворот',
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
    title: 'Каскад',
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
    title: 'Ответвление',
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
    title: 'Носик',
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
    title: 'Сжатие',
    difficulty: 13,
    hint: 'Жёлтый узел должен лежать прямо на линии контура.',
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
    title: 'Перекос',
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
    title: 'Скоба',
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
    title: 'Тесный ход',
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
    title: 'Шаги',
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
    title: 'Рукоять',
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
    title: 'Тихая стенка',
    difficulty: 19,
    hint: 'Проведите линию через оба жёлтых узла и не зацепите стенку.',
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
    title: 'Сквозняк',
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
    title: 'Левый упор',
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
    title: 'Отсечка',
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
    title: 'Сужение',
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
    title: 'Трапеция',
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
    title: 'Ложный простор',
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
    title: 'Двойной обход',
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
    title: 'Отметка',
    difficulty: 27,
    hint: 'Теперь опор больше: маршрут важен не меньше площади.',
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
    title: 'Резкий крюк',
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
    title: 'Окошко слева',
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
    title: 'Ступень вниз',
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
    title: 'Шпиль',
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
    title: 'Плотный поворот',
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
    title: 'Левый шум',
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
    title: 'Правый шум',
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
    title: 'Выступ',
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
    title: 'Чистый разрез',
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
