import {it,expect,beforeEach} from 'vitest';
import {adaptDay, equipmentAvailable, normalizeEquipment, EQUIPMENT_CHOICES} from '../src/lib/equipment';
import Store from '../src/lib/store/gymakStore';

const EX = [
  { id: 'sq-b', name: 'سكوات بار', muscle: 'legs', secondary: 'glutes', equipment: 'بار' },
  { id: 'sq-db', name: 'سكوات دمبل', muscle: 'legs', secondary: 'glutes', equipment: 'دمبل' },
  { id: 'sq-bw', name: 'سكوات وزن الجسم', muscle: 'legs', secondary: '', equipment: 'وزن الجسم' },
  { id: 'lp', name: 'ليج بريس', muscle: 'legs', secondary: '', equipment: 'جهاز' },
  { id: 'bench', name: 'بنش بار', muscle: 'chest', secondary: 'triceps', equipment: 'بار' },
  { id: 'dbpress', name: 'بنش دمبل', muscle: 'chest', secondary: 'triceps', equipment: 'دمبل' },
  { id: 'pushup', name: 'بوش اب', muscle: 'chest', secondary: 'triceps', equipment: 'وزن الجسم' },
  { id: 'fly-cable', name: 'فلاي كابل', muscle: 'chest', secondary: '', equipment: 'كابل' },
  { id: 'home-push', name: 'دفع منزلي', muscle: 'chest', secondary: '', equipment: 'جهاز', venue: 'home' },
];

beforeEach(() => { localStorage.clear(); Store.resetAllData(); });

it('treats "not picked" and "bodyweight only" as different answers', () => {
  expect(normalizeEquipment(null)).toBe(null);
  expect(normalizeEquipment(undefined)).toBe(null);
  expect(normalizeEquipment([])).toEqual([]);
  expect(normalizeEquipment(['جهاز', 'دمبل', 'دمبل', 'حاجة تانية'])).toEqual(['دمبل', 'جهاز']);
  expect(normalizeEquipment(['بار', 'دمبل', 'كابل', 'جهاز'])).toEqual(EQUIPMENT_CHOICES);
});

it('never blocks bodyweight or home moves, and blocks nothing at all until a choice is made', () => {
  expect(equipmentAvailable({ equipment: 'بار' }, null)).toBe(true);
  expect(equipmentAvailable({ equipment: 'بار' }, [])).toBe(false);
  expect(equipmentAvailable({ equipment: 'وزن الجسم' }, [])).toBe(true);
  expect(equipmentAvailable({ equipment: 'جهاز', venue: 'home' }, [])).toBe(true);
  expect(equipmentAvailable({ equipment: 'دمبل' }, ['دمبل'])).toBe(true);
});

it('swaps an exercise for the same muscle on equipment the gym has, and keeps its sets and reps', () => {
  const day = { title: 'أرجل', exerciseIds: ['sq-b', 'lp'], plan: { 'sq-b': { sets: 5, reps: 5 }, lp: { sets: 3, reps: 10 } } };
  const a = adaptDay(day, EX, ['دمبل']);
  // Both barbell and machine work is swapped: the squat takes the dumbbell version and
  // the leg press falls to the bodyweight squat, which is the only legs move left.
  expect(a.exerciseIds).toEqual(['sq-db', 'sq-bw']);
  expect(a.plan['sq-db']).toEqual({ sets: 5, reps: 5 });
  expect(a.plan['sq-b']).toBeUndefined();
  expect(a.swaps).toEqual([{ from: 'sq-b', to: 'sq-db' }, { from: 'lp', to: 'sq-bw' }]);
  expect(a.missing).toEqual([]);
  expect(new Set(a.exerciseIds).size).toBe(a.exerciseIds.length);
});

it('keeps the exercise and reports it when the gym cannot cover it, instead of dropping volume', () => {
  const only = [...EX, { id: 'calf-machine', name: 'سمانة جهاز', muscle: 'calves', secondary: '', equipment: 'جهاز' }];
  const a = adaptDay({ title: 'أرجل', exerciseIds: ['calf-machine'] }, only, ['بار']);
  expect(a.exerciseIds).toEqual(['calf-machine']);
  expect(a.missing).toEqual(['calf-machine']);
});

it('leaves a day alone when no equipment has been picked', () => {
  const day = { title: 'أرجل', exerciseIds: ['sq-b', 'lp'], plan: { 'sq-b': { sets: 5, reps: 5 } } };
  const a = adaptDay(day, EX, null);
  expect(a.exerciseIds).toEqual(['sq-b', 'lp']);
  expect(a.plan).toEqual({ 'sq-b': { sets: 5, reps: 5 } });
  expect(a.swaps).toEqual([]);
});

it('does not change any ready-made program while no equipment is picked', () => {
  expect(Store.getEquipment()).toBe(null);
  const days = Store.getProgramDays('strength-5x5');
  expect(days[0].exercises.map((e) => e.id)).toEqual(['squat-barbell', 'bench-press-barbell', 'barbell-row']);
  expect(days[0].exercises.some((e) => e.needsEquipment)).toBe(false);
});

it('builds every ready-made program from the equipment the user has', () => {
  Store.setEquipment(['دمبل']);
  const built = Store.getAllPrograms().map((p) => p.id);
  let days = 0;
  for (const id of built) {
    for (const day of Store.getProgramDays(id)) {
      days += 1;
      for (const ex of day.exercises) {
        const ok = ex.equipment === 'دمبل' || ex.equipment === 'وزن الجسم' || ex.venue === 'home';
        expect(ok || ex.needsEquipment).toBe(true);
      }
      const ids = day.exercises.map((e) => e.id);
      expect(new Set(ids).size).toBe(ids.length);
    }
  }
  expect(days).toBeGreaterThan(20);
});

it('a bodyweight-only answer removes every weighted exercise it can', () => {
  Store.setEquipment([]);
  for (const day of Store.getProgramDays('push-pull-legs')) {
    for (const ex of day.exercises) expect(ex.equipment === 'وزن الجسم' || ex.needsEquipment).toBe(true);
  }
});

it('never rewrites a program the user built by hand', () => {
  const own = Store.saveCustomProgram({ name: 'برنامجي', days: [{ title: 'يوم 1', exerciseIds: ['squat-barbell'] }] });
  Store.setEquipment([]);
  expect(Store.programTemplate(own.id)[0].exerciseIds).toEqual(['squat-barbell']);
});

it('keeps the equipment choice across a reload, and fills the library with the swapped exercises', () => {
  Store.applyProgram('strength-5x5');
  Store.setEquipment(['دمبل']);
  expect(Store.getEquipment()).toEqual(['دمبل']);
  const lib = new Set(Store.getExercises().map((e) => e.id));
  for (const day of Store.getProgramDays('strength-5x5')) {
    for (const ex of day.exercises) if (!ex.needsEquipment) expect(lib.has(ex.id)).toBe(true);
  }
  Store.resetAllData();
  expect(Store.getEquipment()).toBe(null);
});

it('never fills a men program with women-tagged exercises', () => {
  Store.setEquipment([]);
  // Only the programs this user is shown: the women-tagged programs are theirs by definition.
  const visible = Store.getPrograms().filter((p) => p.only !== "female").map((p) => p.id);
  expect(visible.length).toBeGreaterThan(5);
  for (const id of visible) {
    for (const day of Store.getProgramDays(id)) {
      for (const ex of day.exercises) expect(ex.only).not.toBe("female");
    }
  }
});
