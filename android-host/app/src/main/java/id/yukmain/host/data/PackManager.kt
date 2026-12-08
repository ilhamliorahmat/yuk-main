package id.yukmain.host.data

import android.content.Context
import id.yukmain.host.BuildConfig
import id.yukmain.host.client.GameCatalog
import id.yukmain.host.client.GamePackCatalog
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext
import org.json.JSONObject
import java.io.BufferedInputStream
import java.io.File
import java.io.FileInputStream
import java.io.FileOutputStream
import java.io.InputStream
import java.net.HttpURLConnection
import java.net.URL
import java.security.MessageDigest
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.atomic.AtomicBoolean
import java.util.zip.ZipEntry
import java.util.zip.ZipInputStream

enum class PackInstallStatus {
    NOT_INSTALLED,
    DOWNLOADING,
    INSTALLED,
    UPDATE_AVAILABLE,
    ERROR,
}

data class RemotePackEntry(
    val id: String,
    val file: String,
    val version: String,
    val sha256: String,
    val sizeBytes: Long,
    val jsonKey: String? = null,
)

data class PackManifest(
    val schemaVersion: Int,
    val apkVersion: String,
    val generatedAt: String,
    val core: RemotePackEntry,
    val webHost: RemotePackEntry?,
    val games: Map<String, RemotePackEntry>,
)

data class GamePackInstallInfo(
    val gameId: String,
    val status: PackInstallStatus = PackInstallStatus.NOT_INSTALLED,
    val remoteVersion: String? = null,
    val installedVersion: String? = null,
    val remoteSizeBytes: Long = 0L,
    val installedSizeBytes: Long = 0L,
    val progress: Float? = null,
    val error: String? = null,
)

data class PackManagerState(
    val manifest: PackManifest? = null,
    val isRefreshingManifest: Boolean = false,
    val manifestError: String? = null,
    val isBootstrappingCore: Boolean = false,
    val coreStatus: PackInstallStatus = PackInstallStatus.NOT_INSTALLED,
    val coreRemoteVersion: String? = null,
    val coreInstalledVersion: String? = null,
    val coreSizeBytes: Long = 0L,
    val coreProgress: Float? = null,
    val coreError: String? = null,
    val webHostStatus: PackInstallStatus = PackInstallStatus.NOT_INSTALLED,
    val webHostRemoteVersion: String? = null,
    val webHostInstalledVersion: String? = null,
    val webHostSizeBytes: Long = 0L,
    val webHostProgress: Float? = null,
    val webHostError: String? = null,
    val games: Map<String, GamePackInstallInfo> = emptyMap(),
    val isDownloadingAll: Boolean = false,
    val activeLanMirrorUrl: String? = null,
    val totalStorageBytes: Long = 0L,
    val catalogRevision: Long = 0L,
) {
    val coreReady: Boolean
        get() = coreStatus == PackInstallStatus.INSTALLED || coreStatus == PackInstallStatus.UPDATE_AVAILABLE

    val webHostReady: Boolean
        get() = webHostStatus == PackInstallStatus.INSTALLED || webHostStatus == PackInstallStatus.UPDATE_AVAILABLE

    val installedGameCount: Int
        get() = games.values.count {
            it.status == PackInstallStatus.INSTALLED || it.status == PackInstallStatus.UPDATE_AVAILABLE
        }

    val missingGameIds: List<String>
        get() = GameCatalog.ALL_GAMES.map { it.id }.filter { id ->
            val st = games[id]?.status
            st != PackInstallStatus.INSTALLED && st != PackInstallStatus.UPDATE_AVAILABLE
        }
}

private data class InstalledRecord(
    val version: String,
    val sha256: String,
    val sizeBytes: Long,
    val fileName: String,
)

class PackManager private constructor(context: Context) {
    private val appContext = context.applicationContext
    private val prefsStore = AppPreferencesStore(appContext)
    private val rootDir = File(appContext.filesDir, "yukmain-packs").apply { mkdirs() }
    private val coreDir = File(rootDir, "core")
    private val gamesDir = File(rootDir, "games")
    private val webDir = File(rootDir, "web")
    private val archivesDir = File(rootDir, "archives")
    private val stagingDir = File(rootDir, "staging")
    private val manifestCacheFile = File(rootDir, "manifest.json")
    private val installedRecordFile = File(rootDir, "installed.json")

    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    private val ioMutex = Mutex()
    private val autoBootstrapStarted = AtomicBoolean(false)
    private val activeDownloadKeys = ConcurrentHashMap.newKeySet<String>()

    @Volatile
    private var lanMirrorUrl: String? = null

    @Volatile
    private var activeManifest: PackManifest? = readCachedManifest()

    @Volatile
    private var installedRecords: MutableMap<String, InstalledRecord> = readInstalledRecords()

    @Volatile
    private var cachedCatalogRevision: Long = -1L

