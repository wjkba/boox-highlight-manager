package io.github.wjkba.einkhighlights

import android.app.Activity
import android.os.Bundle
import android.widget.Button
import android.widget.TextView

/** One screen, one button: read every NeoReader highlight and save it as a file. */
class ExportActivity : Activity() {
    private lateinit var button: Button
    private lateinit var status: TextView

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_export)
        button = findViewById(R.id.export)
        status = findViewById(R.id.status)
        button.setOnClickListener { export() }
    }

    private fun export() {
        button.isEnabled = false
        button.setText(R.string.exporting)
        status.text = ""
        // Large libraries take a moment on e-reader hardware; keep it off the UI thread.
        Thread {
            val message = runExport()
            runOnUiThread {
                if (isDestroyed) return@runOnUiThread
                status.text = message
                button.setText(R.string.export)
                button.isEnabled = true
            }
        }.start()
    }

    private fun runExport(): String {
        val books = try {
            NeoReader.readBooks(contentResolver)
        } catch (_: Exception) {
            null
        } ?: return getString(R.string.no_neoreader)
        if (books.isEmpty()) return getString(R.string.empty)

        return try {
            val fileName = ExportFile.saveToDownloads(contentResolver, ExportFile.toJson(books))
            val highlightCount = books.sumOf { it.highlights.size }
            getString(
                R.string.saved,
                resources.getQuantityString(R.plurals.highlights, highlightCount, highlightCount),
                resources.getQuantityString(R.plurals.books, books.size, books.size),
                fileName,
            )
        } catch (error: Exception) {
            getString(R.string.failed, error.message ?: error.javaClass.simpleName)
        }
    }
}
