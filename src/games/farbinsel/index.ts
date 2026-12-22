// Farbinsel – run to the called island before all others sink. 'shared': the host moves everybody and calls the islands.
import { laufModule } from '../_arena/lauf';
import { InselClient } from './client';
import { InselGame } from './logic';
import { meta } from './meta';
export default laufModule(meta, (c, ids) => new InselGame(ids, c.durationSec, c.speed, c.seed, c.difficulty), () => new InselClient());