    @Volatile
    private var cachedCatalogValue: GamePackCatalog = GamePackCatalog()

    private val _state = MutableStateFlow(PackManagerState())
    val state: StateFlow<PackManagerState> = _state.asStateFlow()

    init {
        archivesDir.mkdirs()
        gamesDir.mkdirs()
        // web-host.zip is served from extracted web/ only; prune any legacy duplicate archive or leftover staging files
        File(archivesDir, "web-host.zip").delete()
        if (stagingDir.exists()) stagingDir.deleteRecursively()
        reconcileDiskStateAndPublish(catalogIncrement = true)
    }

    fun setLanMirror(baseUrl: String?) {
        val cleaned = baseUrl?.trim()?.trimEnd('/')?.takeIf {
            it.startsWith("http://") || it.startsWith("https://")
        }
        lanMirrorUrl = cleaned
        _state.value = _state.value.copy(activeLanMirrorUrl = cleaned)
    }

    fun autoBootstrapCoreOnStartup() {
        if (!autoBootstrapStarted.compareAndSet(false, true)) return
        scope.launch {
            if (_state.value.coreReady) {
                // Silent background manifest check for update flags without blocking startup
                runCatching { refreshManifest(force = false) }
                return@launch
            }
            _state.value = _state.value.copy(isBootstrappingCore = true, coreError = null)
            try {
                downloadCoreInternal()
            } finally {
                _state.value = _state.value.copy(isBootstrappingCore = false)
            }
        }
    }

    suspend fun retryCoreBootstrap(): Boolean {
        _state.value = _state.value.copy(isBootstrappingCore = true, coreError = null)
        return try {
            downloadCoreInternal()
        } finally {
            _state.value = _state.value.copy(isBootstrappingCore = false)
        }
    }

    suspend fun refreshManifest(force: Boolean = false): PackManifest? = withContext(Dispatchers.IO) {
        if (!force && activeManifest != null) {
            reconcileDiskStateAndPublish(catalogIncrement = false)
        }
        _state.value = _state.value.copy(isRefreshingManifest = true, manifestError = null)
        var lastErr: String? = null
        for (base in candidateBaseUrls()) {
            val url = "$base/manifest.json"
            val res = runCatching {
                val bytes = downloadBytesWithRedirects(url, maxBytes = 512 * 1024L)
                val raw = bytes.toString(Charsets.UTF_8)
                val parsed = parseManifest(raw) ?: error("Format manifest paket tidak valid.")
                manifestCacheFile.writeText(raw, Charsets.UTF_8)
                activeManifest = parsed
                parsed
            }
            if (res.isSuccess) {
                _state.value = _state.value.copy(isRefreshingManifest = false, manifestError = null)
                reconcileDiskStateAndPublish(catalogIncrement = false)
                return@withContext res.getOrNull()
            } else {
                lastErr = res.exceptionOrNull()?.message
            }
        }
        _state.value = _state.value.copy(
            isRefreshingManifest = false,
            manifestError = lastErr ?: "Tidak dapat terhubung ke server paket game.",
        )
        reconcileDiskStateAndPublish(catalogIncrement = false)
        activeManifest
    }

    suspend fun downloadCore(): Boolean = withContext(Dispatchers.IO) {
        downloadCoreInternal()
    }

    private suspend fun downloadCoreInternal(): Boolean = ioMutex.withLock {
        val manifest = activeManifest ?: refreshManifestLocked()
        if (manifest == null) {
            _state.value = _state.value.copy(
                coreStatus = if (hasCoreFilesOnDisk()) PackInstallStatus.INSTALLED else PackInstallStatus.ERROR,
                coreError = _state.value.manifestError ?: "Gagal memuat daftar paket inti.",
            )
            return false
        }

        val entry = manifest.core
        activeDownloadKeys.add("core")
        _state.value = _state.value.copy(
            coreStatus = PackInstallStatus.DOWNLOADING,
            coreProgress = 0f,
            coreError = null,
        )

        val res = try {
            downloadAndExtractArchive(
                entry = entry,
                keepArchive = true,
                onProgress = { pct ->
                    _state.value = _state.value.copy(coreProgress = pct)
                },
                verifyExtracted = { stage ->
                    val scriptFile = File(stage, "engines.js")
                    scriptFile.isFile && scriptFile.length() > 1024L
                },
                commitTarget = { stage ->
                    replaceDirectoryAtomic(stage, coreDir)
                },
            )
        } finally {
            activeDownloadKeys.remove("core")
        }

        return if (res.isSuccess) {
            saveInstalledRecord(
                "core",
                InstalledRecord(entry.version, entry.sha256, entry.sizeBytes, entry.file),
            )
            reconcileDiskStateAndPublish(catalogIncrement = false)
            true
        } else {
            val errMsg = res.exceptionOrNull()?.message ?: "Gagal mengunduh data inti."
            _state.value = _state.value.copy(
                coreStatus = if (hasCoreFilesOnDisk()) PackInstallStatus.INSTALLED else PackInstallStatus.ERROR,
                coreProgress = null,
                coreError = errMsg,
            )
            false
        }
    }

