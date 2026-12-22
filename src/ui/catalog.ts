// Display info for all 25 planned games. Used as fallback when a game is not yet in the registry
// (intro cards, settings pick-list preview, mock mode). Real games win: see gameInfo().
import { GAMES, getGame } from '../core/registry';
import type { GameMeta } from '../core/game-api';
import type { Category } from '../core/types';

type Stub = [id: string, name: string, emoji: string, cat: Category, min: number, max: number, desc: string, hint: string, bg: string, accent: string];
const STUBS: Stub[] = [
  ['papierflieger', 'Papierflieger', '✈️', 'race', 1, 12, 'Segelt alle durch denselben Himmel. Wer am weitesten fliegt, gewinnt.', 'Halten = steigen, loslassen = Sturzflug', '#A6DAF7', '#F285A8'],
  ['farbkampf', 'Farbkampf', '🪣', 'action', 2, 12, 'Alle klecksen gleichzeitig auf dieselbe Wand. Die größte Fläche gewinnt.', 'Tippe auf die Wand. Eimer und Rolle volltippen: Der letzte Tropfen gewinnt sie!', '#FBE2BE', '#F285A8'],
  ['tipp-tempo', 'Tipptempo', '👆', 'action', 2, 12, 'Wer tippt in der Zeit am häufigsten? Schnapp dir Powerups.', 'Tippe so schnell du kannst', '#3a0f6e', '#ffd23f'],
  ['ampel-reflex', 'Ampelreflex', '🚦', 'action', 2, 12, 'Bei Grün so schnell wie möglich drücken. Fehlstarts kosten Punkte.', 'Tippe bei Grün', '#0f3d3a', '#22e3a0'],
  ['farben-chaos', 'Farbenchaos', '🎨', 'action', 2, 12, 'Das Wort sagt eine Farbe, die Schrift zeigt eine andere. Wähle die richtige.', 'Tippe die Farbe der Schrift', '#4a0f55', '#ff8ce0'],
  ['zahlen-jagd', 'Zahlenjagd', '🔢', 'action', 2, 12, 'Tippe die Zahlen von 1 bis 30 in der richtigen Reihenfolge.', 'Tippe die nächste Zahl', '#0f2d5c', '#35c8ff'],
  ['ballon-pump', 'Ballonpumpe', '🎈', 'action', 2, 12, 'Pumpe den Ballon auf und sichere Punkte, bevor er platzt.', 'Halte zum Pumpen, tippe zum Sichern', '#5c1235', '#ff3d7f'],
  ['bomben-weitergabe', 'Bombe weitergeben', '💣', 'action', 3, 12, 'Gib die tickende Bombe weiter. Wer sie beim Knall hat, ist raus.', 'Tippe auf einen Mitspieler', '#3b1010', '#ff7a3d'],
  ['kart-sprint', 'Kartrennen', '🏎️', 'race', 2, 12, 'Rennen von oben mit Drift und Items auf kurzen Strecken.', 'Joystick lenkt, Knopf driftet', '#103a1c', '#a3ff4f'],
  ['ochs-am-berg', 'Ochs am Berg', '🐂', 'race', 2, 12, 'Schleicht zum Ochsen, aber bleibt stehen, wenn er sich umdreht!', 'Halten = schleichen, loslassen = stehen', '#CBE7C9', '#FFB46E'],
  ['falsche-tueren', 'Falsche Türen', '🚪', 'race', 2, 12, 'Viele Türen sind nur gemalt. Renn durch die echten!', 'Joystick rennt, Knopf schubst', '#FBE2BE', '#7DBDF0'],
  ['laser-tanz', 'Lasertanz', '✨', 'arena', 2, 12, 'Tanz zwischen den Lichtstrahlen, die Bühne schrumpft.', 'Joystick läuft, Knopf hüpft', '#B79BEA', '#FFD95E'],
  ['farbinsel', 'Farbinsel', '🏝️', 'arena', 2, 12, 'Die Fahne ruft eine Farbe, alle anderen Inseln versinken!', 'Joystick läuft, Knopf schubst', '#A6DAF7', '#F285A8'],
  ['nacht-im-museum', 'Nacht im Museum', '🔦', 'arena', 3, 12, 'Klaut das Gold und verkleidet euch, bevor der Wächter leuchtet.', 'Joystick läuft, Knopf verkleidet', '#B79BEA', '#FFD95E'],
  ['papier-voelkerball', 'Völkerball', '🏐', 'arena', 2, 12, 'Abwerfen, ausweichen, fangen. Wer getroffen wird, wechselt die Seite.', 'Joystick läuft, Knopf wirft und fängt', '#FBE2BE', '#F58E84'],
  ['strasse-frei', 'Straße frei!', '🚦', 'race', 2, 12, 'Hüpf über Straßen, Flüsse und Gleise, bevor die Walze kommt.', 'Ein Wisch = ein Schritt', '#BFE8C4', '#8F88A3'],
  ['minigolf', 'Minigolf für alle', '⛳', 'action', 2, 12, 'Alle Bälle rollen gleichzeitig. Wer ist zuerst im Loch?', 'Zurückziehen und loslassen', '#A8E6BC', '#F58E84'],
  ['raumschiff', 'Raumschiff in Panik', '🚀', 'action', 2, 8, 'Jeder hat andere Knöpfe. Ruft euch Befehle zu und bestraft, wer patzt!', 'Rufen und Knöpfe drücken', '#C9BCEB', '#FFB46E'],
  ['spion', 'Der Spion weiß nichts', '🕵️', 'brain', 4, 12, 'Alle kennen den Ort, nur einer nicht. Wer ist der Spion?', 'Reden, fragen, abstimmen', '#DCD3F5', '#F9BDD0'],
  ['keks-ritzer', 'Keksritzer', '🍪', 'action', 2, 12, 'Ritze die Form aus dem Keks, ohne ihn zu zerbrechen.', 'Nadel langsam ziehen', '#F9D9E2', '#E3B778'],
  ['blinde-sieben', 'Blinde 7 Sekunden', '⏱️', 'action', 2, 12, 'Die Uhr verschwindet. Drück genau bei 7,00!', 'Im richtigen Moment tippen', '#D8CCF3', '#FFD95E'],
  ['faltet-sich', 'Was faltet sich da?', '📄', 'brain', 2, 12, 'Ein Bild faltet sich auf. Wer erkennt es zuerst?', 'Namen antippen', '#FBE2BE', '#B79BEA'],
  ['wellenlaenge', 'Auf einer Wellenlänge', '📻', 'creative', 3, 12, 'Einer sagt ein Wort, alle stellen den Zeiger zwischen zwei Gegensätze.', 'Reden und Zeiger ziehen', '#CFEAF9', '#B79BEA'],
  ['labyrinth-rennen', 'Labyrinth', '🌀', 'race', 2, 12, 'Gleiches Labyrinth für alle. Wer zuerst am Ziel ist, gewinnt.', 'Ein Wisch = ein Schritt', '#2a1a6e', '#9b6bff'],
  ['eis-hockey', 'Eishockey', '🏒', 'arena', 2, 4, 'Rutschiges Eishockey als Turnier.', 'Joystick bewegt den Schläger', '#0f3a5c', '#35c8ff'],
  ['auto-fussball', 'Autofußball', '⚽', 'arena', 2, 12, 'Kleine Autos schießen den Ball ins Tor.', 'Joystick lenkt, Knopf boostet', '#0f4a2f', '#22e3a0'],
  ['schleimspur', 'Schleimspur', '🐍', 'arena', 2, 12, 'Alle wachsen gleichzeitig. Wer fremde Spuren berührt, scheidet aus.', 'Joystick steuert deine Schleimspur', '#1a4a0f', '#a3ff4f'],
  ['koenigsteich', 'Königsteich', '🧊', 'arena', 2, 12, 'Schubs die anderen von der schrumpfenden Eisscholle.', 'Joystick bewegt, Knopf schubst', '#0f3a5c', '#8de7ff'],
  ['muenzen-fang', 'Münzenfang', '🪙', 'arena', 2, 12, 'Sammle Münzen und blockiere die anderen.', 'Joystick bewegt dich', '#4a360f', '#ffd23f'],
  ['kanonen-duell', 'Kanonenduell', '💥', 'arena', 2, 12, 'Winkel und Kraft einstellen und gegnerische Türme treffen.', 'Ziehen zum Zielen, loslassen feuert', '#4a1a0f', '#ff7a3d'],
  ['team-tauziehen', 'Tauziehen', '🪢', 'arena', 2, 12, 'Zwei Teams, wildes Tippen im Takt.', 'Tippe im Takt', '#5c1235', '#ff3d7f'],
  ['quiz-rakete', 'Quizrakete', '🚀', 'brain', 2, 12, 'Schnelle Quizfragen. Je schneller, desto höher steigt die Rakete.', 'Tippe die richtige Antwort', '#1a1a6e', '#35c8ff'],
  ['schaetz-duell', 'Schätzduell', '🫘', 'brain', 2, 12, 'Wer am nächsten an der richtigen Zahl liegt, gewinnt.', 'Gib deine Schätzung ein', '#3a2a0f', '#ffd23f'],
  ['wortblitz', 'Wortblitz', '🔤', 'brain', 2, 12, 'Finde so viele Wörter wie möglich aus denselben Buchstaben.', 'Tippe Buchstaben nacheinander', '#0f4a4a', '#00e5c7'],
  ['luegen-detektiv', 'Lügendetektiv', '🕵️', 'brain', 3, 12, 'Wahr oder gelogen? Überzeuge oder durchschaue die anderen.', 'Tippe und stimme ab', '#3a0f4a', '#8b5cff'],
  ['memory-blitz', 'Memory Blitz', '🧠', 'memory', 2, 12, 'Merke dir eine wachsende Folge aus Farben und Tönen.', 'Tippe die Folge nach', '#4a0f55', '#ff8ce0'],
  ['rhythmus-party', 'Rhythmusparty', '🥁', 'memory', 2, 12, 'Tippe im Takt der Musik auf die Noten.', 'Tippe im Takt', '#3a0f6e', '#9b6bff'],
  ['wackel-turm', 'Wackelturm', '🧱', 'memory', 2, 12, 'Stapele Blöcke so genau wie möglich.', 'Tippe zum Absetzen', '#5c360f', '#ff7a3d'],
  ['mal-raten', 'Malen und Raten', '✏️', 'creative', 3, 12, 'Einer zeichnet, die anderen raten.', 'Zeichne mit dem Finger', '#0f3a5c', '#35c8ff'],
  ['showdown', '1-2-34 Showdown', '🏆', 'creative', 2, 12, 'Das große Finale mit Blitzaufgaben in vier Stufen.', 'Folge den Anweisungen', '#5c0f3a', '#ffd23f'],
];

