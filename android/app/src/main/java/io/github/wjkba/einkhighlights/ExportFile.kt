package io.github.wjkba.einkhighlights

import android.content.ContentResolver
import android.content.ContentValues
import android.os.Environment
import android.provider.MediaStore
import org.json.JSONArray
import org.json.JSONObject
import java.io.IOException
import java.time.Instant
import java.time.LocalDate

/**
 * The file Eink Highlights imports. Changing a field name breaks imports in the
 * web app, so bump `version` and keep reading the old shape there.
 */
object ExportFile {
    const val FORMAT = "eink-highlights-boox"
    const val VERSION = 1

    fun toJson(books: List<Book>, exportedAt: Instant = Instant.now()): String {
        val bookArray = JSONArray()
        for (book in books) {
            val highlights = JSONArray()
            for (highlight in book.highlights) {
                highlights.put(
                    JSONObject()
                        .put("quote", highlight.quote)
                        .putIfPresent("note", highlight.note.ifEmpty { null })
                        .putIfPresent("chapter", highlight.chapter.ifEmpty { null })
                        .putIfPresent("page", highlight.page)
                        .putIfPresent("color", highlight.color?.let { "#%06X".format(it and 0xFFFFFF) })
                        .putIfPresent("createdAt", highlight.createdAt?.let { Instant.ofEpochMilli(it).toString() }),
                )
            }
            bookArray.put(JSONObject().put("title", book.title).put("author", book.author).put("highlights", highlights))
        }
        return JSONObject()
            .put("format", FORMAT)
            .put("version", VERSION)
            .put("exportedAt", exportedAt.toString())
            .put("books", bookArray)
            .toString()
    }

    /** Saves to Downloads, where the browser's file picker finds it. Returns the file name. */
    fun saveToDownloads(resolver: ContentResolver, json: String): String {
        val name = "boox-highlights-${LocalDate.now()}.json"
        val details = ContentValues().apply {
            put(MediaStore.Downloads.DISPLAY_NAME, name)
            put(MediaStore.Downloads.MIME_TYPE, "application/json")
            put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS)
            put(MediaStore.Downloads.IS_PENDING, 1)
        }
        val uri = resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, details)
            ?: throw IOException("Downloads is not available")
        try {
            resolver.openOutputStream(uri)?.use { it.write(json.toByteArray()) }
                ?: throw IOException("Downloads is not writable")
            resolver.update(uri, ContentValues().apply { put(MediaStore.Downloads.IS_PENDING, 0) }, null, null)
        } catch (error: IOException) {
            resolver.delete(uri, null, null)
            throw error
        }
        // Android renames the file when one with this name already exists.
        resolver.query(uri, arrayOf(MediaStore.Downloads.DISPLAY_NAME), null, null, null)?.use {
            if (it.moveToFirst()) return it.getString(0)
        }
        return name
    }

    private fun JSONObject.putIfPresent(key: String, value: Any?): JSONObject = if (value == null) this else put(key, value)
}
