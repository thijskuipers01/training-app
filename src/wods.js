// Well-known CrossFit workouts. Weights are the men's prescribed (Rx) ones, in kg.
const time = (short, ...text) => ({ type: 'For time', short: 'For time: ' + short, text: text.join('\n') });
const amrap = (cap, ...text) => ({ type: 'AMRAP', cap, short: 'As many rounds as possible in ' + cap + ' min', text: text.join('\n') });
export const WODS = {
  Fran: time('21-15-9', '21-15-9 reps of:', 'Thrusters, 43 kg', 'Pull-ups'),
  Cindy: amrap(20, '5 pull-ups', '10 push-ups', '15 air squats'),
  Murph: time('run, 600 reps, run', '1.6 km run', '100 pull-ups', '200 push-ups', '300 air squats', '1.6 km run'),
  Amanda: time('9-7-5', '9-7-5 reps of:', 'Muscle-ups', 'Squat snatches, 61 kg'),
  Angie: time('100 of each', '100 pull-ups', '100 push-ups', '100 sit-ups', '100 air squats'),
  Annie: time('50-40-30-20-10', '50-40-30-20-10 reps of:', 'Double-unders', 'Sit-ups'),
  Badger: time('3 rounds', '3 rounds of:', '30 squat cleans, 43 kg', '30 pull-ups', '800 m run'),
  Candy: time('5 rounds', '5 rounds of:', '20 pull-ups', '40 push-ups', '60 air squats'),
  Christine: time('3 rounds', '3 rounds of:', '500 m row', '12 deadlifts, your own body weight', '21 box jumps'),
  Daniel: time('down and back up', '50 pull-ups', '400 m run', '21 thrusters, 43 kg', '800 m run', '21 thrusters, 43 kg', '400 m run', '50 pull-ups'),
  Diane: time('21-15-9', '21-15-9 reps of:', 'Deadlifts, 102 kg', 'Handstand push-ups'),
  DT: time('5 rounds', '5 rounds of:', '12 deadlifts, 70 kg', '9 hang power cleans, 70 kg', '6 push jerks, 70 kg'),
  Elizabeth: time('21-15-9', '21-15-9 reps of:', 'Cleans, 61 kg', 'Ring dips'),
  'Filthy Fifty': time('10 × 50 reps', '50 box jumps, 60 cm', '50 jumping pull-ups', '50 kettlebell swings, 16 kg', '50 walking lunge steps', '50 knees-to-elbows', '50 push presses, 20 kg', '50 back extensions', '50 wall balls, 9 kg', '50 burpees', '50 double-unders'),
  Grace: time('30 reps', '30 clean and jerks, 61 kg'),
  Helen: time('3 rounds', '3 rounds of:', '400 m run', '21 kettlebell swings, 24 kg', '12 pull-ups'),
  Isabel: time('30 reps', '30 snatches, 61 kg'),
  Jackie: time('row, 50, 30', '1000 m row', '50 thrusters, 20 kg', '30 pull-ups'),
  JT: time('21-15-9', '21-15-9 reps of:', 'Handstand push-ups', 'Ring dips', 'Push-ups'),
  Karen: time('150 reps', '150 wall balls, 9 kg'),
  Kelly: time('5 rounds', '5 rounds of:', '400 m run', '30 box jumps, 60 cm', '30 wall balls, 9 kg'),
  Mary: amrap(20, '5 handstand push-ups', '10 pistols (one-legged squats)', '15 pull-ups'),
  Michael: time('3 rounds', '3 rounds of:', '800 m run', '50 back extensions', '50 sit-ups'),
  Nancy: time('5 rounds', '5 rounds of:', '400 m run', '15 overhead squats, 43 kg'),
  Nate: amrap(20, '2 muscle-ups', '4 handstand push-ups', '8 kettlebell swings, 32 kg'),
  Ryan: time('5 rounds', '5 rounds of:', '7 muscle-ups', '21 burpees')
};
const plain = (t) => t.toLowerCase().replace(/[-\s]+/g, '');
// Finds by name or by movement: "pull ups" also finds Cindy.
export const findWod = (name, q) => { const all = plain(name + ' ' + WODS[name].text), hit = (w) => all.includes(plain(w)); return !q.trim() || hit(q) || q.trim().split(/\s+/).every(hit); };
