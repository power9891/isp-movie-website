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

## Approved TV catalogue compatibility exception

- Owner approval: explicit approval received on 2026-12-31.
- Reason: CINESTRX homepage catalogue remains blank on the user's TV browser and installed Android TV app, while the same API returns movie data and the site works on mobile/PC.
- Affected protected file: `public/index.html`; supporting public API CORS header in `src/index.js`.
- Change scope: replace the independent catalogue recovery script with ES5-compatible XMLHttpRequest/DOM code and request the canonical Worker API directly. Add `Access-Control-Allow-Origin: *` only to the public GET `/api/movies` response so the static Pages catalogue can read the API cross-origin. Filter manually marked Upcoming records before applying the 30-card limit.
- Explicitly unchanged: `public/app.js`, all player/trailer/YouTube/HLS/native-player routing, `apps/android/**`, Android build/release workflows, and APKs.
- Verification required: Pages build and stability-lock workflow must pass; actual TV browser and installed-app catalogue display remain unverified until the owner tests the deployed build.


## TV catalogue interaction recovery exception

- Owner approval: explicit instruction received on 2026-12-31 to implement the TV catalogue fix.
- Reason: the ES5 recovery catalogue displayed posters on compatibility-test devices but had no interaction; older TV browser engines may not execute the modern app bundle.
- Affected protected file: `public/index.html` only.
- Change scope: retain the existing canonical Worker API request and ES5-only fallback; make fallback movie cards focusable/clickable; show movie title/description and a Play Movie action; use the existing Android native-player bridge when present, otherwise use the browser video element.
- Explicitly unchanged: `public/app.js`, all normal YouTube/trailer/direct-video/HLS/player routing, `apps/android/**`, Android workflows, and APKs.
- Verification required: Pages build and player-stability-lock workflow must pass. TV browser and installed Android TV app must be tested by the owner after deployment; no real-device success is claimed before that test.


## Smart TV automatic compatibility route

- Owner instruction: explicit instruction received on 2026-12-31 to complete the Smart TV website compatibility fix.
- Reason: the production homepage remains black on the user's TV while the same site works on mobile/PC and the Worker API returns movie records.
- Affected protected file: `public/index.html` (early Smart TV user-agent route only).
- Supporting file: `public/tv.html` (standalone ES5-style catalogue with conservative CSS, remote navigation, pagination, movie details, and direct browser video playback).
- Explicitly unchanged: `public/app.js`, all existing YouTube/trailer/HLS/native-player routing, `apps/android/**`, Android workflows, and APKs.
- Verification required: Pages build and this stability-lock workflow must pass. Real TV browser display and playback remain unverified until the deployed production site is tested on the user's TV.


## Smart TV user-agent and large-screen Android detection refinement

- Owner reported on 2026-12-31 that the production homepage remained black after the first automatic TV route deployment.
- Change scope: refine only the early route in `public/index.html`. Recognize additional TV browser/device identifiers and Android browsers reporting a native TV-sized display (at least 1280×720 logical screen pixels), because some Android TV browsers omit the literal “Android TV” token.
- False-positive tradeoff: a phone/tablet browser explicitly configured to emulate a large Android display could also be routed to the TV catalogue.
- Explicitly unchanged: `public/app.js`, `public/tv.html`, player/trailer/HLS/native-player routing, `apps/android/**`, Android workflows, and APKs.
- Verification required: Pages build and stability-lock workflow must pass; the user's physical TV must confirm the production homepage now opens the catalogue.


## Android TV logical-resolution detection adjustment

- Owner confirmed on 2026-12-31 that both the TV browser and installed CINESTRX TV app still show a black screen after the 1280×720 detector refinement.
- Change scope: lower only the Android large-screen route threshold in `public/index.html` from 1280×720 to 960×540 logical pixels. This targets Android TV browsers/WebViews that report a reduced logical viewport while retaining an Android user-agent.
- Tradeoff: some large Android tablets may also use the standalone TV catalogue.
- Explicitly unchanged: Android app source, APK workflows, `public/app.js`, `public/tv.html`, and all playback routing.
- Verification required: Pages build and stability-lock check must pass; physical TV browser and installed app display remain unverified until owner confirmation.


## Full Smart TV catalogue and Android TV app entry restoration

- Owner instruction: explicit approval received on 2026-12-31 to make the TV experience match the full CINESTRX website and fix the installed TV app as well.
- Reason: the minimal compatibility catalogue displayed posters but omitted the branded showcase/hero and the All Movies, Upcoming, Hollywood, Bollywood, Bangla, and Tamil sections; the installed TV app still opened blank.
- Affected files: `public/tv.html` and `apps/android/tv/src/main/java/com/cinestrx/tv/MainActivity.kt`.
- TV page scope: restore a branded CINESTRX hero showcase, category navigation, separate movie sections, movie detail view, trailer action, and Play Movie action. Preserve the existing Worker API and ES5-compatible implementation for older TV browsers.
- Android TV app scope: load the same `/tv.html` route directly instead of relying on the homepage's user-agent/viewport redirect. Keep the existing WebView settings, native player bridge, Media3/VLC activities, and playback dependencies unchanged.
- Explicitly unchanged: `public/app.js`, normal mobile/desktop homepage, Worker database/schema/data, native player activities, Android dependencies, and playback engine/routing.
- Verification required: Pages build, Android TV APK build, and stability-lock check must pass. Real TV browser and installed app behaviour, including actual video playback, remain unverified until the owner tests the deployed site and newly built APK.
