plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "com.vexora.smarthome"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.vexora.smarthome"
        minSdk = 26
        targetSdk = 35
        versionCode = 1
        versionName = "0.1.0"
    }
}
