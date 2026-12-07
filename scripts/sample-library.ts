/**
 * Writes the sample library as a backup file:
 *
 *   bun scripts/sample-library.ts > sample-library.json
 */
import { buildSampleLibrary } from "../src/lib/sample/library";

export { buildSampleLibrary };

if (import.meta.main) {
  console.log(JSON.stringify(buildSampleLibrary(), null, 2));
}
