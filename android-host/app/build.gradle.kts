plugins {
    alias(libs.plugins.android.application)
    alias(libs.plugins.kotlin.android)
    alias(libs.plugins.kotlin.compose)
}

base {
    archivesName.set("yuk-main")
}

android {
    namespace = "id.yukmain.host"
    compileSdk = 36

    val resolvedVersionCode = (project.findProperty("yukmainVersionCode") as String?)
        ?.toIntOrNull()
        ?.coerceAtLeast(8)
        ?: 8

    val keystorePath = (project.findProperty("yukmainKeystorePath") as String?)
        ?: System.getenv("YUKMAIN_KEYSTORE_PATH")
        ?: ""
    val keystorePassword = (project.findProperty("yukmainKeystorePassword") as String?)
        ?: System.getenv("YUKMAIN_KEYSTORE_PASSWORD")
        ?: ""
    val keyAliasProp = (project.findProperty("yukmainKeyAlias") as String?)
        ?: System.getenv("YUKMAIN_KEY_ALIAS")
        ?: ""
    val keyPasswordProp = (project.findProperty("yukmainKeyPassword") as String?)
        ?: System.getenv("YUKMAIN_KEY_PASSWORD")
        ?: ""
    val hasPersistentKeystore = keystorePath.isNotBlank() &&
        file(keystorePath).exists() &&
        keystorePassword.isNotBlank() &&
        keyAliasProp.isNotBlank() &&
        keyPasswordProp.isNotBlank()

    val resolvedPackBaseUrl = ((project.findProperty("yukmainPackBaseUrl") as String?)
        ?: System.getenv("YUKMAIN_PACK_BASE_URL")
        ?: "https://liorahmat.xo.je/downloads/packs").trim().trimEnd('/')
    val resolvedPackMirrorUrl = ((project.findProperty("yukmainPackMirrorUrl") as String?)
        ?: System.getenv("YUKMAIN_PACK_MIRROR_URL")
        ?: "https://github.com/ilhamliorahmat/yuk-main/releases/download/yuk-main-packs").trim().trimEnd('/')

    defaultConfig {
        applicationId = "id.yukmain.host"
        minSdk = 26
        targetSdk = 35
        versionCode = resolvedVersionCode
        versionName = "1.3.4"

        buildConfigField("String", "DEFAULT_PACK_BASE_URL", "\"${resolvedPackBaseUrl.replace("\"", "\\\"")}\"")
        buildConfigField("String", "FALLBACK_PACK_MIRROR_URL", "\"${resolvedPackMirrorUrl.replace("\"", "\\\"")}\"")

        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"

        ndk {
            abiFilters += "arm64-v8a"
        }
    }

    signingConfigs {
        if (hasPersistentKeystore) {
            create("yukmainRelease") {
                storeFile = file(keystorePath)
                storePassword = keystorePassword
                keyAlias = keyAliasProp
                keyPassword = keyPasswordProp
                enableV1Signing = true
                enableV2Signing = true
                enableV3Signing = true
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            signingConfig = signingConfigs.findByName("yukmainRelease")
                ?: signingConfigs.getByName("debug")
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    buildFeatures {
        compose = true
        buildConfig = true
    }

    androidResources {
        // Retain AGP defaults except <dir>_* so Next.js _next/ and _not-found/ assets are packaged into the APK
        ignoreAssetsPattern = "!.svn:!.git:!.ds_store:!*.scc:.*:!CVS:!thumbs.db:!picasa.ini:!*~"
    }

    packaging {
        jniLibs {
            useLegacyPackaging = false
        }
        resources {
            excludes += setOf(
                "/META-INF/{AL2.0,LGPL2.1}",
                "META-INF/INDEX.LIST",
                "META-INF/io.netty.versions.properties",
                "DebugProbesKt.bin"
            )
        }
    }

    testOptions {
        unitTests.isReturnDefaultValues = true
    }
}

kotlin {
    compilerOptions {
        jvmTarget.set(org.jetbrains.kotlin.gradle.dsl.JvmTarget.JVM_17)
    }
}

configurations.matching {
    it.name.endsWith("UnitTestRuntimeClasspath") || it.name.endsWith("UnitTestCompileClasspath")
}.all {
    resolutionStrategy.dependencySubstitution {
        substitute(module("io.github.dokar3:quickjs-kt-android"))
            .using(module("io.github.dokar3:quickjs-kt-jvm:${libs.versions.quickjs.get()}"))
    }
}

dependencies {
    implementation(platform(libs.kotlin.bom))
    implementation(libs.kotlin.stdlib)

    implementation(libs.androidx.core.ktx)
    implementation(libs.androidx.lifecycle.runtime.ktx)
    implementation(libs.androidx.lifecycle.runtime.compose)
    implementation(libs.androidx.activity.compose)

    implementation(platform(libs.androidx.compose.bom))
    implementation(libs.androidx.compose.ui)
    implementation(libs.androidx.compose.ui.graphics)
    implementation(libs.androidx.compose.ui.tooling.preview)
    implementation(libs.androidx.compose.material3)
    implementation(libs.androidx.compose.material.icons)

    implementation(libs.androidx.camera.core)
    implementation(libs.androidx.camera.camera2)
    implementation(libs.androidx.camera.lifecycle)
    implementation(libs.androidx.camera.view)

    implementation(libs.ktor.server.core)
    implementation(libs.ktor.server.cio)
    implementation(libs.ktor.server.websockets)
    implementation(libs.ktor.client.core)
    implementation(libs.ktor.client.cio)
    implementation(libs.ktor.client.websockets)

    implementation(libs.quickjs.kt)
    implementation(libs.zxing.core)
    implementation(libs.kotlinx.coroutines.android)

    testImplementation(libs.junit)
    testImplementation(libs.org.json)
    testImplementation(libs.kotlinx.coroutines.test)

    debugImplementation(libs.androidx.compose.ui.tooling)
}
