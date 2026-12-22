// Falsche Türen – a run through walls of real and painted doors. 'shared': only the host knows which doors are real.
import { laufModule } from '../_arena/lauf';
import { TuerenClient } from './client';
import { TuerenGame } from './logic';
import { meta } from './meta';
export default laufModule(meta, (c, ids) => new TuerenGame(ids, c.durationSec, c.speed, c.seed, c.difficulty), () => new TuerenClient());