export const CATALOG: GameMeta[] = STUBS.map(([id, name, emoji, category, minPlayers, maxPlayers, description, hint, bg, accent]) => ({
  id, name, emoji, description, category, formats: ['ffa'], minPlayers, maxPlayers, durationSec: 45, netMode: 'parallel',
  controls: { kind: id.includes('hockey') || id.includes('kart') || id.includes('labyrinth') || id.includes('schleim') || id.includes('muenzen') || id.includes('koenig') || id.includes('fussball') ? ['joystick', 'buttons'] : ['tap'], buttons: [{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }], hint, keyboardHint: 'Pfeiltasten / WASD, Leertaste' },
  theme: { bg, accent }, music: { bpm: 110 + (id.length % 6) * 4, mood: (['hype', 'funky', 'tense', 'chill', 'epic'] as const)[id.length % 5] },
}));

/** Games that were removed but still appear in saved matches. */
const RETIRED: Record<string, [string, string]> = { 'lauf-dschungel': ['Dschungellauf', '🐒'] };

/** Registered game meta, or catalog fallback, or a neutral placeholder (never the raw id: players must not see it). */
export function gameInfo(id: string): GameMeta {
  return getGame(id)?.meta ?? CATALOG.find((g) => g.id === id) ?? {
    ...CATALOG[0], id, name: RETIRED[id]?.[0] ?? 'Altes Spiel', emoji: RETIRED[id]?.[1] ?? '🎲', description: '', theme: { bg: '#2b1566', accent: '#ffd23f' },
  };
}

/** What the host can pick from: registered games, or the full catalog as a preview when none are registered. */
export function pickableGames(): { metas: GameMeta[]; preview: boolean } {
  const real = GAMES.map((g) => g.meta).filter((m) => !m.hidden);
  return real.length ? { metas: real, preview: false } : { metas: CATALOG, preview: true };
}