    suspend fun downloadGamePack(gameId: String): Boolean = withContext(Dispatchers.IO) {
        downloadGamePackInternal(gameId)
    }

    private suspend fun downloadGamePackInternal(gameId: String): Boolean = ioMutex.withLock {
        val manifest = activeManifest ?: refreshManifestLocked()
        val entry = manifest?.games?.get(gameId)
        if (entry == null) {
            updateSingleGameState(gameId) { info ->
                info.copy(
                    status = if (hasGameFilesOnDisk(gameId)) PackInstallStatus.INSTALLED else PackInstallStatus.ERROR,
                    progress = null,
                    error = _state.value.manifestError ?: "Paket game $gameId belum tersedia di server.",
                )
            }
            return false
        }

        activeDownloadKeys.add(gameId)
        updateSingleGameState(gameId) { info ->
            info.copy(
                status = PackInstallStatus.DOWNLOADING,
                progress = 0f,
                error = null,
            )
        }

        val targetGameDir = File(gamesDir, gameId)
        val res = try {
            downloadAndExtractArchive(
                entry = entry,
                keepArchive = true,
                onProgress = { pct ->
                    updateSingleGameState(gameId) { it.copy(progress = pct) }
                },
                verifyExtracted = { stage ->
                    val packJson = File(stage, "pack.json")
                    packJson.isFile && packJson.length() > 10L
                },
                commitTarget = { stage ->
                    replaceDirectoryAtomic(stage, targetGameDir)
                },
            )
        } finally {
            activeDownloadKeys.remove(gameId)
        }

        return if (res.isSuccess) {
            saveInstalledRecord(
                gameId,
                InstalledRecord(entry.version, entry.sha256, entry.sizeBytes, entry.file),
            )
            reconcileDiskStateAndPublish(catalogIncrement = true)
            true
        } else {
            val errMsg = res.exceptionOrNull()?.message ?: "Gagal mengunduh paket $gameId."
            updateSingleGameState(gameId) { info ->
                info.copy(
                    status = if (hasGameFilesOnDisk(gameId)) PackInstallStatus.INSTALLED else PackInstallStatus.ERROR,
                    progress = null,
                    error = errMsg,
                )
            }
            false
        }
    }

    suspend fun downloadAllMissingGames(): Boolean = withContext(Dispatchers.IO) {
        _state.value = _state.value.copy(isDownloadingAll = true)
        return@withContext try {
            if (!state.value.coreReady) {
                downloadCoreInternal()
            }
            val manifest = activeManifest ?: refreshManifest(force = true) ?: return@withContext false
            var allOk = true
            for (game in GameCatalog.ALL_GAMES) {
                val st = _state.value.games[game.id]?.status
                if (st != PackInstallStatus.INSTALLED) {
                    val ok = downloadGamePackInternal(game.id)
                    if (!ok) allOk = false
                }
            }
            manifest.games.isNotEmpty() && allOk
        } finally {
            _state.value = _state.value.copy(isDownloadingAll = false)
        }
    }

    suspend fun deleteGamePack(gameId: String) = withContext(Dispatchers.IO) {
        ioMutex.withLock {
            File(gamesDir, gameId).deleteRecursively()
            File(archivesDir, "$gameId.zip").delete()
            removeInstalledRecord(gameId)
            reconcileDiskStateAndPublish(catalogIncrement = true)
        }
    }

    suspend fun downloadWebHost(): Boolean = withContext(Dispatchers.IO) {
        ioMutex.withLock {
            val manifest = activeManifest ?: refreshManifestLocked()
            val entry = manifest?.webHost
            if (entry == null) {
                _state.value = _state.value.copy(
                    webHostStatus = if (hasWebHostFilesOnDisk()) PackInstallStatus.INSTALLED else PackInstallStatus.ERROR,
                    webHostError = _state.value.manifestError ?: "Paket browser tamu belum tersedia di server.",
                )
                return@withContext false
            }

            activeDownloadKeys.add("web_host")
            _state.value = _state.value.copy(
                webHostStatus = PackInstallStatus.DOWNLOADING,
                webHostProgress = 0f,
                webHostError = null,
            )

            val res = try {
                downloadAndExtractArchive(
                    entry = entry,
                    keepArchive = false,
                    onProgress = { pct ->
                        _state.value = _state.value.copy(webHostProgress = pct)
                    },
                    verifyExtracted = { stage ->
                        File(stage, "index.html").isFile
                    },
                    commitTarget = { stage ->
                        replaceDirectoryAtomic(stage, webDir)
                    },
                )
            } finally {
                activeDownloadKeys.remove("web_host")
            }

            if (res.isSuccess) {
                File(archivesDir, "web-host.zip").delete()
                saveInstalledRecord(
                    "web_host",
                    InstalledRecord(entry.version, entry.sha256, entry.sizeBytes, entry.file),
                )
                reconcileDiskStateAndPublish(catalogIncrement = false)
                true
            } else {
                _state.value = _state.value.copy(
                    webHostStatus = if (hasWebHostFilesOnDisk()) PackInstallStatus.INSTALLED else PackInstallStatus.ERROR,
                    webHostProgress = null,
                    webHostError = res.exceptionOrNull()?.message ?: "Gagal mengunduh paket browser tamu.",
                )
                false
            }
        }
    }

