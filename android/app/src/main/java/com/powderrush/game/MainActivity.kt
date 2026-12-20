package com.powderrush.game

import android.app.Activity
import android.os.Bundle
import android.webkit.WebChromeClient
import android.webkit.WebView
import android.webkit.WebViewClient
import android.view.WindowManager

class MainActivity : Activity() {
    private lateinit var game: WebView

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        game = WebView(this).apply {
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true
            settings.allowFileAccess = true
            settings.mediaPlaybackRequiresUserGesture = false
            webViewClient = WebViewClient()
            webChromeClient = WebChromeClient()
            setBackgroundColor(android.graphics.Color.rgb(7, 22, 48))
            loadUrl("file:///android_asset/index.html")
        }
        setContentView(game)
    }

    override fun onPause() {
        game.evaluateJavascript("window.dispatchEvent(new Event('powder-pause'))", null)
        game.onPause()
        super.onPause()
    }
    override fun onResume() {
        super.onResume()
        if (::game.isInitialized) game.onResume()
    }
    override fun onDestroy() {
        game.destroy()
        super.onDestroy()
    }
}
