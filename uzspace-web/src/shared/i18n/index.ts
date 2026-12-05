import { registerAreas } from './core';
import { common } from './areas/common';
import { landing } from './areas/landing';
import { workspace } from './areas/workspace';
import { plots } from './areas/plots';
import { explain } from './areas/explain';
import { pages } from './areas/pages';

registerAreas({ common, landing, workspace, plots, explain, pages });

export * from './core';
