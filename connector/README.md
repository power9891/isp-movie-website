# CINESTRX Windows 11 Network Connector

The connector runs on a Windows laptop that is already connected to the ISP/BDIX network. It reads accessible HTML directory listings in read-only mode and sends movie names and original source URLs to the CINESTRX Worker. Video files are never uploaded.

## Build and install

1. Open the repository's **Actions → Build Windows Connector** workflow.
2. Open the latest successful run and download the **CINESTRX-Windows-Connector** artifact.
3. Extract the ZIP and run `CINESTRX-Network-Connector.exe`.

## Pair once

1. Sign in to the CINESTRX Admin Panel.
2. In **Windows 11 · Network Connector**, click **Connect Windows Laptop**.
3. Copy the one-time key shown there.
4. Paste the key into the Windows app and click **Start Connector**. The app saves the key locally under your Windows AppData folder.
5. Keep the app running while the laptop is connected to the ISP/BDIX network.

## Import

Click **Import All Movies** in the Admin Panel. The laptop will process queued sources and send movie metadata plus original Play/Download URLs. Repeated scans update existing source links rather than uploading or duplicating video files.

The connector only reads sources that the laptop can access normally. It does not bypass HTTP 403/530 responses, login requirements, or other access controls. Ask the source operator for access if a directory is blocked.
