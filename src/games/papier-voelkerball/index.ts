// Papierball-Völkerball – dodgeball where nobody is out, everybody only changes sides. 'shared' on the host.
import { laufModule } from '../_arena/lauf';
import { VoelkerClient } from './client';
import { VoelkerGame } from './logic';
import { meta } from './meta';
export default laufModule(meta, (c, ids) => new VoelkerGame(ids, c.durationSec, c.speed, c.seed, c.difficulty), () => new VoelkerClient());
