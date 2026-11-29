// Lets plain node run the app's .ts files: extensionless relative imports
// ("./model") resolve to "./model.ts", the way Metro resolves them.
import { register } from 'node:module';
register('./resolve-ts.mjs', import.meta.url);
