plugins {
    id("com.android.application")
}

// Release builds are signed with the key named in these variables. Without them
// (a local build), the debug key is used so the APK still installs for testing.
val releaseKeystore: String? = System.getenv("EXPORT_KEYSTORE")

android {
    namespace = "io.github.wjkba.einkhighlights"
    compileSdk = 36

    defaultConfig {
        applicationId = "io.github.wjkba.einkhighlights"
        // MediaStore.Downloads, so saving needs no storage permission.
        minSdk = 29
        targetSdk = 36
        versionCode = 1
        versionName = "1.0.0"
    }

    signingConfigs {
        if (releaseKeystore != null) {
            create("release") {
                storeFile = file(releaseKeystore)
                storePassword = System.getenv("EXPORT_KEYSTORE_PASSWORD")
                keyAlias = System.getenv("EXPORT_KEY_ALIAS")
                keyPassword = System.getenv("EXPORT_KEY_PASSWORD")
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"))
            signingConfig = signingConfigs.findByName("release") ?: signingConfigs.getByName("debug")
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    // Reproducible, dependency-free APK: no baseline profiles or dependency
    // metadata blobs that would only add bytes.
    dependenciesInfo {
        includeInApk = false
        includeInBundle = false
    }
}
