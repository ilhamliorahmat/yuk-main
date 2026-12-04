-keep class com.dokar.quickjs.** { *; }
-dontwarn com.dokar.quickjs.**

# Ktor CIO Client, Server, and WebSocket runtime service providers
-keep class io.ktor.client.engine.cio.** { *; }
-keep class io.ktor.server.cio.** { *; }
-keep class * implements io.ktor.client.HttpClientEngineContainer { *; }
-keep class * implements kotlinx.coroutines.CoroutineExceptionHandler { *; }
-keep class * implements kotlinx.coroutines.internal.MainDispatcherFactory { *; }

-dontwarn io.ktor.**
-dontwarn kotlinx.atomicfu.**
-dontwarn kotlinx.coroutines.**
-dontwarn org.slf4j.**
-dontwarn java.lang.instrument.**
-dontwarn sun.misc.**
-dontwarn javax.naming.**
