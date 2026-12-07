import { useState } from "react";
import Select from "@/components/ui/select";
import { labelClasses } from "@/components/ui/styles";
import { importSources, type ImportSourceId } from "../sources";
import { SOURCE_COPY } from "./source-copy";
import UploadHighlights, { type FirstRun } from "./upload-highlights";

const SOURCE_IDS = Object.keys(SOURCE_COPY) as ImportSourceId[];
const STORAGE_KEY = "importSource";

function rememberedSource(): ImportSourceId {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return SOURCE_IDS.find((id) => id === saved) ?? SOURCE_IDS[0];
  } catch {
    return SOURCE_IDS[0];
  }
}

/** Source picker and upload form. Remembers the last source picked on this device. */
export default function ImportHighlights({ firstRun }: { firstRun?: FirstRun }) {
  const [sourceId, setSourceId] = useState(rememberedSource);

  function pick(id: ImportSourceId) {
    setSourceId(id);
    try {
      localStorage.setItem(STORAGE_KEY, id);
    } catch {
      // Private mode: the choice just isn't remembered.
    }
  }

  return (
    <section className="grid gap-4">
      <div>
        <label htmlFor="import-source" className={labelClasses}>
          Import from
        </label>
        <Select id="import-source" value={sourceId} onChange={(event) => pick(event.target.value as ImportSourceId)}>
          {SOURCE_IDS.map((id) => (
            <option key={id} value={id}>
              {SOURCE_COPY[id].option}
            </option>
          ))}
        </Select>
      </div>
      <UploadHighlights key={sourceId} source={importSources[sourceId]} firstRun={firstRun} />
    </section>
  );
}
