// Laser-Tanz – dodge thin light beams on a shrinking stage. 'shared': the host moves everybody and announces the beams.
import { laufModule } from '../_arena/lauf';
import { LaserClient } from './client';
import { LaserGame } from './logic';
import { meta } from './meta';
export default laufModule(meta, (c, ids) => new LaserGame(ids, c.durationSec, c.speed, c.seed, c.difficulty), () => new LaserClient());
