import { appDetails, appPath } from '../shared/apps.mjs';

export const appCatalog = appDetails.map(app => ({ ...app, path: appPath(app.id) }));
