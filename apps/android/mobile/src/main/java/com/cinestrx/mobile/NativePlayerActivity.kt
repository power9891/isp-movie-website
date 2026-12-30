package com.cinestrx.mobile

import android.app.Activity
import android.content.pm.ActivityInfo
import android.graphics.Color
import android.os.Bundle
import android.view.View
import android.view.ViewGroup
import android.view.WindowManager
import android.widget.Button
import android.widget.LinearLayout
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
        try {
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
    
            // MKV network files use LibVLC for broader container and codec support.
            val mediaPath = url.substringBefore('?').substringBefore('#')
            if (mediaPath.endsWith(".mkv", ignoreCase = true)) {
                startActivity(android.content.Intent(this, VlcPlayerActivity::class.java).apply {
                    putExtra("media_url", url)
                    putExtra("media_title", title)
                })
                finish()
                return
            }

            val playerView = PlayerView(this).apply {
                useController = true
                keepScreenOn = true
                setBackgroundColor(Color.BLACK)
                setShutterBackgroundColor(Color.BLACK)
            }
            setContentView(playerView)
    
            // Keep the fullscreen action inside Media3's controller so it hides
            // and reappears together with the normal playback controls.
            val bottomBar = playerView.findViewById<LinearLayout>(androidx.media3.ui.R.id.exo_bottom_bar)
            fullscreenButton = Button(this).apply {
                text = "⛶"
                isAllCaps = false
                textSize = 25f
                minWidth = 0
                minimumWidth = 0
                setTextColor(Color.WHITE)
                setBackgroundColor(Color.TRANSPARENT)
                setPadding(12, 0, 12, 0)
                contentDescription = "Enter full screen"
                isFocusable = true
                isFocusableInTouchMode = true
                setOnClickListener { toggleFullscreen() }
            }
            bottomBar?.addView(fullscreenButton, LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT,
                ViewGroup.LayoutParams.MATCH_PARENT
            ))
    
            player = ExoPlayer.Builder(this)
                .setSeekBackIncrementMs(10_000)
                .setSeekForwardIncrementMs(10_000)
                .build().also { exo ->
                playerView.player = exo
                exo.addListener(object : Player.Listener {
                    override fun onPlayerError(error: PlaybackException) {
                        android.util.Log.e(
                            "CINESTRXPlayer",
                            "Playback failed: ${error.errorCodeName}",
                            error
                        )
                        val causeMessage = generateSequence<Throwable>(error) { it.cause }
                            .mapNotNull { it.message }
                            .firstOrNull()
                        val detail = if (causeMessage.isNullOrBlank()) {
                            error.errorCodeName
                        } else {
                            "${error.errorCodeName}: ${causeMessage.take(110)}"
                        }
                        Toast.makeText(
                            this@NativePlayerActivity,
                            "ভিডিও চালু হয়নি — $detail",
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
        } catch (error: Exception) {
            android.util.Log.e("CINESTRXPlayer", "Native player initialization failed", error)
            player?.release()
            player = null
            Toast.makeText(this, "ভিডিও Player চালু করা যায়নি। আবার চেষ্টা করুন।", Toast.LENGTH_LONG).show()
            finish()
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
            fullscreenButton.contentDescription = "Exit full screen"
        } else {
            window.decorView.systemUiVisibility = View.SYSTEM_UI_FLAG_LAYOUT_STABLE
            requestedOrientation = ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED
            fullscreenButton.contentDescription = "Enter full screen"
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
