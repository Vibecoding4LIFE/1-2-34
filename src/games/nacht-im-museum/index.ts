// Nacht im Museum – hide as an exhibit, steal the gold, flee from the torch. 'shared': the host moves everybody.
import { laufModule } from '../_arena/lauf';
import { MuseumClient } from './client';
import { MuseumGame } from './logic';
import { meta } from './meta';
export default laufModule(meta, (c, ids) => new MuseumGame(ids, c.durationSec, c.speed, c.seed, c.difficulty), () => new MuseumClient());
