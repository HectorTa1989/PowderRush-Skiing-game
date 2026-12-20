plugins { id("com.android.application") }
android {
    namespace = "com.powderrush.game"
    compileSdk = 36
    defaultConfig {
        applicationId = "com.powderrush.game"
        minSdk = 26
        targetSdk = 36
        versionCode = 1
        versionName = "1.0"
    }
    sourceSets["main"].assets.srcDir(layout.buildDirectory.dir("generated/gameAssets"))
}
val copyGame by tasks.registering(Copy::class) {
    from(rootProject.file("../Powder Rush.html"))
    into(layout.buildDirectory.dir("generated/gameAssets"))
    rename { "index.html" }
}
tasks.named("preBuild").configure { dependsOn(copyGame) }
