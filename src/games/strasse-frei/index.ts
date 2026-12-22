// Straße frei! – hop over roads, rivers and rails. 'shared': the host owns places, phones compute the traffic themselves.
import { blattModule } from '../_arena/blatt';
import { StrasseClient } from './client';
import { StrasseGame } from './logic';
import { meta } from './meta';
export default blattModule(meta, (c, ids) => new StrasseGame(ids, c.durationSec, c.speed, c.seed, c.difficulty), () => new StrasseClient());
