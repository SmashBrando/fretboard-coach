// The metronome is a floating panel (src/shell/widgets.js), not a stage tool.
// This object holds its saved settings.

export default {
  id: 'metronome',
  title: 'Metronome',
  track: 'time',
  paceUnit: 'BPM',
  headline: run => ({ num: Math.max(1, Math.round(run.seconds / 60)), unit: 'min' }),
  defaults: { bpm: 80, beats: 4, auto: false, autoInc: 5, autoBars: 5, autoMax: 160, clickOn: true, accentOn: true },
};