    suspend fun deleteWebHost() = withContext(Dispatchers.IO) {
        ioMutex.withLock {
            webDir.deleteRecursively()
            File(archivesDir, "web-host.zip").delete()
            removeInstalledRecord("web_host")
            reconcileDiskStateAndPublish(catalogIncrement = false)
        }
    }

    suspend fun clearAllPacks() = withContext(Dispatchers.IO) {
        ioMutex.withLock {
            coreDir.deleteRecursively()
            gamesDir.deleteRecursively()
            webDir.deleteRecursively()
            archivesDir.deleteRecursively()
            stagingDir.deleteRecursively()
            installedRecordFile.delete()
            installedRecords.clear()
            gamesDir.mkdirs()
            archivesDir.mkdirs()
            reconcileDiskStateAndPublish(catalogIncrement = true)
        }
    }

    fun isGamePackReady(gameId: String): Boolean = hasGameFilesOnDisk(gameId)

    fun readEnginesScript(): String? {
        val diskFile = File(coreDir, "engines.js")
        if (diskFile.isFile && diskFile.length() > 1024L) {
            return runCatching { diskFile.readText(Charsets.UTF_8) }.getOrNull()
        }
        return runCatching {
            appContext.assets.open("engines.js").bufferedReader().use { it.readText() }
        }.getOrNull()
    }

    fun loadMergedPackCatalog(): GamePackCatalog {
        val rev = _state.value.catalogRevision
        if (cachedCatalogRevision == rev && rev > 0L) {
            return cachedCatalogValue
        }
        val combined = JSONObject()
        for (game in GameCatalog.ALL_GAMES) {
            val packFile = File(File(gamesDir, game.id), "pack.json")
            if (packFile.isFile) {
                runCatching {
                    val obj = JSONObject(packFile.readText(Charsets.UTF_8))
                    val keys = obj.keys()
                    while (keys.hasNext()) {
                        val k = keys.next()
                        combined.put(k, obj.get(k))
                    }
                }
            }
        }
        val parsed = if (combined.length() > 0) {
            GameCatalog.parsePackCatalogJson(combined.toString())
        } else {
            GameCatalog.loadPackCatalog(appContext.assets)
        }
        cachedCatalogValue = parsed
        cachedCatalogRevision = rev
        return parsed
    }

    fun openPackAssetStream(assetPath: String): InputStream? {
        val clean = assetPath.trimStart('/')
        val diskFile = when {
            clean.startsWith("art/") -> {
                val fileName = clean.removePrefix("art/")
                val gameId = fileName.removeSuffix("_cover.webp")
                File(File(gamesDir, gameId), "art/$fileName")
            }
            clean.startsWith("meja_cards/") -> {
                val fileName = clean.removePrefix("meja_cards/")
                File(File(gamesDir, "meja_pembohong"), "meja_cards/$fileName")
            }
            clean.startsWith("web/") -> {
                File(webDir, clean.removePrefix("web/"))
            }
            else -> null
        }
        if (diskFile != null && diskFile.isFile && isPathInside(diskFile, rootDir)) {
            return FileInputStream(diskFile)
        }
        return runCatching { appContext.assets.open(clean) }.getOrNull()
    }

    fun readWebAssetBytes(relativeWebPath: String): ByteArray? {
        val clean = relativeWebPath.trimStart('/')
        val target = File(webDir, clean)
        if (target.isFile && isPathInside(target, webDir)) {
            return runCatching { target.readBytes() }.getOrNull()
        }
        return runCatching {
            appContext.assets.open("web/$clean").use { it.readBytes() }
        }.getOrNull()
    }

    fun getLanServeFile(fileName: String): File? {
        val safe = fileName.trimStart('/')
        if (safe.isEmpty() || safe.contains("..") || safe.contains('/') || safe.contains('\\')) {
            return null
        }
        if (safe == "manifest.json") {
            return manifestCacheFile.takeIf { it.isFile }
        }
        val archive = File(archivesDir, safe)
        return archive.takeIf { it.isFile && isPathInside(it, archivesDir) }
    }

