import { useEffect, useRef, useState } from 'react';
import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';
import * as Tone from 'tone';
import { Note, Scale } from 'tonal';

type Gesture = 'Open palm' | 'Three fingers' | 'Peace sign' | 'Index finger' | 'Closed fist' | 'Thumbs up' | 'Index + ring' | 'Middle + ring' | 'Index + little' | 'Unclear';
type SongChord = { name: string; intervals: number[]; voicing: number[]; gesture: Gesture };
type LyricRow = { text: string; chords: { name: string; at: number }[] };
type SongSection = { name: string; progression: string[]; lyrics: LyricRow[] };
type Song = { id: string; title: string; artist: string; sound?: 'ambient-strings' | 'dreamy-piano'; lyricsEditable?: boolean; chords: SongChord[]; sections: SongSection[]; sources: { label: string; url: string }[]; confidence: string };
const chordTypes: Partial<Record<Gesture, string>> = {
  'Open palm': 'maj7', 'Three fingers': 'm9', 'Peace sign': 'sus2', 'Index finger': 'maj9',
};
const fingers = [['✋', 'OPEN PALM', 'MAJOR 7TH'], ['☷', 'THREE FINGERS', 'MINOR 9TH'], ['✌', 'PEACE SIGN', 'SUSPENDED 2ND'], ['☝', 'INDEX FINGER', 'MAJOR 9TH'], ['✊', 'CLOSED FIST', 'FADE TO SILENCE']];
const songs: Song[] = [{
  id: 'cry-cas', title: 'Cry', artist: 'Cigarettes After Sex', lyricsEditable: true,
  chords: [
    { name: 'Am', intervals: [0, 3, 7], voicing: [0, 7, 12, 15, 19], gesture: 'Open palm' },
    { name: 'D7', intervals: [0, 4, 7, 10], voicing: [0, 7, 10, 16], gesture: 'Three fingers' },
    { name: 'Gmaj7', intervals: [0, 4, 7, 11], voicing: [0, 7, 12, 16, 23], gesture: 'Peace sign' },
    { name: 'Em', intervals: [0, 3, 7], voicing: [0, 7, 12, 15, 19], gesture: 'Index finger' },
  ],
  sections: [
    { name: 'Intro', progression: ['Am', 'D7', 'Gmaj7', 'Em'], lyrics: [] },
    { name: 'Verse 1', progression: ['Am', 'D7', 'Gmaj7', 'Em'], lyrics: [] },
    { name: 'Chorus', progression: ['Am', 'D7', 'Gmaj7', 'Em'], lyrics: [] },
    { name: 'Verse 2', progression: ['Am', 'D7', 'Gmaj7', 'Em'], lyrics: [] },
    { name: 'Chorus', progression: ['Am', 'D7', 'Gmaj7', 'Em'], lyrics: [] },
    { name: 'Instrumental break', progression: ['Am', 'D7', 'Gmaj7', 'Em'], lyrics: [] },
    { name: 'Final chorus', progression: ['Am', 'D7', 'Gmaj7', 'Em'], lyrics: [] },
    { name: 'Outro', progression: ['Am', 'D7', 'Gmaj7', 'Em'], lyrics: [] },
  ],
  sources: [
    { label: 'Chords-and-tabs.net (Am–D7–Gmaj7–Em)', url: 'https://www.chords-and-tabs.net/song/name/cigarettes-after-sex-cry' },
    { label: 'GuitarTuna original-version D7 fingering', url: 'https://guitartuna.com/chords/cry-cigarettes-after-sex-original-guitar-chords-66f5e671888fd86235401176' },
    { label: 'mychords.net (same chord sequence/sections)', url: 'https://mychords.net/cigarettes-after-sex/202120-cigarettes-after-sex-cry.html' },
    { label: 'ChordsBase (simplified Am–D–G–Em variant)', url: 'https://www.chordsbase.com/guitar-chords/cigarettes-after-sex/cry' },
    { label: 'Official artist song page', url: 'https://www.cigarettesaftersex.com/record/cry' },
  ],
  confidence: 'Several charts agree on Am–D7–Gmaj7–Em, while simplified charts use D/G. D7 keeps the dominant seventh quality and uses the published guitar fingering x-x-0-2-1-2, voiced here as D3–A3–C4–F#4 without a doubled fifth. Other AETHER synth voicings are adaptations, not note-for-note studio transcriptions.',
}, {
  id: 'third-avenue', title: 'Third Avenue', artist: 'Rocco', sound: 'ambient-strings', lyricsEditable: true,
  chords: [
    { name: 'G', intervals: [0, 4, 7], voicing: [0, 7, 12, 16, 19], gesture: 'Open palm' },
    { name: 'Em7', intervals: [0, 3, 7, 10], voicing: [0, 7, 12, 15, 19, 22], gesture: 'Three fingers' },
    { name: 'Am7', intervals: [0, 3, 7, 10], voicing: [0, 7, 12, 15, 19, 22], gesture: 'Peace sign' },
    { name: 'D7', intervals: [0, 4, 7, 10], voicing: [0, 7, 10, 16, 19], gesture: 'Index finger' },
    { name: 'D9', intervals: [0, 4, 7, 10, 14], voicing: [0, 7, 10, 14, 16, 19], gesture: 'Thumbs up' },
    { name: 'Bm7', intervals: [0, 3, 7, 10], voicing: [0, 7, 10, 15, 19, 22], gesture: 'Closed fist' },
  ],
  sections: [
    { name: 'Intro', progression: ['G', 'Em7', 'Am7', 'D7'], lyrics: [] },
    { name: 'Verse 1', progression: ['G', 'Em7', 'Am7', 'D7'], lyrics: [] },
    { name: 'Chorus', progression: ['Am7', 'D9', 'G', 'Bm7', 'Em7', 'Am7', 'D9'], lyrics: [] },
    { name: 'Verse 2', progression: ['G', 'Em7', 'Am7', 'D7'], lyrics: [] },
    { name: 'Chorus', progression: ['Am7', 'D9', 'G', 'Bm7', 'Em7', 'Am7', 'D9'], lyrics: [] },
  ],
  sources: [],
  confidence: 'Chord names, progression, section order, and displayed lyric lines were transcribed from user-provided screenshots. Instrument voicings are AETHER arrangements, not verified studio transcriptions.',
}, {
  id: 'ode-to-the-mets', title: 'Ode to the Mets', artist: 'The Strokes', lyricsEditable: true,
  chords: [
    { name: 'F#m7', intervals: [0, 3, 7, 10], voicing: [0, 7, 10, 15, 19], gesture: 'Open palm' },
    { name: 'B', intervals: [0, 4, 7], voicing: [0, 7, 12, 16, 19], gesture: 'Three fingers' },
    { name: 'G#m', intervals: [0, 3, 7], voicing: [0, 7, 12, 15, 19], gesture: 'Peace sign' },
    { name: 'C#m', intervals: [0, 3, 7], voicing: [0, 7, 12, 15, 19], gesture: 'Index finger' },
    { name: 'E', intervals: [0, 4, 7], voicing: [0, 7, 12, 16, 19], gesture: 'Closed fist' },
    { name: 'A', intervals: [0, 4, 7], voicing: [0, 7, 12, 16, 19], gesture: 'Thumbs up' },
  ],
  sections: [
    { name: 'Intro', progression: ['F#m7', 'B', 'G#m', 'C#m'], lyrics: [] },
    { name: 'Verse 1', progression: ['F#m7', 'B', 'G#m', 'C#m'], lyrics: [] },
    { name: 'Pre-Chorus', progression: ['G#m', 'C#m', 'F#m7', 'B'], lyrics: [] },
    { name: 'Chorus', progression: ['F#m7', 'B', 'G#m', 'C#m'], lyrics: [] },
    { name: 'Bridge', progression: ['F#m7', 'B', 'E', 'C#m'], lyrics: [] },
    { name: 'Verse 2', progression: ['F#m7', 'B', 'G#m', 'C#m'], lyrics: [] },
    { name: 'Instrumental', progression: ['F#m7', 'B', 'E', 'C#m'], lyrics: [] },
    { name: 'Outro', progression: ['E', 'F#m7', 'A', 'B'], lyrics: [] },
  ],
  sources: [
    { label: 'GuitarTabsExplorer chord chart', url: 'https://www.guitartabsexplorer.com/strokes/ode-to-the-mets-chords' },
    { label: 'UkuTabs chord chart and section structure', url: 'https://ukutabs.com/t/the-strokes/ode-to-the-mets/' },
    { label: 'Songparts key and recorded section structure', url: 'https://songparts.com/songs/the-strokes/ode-to-the-mets' },
  ],
  confidence: 'The main F#m7–B–G#m–C#m loop and the E/F#m7/A/B outro are corroborated by two chord arrangements. Some charts vary B to B7 and differ in section labels. This entry follows the F#m7–B version; AETHER uses its own wide-spaced synth voicings. Lyrics are intentionally left for user input.',
}, {
  id: 'last-christmas', title: 'Last Christmas', artist: 'Wham!', lyricsEditable: true,
  chords: [
    { name: 'D', intervals: [0, 4, 7], voicing: [0, 7, 12, 16, 19], gesture: 'Open palm' },
    { name: 'Bm7(11)', intervals: [0, 3, 7, 10, 17], voicing: [0, 7, 10, 14, 17, 19], gesture: 'Three fingers' },
    { name: 'Em', intervals: [0, 3, 7], voicing: [0, 7, 12, 15, 19], gesture: 'Peace sign' },
    { name: 'A', intervals: [0, 4, 7], voicing: [0, 7, 12, 16, 19], gesture: 'Index finger' },
  ],
  sections: [
    { name: 'Intro', progression: ['D', 'Bm7(11)', 'Em', 'A'], lyrics: [] },
    { name: 'Verse 1', progression: ['D', 'Bm7(11)', 'Em', 'A'], lyrics: [] },
    { name: 'Chorus', progression: ['D', 'Bm7(11)', 'Em', 'A'], lyrics: [] },
    { name: 'Verse 2', progression: ['D', 'Bm7(11)', 'Em', 'A'], lyrics: [] },
    { name: 'Chorus', progression: ['D', 'Bm7(11)', 'Em', 'A'], lyrics: [] },
    { name: 'Instrumental', progression: ['D', 'Bm7(11)', 'Em', 'A'], lyrics: [] },
    { name: 'Final chorus', progression: ['D', 'Bm7(11)', 'Em', 'A'], lyrics: [] },
    { name: 'Outro', progression: ['D', 'Bm7(11)', 'Em', 'A'], lyrics: [] },
  ],
  sources: [
    { label: 'GuitarTabsExplorer chord chart', url: 'https://www.guitartabsexplorer.com/wham/last-christmas-%28ver4%29-chords' },
    { label: 'ChordLines key and chord summary', url: 'https://www.chordlines.com/wham/last-christmas' },
    { label: 'Detailed Bm7 / Bm7(11) analysis', url: 'https://hatsukoiclub.com/chord-analysis-71' },
    { label: 'Chord chart including Bm7', url: 'https://www.cifraclub.com/wham/last-christmas/' },
    { label: 'Song structure notes', url: 'https://en.wikipedia.org/wiki/Last_Christmas' },
  ],
  confidence: 'Simplified charts call this chord Bm, while detailed analyses and arrangements use Bm7 and Bm7(11) variants. AETHER voices it as Bm7(11) to capture the added seventh and eleventh color. The base D–Bm–Em–A loop is cross-checked; the song alternates extensions, so this sustained pad condenses them into one chord. Lyrics are left for user input.',
}, {
  id: 'who-knows', title: 'Who Knows', artist: 'Daniel Caesar', lyricsEditable: true,
  chords: [
    { name: 'Dbmaj7', intervals: [0, 4, 7, 11], voicing: [0, 7, 11, 16, 19], gesture: 'Open palm' },
    { name: 'Eb7', intervals: [0, 4, 7, 10], voicing: [0, 7, 10, 16, 19], gesture: 'Three fingers' },
    { name: 'Gbmaj7', intervals: [0, 4, 7, 11], voicing: [0, 7, 11, 16, 19], gesture: 'Peace sign' },
    { name: 'Gbm7', intervals: [0, 3, 7, 10], voicing: [0, 7, 10, 15, 19], gesture: 'Index finger' },
    { name: 'Db', intervals: [0, 4, 7], voicing: [0, 7, 12, 16, 19], gesture: 'Closed fist' },
    { name: 'Db7', intervals: [0, 4, 7, 10], voicing: [0, 7, 10, 16, 19], gesture: 'Thumbs up' },
    { name: 'Fm7', intervals: [0, 3, 7, 10], voicing: [0, 7, 10, 15, 19], gesture: 'Index + ring' },
    { name: 'Bbm7', intervals: [0, 3, 7, 10], voicing: [0, 7, 10, 15, 19], gesture: 'Middle + ring' },
    { name: 'Dmaj7', intervals: [0, 4, 7, 11], voicing: [0, 7, 11, 16, 19], gesture: 'Index + little' },
  ],
  sections: [
    { name: 'Verse 1', progression: ['Dbmaj7', 'Eb7', 'Gbmaj7', 'Dbmaj7'], lyrics: [] },
    { name: 'Interlude', progression: ['Gbm7', 'Dbmaj7'], lyrics: [] },
    { name: 'Chorus', progression: ['Dbmaj7', 'Eb7', 'Gbmaj7', 'Dbmaj7'], lyrics: [] },
    { name: 'Verse 2', progression: ['Dbmaj7', 'Eb7', 'Gbmaj7', 'Dbmaj7'], lyrics: [] },
    { name: 'Interlude', progression: ['Dmaj7', 'Dbmaj7'], lyrics: [] },
    { name: 'Bridge', progression: ['Db', 'Dbmaj7', 'Db7', 'Gbmaj7', 'Gbm7', 'Fm7', 'Bbm7', 'Eb7', 'Dmaj7'], lyrics: [] },
    { name: 'Instrumental', progression: ['Dbmaj7', 'Eb7', 'Gbmaj7', 'Dbmaj7', 'Gbm7', 'Dbmaj7'], lyrics: [] },
    { name: 'Outro', progression: ['Dbmaj7', 'Eb7', 'Gbmaj7', 'Dbmaj7'], lyrics: [] },
  ],
  sources: [
    { label: 'UkuTabs chord chart and section mapping', url: 'https://ukutabs.com/d/daniel-caesar/who-knows/' },
    { label: 'Chords Easy section chart', url: 'https://chordseasy.com/song/39560/who-knows/' },
    { label: 'Hooktheory key and analysis', url: 'https://www.hooktheory.com/theorytab/view/daniel-caesar/who-knows' },
  ],
  confidence: 'Key and core Dbmaj7–Eb7–Gbmaj7 changes are cross-checked in sectioned charts. Bridge adds Db, Db7, Gbm7, Fm7, Bbm7 and Dmaj7 in the cited arrangement. Chord symbols are shown in flat spelling; voicings are AETHER synth arrangements. Lyrics are left for user input.',
}, {
  id: 'about-you-1975', title: 'About You', artist: 'The 1975', lyricsEditable: true,
  chords: [
    { name: 'D', intervals: [0, 4, 7], voicing: [0, 7, 12, 16, 19], gesture: 'Open palm' },
    { name: 'A', intervals: [0, 4, 7], voicing: [0, 7, 12, 16, 19], gesture: 'Three fingers' },
    { name: 'Bm', intervals: [0, 3, 7], voicing: [0, 7, 12, 15, 19], gesture: 'Peace sign' },
    { name: 'G', intervals: [0, 4, 7], voicing: [0, 7, 12, 16, 19], gesture: 'Index finger' },
  ],
  sections: [
    { name: 'Intro', progression: ['D', 'A', 'Bm', 'G'], lyrics: [] },
    { name: 'Verse 1', progression: ['D', 'A', 'Bm', 'G', 'A'], lyrics: [] },
    { name: 'Chorus', progression: ['D', 'A', 'Bm', 'G', 'A'], lyrics: [] },
    { name: 'Verse 2', progression: ['D', 'A', 'Bm', 'G', 'A'], lyrics: [] },
    { name: 'Chorus', progression: ['D', 'A', 'Bm', 'G', 'A'], lyrics: [] },
    { name: 'Bridge', progression: ['D', 'A', 'Bm', 'Bm', 'G', 'A', 'D', 'A'], lyrics: [] },
    { name: 'Outro', progression: ['Bm', 'G', 'D', 'A'], lyrics: [] },
  ],
  sources: [
    { label: 'GuitarTabsExplorer chord chart and sections', url: 'https://www.guitartabsexplorer.com/1975/about-you-chords' },
    { label: 'Hooktheory key and harmonic analysis', url: 'https://www.hooktheory.com/theorytab/view/the-1975/about-you' },
  ],
  confidence: 'This entry is The 1975 song. The D–A–Bm–G chord set and section layout follow the linked chord chart; other arrangements add extensions such as Amaj7, Bm7, or Gmaj7. AETHER uses clean triad identities with wide synth voicings. Lyrics are left for user input.',
}, {
  id: 'glimpse-of-us-joji', title: 'Glimpse of Us', artist: 'Joji', sound: 'dreamy-piano', lyricsEditable: true,
  chords: [
    { name: 'Bbm7', intervals: [0, 3, 7, 10], voicing: [0, 7, 10, 15, 19], gesture: 'Open palm' },
    { name: 'Eb7', intervals: [0, 4, 7, 10], voicing: [0, 7, 10, 16, 19], gesture: 'Three fingers' },
    { name: 'Ab', intervals: [0, 4, 7], voicing: [0, 7, 12, 16, 19], gesture: 'Peace sign' },
    { name: 'Fm', intervals: [0, 3, 7], voicing: [0, 7, 12, 15, 19], gesture: 'Index finger' },
  ],
  sections: [
    { name: 'Intro', progression: ['Bbm7', 'Eb7', 'Ab', 'Fm'], lyrics: [] },
    { name: 'Verse 1', progression: ['Bbm7', 'Eb7', 'Ab', 'Fm'], lyrics: [] },
    { name: 'Pre-Chorus', progression: ['Bbm7', 'Eb7', 'Ab', 'Fm'], lyrics: [] },
    { name: 'Chorus', progression: ['Bbm7', 'Eb7', 'Ab', 'Fm'], lyrics: [] },
    { name: 'Verse 2', progression: ['Bbm7', 'Eb7', 'Ab', 'Fm'], lyrics: [] },
    { name: 'Chorus', progression: ['Bbm7', 'Eb7', 'Ab', 'Fm'], lyrics: [] },
    { name: 'Bridge', progression: ['Bbm7', 'Eb7', 'Ab', 'Fm'], lyrics: [] },
    { name: 'Outro', progression: ['Bbm7', 'Eb7', 'Ab', 'Fm'], lyrics: [] },
  ],
  sources: [
    { label: 'Mazmazika chord analysis (core chord set)', url: 'https://www.mazmazika.com/chordanalyzer/joji-songs/glimpse-of-us-chords' },
    { label: 'UkuTabs chord chart', url: 'https://ukutabs.com/j/joji/glimpse-of-us/' },
    { label: 'Published score preview', url: 'https://listeninglab.stantons.com/scores/0/1/1/2/7/8/9/2/leon-01127892.pdf' },
  ],
  confidence: 'This entry is Joji’s song. Bbm7, Eb7, Ab, and Fm are identified as the main chords by the linked analysis and appear in the published score preview. This is a simplified core loop rather than a bar-by-bar transcription; some charts use Bbm instead of Bbm7 and include passing chords. Lyrics are left for user input.',
}];

