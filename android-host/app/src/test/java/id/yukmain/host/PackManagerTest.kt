package id.yukmain.host

import id.yukmain.host.data.PackInstallStatus
import id.yukmain.host.data.PackManager
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class PackManagerTest {

    @Test
    fun parseManifestParsesValidCoreWebAndGames() {
        val sha = "a".repeat(64)
        val json = """
            {
              "schemaVersion": 1,
              "apkVersion": "1.3.4",
              "generatedAt": "2026-12-07T22:00:00.000Z",
              "core": {
                "id": "core",
                "file": "core.zip",
                "version": "aaaaaaaaaaaa",
                "sha256": "$sha",
                "sizeBytes": 74752
              },
              "webHost": {
                "id": "web_host",
                "file": "web-host.zip",
                "version": "bbbbbbbbbbbb",
                "sha256": "${"b".repeat(64)}",
                "sizeBytes": 1250000
              },
              "games": {
                "spyfall": {
                  "id": "spyfall",
                  "file": "spyfall.zip",
                  "version": "cccccccccccc",
                  "sha256": "${"c".repeat(64)}",
                  "sizeBytes": 42000,
                  "jsonKey": "spyfall"
                }
              }
            }
        """.trimIndent()

        val manifest = PackManager.parseManifest(json)
        assertNotNull(manifest)
        assertEquals(1, manifest!!.schemaVersion)
        assertEquals("1.3.4", manifest.apkVersion)
        assertEquals("core.zip", manifest.core.file)
        assertEquals(74752L, manifest.core.sizeBytes)
        assertNotNull(manifest.webHost)
        assertEquals("web-host.zip", manifest.webHost!!.file)
        assertTrue(manifest.games.containsKey("spyfall"))
        assertEquals("spyfall.zip", manifest.games["spyfall"]!!.file)
    }

    @Test
    fun parseManifestRejectsHtmlOrMalformedJson() {
        assertNull(PackManager.parseManifest("<html><body>anti-bot</body></html>"))
        assertNull(PackManager.parseManifest("{}"))
        assertNull(PackManager.parseManifest("""{"core":{"id":"core","file":"core.zip","sha256":"short","sizeBytes":100},"games":{}}"""))
    }

    @Test
    fun formatBytesFormatsExpectedUnits() {
        assertEquals("-", PackManager.formatBytes(0L))
        assertEquals("512 B", PackManager.formatBytes(512L))
        assertEquals("73 KB", PackManager.formatBytes(74752L))
        assertEquals("1.5 MB", PackManager.formatBytes(1572864L))
    }

    @Test
    fun resolveEffectiveStatusTransitionsImmediatelyOutOfDownloading() {
        // Before download
        assertEquals(
            PackInstallStatus.NOT_INSTALLED,
            PackManager.resolveEffectiveStatus(
                diskReady = false,
                installedVersion = null,
                remoteVersion = "v1",
                isActivelyDownloading = false,
            ),
        )
        // Active download stays DOWNLOADING
        assertEquals(
            PackInstallStatus.DOWNLOADING,
            PackManager.resolveEffectiveStatus(
                diskReady = false,
                installedVersion = null,
                remoteVersion = "v1",
                isActivelyDownloading = true,
            ),
        )
        // Once active download completes and disk files exist, transitions immediately to INSTALLED
        assertEquals(
            PackInstallStatus.INSTALLED,
            PackManager.resolveEffectiveStatus(
                diskReady = true,
                installedVersion = "v1",
                remoteVersion = "v1",
                isActivelyDownloading = false,
            ),
        )
        // Remote version newer than installed version surfaces UPDATE_AVAILABLE
        assertEquals(
            PackInstallStatus.UPDATE_AVAILABLE,
            PackManager.resolveEffectiveStatus(
                diskReady = true,
                installedVersion = "v1",
                remoteVersion = "v2",
                isActivelyDownloading = false,
            ),
        )
    }
}
