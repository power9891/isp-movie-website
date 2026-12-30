package com.cinestrx.tv

import android.annotation.SuppressLint
import android.app.Activity
import android.os.Bundle
import android.content.Intent
import android.webkit.JavascriptInterface
import android.view.KeyEvent
import android.view.View
import android.webkit.WebChromeClient
import android.webkit.WebView
import android.webkit.WebViewClient
import android.webkit.WebSettings
import android.widget.FrameLayout

class MainActivity : Activity() {
    private lateinit var web: WebView
    private var fullScreenView: View? = null
    private var fullScreenCallback: WebChromeClient.CustomViewCallback? = null

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        window.decorView.systemUiVisibility = (View.SYSTEM_UI_FLAG_FULLSCREEN or View.SYSTEM_UI_FLAG_HIDE_NAVIGATION or View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY)
        web = WebView(this)
        web.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            mediaPlaybackRequiresUserGesture = false
            mixedContentMode = WebSettings.MIXED_CONTENT_ALWAYS_ALLOW
            allowFileAccess = false
            useWideViewPort = true
            loadWithOverviewMode = false
            textZoom = 100
            setSupportZoom(false)
            builtInZoomControls = false
            displayZoomControls = false
        }
        web.isFocusable = true
        web.isFocusableInTouchMode = true
        web.addJavascriptInterface(NativeMediaBridge(this), "CineStrxNativePlayer")
        web.webViewClient = WebViewClient()
        web.webChromeClient = object : WebChromeClient() {
            override fun onShowCustomView(view: View, callback: CustomViewCallback) {
                if (fullScreenView != null) { callback.onCustomViewHidden(); return }
                fullScreenView = view
                fullScreenCallback = callback
                web.visibility = View.GONE
                addContentView(view, FrameLayout.LayoutParams(-1, -1))
                window.decorView.systemUiVisibility = (View.SYSTEM_UI_FLAG_FULLSCREEN or View.SYSTEM_UI_FLAG_HIDE_NAVIGATION or View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY)
            }
            override fun onHideCustomView() { hideFullScreen() }
        }
        setContentView(web)
        if (savedInstanceState == null) web.loadUrl("https://cinestrx.pages.dev") else web.restoreState(savedInstanceState)
        web.requestFocus()
    }

    class NativeMediaBridge(private val activity: Activity) {
        @JavascriptInterface fun playMovie(url: String, title: String) {
            activity.runOnUiThread {
                try {
                    activity.startActivity(Intent(activity, NativePlayerActivity::class.java).apply {
                        putExtra("media_url", url)
                        putExtra("media_title", title)
                    })
                } catch (error: Exception) {
                    android.util.Log.e("CINESTRXPlayer", "Could not launch native player", error)
                    android.widget.Toast.makeText(activity, "ভিডিও Player খোলা যায়নি। আবার চেষ্টা করুন।", android.widget.Toast.LENGTH_LONG).show()
                }
            }
        }
    }

    private fun hideFullScreen() {
        fullScreenView?.let { (it.parent as? android.view.ViewGroup)?.removeView(it) }
        fullScreenView = null
        fullScreenCallback?.onCustomViewHidden()
        fullScreenCallback = null
        web.visibility = View.VISIBLE
        window.decorView.systemUiVisibility = (View.SYSTEM_UI_FLAG_FULLSCREEN or View.SYSTEM_UI_FLAG_HIDE_NAVIGATION or View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY)
        web.requestFocus()
    }

    override fun dispatchKeyEvent(event: KeyEvent): Boolean {
        if (event.keyCode == KeyEvent.KEYCODE_BACK && event.action == KeyEvent.ACTION_UP) { onBackPressed(); return true }
        return super.dispatchKeyEvent(event)
    }
    override fun onBackPressed() {
        if (fullScreenView != null) { hideFullScreen(); return }
        if (::web.isInitialized && web.canGoBack()) web.goBack() else super.onBackPressed()
    }
    override fun onSaveInstanceState(outState: Bundle) { super.onSaveInstanceState(outState); if (::web.isInitialized) web.saveState(outState) }
    override fun onDestroy() { if (::web.isInitialized) web.destroy(); super.onDestroy() }
}
