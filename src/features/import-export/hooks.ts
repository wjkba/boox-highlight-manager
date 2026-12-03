import { useStoreQuery } from "@/lib/store";
import { getExportBooks } from "./api";
export const useExportBooks = () => useStoreQuery(getExportBooks);
