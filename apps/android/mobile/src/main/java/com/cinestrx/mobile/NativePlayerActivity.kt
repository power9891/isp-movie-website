package com.cinestrx.mobile

import android.app.Activity
import android.os.Bundle
import android.view.WindowManager
import android.widget.Toast
import androidx.media3.common.MediaItem
import androidx.media3.common.PlaybackException
import androidx.media3.common.Player
import androidx.media3.exoplayer.ExoPlayer
import androidx.media3.ui.PlayerView

class NativePlayerActivity : Activity() {
    private var player: ExoPlayer? = null

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        val url = intent.getStringExtra("media_url").orEmpty()
        val title = intent.getStringExtra("media_title").orEmpty()
        if (!(url.startsWith("http://") || url.startsWith("https://"))) {
            Toast.makeText(this, "ভিডিও URL সঠিক নয়", Toast.LENGTH_LONG).show()
            finish()
            return
        }

        val view = PlayerView(this).apply {
            useController = true
            keepScreenOn = true
        }
        setContentView(view)

        player = ExoPlayer.Builder(this).build().also { exo ->
            view.player = exo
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

    override fun onStop() {
        player?.release()
        player = null
        super.onStop()
    }
}
