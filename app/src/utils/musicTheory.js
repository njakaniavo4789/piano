export const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

export const FRENCH_NOTE_NAMES = {
  'C': 'Do', 'C#': 'Do♯', 'D': 'Ré', 'D#': 'Ré♯', 'E': 'Mi',
  'F': 'Fa', 'F#': 'Fa♯', 'G': 'Sol', 'G#': 'Sol♯', 'A': 'La', 'A#': 'La♯', 'B': 'Si',
};

export const CHORD_TYPES = {
  major: { name: 'Major', intervals: [0, 4, 7] },
  minor: { name: 'Minor', intervals: [0, 3, 7] },
  dominant7: { name: 'Dominant 7th', intervals: [0, 4, 7, 10] },
  major7: { name: 'Major 7th', intervals: [0, 4, 7, 11] },
  minor7: { name: 'Minor 7th', intervals: [0, 3, 7, 10] },
};

export const generatePianoNotes = () => {
  const notes = [];
  const whiteKeys = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];

  for (let octave = 0; octave <= 8; octave++) {
    if (octave === 0) {
      notes.push({ name: 'A', octave, type: 'white' });
      notes.push({ name: 'A#', octave, type: 'black' });
      notes.push({ name: 'B', octave, type: 'white' });
    } else if (octave === 8) {
      notes.push({ name: 'C', octave, type: 'white' });
    } else {
      whiteKeys.forEach(note => {
        notes.push({ name: note, octave, type: 'white' });
        if (note !== 'E' && note !== 'B') {
          notes.push({ name: `${note}#`, octave, type: 'black' });
        }
      });
    }
  }

  return notes.map(note => ({
    ...note,
    fullName: `${note.name}${note.octave}`,
    key: null,
  }));
};

export const keyboardMapping = {
  'Z': 'A0', 'S': 'A#0', 'X': 'B0',
  'C': 'C1', 'F': 'C#1', 'V': 'D1', 'G': 'D#1', 'B': 'E1',
  'N': 'F1', 'J': 'F#1', 'M': 'G1', 'K': 'G#1',
  'Q': 'C2', '2': 'C#2', 'W': 'D2', '3': 'D#2', 'E': 'E2',
  'R': 'F2', '5': 'F#2', 'T': 'G2', '6': 'G#2', 'Y': 'A2', '7': 'A#2', 'U': 'B2',
  'I': 'C3', '9': 'C#3', 'O': 'D3', '0': 'D#3', 'P': 'E3',
  '[': 'F3', '=': 'F#3', ']': 'G3', 'BACKSPACE': 'G#3', '\\': 'A3',
  '1': 'C4', '!': 'C#4', '@': 'D4', '#': 'D#4', '$': 'E4',
  '%': 'F4', '^': 'F#4', '&': 'G4', '*': 'G#4', '(': 'A4', ')': 'A#4', '_': 'B4',
  'A': 'C5', 'D': 'D5', 'H': 'E5',
};

export const getChordNotes = (rootName, rootOctave, type) => {
  const rootIndex = NOTE_NAMES.indexOf(rootName);
  const intervals = CHORD_TYPES[type].intervals;
  return intervals.map(interval => {
    const noteIndex = (rootIndex + interval) % 12;
    const octaveOffset = Math.floor((rootIndex + interval) / 12);
    return `${NOTE_NAMES[noteIndex]}${rootOctave + octaveOffset}`;
  });
};

