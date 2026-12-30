package com.cinestrx.mobile

import android.app.Activity
import android.content.pm.ActivityInfo
import android.graphics.Color
import android.net.Uri
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.view.Gravity
import android.view.KeyEvent
import android.view.View
import android.view.WindowManager
import android.widget.Button
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.SeekBar
import android.widget.TextView
import android.widget.Toast
import org.videolan.libvlc.LibVLC
import org.videolan.libvlc.Media
import org.videolan.libvlc.MediaPlayer
import org.videolan.libvlc.util.VLCVideoLayout
import java.util.Locale

class VlcPlayerActivity : Activity() {
    private var libVlc: LibVLC? = null
    private var mediaPlayer: MediaPlayer? = null
    private lateinit var videoLayout: VLCVideoLayout
    private lateinit var controls: LinearLayout
    private lateinit var playPauseButton: Button
    private lateinit var seekBar: SeekBar
    private lateinit var timeLabel: TextView
    private var controlsVisible = true
    private var fullscreen = false
    private var draggingSeek = false

    private val handler = Handler(Looper.getMainLooper())
    private val hideControls = Runnable { setControlsVisible(false) }
    private val progressUpdate = object : Runnable {
        override fun run() {
            val player = mediaPlayer
            if (player != null && !player.isReleased) {
                val length = player.length
                val time = player.time.coerceAtLeast(0L)
                if (!draggingSeek && length > 0L) {
                    seekBar.progress = ((time.toDouble() / length) * seekBar.max).toInt().coerceIn(0, seekBar.max)
                }
                timeLabel.text = "${formatTime(time)} / ${formatTime(length.coerceAtLeast(0L))}"
                playPauseButton.text = if (player.isPlaying) "Ⅱ" else "▶"
            }
            handler.postDelayed(this, 500)
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        try {
            window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
            window.statusBarColor = Color.BLACK
            window.navigationBarColor = Color.BLACK
            window.decorView.setBackgroundColor(Color.BLACK)

            val url = intent.getStringExtra("media_url").orEmpty()
            if (!(url.startsWith("http://") || url.startsWith("https://"))) {
                Toast.makeText(this, "ভিডিও URL সঠিক নয়", Toast.LENGTH_LONG).show()
                finish()
                return
            }

            videoLayout = VLCVideoLayout(this)
            val root = FrameLayout(this).apply { setBackgroundColor(Color.BLACK) }
            root.addView(videoLayout, FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.MATCH_PARENT
            ))

            controls = LinearLayout(this).apply {
                orientation = LinearLayout.VERTICAL
                setPadding(14, 8, 14, 8)
                setBackgroundColor(0xCC000000.toInt())
                isFocusable = true
            }
            val topRow = LinearLayout(this).apply {
                orientation = LinearLayout.HORIZONTAL
                gravity = Gravity.CENTER_VERTICAL
            }
            timeLabel = TextView(this).apply {
                setTextColor(Color.WHITE)
                textSize = 12f
                text = "0:00 / 0:00"
            }
            seekBar = SeekBar(this).apply {
                max = 1000
                setOnSeekBarChangeListener(object : SeekBar.OnSeekBarChangeListener {
                    override fun onProgressChanged(bar: SeekBar?, progress: Int, fromUser: Boolean) {
                        if (fromUser) mediaPlayer?.position = progress / 1000f
                    }
                    override fun onStartTrackingTouch(bar: SeekBar?) { draggingSeek = true; showControlsTemporarily() }
                    override fun onStopTrackingTouch(bar: SeekBar?) { draggingSeek = false; showControlsTemporarily() }
                })
            }
            val seekParams = LinearLayout.LayoutParams(0, dp(34), 1f)
            topRow.addView(timeLabel)
            topRow.addView(seekBar, seekParams)

            val buttonRow = LinearLayout(this).apply {
                orientation = LinearLayout.HORIZONTAL
                gravity = Gravity.CENTER
            }
            fun controlButton(label: String, action: () -> Unit): Button =
                Button(this).apply {
                    text = label
                    isAllCaps = false
                    setTextColor(Color.WHITE)
                    setBackgroundColor(Color.TRANSPARENT)
                    textSize = 18f
                    isFocusable = true
                    setOnClickListener { action(); showControlsTemporarily() }
                }

            buttonRow.addView(controlButton("−10s") { seekBy(-10_000L) })
            playPauseButton = controlButton("▶") { togglePlayback() }
            buttonRow.addView(playPauseButton)
            buttonRow.addView(controlButton("+10s") { seekBy(10_000L) })
            buttonRow.addView(controlButton("⛶") { toggleFullscreen() })
            controls.addView(topRow)
            controls.addView(buttonRow)

            root.addView(controls, FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.WRAP_CONTENT,
                Gravity.BOTTOM
            ))
            setContentView(root)
            videoLayout.setOnClickListener { showControlsTemporarily() }
            root.setOnClickListener { showControlsTemporarily() }

            val options = arrayListOf("--network-caching=1500", "--http-reconnect", "--avcodec-hw=any")
            val vlc = LibVLC(this, options)
            libVlc = vlc
            mediaPlayer = MediaPlayer(vlc).also { player ->
                player.setVideoTitleDisplay(MediaPlayer.Position.Disable, 0)
                player.attachViews(videoLayout, null, false, false)
                val media = Media(vlc, Uri.parse(url)).apply {
                    addOption(":network-caching=1500")
                    addOption(":http-reconnect")
                    setHWDecoderEnabled(true, false)
                }
                player.media = media
                media.release()
                player.play()
            }
            handler.post(progressUpdate)
            showControlsTemporarily()
        } catch (error: Exception) {
            android.util.Log.e("CINESTRXPlayer", "VLC player initialization failed", error)
            Toast.makeText(this, "VLC Player চালু করা যায়নি: ${error.message ?: "অজানা সমস্যা"}", Toast.LENGTH_LONG).show()
            finish()
        }
    }

    private fun dp(value: Int): Int = (value * resources.displayMetrics.density).toInt()

    private fun formatTime(ms: Long): String {
        val total = (ms / 1000L).coerceAtLeast(0L)
        val hours = total / 3600L
        val minutes = (total % 3600L) / 60L
        val seconds = total % 60L
        return if (hours > 0L) String.format(Locale.US, "%d:%02d:%02d", hours, minutes, seconds)
        else String.format(Locale.US, "%d:%02d", minutes, seconds)
    }

    private fun seekBy(delta: Long) {
        val player = mediaPlayer ?: return
        if (player.isSeekable) player.time = (player.time + delta).coerceIn(0L, player.length.coerceAtLeast(0L))
        showControlsTemporarily()
    }

    private fun togglePlayback() {
        val player = mediaPlayer ?: return
        if (player.isPlaying) player.pause() else player.play()
        showControlsTemporarily()
    }

    private fun setControlsVisible(visible: Boolean) {
        controlsVisible = visible
        if (::controls.isInitialized) controls.visibility = if (visible) View.VISIBLE else View.GONE
    }

    private fun showControlsTemporarily() {
        setControlsVisible(true)
        handler.removeCallbacks(hideControls)
        handler.postDelayed(hideControls, 5000)
    }

    private fun toggleFullscreen() {
        fullscreen = !fullscreen
        if (fullscreen) {
            requestedOrientation = ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE
            window.decorView.systemUiVisibility = (
                View.SYSTEM_UI_FLAG_FULLSCREEN or View.SYSTEM_UI_FLAG_HIDE_NAVIGATION or
                View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY or View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN or
                View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION or View.SYSTEM_UI_FLAG_LAYOUT_STABLE
            )
        } else {
            window.decorView.systemUiVisibility = View.SYSTEM_UI_FLAG_LAYOUT_STABLE
            requestedOrientation = ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED
        }
        showControlsTemporarily()
    }

    override fun onKeyDown(keyCode: Int, event: KeyEvent): Boolean {
        when (keyCode) {
            KeyEvent.KEYCODE_DPAD_LEFT, KeyEvent.KEYCODE_MEDIA_REWIND -> { seekBy(-10_000L); return true }
            KeyEvent.KEYCODE_DPAD_RIGHT, KeyEvent.KEYCODE_MEDIA_FAST_FORWARD -> { seekBy(10_000L); return true }
            KeyEvent.KEYCODE_DPAD_CENTER, KeyEvent.KEYCODE_ENTER -> {
                if (!controlsVisible) showControlsTemporarily() else togglePlayback()
                return true
            }
            KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE -> { togglePlayback(); return true }
            KeyEvent.KEYCODE_MEDIA_PLAY -> { mediaPlayer?.play(); showControlsTemporarily(); return true }
            KeyEvent.KEYCODE_MEDIA_PAUSE -> { mediaPlayer?.pause(); showControlsTemporarily(); return true }
            KeyEvent.KEYCODE_BACK -> {
                if (fullscreen) { toggleFullscreen(); return true }
            }
        }
        return super.onKeyDown(keyCode, event)
    }

    override fun onStop() {
        handler.removeCallbacks(progressUpdate)
        handler.removeCallbacks(hideControls)
        mediaPlayer?.stop()
        mediaPlayer?.detachViews()
        super.onStop()
    }

    override fun onDestroy() {
        mediaPlayer?.release()
        mediaPlayer = null
        libVlc?.release()
        libVlc = null
        super.onDestroy()
    }
}
