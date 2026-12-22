// Minigolf für alle – one lane, all balls at once. 'shared': the host's physics counts, phones run the same physics.
import { blattModule } from '../_arena/blatt';
import { GolfClient } from './client';
import { GolfGame } from './logic';
import { meta } from './meta';
export default blattModule(meta, (c, ids) => new GolfGame(ids, c.durationSec, c.speed, c.seed, c.difficulty), () => new GolfClient());
