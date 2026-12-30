package com.cinestrx.mobile

import android.app.Activity
import android.content.pm.ActivityInfo
import android.graphics.Color
import android.os.Bundle
import android.view.Gravity
import android.view.View
import android.view.WindowManager
import android.widget.Button
import android.widget.FrameLayout
import android.widget.Toast
import androidx.media3.common.MediaItem
import androidx.media3.common.PlaybackException
import androidx.media3.common.Player
import androidx.media3.exoplayer.ExoPlayer
import androidx.media3.ui.PlayerView

class NativePlayerActivity : Activity() {
    private var player: ExoPlayer? = null
    private var fullscreen = false
    private lateinit var fullscreenButton: Button

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        window.statusBarColor = Color.BLACK
        window.navigationBarColor = Color.BLACK
        window.decorView.setBackgroundColor(Color.BLACK)

        val url = intent.getStringExtra("media_url").orEmpty()
        val title = intent.getStringExtra("media_title").orEmpty()
        if (!(url.startsWith("http://") || url.startsWith("https://"))) {
            Toast.makeText(this, "ভিডিও URL সঠিক নয়", Toast.LENGTH_LONG).show()
            finish()
            return
        }

        val playerView = PlayerView(this).apply {
            useController = true
            keepScreenOn = true
            setBackgroundColor(Color.BLACK)
            setShutterBackgroundColor(Color.BLACK)
        }
        val root = FrameLayout(this).apply { setBackgroundColor(Color.BLACK) }
        root.addView(playerView, FrameLayout.LayoutParams(
            FrameLayout.LayoutParams.MATCH_PARENT,
            FrameLayout.LayoutParams.MATCH_PARENT
        ))

        fullscreenButton = Button(this).apply {
            text = "⛶ Full Screen"
            isAllCaps = false
            setTextColor(Color.WHITE)
            textSize = 13f
            setBackgroundColor(Color.rgb(38, 38, 38))
            setPadding(18, 4, 18, 4)
            setOnClickListener { toggleFullscreen() }
            contentDescription = "Toggle full screen"
        }
        val buttonParams = FrameLayout.LayoutParams(
            FrameLayout.LayoutParams.WRAP_CONTENT,
            FrameLayout.LayoutParams.WRAP_CONTENT,
            Gravity.TOP or Gravity.END
        ).apply {
            topMargin = (12 * resources.displayMetrics.density).toInt()
            marginEnd = (12 * resources.displayMetrics.density).toInt()
        }
        root.addView(fullscreenButton, buttonParams)
        setContentView(root)

        player = ExoPlayer.Builder(this).build().also { exo ->
            playerView.player = exo
            exo.addListener(object : Player.Listener {
                override fun onPlayerError(error: PlaybackException) {
                    Toast.makeText(
                        this@NativePlayerActivity,
                        "এই MKV ফাইলের codec সমর্থিত নয় অথবা Media Server থেকে ভিডিও পাওয়া যাচ্ছে না।",
                        Toast.LENGTH_LONG
                    ).show()
                }
            })
            exo.setMediaItem(MediaItem.fromUri(url).buildUpon().setMediaMetadata(
                androidx.media3.common.MediaMetadata.Builder().setTitle(title).build()
            ).build())
            exo.prepare()
            exo.playWhenReady = true
        }
    }

    private fun toggleFullscreen() {
        fullscreen = !fullscreen
        if (fullscreen) {
            requestedOrientation = ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE
            window.decorView.systemUiVisibility = (
                View.SYSTEM_UI_FLAG_FULLSCREEN or
                View.SYSTEM_UI_FLAG_HIDE_NAVIGATION or
                View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY or
                View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN or
                View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION or
                View.SYSTEM_UI_FLAG_LAYOUT_STABLE
            )
            fullscreenButton.text = "✕ Exit Full Screen"
        } else {
            window.decorView.systemUiVisibility = View.SYSTEM_UI_FLAG_LAYOUT_STABLE
            requestedOrientation = ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED
            fullscreenButton.text = "⛶ Full Screen"
        }
    }

    @Suppress("DEPRECATION")
    override fun onBackPressed() {
        if (fullscreen) {
            toggleFullscreen()
        } else {
            super.onBackPressed()
        }
    }

    override fun onStop() {
        player?.release()
        player = null
        super.onStop()
    }
}
