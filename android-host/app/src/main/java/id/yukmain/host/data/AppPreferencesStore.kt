package id.yukmain.host.data

import android.content.Context
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow

data class AppSettingsState(
    val hasCompletedOnboarding: Boolean = false,
    val isDarkMode: Boolean = false,
    val defaultNickname: String = "",
    val keepScreenOn: Boolean = true,
    val hapticEnabled: Boolean = true,
    val customPackBaseUrl: String = "",
)

class AppPreferencesStore(context: Context) {
    private val prefs = context.applicationContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)

    private val _state = MutableStateFlow(loadFromPrefs())
    val state: StateFlow<AppSettingsState> = _state.asStateFlow()

    private fun loadFromPrefs(): AppSettingsState = AppSettingsState(
        hasCompletedOnboarding = prefs.getBoolean(KEY_ONBOARDING_DONE, false),
        isDarkMode = prefs.getBoolean(KEY_DARK_MODE, false),
        defaultNickname = prefs.getString(KEY_DEFAULT_NICKNAME, "").orEmpty().take(32),
        keepScreenOn = prefs.getBoolean(KEY_KEEP_SCREEN_ON, true),
        hapticEnabled = prefs.getBoolean(KEY_HAPTIC_ENABLED, true),
        customPackBaseUrl = prefs.getString(KEY_CUSTOM_PACK_BASE_URL, "").orEmpty().trim().take(240),
    )

    fun completeOnboarding(
        isDarkMode: Boolean,
        defaultNickname: String,
        keepScreenOn: Boolean,
        hapticEnabled: Boolean,
    ) {
        val cleanNick = defaultNickname.trim().take(32)
        prefs.edit()
            .putBoolean(KEY_ONBOARDING_DONE, true)
            .putBoolean(KEY_DARK_MODE, isDarkMode)
            .putString(KEY_DEFAULT_NICKNAME, cleanNick)
            .putBoolean(KEY_KEEP_SCREEN_ON, keepScreenOn)
            .putBoolean(KEY_HAPTIC_ENABLED, hapticEnabled)
            .apply()
        _state.value = _state.value.copy(
            hasCompletedOnboarding = true,
            isDarkMode = isDarkMode,
            defaultNickname = cleanNick,
            keepScreenOn = keepScreenOn,
            hapticEnabled = hapticEnabled,
        )
    }

    fun setDarkMode(enabled: Boolean) {
        prefs.edit().putBoolean(KEY_DARK_MODE, enabled).apply()
        _state.value = _state.value.copy(isDarkMode = enabled)
    }

    fun setDefaultNickname(raw: String) {
        val bounded = raw.take(32)
        val persisted = bounded.trim()
        prefs.edit().putString(KEY_DEFAULT_NICKNAME, persisted).apply()
        _state.value = _state.value.copy(defaultNickname = persisted)
    }

    fun setKeepScreenOn(enabled: Boolean) {
        prefs.edit().putBoolean(KEY_KEEP_SCREEN_ON, enabled).apply()
        _state.value = _state.value.copy(keepScreenOn = enabled)
    }

    fun setHapticEnabled(enabled: Boolean) {
        prefs.edit().putBoolean(KEY_HAPTIC_ENABLED, enabled).apply()
        _state.value = _state.value.copy(hapticEnabled = enabled)
    }

    fun setCustomPackBaseUrl(raw: String) {
        val cleaned = raw.trim().trimEnd('/').take(240)
        prefs.edit().putString(KEY_CUSTOM_PACK_BASE_URL, cleaned).apply()
        _state.value = _state.value.copy(customPackBaseUrl = cleaned)
    }

    companion object {
        private const val PREFS_NAME = "yukmain_app_settings"
        private const val KEY_ONBOARDING_DONE = "has_completed_onboarding"
        private const val KEY_DARK_MODE = "is_dark_mode"
        private const val KEY_DEFAULT_NICKNAME = "default_nickname"
        private const val KEY_KEEP_SCREEN_ON = "keep_screen_on"
        private const val KEY_HAPTIC_ENABLED = "haptic_enabled"
        private const val KEY_CUSTOM_PACK_BASE_URL = "custom_pack_base_url"
    }
}
