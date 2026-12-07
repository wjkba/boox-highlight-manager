package io.github.wjkba.einkhighlights

import android.content.ContentResolver
import android.database.Cursor
import android.net.Uri
import org.json.JSONObject

class Highlight(
    val quote: String,
    val note: String,
    val chapter: String,
    /** 1-based; NeoReader stores pages from 0. */
    val page: Int?,
    val color: Int?,
    val createdAt: Long?,
)

class Book(val title: String, val author: String) {
    val highlights = mutableListOf<Highlight>()
}

/**
 * Reads NeoReader's own annotation database through the provider it exports.
 * This holds every highlight on the device, including books never exported by hand.
 * The schema isn't documented, so every column is looked up by name and may be missing.
 */
object NeoReader {
    private val annotations = Uri.parse("content://com.onyx.content.database.ContentProvider/Annotation")
    private val books = Uri.parse("content://com.onyx.content.database.ContentProvider/Metadata")

    /** Books with at least one highlight, in the order they were first highlighted. Null if NeoReader can't be read. */
    fun readBooks(resolver: ContentResolver): List<Book>? {
        val titles = readBookTitles(resolver) ?: return null
        val byDocument = LinkedHashMap<String, Book>()
        val seen = HashSet<String>()
        val cursor = resolver.query(annotations, null, "status=0 OR status IS NULL", null, "createdAt ASC") ?: return null
        cursor.use {
            while (it.moveToNext()) {
                val quote = it.string("quote").trim()
                if (quote.isEmpty()) continue
                val documentId = it.string("idString")
                // NeoReader can keep a highlight twice after a sync or migration.
                if (!seen.add(documentId + "\u0000" + quote)) continue
                val book = byDocument.getOrPut(documentId) {
                    val (title, author) = titles[documentId] ?: ("Unknown book" to "")
                    Book(title, author)
                }
                book.highlights += Highlight(
                    quote = quote,
                    note = it.string("note").trim(),
                    chapter = it.string("chapter").trim(),
                    page = it.int("pageNumber")?.plus(1),
                    color = it.int("color"),
                    createdAt = it.long("createdAt"),
                )
            }
        }
        return byDocument.values.toList()
    }

    /**
     * Title and author per document. Annotations point at a book through
     * `extraAttributes.backend.doc_id`, not through any of the Metadata ids.
     */
    private fun readBookTitles(resolver: ContentResolver): Map<String, Pair<String, String>>? {
        val titles = HashMap<String, Pair<String, String>>()
        val cursor = resolver.query(books, null, null, null, null) ?: return null
        cursor.use {
            while (it.moveToNext()) {
                val documentId = try {
                    JSONObject(it.string("extraAttributes")).optJSONObject("backend")?.optString("doc_id").orEmpty()
                } catch (_: Exception) {
                    ""
                }
                if (documentId.isEmpty()) continue
                val title = it.string("title").ifBlank { it.string("name").substringBeforeLast('.') }
                titles[documentId] = title.trim() to it.string("authors").trim()
            }
        }
        return titles
    }

    private fun Cursor.index(column: String): Int? = getColumnIndex(column).takeIf { it >= 0 && !isNull(it) }
    private fun Cursor.string(column: String): String = index(column)?.let(::getString).orEmpty()
    private fun Cursor.int(column: String): Int? = index(column)?.let(::getInt)
    private fun Cursor.long(column: String): Long? = index(column)?.let(::getLong)
}
