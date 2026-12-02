package id.yukmain.host.network

import java.net.URI
import java.util.Locale

data class ParsedClientTarget(
    val url: String,
    val host: String,
    val port: Int,
    val displayLabel: String,
    val roomCode: String?,
)

sealed interface ClientTargetParseResult {
    data class Success(val target: ParsedClientTarget) : ClientTargetParseResult
    data class Error(val message: String) : ClientTargetParseResult
}

object ClientTargetParser {
    private val ROOM_CODE_REGEX = Regex("^[A-Z0-9]{4,10}$")
    private val SCHEME_REGEX = Regex("^[a-zA-Z][a-zA-Z0-9+.-]*:.*")

    fun parse(rawInput: String, optionalRoomCode: String = ""): ClientTargetParseResult {
        val trimmed = rawInput.trim()
        if (trimmed.isEmpty()) {
            return ClientTargetParseResult.Error("Masukkan alamat IP atau URL Host terlebih dahulu.")
        }

        if (trimmed.startsWith("WIFI:", ignoreCase = true)) {
            return ClientTargetParseResult.Error(
                "Ini QR Wi-Fi. Sambungkan ke Wi-Fi tersebut terlebih dahulu, lalu scan QR tab Pemain."
            )
        }

        val withScheme = when {
            trimmed.startsWith("http://", ignoreCase = true) ||
                trimmed.startsWith("https://", ignoreCase = true) -> trimmed
            SCHEME_REGEX.matches(trimmed) -> {
                return ClientTargetParseResult.Error(
                    "Skema URL tidak didukung. Gunakan format IP (mis. 192.168.43.1) atau http://."
                )
            }
            else -> "http://$trimmed"
        }

        val uri = runCatching { URI(withScheme) }.getOrNull()
            ?: return ClientTargetParseResult.Error("Format alamat Host tidak valid.")

        val scheme = uri.scheme?.lowercase(Locale.ROOT)
        if (scheme != "http" && scheme != "https") {
            return ClientTargetParseResult.Error("Hanya koneksi http:// atau https:// yang didukung.")
        }

        val host = uri.host?.trim()?.takeIf { it.isNotEmpty() }
            ?: return ClientTargetParseResult.Error(
                "Alamat IP atau domain Host tidak terbaca. Contoh: 192.168.43.1"
            )

        val resolvedPort = when {
            uri.port > 0 -> uri.port
            scheme == "http" && !hasExplicitPort(withScheme) -> 8080
            scheme == "http" -> 80
            else -> 443
        }

        val cleanRoomOverride = optionalRoomCode.trim().uppercase(Locale.ROOT)
        if (cleanRoomOverride.isNotEmpty() && !ROOM_CODE_REGEX.matches(cleanRoomOverride)) {
            return ClientTargetParseResult.Error("Kode ruang harus 4 sampai 10 huruf/angka.")
        }

        val rawPath = uri.rawPath?.takeIf { it.isNotEmpty() } ?: "/"
        val existingQuery = uri.rawQuery?.takeIf { it.isNotEmpty() }
        val existingRoom = extractQueryParam(existingQuery, "room")?.uppercase(Locale.ROOT)

        val finalQuery = when {
            existingRoom != null -> existingQuery
            cleanRoomOverride.isNotEmpty() && existingQuery != null -> "$existingQuery&room=$cleanRoomOverride"
            cleanRoomOverride.isNotEmpty() -> "room=$cleanRoomOverride"
            else -> existingQuery
        }

        val authority = if ((scheme == "http" && resolvedPort == 80) || (scheme == "https" && resolvedPort == 443)) {
            host
        } else {
            "$host:$resolvedPort"
        }

        val finalUrl = buildString {
            append(scheme)
            append("://")
            append(authority)
            append(rawPath)
            if (!finalQuery.isNullOrEmpty()) {
                append('?')
                append(finalQuery)
            }
        }

        return ClientTargetParseResult.Success(
            ParsedClientTarget(
                url = finalUrl,
                host = host,
                port = resolvedPort,
                displayLabel = authority,
                roomCode = existingRoom ?: cleanRoomOverride.takeIf { it.isNotEmpty() },
            )
        )
    }

    fun isHostPermitted(requestHost: String?, allowedHost: String?): Boolean {
        val cleanReq = requestHost?.trim()?.lowercase(Locale.ROOT)?.takeIf { it.isNotEmpty() } ?: return false
        if (cleanReq == "127.0.0.1" || cleanReq == "localhost") return true
        val cleanAllowed = allowedHost?.trim()?.lowercase(Locale.ROOT)?.takeIf { it.isNotEmpty() } ?: return false
        return cleanReq == cleanAllowed
    }

    private fun hasExplicitPort(urlWithScheme: String): Boolean {
        val afterScheme = urlWithScheme.substringAfter("://", "")
        val authority = afterScheme.substringBefore('/').substringBefore('?').substringBefore('#')
        val withoutBrackets = if (authority.startsWith("[")) authority.substringAfter("]", "") else authority
        return withoutBrackets.contains(':')
    }

    private fun extractQueryParam(rawQuery: String?, key: String): String? {
        if (rawQuery.isNullOrBlank()) return null
        for (pair in rawQuery.split('&')) {
            val eqIdx = pair.indexOf('=')
            val k = if (eqIdx >= 0) pair.substring(0, eqIdx) else pair
            if (k.equals(key, ignoreCase = true)) {
                val value = if (eqIdx >= 0) pair.substring(eqIdx + 1) else ""
                return value.trim().takeIf { it.isNotEmpty() }
            }
        }
        return null
    }
}
