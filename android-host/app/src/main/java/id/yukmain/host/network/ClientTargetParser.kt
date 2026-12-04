package id.yukmain.host.network

import java.net.URI
import java.util.Locale

data class ParsedClientTarget(
    val url: String,
    val host: String,
    val port: Int,
    val displayLabel: String,
    val roomCode: String?,
    val isStage: Boolean = false,
) {
    val apiBaseUrl: String
        get() = "http://$host:$port"
}

sealed interface ClientTargetParseResult {
    data class Success(val target: ParsedClientTarget) : ClientTargetParseResult
    data class Error(val message: String) : ClientTargetParseResult
}

object ClientTargetParser {
    private val ROOM_CODE_REGEX = Regex("^[A-Z0-9]{4,10}$")
    private val SCHEME_REGEX = Regex("^[a-zA-Z][a-zA-Z0-9+.-]*:.*")
    private val IPV4_REGEX = Regex("^(\\d{1,3})\\.(\\d{1,3})\\.(\\d{1,3})\\.(\\d{1,3})$")

    fun parse(rawInput: String, optionalRoomCode: String = ""): ClientTargetParseResult {
        val trimmed = rawInput.trim()
        if (trimmed.isEmpty()) {
            return ClientTargetParseResult.Error("Masukkan alamat IP Host LAN terlebih dahulu.")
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
                    "Skema URL tidak didukung. Gunakan format IP LAN (mis. 192.168.43.1) atau http://."
                )
            }
            else -> "http://$trimmed"
        }

        val uri = runCatching { URI(withScheme) }.getOrNull()
            ?: return ClientTargetParseResult.Error("Format alamat Host LAN tidak valid.")

        val scheme = uri.scheme?.lowercase(Locale.ROOT)
        if (scheme != "http" && scheme != "https") {
            return ClientTargetParseResult.Error("Hanya koneksi http:// atau https:// LAN yang didukung.")
        }

        val host = uri.host?.trim()?.takeIf { it.isNotEmpty() }
            ?: return ClientTargetParseResult.Error(
                "Alamat IP Host LAN tidak terbaca. Contoh: 192.168.43.1"
            )

        if (!isLanHost(host)) {
            return ClientTargetParseResult.Error(
                "Yuk Main APK versi awal ini khusus jaringan LAN / Hotspot lokal. Domain publik atau IP internet tidak diizinkan."
            )
        }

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
        val stageParam = extractQueryParam(existingQuery, "stage")
        val isStage = stageParam == "1" || stageParam.equals("true", ignoreCase = true)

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
                isStage = isStage,
            )
        )
    }

    fun isLanHost(rawHost: String?): Boolean {
        val clean = rawHost
            ?.trim()
            ?.removePrefix("[")
            ?.removeSuffix("]")
            ?.lowercase(Locale.ROOT)
            ?.takeIf { it.isNotEmpty() }
            ?: return false

        if (clean == "localhost" || clean == "::1") return true
        if (clean.endsWith(".local") || clean.endsWith(".lan")) return true
        if (clean.startsWith("fe80:") || clean.startsWith("fc") || clean.startsWith("fd")) return true

        val match = IPV4_REGEX.matchEntire(clean) ?: return false
        val octets = listOf(
            match.groupValues[1].toIntOrNull() ?: return false,
            match.groupValues[2].toIntOrNull() ?: return false,
            match.groupValues[3].toIntOrNull() ?: return false,
            match.groupValues[4].toIntOrNull() ?: return false,
        )
        if (octets.any { it !in 0..255 }) return false

        val a = octets[0]
        val b = octets[1]
        return when {
            a == 127 -> true
            a == 10 -> true
            a == 192 && b == 168 -> true
            a == 172 && b in 16..31 -> true
            a == 169 && b == 254 -> true
            else -> false
        }
    }

    fun isHostPermitted(requestHost: String?, allowedHost: String?): Boolean {
        val cleanReq = requestHost?.trim()?.lowercase(Locale.ROOT)?.takeIf { it.isNotEmpty() } ?: return false
        if (!isLanHost(cleanReq)) return false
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