export const toFrenchNoteName = (fullName) => {
  const match = fullName.match(/^([A-G]#?)(\d+)$/);
  if (!match) return fullName;
  return `${FRENCH_NOTE_NAMES[match[1]]}${match[2]}`;
};

export const toFrenchChordName = (rootName, type) => {
  const suffix = type === 'major' ? 'Majeur' : type === 'minor' ? 'Mineur' : type === 'dominant7' ? '7ème' : type === 'major7' ? 'maj7' : type === 'minor7' ? 'min7' : type;
  return `${FRENCH_NOTE_NAMES[rootName]} ${suffix}`;
};

export const PIANO_NOTES = generatePianoNotes();

PIANO_NOTES.forEach(note => {
  for (const [key, value] of Object.entries(keyboardMapping)) {
    if (value === note.fullName) {
      note.key = key;
      break;
    }
  }
});

export const MELODIES = [
  {
    id: 'beatles-let-it-be',
    title: 'The Beatles - Let It Be',
    tempo: 75,
    notes: [
      ['C4', 1], ['E4', 1], ['D4', 1], ['C4', 1], ['D4', 0.5], ['E4', 0.5], ['G4', 1.5], ['E4', 0.5], ['D4', 1], ['C4', 1], ['D4', 0.5], ['E4', 0.5], ['C4', 2],
      ['E4', 1], ['G4', 1], ['A4', 1], ['G4', 1], ['E4', 0.5], ['D4', 0.5], ['C4', 2],
      ['C4', 1], ['E4', 1], ['G4', 1], ['A4', 1], ['C5', 1.5], ['B4', 0.5], ['A4', 1], ['G4', 1], ['E4', 0.5], ['D4', 0.5], ['C4', 2],
      ['G4', 1], ['A4', 1], ['G4', 1], ['F4', 0.5], ['E4', 0.5], ['D4', 1], ['C4', 2],
      ['C4', 1], ['E4', 1], ['D4', 1], ['C4', 1], ['D4', 0.5], ['E4', 0.5], ['G4', 1.5], ['E4', 0.5], ['D4', 1], ['C4', 1], ['D4', 0.5], ['E4', 0.5], ['C4', 2],
      ['A4', 1], ['G4', 1], ['F4', 1], ['E4', 1], ['D4', 1], ['C4', 2], ['C4', 1], ['E4', 1], ['G4', 2],
    ],
  },
  {
    id: 'clair-de-lune',
    title: 'Au clair de la lune',
    tempo: 100,
    notes: [
      ['C4', 1], ['C4', 1], ['C4', 1], ['D4', 1], ['E4', 2],
      ['D4', 1], ['C4', 1], ['E4', 1], ['D4', 1], ['C4', 2],
      ['E4', 1], ['D4', 1], ['C4', 1], ['D4', 1], ['E4', 1], ['E4', 1],
      ['D4', 2], ['C4', 2],
      ['C4', 1], ['C4', 1], ['C4', 1], ['D4', 1], ['E4', 2],
      ['D4', 1], ['C4', 1], ['E4', 1], ['D4', 1], ['C4', 2],
      ['E4', 1], ['D4', 1], ['C4', 1], ['D4', 1], ['E4', 1], ['E4', 1],
      ['D4', 2], ['C4', 2],
    ],
  },
  {
    id: 'frere-jacques',
    title: 'Frère Jacques',
    tempo: 120,
    notes: [
      ['C4', 1], ['D4', 1], ['E4', 1], ['C4', 1],
      ['C4', 1], ['D4', 1], ['E4', 1], ['C4', 1],
      ['E4', 1], ['F4', 1], ['G4', 2],
      ['E4', 1], ['F4', 1], ['G4', 2],
      ['G4', 0.75], ['A4', 0.25], ['G4', 0.5], ['F4', 0.5], ['E4', 0.5], ['C4', 0.5],
      ['G4', 0.75], ['A4', 0.25], ['G4', 0.5], ['F4', 0.5], ['E4', 0.5], ['C4', 0.5],
      ['C4', 0.5], ['G4', 0.5], ['C5', 2],
      ['C4', 0.5], ['G4', 0.5], ['C5', 2],
    ],
  },
  {
    id: 'joyeux-anniversaire',
    title: 'Joyeux Anniversaire',
    tempo: 100,
    notes: [
      ['G4', 0.75], ['G4', 0.25], ['A4', 1], ['G4', 1], ['C5', 1], ['B4', 2],
      ['G4', 0.75], ['G4', 0.25], ['A4', 1], ['G4', 1], ['D5', 1], ['C5', 2],
      ['G4', 0.75], ['G4', 0.25], ['G5', 1], ['E5', 1], ['C5', 1], ['B4', 1], ['A4', 2],
      ['F5', 0.75], ['F5', 0.25], ['E5', 1], ['C5', 1], ['D5', 1], ['C5', 2],
    ],
  },
];
