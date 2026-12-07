import { useAllHighlights } from "../hooks";
import HighlightsList from "../components/highlights-list";
import SearchBar from "../components/search-bar";
import SortOptions from "../components/sort-options";
import Button from "@/components/ui/button";
import EmptyState from "@/components/ui/empty-state";
import Page from "@/components/ui/page";
import { useEffect, useState } from "react";
import { ScrollRestoration, useNavigate } from "react-router-dom";
import { type Highlight } from "@/lib/store";

export default function AllHighlightsPage() {
  const navigate = useNavigate();
  const [sortOption, setSortOption] = useState("dateHighlighted");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");

  const allHighlights = useAllHighlights(sortOption, sortOrder);

  const [displayedHighlights, setDisplayedHighlights] = useState<
    null | Highlight[]
  >(null);
  const [searchValue, setSearchValue] = useState("");
  const [limit, setLimit] = useState(20);

  useEffect(() => {
    // SEARCH, LIMIT
    if (allHighlights) {
      let filteredHighlights = allHighlights;
      if (searchValue.trim() !== "") {
        filteredHighlights = allHighlights.filter((highlight) =>
          highlight.quote.toLowerCase().includes(searchValue.toLowerCase())
        );
      }
      const limitedHighlights = filteredHighlights.slice(0, limit);
      setDisplayedHighlights(limitedHighlights);
    }
  }, [allHighlights, searchValue, limit]);

  function handleLoadMore() {
    setLimit((prevLimit) => prevLimit + 20);
  }

  if (allHighlights && allHighlights.length <= 0) {
    return (
      <Page title="Highlights">
        <EmptyState
          title="No highlights yet"
          action={<Button text="Import highlights" onClick={() => navigate("/import")} />}
        >
          Highlights appear here once you import them from Boox, Kindle or KOReader.
        </EmptyState>
      </Page>
    );
  }

  if (displayedHighlights) {
    return (
      <Page title="Highlights">
            <div className="mb-4 flex gap-2">
              <div className="min-w-0 flex-1">
                <SearchBar setSearchValue={setSearchValue} />
              </div>
              <SortOptions
                sortOption={sortOption}
                setSortOption={setSortOption}
                sortOrder={sortOrder}
                setSortOrder={setSortOrder}
              />
            </div>
            <HighlightsList highlights={displayedHighlights} />
            {limit <= displayedHighlights.length && (
              <Button text="Load more" onClick={handleLoadMore} className="mt-6 w-full" />
            )}
        <ScrollRestoration />
      </Page>
    );
  }
}
