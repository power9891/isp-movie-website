# CINESTRX Playback Stability Lock

## Stable baseline

- Baseline commit: `65a4dc6ec052f6e8e6c348af73c85769459f2049` (VLC-powered MKV player, Mobile and Android TV build successful).
- The site owner has confirmed that the website and both Android app playback paths are working.
- This lock is intended to prevent unrelated feature work from changing the working playback stack.

## Protected areas

Do not change these without the site owner's explicit approval:

- `apps/android/**`: Mobile and Android TV native player activities, VLC/Media3 integration, remote-control behavior, manifests, and Gradle dependencies.
- `.github/workflows/android-apps.yml`: APK build and release publishing workflow.
- `public/app.js`: YouTube, trailer, direct-video, HLS, player-modal, and native-player routing logic.
- `public/index.html`: player script loading and cache-version wiring.

Normal website features must be implemented in isolated branches and must leave the protected playback behavior untouched. Do not rebuild or republish APKs for website-only changes.

## Intentional exceptions

This feature branch only changes the homepage's Upcoming classification in `public/app.js`; it does not change any playback functions. The player-stability guard workflow requires this document to be updated in the same pull request whenever a protected path changes. An approved player change must record the owner's approval, reason, affected files, build results, and actual device playback test results here.

## Required verification

- Pages build must pass before merge.
- Android APK workflow must remain untouched for website-only changes.
- Never claim real-device playback has been verified unless it was tested on the user's device and network.
