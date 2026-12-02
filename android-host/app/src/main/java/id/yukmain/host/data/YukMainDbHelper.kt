package id.yukmain.host.data

import android.content.ContentValues
import android.content.Context
import android.database.sqlite.SQLiteDatabase
import android.database.sqlite.SQLiteOpenHelper
import org.json.JSONObject
import java.security.MessageDigest
import java.security.SecureRandom
import java.util.Base64
import javax.crypto.Mac
import javax.crypto.SecretKeyFactory
import javax.crypto.spec.PBEKeySpec
import javax.crypto.spec.SecretKeySpec

data class AuthUser(
    val uid: String,
    val username: String?,
    val displayName: String,
    val avatarColor: String,
    val isAnonymous: Boolean,
    val gamesPlayed: Int,
    val wins: Int,
) {
    fun toJson(): JSONObject = JSONObject().apply {
        put("uid", uid)
        put("username", username ?: JSONObject.NULL)
        put("displayName", displayName)
        put("avatarColor", avatarColor)
        put("isAnonymous", isAnonymous)
        put("gamesPlayed", gamesPlayed)
        put("wins", wins)
    }
}

class ApiHttpException(
    val status: Int,
    override val message: String,
) : RuntimeException(message)

class YukMainDbHelper(context: Context) : SQLiteOpenHelper(
    context.applicationContext,
    DB_NAME,
    null,
    DB_VERSION,
) {
    private val random = SecureRandom()

    @Volatile
    private var cachedSessionSecret: String? = null

    override fun onConfigure(db: SQLiteDatabase) {
        super.onConfigure(db)
        db.setForeignKeyConstraintsEnabled(true)
        db.enableWriteAheadLogging()
        db.rawQuery("PRAGMA synchronous = NORMAL", null).use { it.moveToFirst() }
        db.rawQuery("PRAGMA busy_timeout = 5000", null).use { it.moveToFirst() }
    }

    override fun onCreate(db: SQLiteDatabase) {
        db.execSQL(
            """
            CREATE TABLE IF NOT EXISTS app_meta (
                meta_key TEXT PRIMARY KEY,
                meta_value TEXT NOT NULL,
                updated_at_ms INTEGER NOT NULL
            )
            """.trimIndent()
        )
        db.execSQL(
            """
            CREATE TABLE IF NOT EXISTS users (
                uid TEXT PRIMARY KEY,
                username TEXT UNIQUE,
                password_hash TEXT,
                display_name TEXT NOT NULL,
                avatar_color TEXT NOT NULL,
                is_anonymous INTEGER NOT NULL DEFAULT 1,
                games_played INTEGER NOT NULL DEFAULT 0,
                wins INTEGER NOT NULL DEFAULT 0,
                created_at_ms INTEGER NOT NULL,
                updated_at_ms INTEGER NOT NULL
            )
            """.trimIndent()
        )
        db.execSQL(
            """
            CREATE TABLE IF NOT EXISTS sessions (
                token_hash TEXT PRIMARY KEY,
                uid TEXT NOT NULL,
                expires_at_ms INTEGER NOT NULL,
                created_at_ms INTEGER NOT NULL,
                FOREIGN KEY (uid) REFERENCES users(uid) ON DELETE CASCADE
            )
            """.trimIndent()
        )
        db.execSQL("CREATE INDEX IF NOT EXISTS idx_sessions_uid_exp ON sessions(uid, expires_at_ms)")

        db.execSQL(
            """
            CREATE TABLE IF NOT EXISTS rooms (
                id TEXT PRIMARY KEY,
                code TEXT NOT NULL UNIQUE,
                game_type TEXT NOT NULL,
                host_uid TEXT NOT NULL,
                status TEXT NOT NULL DEFAULT 'lobby',
                round_number INTEGER NOT NULL DEFAULT 0,
                current_round_id TEXT NOT NULL DEFAULT '',
                current_match_rounds INTEGER NOT NULL DEFAULT 0,
                last_empty_at_ms INTEGER,
                room_json TEXT NOT NULL,
                version INTEGER NOT NULL DEFAULT 1,
                created_at_ms INTEGER NOT NULL,
                updated_at_ms INTEGER NOT NULL
            )
            """.trimIndent()
        )
        db.execSQL("CREATE INDEX IF NOT EXISTS idx_rooms_code ON rooms(code)")

        db.execSQL(
            """
            CREATE TABLE IF NOT EXISTS room_players (
                room_id TEXT NOT NULL,
                uid TEXT NOT NULL,
                display_name TEXT NOT NULL,
                avatar_color TEXT NOT NULL,
                is_host INTEGER NOT NULL DEFAULT 0,
                score INTEGER NOT NULL DEFAULT 0,
                is_ready INTEGER NOT NULL DEFAULT 0,
                controller_uid TEXT NOT NULL,
                is_numpang INTEGER NOT NULL DEFAULT 0,
                is_brb INTEGER NOT NULL DEFAULT 0,
                joined_at_ms INTEGER NOT NULL,
                updated_at_ms INTEGER NOT NULL,
                PRIMARY KEY (room_id, uid),
                FOREIGN KEY (room_id) REFERENCES rooms(id) ON DELETE CASCADE
            )
            """.trimIndent()
        )

        db.execSQL(
            """
            CREATE TABLE IF NOT EXISTS round_server_states (
                room_id TEXT NOT NULL,
                round_id TEXT NOT NULL,
                state_json TEXT NOT NULL,
                updated_at_ms INTEGER NOT NULL,
                PRIMARY KEY (room_id, round_id),
                FOREIGN KEY (room_id) REFERENCES rooms(id) ON DELETE CASCADE
            )
            """.trimIndent()
        )

        db.execSQL(
            """
            CREATE TABLE IF NOT EXISTS round_player_secrets (
                room_id TEXT NOT NULL,
                round_id TEXT NOT NULL,
                uid TEXT NOT NULL,
                secret_json TEXT NOT NULL,
                updated_at_ms INTEGER NOT NULL,
                PRIMARY KEY (room_id, round_id, uid),
                FOREIGN KEY (room_id) REFERENCES rooms(id) ON DELETE CASCADE
            )
            """.trimIndent()
        )

        db.execSQL(
            """
            CREATE TABLE IF NOT EXISTS round_submissions (
                room_id TEXT NOT NULL,
                round_id TEXT NOT NULL,
                kind TEXT NOT NULL,
                scope_key TEXT NOT NULL,
                uid TEXT NOT NULL,
                value_json TEXT NOT NULL,
                updated_at_ms INTEGER NOT NULL,
                PRIMARY KEY (room_id, round_id, kind, scope_key, uid),
                FOREIGN KEY (room_id) REFERENCES rooms(id) ON DELETE CASCADE
            )
            """.trimIndent()
        )

        db.execSQL(
            """
            CREATE TABLE IF NOT EXISTS room_messages (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                room_id TEXT NOT NULL,
                msg_uid TEXT NOT NULL,
                sender_uid TEXT NOT NULL,
                sender_name TEXT NOT NULL,
                text TEXT NOT NULL,
                type TEXT NOT NULL DEFAULT 'chat',
                created_at_ms INTEGER NOT NULL,
                FOREIGN KEY (room_id) REFERENCES rooms(id) ON DELETE CASCADE
            )
            """.trimIndent()
        )
        db.execSQL("CREATE INDEX IF NOT EXISTS idx_messages_room_id ON room_messages(room_id, id)")

        db.execSQL(
            """
            CREATE TABLE IF NOT EXISTS room_presence (
                room_id TEXT NOT NULL,
                uid TEXT NOT NULL,
                display_name TEXT NOT NULL,
                is_stage INTEGER NOT NULL DEFAULT 0,
                online INTEGER NOT NULL DEFAULT 1,
                last_seen_ms INTEGER NOT NULL,
                PRIMARY KEY (room_id, uid),
                FOREIGN KEY (room_id) REFERENCES rooms(id) ON DELETE CASCADE
            )
            """.trimIndent()
        )

        db.execSQL(
            """
            CREATE TABLE IF NOT EXISTS match_history (
                match_id TEXT PRIMARY KEY,
                room_id TEXT NOT NULL,
                room_code TEXT NOT NULL,
                game_type TEXT NOT NULL,
                rounds_played INTEGER NOT NULL,
                winner_uids_json TEXT NOT NULL,
                scores_json TEXT NOT NULL,
                recorded_at_ms INTEGER NOT NULL
            )
            """.trimIndent()
        )
    }

    override fun onUpgrade(db: SQLiteDatabase, oldVersion: Int, newVersion: Int) {
        onCreate(db)
    }

    fun randomHex(byteCount: Int): String {
        val bytes = ByteArray(byteCount)
        random.nextBytes(bytes)
        return bytes.joinToString("") { "%02x".format(it) }
    }

    fun avatarColorFor(seed: String): String {
        var hash = 0
        for (ch in seed) {
            hash = ((hash * 31) + ch.code) and 0x7fffffff
        }
        return AVATAR_PALETTE[hash % AVATAR_PALETTE.size]
    }

    private fun getOrCreateSessionSecret(db: SQLiteDatabase): String {
        cachedSessionSecret?.let { return it }
        synchronized(this) {
            cachedSessionSecret?.let { return it }
            db.rawQuery(
                "SELECT meta_value FROM app_meta WHERE meta_key = ? LIMIT 1",
                arrayOf("session_hmac_secret")
            ).use { cursor ->
                if (cursor.moveToFirst()) {
                    val existing = cursor.getString(0)
                    if (!existing.isNullOrBlank() && existing.length >= 32) {
                        cachedSessionSecret = existing
                        return existing
                    }
                }
            }
            val generated = randomHex(32)
            val cv = ContentValues().apply {
                put("meta_key", "session_hmac_secret")
                put("meta_value", generated)
                put("updated_at_ms", System.currentTimeMillis())
            }
            db.insertWithOnConflict("app_meta", null, cv, SQLiteDatabase.CONFLICT_IGNORE)
            db.rawQuery(
                "SELECT meta_value FROM app_meta WHERE meta_key = ? LIMIT 1",
                arrayOf("session_hmac_secret")
            ).use { cursor ->
                val resolved = if (cursor.moveToFirst()) cursor.getString(0) else generated
                cachedSessionSecret = resolved
                return resolved
            }
        }
    }

    private fun hmacSha256Hex(secret: String, data: String): String {
        val mac = Mac.getInstance("HmacSHA256")
        mac.init(SecretKeySpec(secret.toByteArray(Charsets.UTF_8), "HmacSHA256"))
        return mac.doFinal(data.toByteArray(Charsets.UTF_8)).joinToString("") { "%02x".format(it) }
    }

    private fun verifyTokenFormat(db: SQLiteDatabase, rawToken: String): String? {
        val parts = rawToken.split('.')
        if (parts.size != 2) return null
        val nonce = parts[0]
        val sig = parts[1]
        if (nonce.length != 48 || sig.length != 24) return null
        if (!HEX_REGEX.matches(nonce) || !HEX_REGEX.matches(sig)) return null
        val secret = getOrCreateSessionSecret(db)
        val expectedSig = hmacSha256Hex(secret, nonce).substring(0, 24)
        if (!MessageDigest.isEqual(expectedSig.toByteArray(Charsets.UTF_8), sig.toByteArray(Charsets.UTF_8))) {
            return null
        }
        return hmacSha256Hex(secret, rawToken)
    }

    private fun createSession(db: SQLiteDatabase, uid: String, nowMs: Long): String {
        val secret = getOrCreateSessionSecret(db)
        val nonce = randomHex(24)
        val sig = hmacSha256Hex(secret, nonce).substring(0, 24)
        val raw = "$nonce.$sig"
        val hash = hmacSha256Hex(secret, raw)
        val cv = ContentValues().apply {
            put("token_hash", hash)
            put("uid", uid)
            put("expires_at_ms", nowMs + SESSION_TTL_MS)
            put("created_at_ms", nowMs)
        }
        db.insertOrThrow("sessions", null, cv)
        return raw
    }

    fun authenticateToken(rawToken: String?): AuthUser? {
        val trimmed = rawToken?.trim().orEmpty()
        if (trimmed.isEmpty()) return null
        val db = readableDatabase
        val tokenHash = verifyTokenFormat(db, trimmed) ?: return null
        val nowMs = System.currentTimeMillis()
        db.rawQuery(
            """
            SELECT u.uid, u.username, u.display_name, u.avatar_color, u.is_anonymous, u.games_played, u.wins
            FROM sessions s
            INNER JOIN users u ON u.uid = s.uid
            WHERE s.token_hash = ? AND s.expires_at_ms > ?
            LIMIT 1
            """.trimIndent(),
            arrayOf(tokenHash, nowMs.toString())
        ).use { cursor ->
            if (!cursor.moveToFirst()) return null
            return AuthUser(
                uid = cursor.getString(0),
                username = if (cursor.isNull(1)) null else cursor.getString(1),
                displayName = cursor.getString(2),
                avatarColor = cursor.getString(3),
                isAnonymous = cursor.getInt(4) != 0,
                gamesPlayed = cursor.getInt(5),
                wins = cursor.getInt(6),
            )
        }
    }

    fun guestLogin(rawNickname: String, existingToken: String?): Pair<AuthUser, String> {
        val nickname = rawNickname.trim().take(40)
        if (nickname.length < 2) {
            throw ApiHttpException(400, "Nama panggilan minimal 2 karakter.")
        }
        val db = writableDatabase
        val nowMs = System.currentTimeMillis()
        val existing = authenticateToken(existingToken)

        db.beginTransaction()
        try {
            if (existing != null && existing.isAnonymous) {
                val cv = ContentValues().apply {
                    put("display_name", nickname)
                    put("updated_at_ms", nowMs)
                }
                db.update("users", cv, "uid = ?", arrayOf(existing.uid))
                val updatedUser = existing.copy(displayName = nickname)
                val newToken = createSession(db, existing.uid, nowMs)
                db.setTransactionSuccessful()
                return updatedUser to newToken
            }

            val uid = "gst_${nowMs}_${randomHex(4)}"
            val color = avatarColorFor(uid)
            val cv = ContentValues().apply {
                put("uid", uid)
                putNull("username")
                putNull("password_hash")
                put("display_name", nickname)
                put("avatar_color", color)
                put("is_anonymous", 1)
                put("games_played", 0)
                put("wins", 0)
                put("created_at_ms", nowMs)
                put("updated_at_ms", nowMs)
            }
            db.insertOrThrow("users", null, cv)
            val newToken = createSession(db, uid, nowMs)
            val user = AuthUser(
                uid = uid,
                username = null,
                displayName = nickname,
                avatarColor = color,
                isAnonymous = true,
                gamesPlayed = 0,
                wins = 0,
            )
            db.setTransactionSuccessful()
            return user to newToken
        } finally {
            db.endTransaction()
        }
    }

    fun registerUser(rawUsername: String, password: String, rawDisplayName: String?): Pair<AuthUser, String> {
        val username = rawUsername.trim().lowercase()
        if (!USERNAME_REGEX.matches(username)) {
            throw ApiHttpException(400, "Username harus 3 sampai 32 karakter (huruf, angka, titik, atau garis bawah).")
        }
        if (password.length < 6 || password.length > 128) {
            throw ApiHttpException(400, "Kata sandi minimal 6 karakter.")
        }
        val candidateName = (rawDisplayName?.trim()?.takeIf { it.isNotEmpty() } ?: username).take(40)
        val displayName = if (candidateName.length < 2) username else candidateName

        val db = writableDatabase
        val nowMs = System.currentTimeMillis()
        db.beginTransaction()
        try {
            db.rawQuery("SELECT 1 FROM users WHERE username = ? LIMIT 1", arrayOf(username)).use { c ->
                if (c.moveToFirst()) {
                    throw ApiHttpException(409, "Username tersebut sudah dipakai pemain lain.")
                }
            }
            val uid = "usr_${nowMs}_${randomHex(4)}"
            val color = avatarColorFor(uid)
            val hash = hashPassword(password)
            val cv = ContentValues().apply {
                put("uid", uid)
                put("username", username)
                put("password_hash", hash)
                put("display_name", displayName)
                put("avatar_color", color)
                put("is_anonymous", 0)
                put("games_played", 0)
                put("wins", 0)
                put("created_at_ms", nowMs)
                put("updated_at_ms", nowMs)
            }
            db.insertOrThrow("users", null, cv)
            val token = createSession(db, uid, nowMs)
            val user = AuthUser(
                uid = uid,
                username = username,
                displayName = displayName,
                avatarColor = color,
                isAnonymous = false,
                gamesPlayed = 0,
                wins = 0,
            )
            db.setTransactionSuccessful()
            return user to token
        } finally {
            db.endTransaction()
        }
    }

    fun loginUser(rawUsername: String, password: String): Pair<AuthUser, String> {
        val username = rawUsername.trim().lowercase()
        if (username.isEmpty() || password.isEmpty()) {
            throw ApiHttpException(400, "Masukkan username dan kata sandi.")
        }
        val db = writableDatabase
        val nowMs = System.currentTimeMillis()
        db.beginTransaction()
        try {
            var foundUser: AuthUser? = null
            var passwordHash: String? = null
            db.rawQuery(
                """
                SELECT uid, username, password_hash, display_name, avatar_color, is_anonymous, games_played, wins
                FROM users WHERE username = ? LIMIT 1
                """.trimIndent(),
                arrayOf(username)
            ).use { c ->
                if (c.moveToFirst()) {
                    passwordHash = if (c.isNull(2)) null else c.getString(2)
                    foundUser = AuthUser(
                        uid = c.getString(0),
                        username = if (c.isNull(1)) null else c.getString(1),
                        displayName = c.getString(3),
                        avatarColor = c.getString(4),
                        isAnonymous = c.getInt(5) != 0,
                        gamesPlayed = c.getInt(6),
                        wins = c.getInt(7),
                    )
                }
            }
            val user = foundUser
            val storedHash = passwordHash
            if (user == null || storedHash.isNullOrEmpty() || !verifyPassword(password, storedHash)) {
                throw ApiHttpException(401, "Username atau kata sandi salah.")
            }
            val token = createSession(db, user.uid, nowMs)
            db.setTransactionSuccessful()
            return user to token
        } finally {
            db.endTransaction()
        }
    }

    fun updateDisplayName(user: AuthUser, rawName: String): AuthUser {
        val displayName = rawName.trim().take(40)
        if (displayName.length < 2) {
            throw ApiHttpException(400, "Nama panggilan minimal 2 karakter.")
        }
        val db = writableDatabase
        val nowMs = System.currentTimeMillis()
        db.beginTransaction()
        try {
            db.update(
                "users",
                ContentValues().apply {
                    put("display_name", displayName)
                    put("updated_at_ms", nowMs)
                },
                "uid = ?",
                arrayOf(user.uid)
            )
            db.update(
                "room_players",
                ContentValues().apply {
                    put("display_name", displayName)
                    put("updated_at_ms", nowMs)
                },
                "uid = ? AND is_numpang = 0",
                arrayOf(user.uid)
            )
            db.update(
                "room_presence",
                ContentValues().apply {
                    put("display_name", displayName)
                },
                "uid = ? AND is_stage = 0",
                arrayOf(user.uid)
            )
            db.setTransactionSuccessful()
        } finally {
            db.endTransaction()
        }
        return user.copy(displayName = displayName)
    }

    fun logout(rawToken: String?) {
        val trimmed = rawToken?.trim().orEmpty()
        if (trimmed.isEmpty()) return
        val db = writableDatabase
        val hash = verifyTokenFormat(db, trimmed) ?: return
        db.delete("sessions", "token_hash = ?", arrayOf(hash))
    }

    private fun hashPassword(password: String): String {
        val salt = ByteArray(16)
        random.nextBytes(salt)
        val spec = PBEKeySpec(password.toCharArray(), salt, PBKDF2_ITERATIONS, 256)
        val hash = SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256").generateSecret(spec).encoded
        val b64 = Base64.getEncoder()
        return "pbkdf2_sha256$$PBKDF2_ITERATIONS$${b64.encodeToString(salt)}$${b64.encodeToString(hash)}"
    }

    private fun verifyPassword(password: String, stored: String): Boolean {
        val parts = stored.split('$')
        if (parts.size != 4 || parts[0] != "pbkdf2_sha256") return false
        val iterations = parts[1].toIntOrNull() ?: return false
        val b64 = Base64.getDecoder()
        val salt = runCatching { b64.decode(parts[2]) }.getOrNull() ?: return false
        val expected = runCatching { b64.decode(parts[3]) }.getOrNull() ?: return false
        val spec = PBEKeySpec(password.toCharArray(), salt, iterations, expected.size * 8)
        val actual = SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256").generateSecret(spec).encoded
        return MessageDigest.isEqual(expected, actual)
    }

    companion object {
        private const val DB_NAME = "yukmain_host.db"
        private const val DB_VERSION = 1
        private const val PBKDF2_ITERATIONS = 100_000
        const val SESSION_TTL_MS = 30L * 24L * 60L * 60L * 1000L
        const val SESSION_COOKIE_NAME = "yukmain_session"

        private val HEX_REGEX = Regex("^[0-9a-fA-F]+$")
        private val USERNAME_REGEX = Regex("^[a-z0-9_.-]{3,32}$")
        private val AVATAR_PALETTE = listOf(
            "#DC2626", "#D97706", "#059669", "#0284C7",
            "#4F46E5", "#9333EA", "#DB2777", "#0D9488",
        )
    }
}
