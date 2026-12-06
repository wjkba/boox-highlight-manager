import { AllHighlightsScreen } from "@/features/highlights";
import { ImportHighlights } from "@/features/import-export";

export default function AllHighlightsRoute() {
  return <AllHighlightsScreen ImportHighlightsComponent={ImportHighlights} />;
}
