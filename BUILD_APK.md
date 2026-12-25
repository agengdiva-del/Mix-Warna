# Panduan Build APK Mix Warna Indonesia (GitHub Actions)

Repositori ini sudah dikonfigurasi penuh menggunakan **Capacitor Android 7** dan workflow **GitHub Actions** (`.github/workflows/build-apk.yml`) sehingga setiap push ke branch `main` atau `master` otomatis menghasilkan file APK siap pakai.

## 1. Cara Mendapatkan File APK Langsung
1. Push seluruh isi proyek (termasuk folder `android/` dan `.github/`) ke repositori GitHub.
2. Buka tab **Actions** pada repositori GitHub Anda.
3. Pilih workflow **Build Mix Warna Indonesia APK** (bisa juga dijalankan manual lewat tombol **Run workflow**).
4. Tunggu proses selesai (~3–6 menit), lalu unduh file artifact **`mix-warna-indonesia-apk`**.
5. Ekstrak ZIP tersebut dan install **`Mix-Warna-Indonesia-debug.apk`** langsung ke HP Android.

## 2. Opsional: Build Release APK yang Sudah Ditandatangani (Signed)
Jika ingin merilis ke Google Play Store atau distribusi produksi dengan keystore pribadi, tambahkan 4 **Repository Secrets** di GitHub (`Settings → Secrets and variables → Actions`):

- `KEYSTORE_BASE64`: isi file `.jks` / `.keystore` yang sudah di-encode ke Base64
- `KEYSTORE_PASSWORD`: password keystore
- `KEY_ALIAS`: alias key di dalam keystore
- `KEY_PASSWORD`: password key alias

Jika secret tersebut belum diisi, workflow tetap berjalan sukses dan menghasilkan `Mix-Warna-Indonesia-debug.apk` (siap install) serta `Mix-Warna-Indonesia-release-unsigned.apk`.

## 3. Spesifikasi Build
- **App ID**: `id.mixwarna.app`
- **Node.js**: 22
- **Java**: Temurin 21
- **Android SDK / Build Tools**: API 35 / `35.0.0` (`minSdk` 23, `targetSdk` 35)
- **Gradle Wrapper**: 8.11.1 (`AGP 8.7.2`)
- **Izin Android**: `INTERNET`, `CAMERA` (fitur opsional agar kompatibel di semua perangkat)
