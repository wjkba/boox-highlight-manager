import { HomeScreen } from "@/features/highlights";
import { ImportDatabase, ImportHighlights } from "@/features/import-export";
import { useReviewStatus } from "@/features/daily-review";

export default function HomeRoute() {
  const reviewStatus = useReviewStatus();
  return (
    <HomeScreen
      ImportDatabaseComponent={ImportDatabase}
      ImportHighlightsComponent={ImportHighlights}
      reviewStatus={reviewStatus}
    />
  );
}