    private fun refreshManifestLocked(): PackManifest? {
        var lastErr: String? = null
        _state.value = _state.value.copy(isRefreshingManifest = true, manifestError = null)
        for (base in candidateBaseUrls()) {
            val url = "$base/manifest.json"
            val res = runCatching {
                val bytes = downloadBytesWithRedirects(url, maxBytes = 512 * 1024L)
                val raw = bytes.toString(Charsets.UTF_8)
                val parsed = parseManifest(raw) ?: error("Format manifest paket tidak valid.")
                manifestCacheFile.writeText(raw, Charsets.UTF_8)
                activeManifest = parsed
                parsed
            }
            if (res.isSuccess) {
                _state.value = _state.value.copy(isRefreshingManifest = false, manifestError = null)
                return res.getOrNull()
            } else {
                lastErr = res.exceptionOrNull()?.message
            }
        }
        _state.value = _state.value.copy(
            isRefreshingManifest = false,
            manifestError = lastErr ?: "Tidak dapat mengunduh daftar paket.",
        )
        return activeManifest
    }

    private fun downloadAndExtractArchive(
        entry: RemotePackEntry,
        keepArchive: Boolean,
        onProgress: (Float) -> Unit,
        verifyExtracted: (File) -> Boolean,
        commitTarget: (File) -> Unit,
    ): Result<Unit> {
        val errors = mutableListOf<String>()
        for (base in candidateBaseUrls()) {
            val archiveUrl = "$base/${entry.file}"
            stagingDir.mkdirs()
            val stageTmpZip = File(stagingDir, "${entry.file}.${System.nanoTime()}.tmp")
            val stageExtract = File(stagingDir, "extract_${entry.id}_${System.nanoTime()}")
            try {
                downloadFileWithRedirects(
                    urlString = archiveUrl,
                    destFile = stageTmpZip,
                    expectedSize = entry.sizeBytes,
                    onProgress = onProgress,
                )

                val actualSha = sha256File(stageTmpZip)
                if (!actualSha.equals(entry.sha256, ignoreCase = true)) {
                    error("Checksum SHA-256 tidak cocok untuk ${entry.file}.")
                }

                unzipSafely(stageTmpZip, stageExtract)
                if (!verifyExtracted(stageExtract)) {
                    error("Isi arsip ${entry.file} tidak lengkap.")
                }

                commitTarget(stageExtract)

                if (keepArchive) {
                    archivesDir.mkdirs()
                    val destArchive = File(archivesDir, entry.file)
                    if (destArchive.exists()) destArchive.delete()
                    if (!stageTmpZip.renameTo(destArchive)) {
                        stageTmpZip.copyTo(destArchive, overwrite = true)
                        stageTmpZip.delete()
                    }
                } else {
                    stageTmpZip.delete()
                }
                return Result.success(Unit)
            } catch (ce: CancellationException) {
                stageTmpZip.delete()
                stageExtract.deleteRecursively()
                throw ce
            } catch (t: Throwable) {
                stageTmpZip.delete()
                stageExtract.deleteRecursively()
                errors.add("${base.substringAfter("://").substringBefore('/')}: ${t.message ?: "gagal"}")
            }
        }
        return Result.failure(IllegalStateException(errors.firstOrNull() ?: "Unduhan gagal dari semua server."))
    }

    private fun candidateBaseUrls(): List<String> {
        val list = linkedSetOf<String>()
        lanMirrorUrl?.takeIf { it.isNotBlank() }?.let { list.add(it.trimEnd('/')) }
        val custom = prefsStore.state.value.customPackBaseUrl.trim().trimEnd('/')
        if (custom.startsWith("http://") || custom.startsWith("https://")) {
            list.add(custom)
        }
        val primary = BuildConfig.DEFAULT_PACK_BASE_URL.trim().trimEnd('/')
        if (primary.isNotBlank()) list.add(primary)
        val mirror = BuildConfig.FALLBACK_PACK_MIRROR_URL.trim().trimEnd('/')
        if (mirror.isNotBlank()) list.add(mirror)
        return list.toList()
    }

    private fun reconcileDiskStateAndPublish(catalogIncrement: Boolean) {
        val manifest = activeManifest
        val records = installedRecords

        val coreRec = records["core"]
        val coreDiskReady = hasCoreFilesOnDisk()
        val coreRemote = manifest?.core
        val coreDownloading = activeDownloadKeys.contains("core")
        val coreStatus = resolveEffectiveStatus(
            diskReady = coreDiskReady,
            installedVersion = coreRec?.version,
            remoteVersion = coreRemote?.version,
            isActivelyDownloading = coreDownloading,
        )

        val webRec = records["web_host"]
        val webDiskReady = hasWebHostFilesOnDisk()
        val webRemote = manifest?.webHost
        val webDownloading = activeDownloadKeys.contains("web_host")
        val webStatus = resolveEffectiveStatus(
            diskReady = webDiskReady,
            installedVersion = webRec?.version,
            remoteVersion = webRemote?.version,
            isActivelyDownloading = webDownloading,
        )

        val gameMap = linkedMapOf<String, GamePackInstallInfo>()
        for (game in GameCatalog.ALL_GAMES) {
            val id = game.id
            val rec = records[id]
            val diskReady = hasGameFilesOnDisk(id)
            val remote = manifest?.games?.get(id)
            val gameDownloading = activeDownloadKeys.contains(id)
            val st = resolveEffectiveStatus(
                diskReady = diskReady,
                installedVersion = rec?.version,
                remoteVersion = remote?.version,
                isActivelyDownloading = gameDownloading,
            )
            val prev = _state.value.games[id]
            gameMap[id] = GamePackInstallInfo(
                gameId = id,
                status = st,
                remoteVersion = remote?.version,
                installedVersion = rec?.version,
                remoteSizeBytes = remote?.sizeBytes ?: prev?.remoteSizeBytes ?: 0L,
                installedSizeBytes = if (diskReady) directorySizeBytes(File(gamesDir, id)) else 0L,
                progress = if (gameDownloading) prev?.progress else null,
                error = if (diskReady || gameDownloading) null else prev?.error,
            )
        }

        val nextRev = if (catalogIncrement) _state.value.catalogRevision + 1L else _state.value.catalogRevision
        _state.value = _state.value.copy(
            manifest = manifest,
            coreStatus = coreStatus,
            coreRemoteVersion = coreRemote?.version,
            coreInstalledVersion = coreRec?.version,
            coreSizeBytes = coreRemote?.sizeBytes ?: coreRec?.sizeBytes ?: 0L,
            coreProgress = if (coreDownloading) _state.value.coreProgress else null,
            coreError = if (coreDiskReady || coreDownloading) null else _state.value.coreError,
            webHostStatus = webStatus,
            webHostRemoteVersion = webRemote?.version,
            webHostInstalledVersion = webRec?.version,
            webHostSizeBytes = webRemote?.sizeBytes ?: webRec?.sizeBytes ?: 0L,
            webHostProgress = if (webDownloading) _state.value.webHostProgress else null,
            webHostError = if (webDiskReady || webDownloading) null else _state.value.webHostError,
            games = gameMap,
            totalStorageBytes = directorySizeBytes(rootDir),
            catalogRevision = nextRev,
        )
    }

    private fun updateSingleGameState(
        gameId: String,
        transform: (GamePackInstallInfo) -> GamePackInstallInfo,
    ) {
        val currentMap = _state.value.games.toMutableMap()
        val prev = currentMap[gameId] ?: GamePackInstallInfo(gameId = gameId)
        currentMap[gameId] = transform(prev)
        _state.value = _state.value.copy(games = currentMap)
    }

    private fun hasCoreFilesOnDisk(): Boolean {
        val f = File(coreDir, "engines.js")
        if (f.isFile && f.length() > 1024L) return true
        return runCatching {
            appContext.assets.open("engines.js").use { it.read() >= 0 }
        }.getOrDefault(false)
    }

    private fun hasGameFilesOnDisk(gameId: String): Boolean {
        val pack = File(File(gamesDir, gameId), "pack.json")
        if (pack.isFile && pack.length() > 10L) return true
        return runCatching {
            appContext.assets.open("game-packs.json").use { it.read() >= 0 }
        }.getOrDefault(false)
    }

    private fun hasWebHostFilesOnDisk(): Boolean {
        val idx = File(webDir, "index.html")
        if (idx.isFile && idx.length() > 100L) return true
        return runCatching {
            appContext.assets.open("web/index.html").use { it.read() >= 0 }
        }.getOrDefault(false)
    }

    private fun readCachedManifest(): PackManifest? {
        if (!manifestCacheFile.isFile) return null
        return runCatching {
            parseManifest(manifestCacheFile.readText(Charsets.UTF_8))
        }.getOrNull()
    }

    private fun readInstalledRecords(): MutableMap<String, InstalledRecord> {
        val map = mutableMapOf<String, InstalledRecord>()
        if (!installedRecordFile.isFile) return map
        runCatching {
            val root = JSONObject(installedRecordFile.readText(Charsets.UTF_8))
            val keys = root.keys()
            while (keys.hasNext()) {
                val k = keys.next()
                val o = root.optJSONObject(k) ?: continue
                map[k] = InstalledRecord(
                    version = o.optString("version"),
                    sha256 = o.optString("sha256"),
                    sizeBytes = o.optLong("sizeBytes", 0L),
                    fileName = o.optString("fileName"),
                )
            }
        }
        return map
    }

    private fun saveInstalledRecord(key: String, rec: InstalledRecord) {
        installedRecords[key] = rec
        persistInstalledRecords()
    }

    private fun removeInstalledRecord(key: String) {
        installedRecords.remove(key)
        persistInstalledRecords()
    }

    private fun persistInstalledRecords() {
        val root = JSONObject()
        for ((k, rec) in installedRecords) {
            root.put(
                k,
                JSONObject().apply {
                    put("version", rec.version)
                    put("sha256", rec.sha256)
                    put("sizeBytes", rec.sizeBytes)
                    put("fileName", rec.fileName)
                },
            )
        }
        installedRecordFile.writeText(root.toString(), Charsets.UTF_8)
    }

    companion object {
        @Volatile
        private var instance: PackManager? = null

        fun getInstance(context: Context): PackManager {
            return instance ?: synchronized(this) {
                instance ?: PackManager(context).also { instance = it }
            }
        }

        fun formatBytes(bytes: Long): String {
            if (bytes <= 0L) return "-"
            return when {
                bytes < 1024L -> "$bytes B"
                bytes < 1024L * 1024L -> "${(bytes / 1024.0).toInt().coerceAtLeast(1)} KB"
                else -> String.format("%.1f MB", bytes / (1024.0 * 1024.0))
            }
        }

        internal fun resolveEffectiveStatus(
            diskReady: Boolean,
            installedVersion: String?,
            remoteVersion: String?,
            isActivelyDownloading: Boolean,
        ): PackInstallStatus {
            if (isActivelyDownloading) return PackInstallStatus.DOWNLOADING
            if (!diskReady) return PackInstallStatus.NOT_INSTALLED
            if (remoteVersion != null && installedVersion != null && installedVersion != remoteVersion) {
                return PackInstallStatus.UPDATE_AVAILABLE
            }
            return PackInstallStatus.INSTALLED
        }

        internal fun parseManifest(rawJson: String): PackManifest? {
            val root = runCatching { JSONObject(rawJson) }.getOrNull() ?: return null
            val coreObj = root.optJSONObject("core") ?: return null
            val core = parseEntry(coreObj) ?: return null
            val webHost = root.optJSONObject("webHost")?.let(::parseEntry)
            val gamesObj = root.optJSONObject("games") ?: return null
            val games = linkedMapOf<String, RemotePackEntry>()
            val keys = gamesObj.keys()
            while (keys.hasNext()) {
                val key = keys.next()
                val gObj = gamesObj.optJSONObject(key) ?: continue
                parseEntry(gObj)?.let { games[key] = it }
            }
            if (games.isEmpty()) return null
            return PackManifest(
                schemaVersion = root.optInt("schemaVersion", 1),
                apkVersion = root.optString("apkVersion", ""),
                generatedAt = root.optString("generatedAt", ""),
                core = core,
                webHost = webHost,
                games = games,
            )
        }

        private fun parseEntry(obj: JSONObject): RemotePackEntry? {
            val id = obj.optString("id").trim()
            val file = obj.optString("file").trim()
            val version = obj.optString("version").trim()
            val sha256 = obj.optString("sha256").trim()
            val sizeBytes = obj.optLong("sizeBytes", 0L)
            if (id.isEmpty() || file.isEmpty() || sha256.length != 64 || sizeBytes <= 0L) {
                return null
            }
            return RemotePackEntry(
                id = id,
                file = file,
                version = version.ifEmpty { sha256.take(12) },
                sha256 = sha256,
                sizeBytes = sizeBytes,
                jsonKey = obj.optString("jsonKey").takeIf { it.isNotBlank() },
            )
        }

        private fun downloadBytesWithRedirects(urlString: String, maxBytes: Long): ByteArray {
            val conn = openRedirectedConnection(urlString)
            try {
                val code = conn.responseCode
                if (code !in 200..299) {
                    error("HTTP $code")
                }
                val contentType = conn.contentType.orEmpty().lowercase()
                if (contentType.contains("text/html")) {
                    error("Server mengembalikan halaman HTML bukan JSON paket.")
                }
                val buf = ByteArray(8192)
                val out = java.io.ByteArrayOutputStream()
                conn.inputStream.use { input ->
                    while (true) {
                        val read = input.read(buf)
                        if (read <= 0) break
                        out.write(buf, 0, read)
                        if (out.size() > maxBytes) {
                            error("Ukuran manifest melebihi batas.")
                        }
                    }
                }
                return out.toByteArray()
            } finally {
                conn.disconnect()
            }
        }

        private fun downloadFileWithRedirects(
            urlString: String,
            destFile: File,
            expectedSize: Long,
            onProgress: (Float) -> Unit,
        ) {
            val conn = openRedirectedConnection(urlString)
            try {
                val code = conn.responseCode
                if (code !in 200..299) {
                    error("HTTP $code")
                }
                val contentType = conn.contentType.orEmpty().lowercase()
                if (contentType.contains("text/html")) {
                    error("Server mengembalikan HTML (kemungkinan anti-bot) bukan berkas ZIP.")
                }
                val total = conn.contentLengthLong.takeIf { it > 0L } ?: expectedSize
                destFile.parentFile?.mkdirs()
                val buf = ByteArray(16 * 1024)
                var downloaded = 0L
                conn.inputStream.use { input ->
                    FileOutputStream(destFile).use { output ->
                        while (true) {
                            val read = input.read(buf)
                            if (read <= 0) break
                            output.write(buf, 0, read)
                            downloaded += read
                            if (total > 0L) {
                                onProgress((downloaded.toFloat() / total.toFloat()).coerceIn(0f, 1f))
                            }
                        }
                    }
                }
                // Check ZIP magic bytes PK\x03\x04
                if (destFile.length() < 22L) {
                    error("Berkas ZIP kosong atau terpotong.")
                }
                FileInputStream(destFile).use { fis ->
                    val hdr = ByteArray(2)
                    if (fis.read(hdr) != 2 || hdr[0] != 0x50.toByte() || hdr[1] != 0x4B.toByte()) {
                        error("Berkas yang diterima bukan arsip ZIP valid.")
                    }
                }
            } finally {
                conn.disconnect()
            }
        }

        private fun openRedirectedConnection(startUrl: String): HttpURLConnection {
            var currentUrl = startUrl
            for (hop in 0..5) {
                val conn = (URL(currentUrl).openConnection() as HttpURLConnection).apply {
                    instanceFollowRedirects = false
                    connectTimeout = 10_000
                    readTimeout = 20_000
                    setRequestProperty("User-Agent", "YukMainAndroid/${BuildConfig.VERSION_NAME}")
                    setRequestProperty("Accept", "*/*")
                }
                val code = conn.responseCode
                if (code == HttpURLConnection.HTTP_MOVED_PERM ||
                    code == HttpURLConnection.HTTP_MOVED_TEMP ||
                    code == HttpURLConnection.HTTP_SEE_OTHER ||
                    code == 307 ||
                    code == 308
                ) {
                    val loc = conn.getHeaderField("Location")
                    conn.disconnect()
                    if (loc.isNullOrBlank()) {
                        error("Redirect HTTP $code tanpa Location.")
                    }
                    currentUrl = URL(URL(currentUrl), loc).toString()
                    continue
                }
                return conn
            }
            error("Terlalu banyak redirect HTTP saat mengunduh.")
        }

        private fun sha256File(file: File): String {
            val md = MessageDigest.getInstance("SHA-256")
            val buf = ByteArray(16 * 1024)
            FileInputStream(file).use { fis ->
                while (true) {
                    val n = fis.read(buf)
                    if (n <= 0) break
                    md.update(buf, 0, n)
                }
            }
            return md.digest().joinToString("") { "%02x".format(it) }
        }

        private fun unzipSafely(zipFile: File, destDir: File) {
            if (destDir.exists()) destDir.deleteRecursively()
            destDir.mkdirs()
            val canonicalDest = destDir.canonicalFile
            val buf = ByteArray(16 * 1024)

            ZipInputStream(BufferedInputStream(FileInputStream(zipFile))).use { zis ->
                var entry: ZipEntry? = zis.nextEntry
                while (entry != null) {
                    val outFile = File(canonicalDest, entry.name).canonicalFile
                    if (!outFile.path.startsWith(canonicalDest.path + File.separator)) {
                        error("Path tidak aman di dalam arsip: ${entry.name}")
                    }
                    if (entry.isDirectory) {
                        outFile.mkdirs()
                    } else {
                        outFile.parentFile?.mkdirs()
                        FileOutputStream(outFile).use { fos ->
                            while (true) {
                                val len = zis.read(buf)
                                if (len <= 0) break
                                fos.write(buf, 0, len)
                            }
                        }
                    }
                    zis.closeEntry()
                    entry = zis.nextEntry
                }
            }
        }

        private fun replaceDirectoryAtomic(sourceStage: File, targetDir: File) {
            val backupDir = File(targetDir.parentFile, "${targetDir.name}.bak.${System.nanoTime()}")
            if (targetDir.exists()) {
                if (!targetDir.renameTo(backupDir)) {
                    targetDir.deleteRecursively()
                }
            }
            targetDir.parentFile?.mkdirs()
            if (!sourceStage.renameTo(targetDir)) {
                sourceStage.copyRecursively(targetDir, overwrite = true)
                sourceStage.deleteRecursively()
            }
            if (backupDir.exists()) {
                backupDir.deleteRecursively()
            }
        }

        private fun directorySizeBytes(dir: File): Long {
            if (!dir.exists()) return 0L
            if (dir.isFile) return dir.length()
            var total = 0L
            dir.walkTopDown().forEach { f ->
                if (f.isFile) total += f.length()
            }
            return total
        }

        private fun isPathInside(target: File, root: File): Boolean {
            return runCatching {
                val cTarget = target.canonicalPath
                val cRoot = root.canonicalPath
                cTarget == cRoot || cTarget.startsWith(cRoot + File.separator)
            }.getOrDefault(false)
        }
    }
}
