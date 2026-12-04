import { useBooks } from "../hooks";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import BookCard from "../components/book-card";
import Page from "@/components/ui/page";
import EmptyState from "@/components/ui/empty-state";
import Button from "@/components/ui/button";
import { ruledListClasses } from "@/components/ui/styles";

export default function BooksPage() {
  const [activeOption, setActiveOption] = useState<number | null>(null);
  const books = useBooks();
  const navigate = useNavigate();

  function showBooks() {
    if (books) {
      return (
        <>
          {books.map((book) => (
            <li key={book.id}>
              <BookCard
                activeOption={activeOption}
                setActiveOption={setActiveOption}
                bookId={book.id}
                bookTitle={book.bookTitle}
                bookAuthor={book.bookAuthor}
              />
            </li>
          ))}
        </>
      );
    }
  }
  if (books && books.length <= 0) {
    return (
      <Page title="Books">
        <EmptyState
          title="No books yet"
          action={<Button text="Import highlights" onClick={() => navigate("/import")} />}
        >
          Books appear here once you import highlights from Boox or KOReader.
        </EmptyState>
      </Page>
    );
  }
  return (
    <Page title="Books">
      <ul className={ruledListClasses}>{showBooks()}</ul>
    </Page>
  );
}