export default function App() {
  const video = useRef<HTMLVideoElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const tracker = useRef<HandLandmarker | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const synth = useRef<Tone.PolySynth | null>(null);
  const stringLayer = useRef<Tone.PolySynth | null>(null);
  const reverb = useRef<Tone.Reverb | null>(null);
  const delay = useRef<Tone.FeedbackDelay | null>(null);
  const limiter = useRef<Tone.Limiter | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);
  const lastGesture = useRef<Gesture>('Unclear');
  const gestureCandidate = useRef<Gesture>('Unclear');
  const gestureCandidateFrames = useRef(0);
  const fadeTimer = useRef<number | null>(null);
  const [cameraOn, setCameraOn] = useState(false);
  const [audioOn, setAudioOn] = useState(false);
  const [gesture, setGesture] = useState<Gesture>('Unclear');
  const [trackingReady, setTrackingReady] = useState(false);
  const [currentChord, setCurrentChord] = useState('—');
  const [key, setKey] = useState('C');
  const [scale, setScale] = useState('Major');
  const [preset, setPreset] = useState('Dreamy');
  const [endless, setEndless] = useState(false);
  const [recording, setRecording] = useState(false);
  const [volume, setVolume] = useState(-14);
  const [error, setError] = useState('');
  const [energy, setEnergy] = useState(false);
  const [songMode, setSongMode] = useState(false);
  const [songPickerOpen, setSongPickerOpen] = useState(false);
  const [selectedSong, setSelectedSong] = useState<Song | null>(null);
  const [activeSongChord, setActiveSongChord] = useState('');
  const [songLyrics, setSongLyrics] = useState<Record<string, string>>({});

  function configureStringLayer(enabled: boolean) {
    if (enabled && !stringLayer.current && delay.current) {
      const layer = new Tone.PolySynth(Tone.Synth, {
        oscillator: { type: 'fatsawtooth', count: 2, spread: 5 },
        envelope: { attack: 3.4, decay: 2.2, sustain: 0.42, release: 6.5 },
      }).connect(delay.current);
      layer.volume.value = -60;
      stringLayer.current = layer;
    }
    const layer = stringLayer.current;
    if (!layer) return;
    layer.volume.cancelScheduledValues(Tone.now());
    layer.volume.rampTo(enabled ? volume - 18 : -60, 1.4);
    if (!enabled) layer.releaseAll();
  }

  async function activateAudio() {
    try {
      await Tone.start();
      if (!synth.current) {
        const peakGuard = new Tone.Limiter(-3).toDestination();
        const strings = selectedSong?.sound === 'ambient-strings';
        const piano = selectedSong?.sound === 'dreamy-piano';
        const room = new Tone.Reverb({ decay: strings ? 6 : piano ? 6.8 : 4, wet: strings ? 0.32 : piano ? 0.34 : 0.26 }).connect(peakGuard);
        const echo = new Tone.FeedbackDelay('8n.', strings ? 0.11 : piano ? 0.12 : 0.08).connect(room);
        const pad = new Tone.PolySynth(Tone.Synth, {
          oscillator: { type: strings ? 'fatsawtooth' : piano ? 'triangle' : 'sine', count: strings ? 2 : 1, spread: strings ? 8 : 0 },
          envelope: strings
            ? { attack: 2.5, decay: 1.8, sustain: 0.72, release: 8 }
            : piano
              ? { attack: 0.085, decay: 2.8, sustain: 0.1, release: 4.4 }
              : { attack: 1.2, decay: 1.4, sustain: 0.58, release: 5.5 },
        }).connect(echo);
        pad.volume.value = volume - (strings ? 9 : piano ? 9 : 0);
        reverb.current = room;
        delay.current = echo;
        limiter.current = peakGuard;
        synth.current = pad;
        configureStringLayer(piano);
      }
      setAudioOn(true);
      const notes = Scale.get(`${key} ${scale}`).notes;
      const root = notes[0] || 'C';
      synth.current.triggerAttackRelease([`${root}3`, `${root}4`, `${root}5`], 2.5, undefined, 0.22);
      setCurrentChord(`${root} ambient`);
      setEnergy(true);
      window.setTimeout(() => setEnergy(false), 1200);
      setError('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Audio could not start.');
    }
  }

  async function activateCamera() {
    try {
      setError('');
      stream.current = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: 240, height: 180, frameRate: { ideal: 10, max: 10 } }, audio: false });
      setCameraOn(true);
      try {
        const vision = await FilesetResolver.forVisionTasks('/wasm');
        const options = {
          baseOptions: { modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task' },
          runningMode: 'VIDEO' as const,
          numHands: 2,
        };
        try {
          tracker.current = await HandLandmarker.createFromOptions(vision, { ...options, baseOptions: { ...options.baseOptions, delegate: 'GPU' } });
        } catch {
          tracker.current = await HandLandmarker.createFromOptions(vision, options);
        }
        setTrackingReady(true);
        setError('');
      } catch (e) {
        tracker.current = null;
        setTrackingReady(false);
        setError(`Camera is on, but hand tracking could not load: ${e instanceof Error ? e.message : 'model/WASM unavailable'}. Check your internet connection and reload.`);
      }
    } catch (e) {
      stream.current?.getTracks().forEach(track => track.stop());
      setCameraOn(false);
      const name = e instanceof DOMException ? e.name : '';
      setError(name === 'NotAllowedError' ? 'Camera access was denied. Allow camera access for localhost in your browser settings, then try again.' : name === 'NotFoundError' ? 'No camera was found. Connect a camera and try again.' : e instanceof Error ? `Camera could not start: ${e.message}` : 'Camera could not start. Check browser permissions and try again.');
    }
  }

  useEffect(() => {
    if (!cameraOn || !video.current || !stream.current) return;
    video.current.srcObject = stream.current;
    void video.current.play().catch(e => setError(e instanceof Error ? e.message : 'Camera preview could not play.'));
  }, [cameraOn]);

  function classify(landmarks: { x: number; y: number }[]): Gesture {
    if (landmarks.length < 21) return 'Unclear';
    const up = (tip: number, joint: number) => landmarks[tip].y < landmarks[joint].y - 0.025;
    const extended = [up(8, 6), up(12, 10), up(16, 14), up(20, 18)];
    const pose = extended.map(Boolean).map(isUp => isUp ? '1' : '0').join('');
    if (pose === '1010') return 'Index + ring';
    if (pose === '0110') return 'Middle + ring';
    if (pose === '1001') return 'Index + little';
    const count = extended.filter(Boolean).length;
    if (count === 0 && landmarks[4].y < landmarks[3].y - 0.04) return 'Thumbs up';
    if (count >= 4) return 'Open palm';
    if (count === 0) return 'Closed fist';
    if (extended[0] && extended[1] && !extended[2] && !extended[3]) return 'Peace sign';
    if (extended[0] && !extended[1] && !extended[2] && !extended[3]) return 'Index finger';
    if (count === 3) return 'Three fingers';
    return 'Unclear';
  }

  function playChord(kind: Gesture) {
    const instrument = synth.current;
    const songChord = songMode ? selectedSong?.chords.find(chord => chord.gesture === kind) : undefined;
    const chordType = chordTypes[kind];
    if (!instrument || (!songChord && !chordType)) return;
    const notes = Scale.get(`${key} ${scale}`).notes;
    if (!notes.length) return;
    const songRoot = songChord?.name.match(/^[A-G](?:#|b)?/)?.[0];
    const baseMidi = songChord ? Note.midi(`${songRoot ?? 'C'}3`) ?? 48 : Note.midi(`${key}3`) ?? 48;
    const intervals: Record<string, number[]> = {
      maj7: [0, 4, 7, 11], m9: [0, 3, 7, 10, 14], sus2: [0, 2, 7], maj9: [0, 4, 7, 11, 14],
    };
    const offsets = songChord?.intervals ?? intervals[chordType!] ?? intervals.maj7;
    const tones = songChord
      ? songChord.voicing.map(interval => Tone.Frequency(baseMidi + interval, 'midi').toNote())
      : offsets.map(interval => Tone.Frequency(baseMidi + interval, 'midi').toNote());
    const root = Note.fromMidi(baseMidi);
    if (fadeTimer.current !== null) {
      window.clearTimeout(fadeTimer.current);
      fadeTimer.current = null;
    }
    instrument.volume.cancelScheduledValues(Tone.now());
    const strings = selectedSong?.sound === 'ambient-strings';
    const piano = selectedSong?.sound === 'dreamy-piano';
    instrument.volume.rampTo(volume - (strings ? 9 : piano ? 9 : 0), 0.8);
    instrument.releaseAll();
    const frequencies = tones.map(note => Tone.Frequency(note).toFrequency());
    instrument.triggerAttack(frequencies, undefined, piano ? 0.72 : 1);
    if (piano && stringLayer.current) {
      stringLayer.current.releaseAll();
      stringLayer.current.triggerAttack(frequencies);
    }
    const label = songChord?.name ?? `${root} ${chordType}`;
    setCurrentChord(label);
    if (songChord) setActiveSongChord(songChord.name);
    setEnergy(true);
    window.setTimeout(() => setEnergy(false), 1200);
  }

  function fadeOutAfterGesture() {
    if (fadeTimer.current !== null) window.clearTimeout(fadeTimer.current);
    fadeTimer.current = window.setTimeout(() => {
      const instrument = synth.current;
      if (instrument) {
        instrument.volume.cancelScheduledValues(Tone.now());
        instrument.volume.rampTo(-60, 1.5);
        window.setTimeout(() => instrument.releaseAll(), 1600);
      }
      const layer = stringLayer.current;
      if (layer && selectedSong?.sound === 'dreamy-piano') {
        layer.volume.cancelScheduledValues(Tone.now());
        layer.volume.rampTo(-60, 1.8);
        window.setTimeout(() => layer.releaseAll(), 1900);
      }
      fadeTimer.current = null;
    }, 1000);
  }

  useEffect(() => {
    if (!cameraOn || !trackingReady || !video.current || !canvas.current) return;
    let frame = 0;
    let previousTime = -1;
    let previousDetection = 0;
    const draw = () => {
      frame = requestAnimationFrame(draw);
      const input = video.current;
      const overlay = canvas.current;
      if (!tracker.current || !input || !overlay || input.readyState < HTMLMediaElement.HAVE_CURRENT_DATA || input.currentTime === previousTime) return;
      previousTime = input.currentTime;
      const now = performance.now();
      if (now - previousDetection < 200) return;
      previousDetection = now;
      const context = overlay.getContext('2d');
      if (!context) return;
      context.clearRect(0, 0, overlay.width, overlay.height);
      let result: ReturnType<HandLandmarker['detectForVideo']>;
      try { result = tracker.current.detectForVideo(input, performance.now()); }
      catch (e) { setError(`Hand tracking stopped: ${e instanceof Error ? e.message : 'detection error'}`); return; }
      result.landmarks.forEach(hand => hand.forEach(point => {
        context.fillStyle = '#b5a4ff';
        context.beginPath();
        context.arc(point.x * overlay.width, point.y * overlay.height, 3.2, 0, Math.PI * 2);
        context.fill();
      }));
      const leftIndex = result.handedness.findIndex(hand => hand[0]?.categoryName === 'Left');
      const left = leftIndex >= 0 ? result.landmarks[leftIndex] : undefined;
      const detected = left ? classify(left) : 'Unclear';
      if (detected === gestureCandidate.current) gestureCandidateFrames.current++;
      else {
        gestureCandidate.current = detected;
        gestureCandidateFrames.current = 1;
      }
      if (gestureCandidateFrames.current >= 2 && detected !== lastGesture.current) {
        lastGesture.current = detected;
        setGesture(detected);
        if (detected === 'Unclear' || (detected === 'Closed fist' && !selectedSong?.chords.some(chord => chord.gesture === detected))) fadeOutAfterGesture();
        else playChord(detected);
      }
    };
    draw();
    return () => cancelAnimationFrame(frame);
  }, [cameraOn, trackingReady, key, scale, audioOn, songMode, selectedSong]);

  useEffect(() => {
    if (!audioOn || !endless) return;
    const timer = window.setInterval(() => playChord((['Open palm', 'Three fingers', 'Peace sign', 'Index finger'] as Gesture[])[Math.floor(Math.random() * 4)]), 6500);
    return () => window.clearInterval(timer);
  }, [endless, audioOn, key, scale]);

  useEffect(() => {
    if (synth.current) synth.current.volume.value = volume - (selectedSong?.sound === 'ambient-strings' ? 9 : selectedSong?.sound === 'dreamy-piano' ? 9 : 0);
    if (stringLayer.current && selectedSong?.sound === 'dreamy-piano') stringLayer.current.volume.value = volume - 18;
  }, [volume, audioOn, selectedSong]);
  useEffect(() => () => {
    stream.current?.getTracks().forEach(track => track.stop());
    tracker.current?.close(); synth.current?.dispose(); stringLayer.current?.dispose(); reverb.current?.dispose(); delay.current?.dispose(); limiter.current?.dispose();
  }, []);

  function toggleCamera() {
    if (cameraOn) {
      stream.current?.getTracks().forEach(track => track.stop());
      tracker.current?.close(); tracker.current = null; setTrackingReady(false); setCameraOn(false); setGesture('Unclear');
    } else void activateCamera();
  }

  function toggleRecording() {
    if (recording) { recorder.current?.stop(); setRecording(false); return; }
    if (!synth.current) { setError('Activate audio before recording.'); return; }
    const destination = Tone.getContext().createMediaStreamDestination();
    synth.current.connect(destination);
    const capture = new MediaRecorder(destination.stream);
    chunks.current = [];
    capture.ondataavailable = event => chunks.current.push(event.data);
    capture.onstop = () => {
      const link = document.createElement('a');
      link.href = URL.createObjectURL(new Blob(chunks.current, { type: 'audio/webm' }));
      link.download = 'aether-performance.webm'; link.click(); URL.revokeObjectURL(link.href);
    };
    capture.start(); recorder.current = capture; setRecording(true);
  }

  function chooseSong(song: Song) {
    setSelectedSong(song);
    setSongMode(true);
    lastGesture.current = 'Unclear';
    setActiveSongChord('');
    setCurrentChord('Choose a left-hand gesture');
    if (synth.current) {
      synth.current.releaseAll();
      const strings = song.sound === 'ambient-strings';
      const piano = song.sound === 'dreamy-piano';
      synth.current.set({
        oscillator: { type: strings ? 'fatsawtooth' : piano ? 'triangle' : 'sine', count: strings ? 2 : 1, spread: strings ? 8 : 0 },
        envelope: strings
          ? { attack: 2.5, decay: 1.8, sustain: 0.72, release: 8 }
          : piano
            ? { attack: 0.085, decay: 2.8, sustain: 0.1, release: 4.4 }
            : { attack: 1.2, decay: 1.4, sustain: 0.58, release: 5.5 },
      });
      synth.current.volume.value = volume - (strings ? 9 : piano ? 9 : 0);
      configureStringLayer(piano);
      if (reverb.current) {
        reverb.current.decay = strings ? 6 : piano ? 6.8 : 4;
        reverb.current.wet.rampTo(strings ? 0.32 : piano ? 0.34 : 0.26, 1.1);
      }
      if (delay.current) {
        delay.current.delayTime.value = strings || piano ? Tone.Time('8n.').toSeconds() : Tone.Time('8n').toSeconds();
        delay.current.feedback.rampTo(strings ? 0.11 : piano ? 0.12 : 0.08, 1.1);
      }
    }
    setSongPickerOpen(false);
  }

  return <main>
    <header><a className="brand"><i>✳</i> AETHER</a><span className="tag">AN INSTRUMENT FOR THE IN-BETWEEN</span><button className="secondary" onClick={() => setSongPickerOpen(true)}>♫  CHOOSE SONG</button><div className="status"><b className={audioOn ? 'on' : ''} />{audioOn ? 'AUDIO ACTIVE' : 'AUDIO OFF'} <b className={cameraOn ? 'on' : ''} />{cameraOn ? 'CAMERA LIVE' : 'CAMERA OFF'}</div></header>
    <section className="hero"><div className="eyebrow">A GESTURE-CONTROLLED SOUND SPACE</div><h1>Make room for<br /><em>the unexpected.</em></h1><p>Move slowly. Listen closely. Let your hands shape the atmosphere.</p>
      <div className="orb-wrap"><div className={`orb ${energy ? 'pulse' : ''}`}><div className="orb-core" /><div className="ring r1" /><div className="ring r2" /><div className="ring r3" /></div><div className="orb-caption">{currentChord}<small>{gesture === 'Unclear' ? 'WAITING FOR A GESTURE' : gesture.toUpperCase()}</small></div></div>
      <div className="hero-actions"><button className="primary" onClick={() => audioOn ? (synth.current?.releaseAll(), stringLayer.current?.releaseAll(), setAudioOn(false)) : void activateAudio()}>{audioOn ? 'Ⅱ  PAUSE AUDIO' : '▶  ACTIVATE AUDIO'}</button><button className="secondary" onClick={toggleCamera}>{cameraOn ? 'CAMERA OFF' : '◎  ENABLE CAMERA'}</button></div>{error && <div className="error">{error}</div>}
    </section>
    <section className="studio"><div className="section-title"><span>01 / YOUR INSTRUMENT</span><span>LIVE INPUT</span></div><div className="grid">
      <article className="panel camera-panel"><div className="panel-head"><div><small>CAMERA INPUT</small><h2>Your hands, in space</h2></div><span className="live-dot" /></div><div className="video-box">{cameraOn ? <><video ref={video} muted playsInline /><canvas ref={canvas} width="640" height="480" /></> : <div className="cam-empty"><div>◎</div><span>Enable camera to see your hands</span><small>Your video stays on this device</small></div>}</div><div className="hand-row"><div><small>LEFT HAND · {songMode ? 'SONG CHORDS' : 'CHORDS'}</small><b>{gesture}</b></div><div><small>RIGHT HAND · DISABLED</small><b>Song mode uses left hand only</b></div></div></article>
      {songMode && selectedSong && <aside className="panel song-sheet"><div className="section-title"><span>LYRIC & CHORD SHEET</span><span>LIVE</span></div><div className="song-chord-legend">{selectedSong.chords.map(chord => <button key={chord.name} className={`legend-chord ${activeSongChord === chord.name ? 'active' : ''}`} onClick={() => playChord(chord.gesture)}><b>{chord.name}</b><span>{chord.gesture}</span></button>)}</div><div className="song-scroll">{selectedSong.sections.map((section, si) => <article className="song-section" key={`${section.name}-${si}`}><h3>{section.name}</h3>{section.lyrics.length ? section.lyrics.map((row, ri) => <div className="lyric-line" key={ri}><div className="inline-chords">{row.chords.map((chord, ci) => <span key={ci} className={activeSongChord === chord.name ? "inline-chord active" : "inline-chord"} style={{ left: `${chord.at}ch` }}>{chord.name}</span>)}</div><p className="clean-lyric">{row.text}</p></div>)  : selectedSong.lyricsEditable && !['Intro', 'Instrumental'].includes(section.name) ? <><div className="song-progression">{section.progression.map((name, pi) => { const chord = selectedSong.chords.find(item => item.name === name); return <button key={name + pi} className={"song-chord " + (activeSongChord === name ? 'active' : '')} onClick={() => chord && playChord(chord.gesture)}><b>{name}</b><small>{chord?.gesture}</small></button>; })}</div><label className="lyrics-entry"><span>PASTE YOUR LYRICS · SAVED IN THIS PAGE</span><textarea value={songLyrics[selectedSong.id + ':' + si] ?? ''} onChange={event => setSongLyrics(current => ({ ...current, [selectedSong.id + ':' + si]: event.target.value }))} placeholder="Add lyrics for this section here. Chords above show the verified section progression." /></label>{songLyrics[selectedSong.id + ':' + si] && <div className="user-lyrics">{songLyrics[selectedSong.id + ':' + si].split(/\r?\n/).filter(Boolean).map((line, li) => <p key={li}>{line}</p>)}</div>}</> : <div className="instrumental">{section.name === 'Instrumental' ? 'Instrumental' : section.name} · {section.progression.join(' · ')}</div>}</article>)}</div>{selectedSong.sources.length > 0 && <div className="song-references">{selectedSong.sources.map(source => <a key={source.url} href={source.url} target="_blank" rel="noreferrer">{source.label} ↗</a>)}<p>{selectedSong.confidence}</p></div>}</aside>}      <article className="panel controls"><small>02 / SOUND DESIGN {songMode ? '· SONG MODE' : ''}</small><h2>{selectedSong ? `${selectedSong.title} · ${selectedSong.artist}` : 'Find your color'}</h2>{!songMode && <><label>KEY <select value={key} onChange={event => setKey(event.target.value)}>{['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'].map(value => <option key={value}>{value}</option>)}</select></label><label>SCALE <select value={scale} onChange={event => setScale(event.target.value)}>{['Major', 'Minor', 'Dorian', 'Lydian', 'Mixolydian'].map(value => <option key={value}>{value}</option>)}</select></label></>}<label>ATMOSPHERE <select value={preset} onChange={event => setPreset(event.target.value)}>{['Dreamy', 'Melancholic', 'Celestial'].map(value => <option key={value}>{value}</option>)}</select></label><div className="slider-label"><span>MASTER LEVEL</span><span>{volume} dB</span></div><input type="range" min="-36" max="0" value={volume} onChange={event => setVolume(Number(event.target.value))} /><div className="switch-row"><span>ENDLESS MODE<small>Evolving composition</small></span><button className={`switch ${endless ? 'enabled' : ''}`} onClick={() => setEndless(!endless)} aria-label="Toggle endless mode"><i /></button></div><button className={`record ${recording ? 'recording' : ''}`} onClick={toggleRecording}>{recording ? '■  STOP & DOWNLOAD' : '●  RECORD PERFORMANCE'}</button></article>
    </div></section>
    {!songMode && <section className="mapping"><div className="section-title"><span>03 / GESTURE MAP</span><span>{cameraOn ? trackingReady ? 'TRACKING READY' : 'LOADING TRACKER…' : 'READY'}</span></div><div className="gesture-grid">{fingers.map((item, index) => { const kinds: Gesture[] = ['Open palm', 'Three fingers', 'Peace sign', 'Index finger', 'Closed fist']; return <button className="gesture-card" key={item[1]} onClick={() => index === 4 ? synth.current?.releaseAll() : playChord(kinds[index])}><span>{item[0]}</span><small>{item[1]}</small><b>{item[2]}</b></button>; })}</div></section>}    {songPickerOpen && <div className="modal-backdrop" onClick={() => setSongPickerOpen(false)}><section className="song-modal" onClick={e => e.stopPropagation()}><button className="modal-close" onClick={() => setSongPickerOpen(false)}>×</button><small>SONG LIBRARY</small><h2>Choose a song</h2>{songs.map(song => <button className="song-option" onClick={() => chooseSong(song)}><b>{song.title}</b><span>{song.artist}</span><small>{song.chords.map(chord => chord.name).join(' · ')}</small></button>)}<p>Song chords are community transcriptions. Lyrics are not bundled; paste lyrics you’re entitled to use into the section fields.</p></section></div>}
    <footer><span>✳ AETHER</span><span>LISTEN WITH YOUR WHOLE BODY</span><span>MADE OF AIR & FREQUENCY</span></footer>
  </main>;
}
