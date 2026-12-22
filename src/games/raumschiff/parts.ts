// The twelve controls of the ship. Every one really does something, see `Ship.use` in logic.ts.
export const STEUER = 0, SCHUB = 1, PUMPE = 2, KUEHLER = 3, SCHILD = 4, LASER = 5, KABEL = 6, LICHT = 7, FUNK = 8, NETZ = 9, KOMPASS = 10, WISCHER = 11;
export interface Part { name: string; does: string; opts: readonly string[]; bg: string; side: string }
const P = (name: string, does: string, opts: string[], bg: string, side: string): Part => ({ name, does, opts, bg, side });
export const PARTS: readonly Part[] = [
  P('Steuer', 'lenkt das Schiff', ['▲', '■', '▼'], '#A6DAF7', '#4E92C9'), P('Schub', 'macht schnell und heiß', ['1', '2', '3'], '#FFB46E', '#C97A2E'), P('Pumpe', 'füllt den Tank', ['Pumpen'], '#A8E6BC', '#5FB57C'), P('Kühler', 'Gedrückt halten', ['Halten'], '#CFEAF9', '#4E92C9'),
  P('Schild', 'hält Strahlung ab', ['Schild'], '#E6DBF8', '#8A6BC4'), P('Laser', 'zerlegt Schrott', ['Feuer'], '#F9BDB6', '#D0695E'), P('Kabel', 'bringt Strom zurück', ['A', 'B', 'C'], '#FFD95E', '#D9A92E'), P('Licht', 'an im Dunkeln', ['An', 'Aus'], '#FFEFB0', '#D9A92E'),
  P('Funk', 'antwortet Fremden', ['●', '▲', '■', '★'], '#F9BDD0', '#C4577C'), P('Netz', 'fängt Sterne', ['Netz raus'], '#CDEFD8', '#5FB57C'), P('Kompass', 'zeigt den Kurs', ['N', 'O', 'S', 'W'], '#FFF9EE', '#C9A06A'), P('Wischer', 'putzt die Scheibe', ['Wischen'], '#DDF1FB', '#4E92C9'),
];
/** What the phone of somebody ELSE shows. `v` is the value the control must get. */
export function order(c: number, v: number): string {
  switch (c) {
    case STEUER: return ['Felsbrocken! Steuer nach OBEN ▲', 'Felsbrocken! Steuer in die MITTE ■', 'Felsbrocken! Steuer nach UNTEN ▼'][v];
    case SCHUB: return ['Enge Stelle! Schub auf 1', 'Reisetempo! Schub auf 2', 'Freie Bahn! Schub auf 3'][v];
    case PUMPE: return 'Tank fast leer! PUMPEN, PUMPEN!'; case KUEHLER: return 'Viel zu heiß! KÜHLER halten!'; case SCHILD: return 'Sonnensturm! SCHILD an!'; case LASER: return 'Schrott im Weg! LASER, Feuer!';
    case KABEL: return `Sicherung raus! KABEL in ${'ABC'[v]}`; case LICHT: return v ? 'Lichthungrige Motten! LICHT AUS' : 'Stockdunkel! LICHT AN'; case FUNK: return `Fremde fragen! FUNK antwortet ${['● Kreis', '▲ Dreieck', '■ Viereck', '★ Stern'][v]}`;
    case NETZ: return 'Goldstern! NETZ raus!'; case KOMPASS: return `Neuer Kurs! KOMPASS auf ${['NORD', 'OST', 'SÜD', 'WEST'][v]}`; default: return 'Alles verschmiert! WISCHER an!';
  }
}
/** Controls that every crew needs, then the rest. */
export const CORE = [STEUER, SCHUB, PUMPE, KUEHLER, LASER, SCHILD, KABEL, FUNK], MORE = [NETZ, LICHT, KOMPASS, WISCHER];
export const partsFor = (n: number): number => Math.max(8, Math.min(12, n * 4));
