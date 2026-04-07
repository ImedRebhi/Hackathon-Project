# application

Flutter mobile app for the waste collection workflow.

This app connects to the shared Node backend in `Hackathon/server.js`.
The React admin dashboard and the Flutter APK both use the same API.

## Run Locally

Start the Node backend first:

```bash
cd ..\Hackathon
npm start
```

Then run the Flutter app:

```bash
flutter run
```

## Build APK

For Android emulator:

```bash
flutter build apk --dart-define=API_BASE_URL=http://10.0.2.2:3000
```

For a real Android device, replace `10.0.2.2` with your PC LAN IP:

```bash
flutter build apk --dart-define=API_BASE_URL=http://192.168.1.20:3000
```

## Backend Link

The app uses:

- `POST /api/auth/signup`
- `POST /api/mobile/login`
- `GET /api/mobile/me`
- `GET /api/mobile/merchant/dashboard`
- `GET /api/mobile/ramasseur/dashboard`
- `POST /api/mobile/merchant/baskets`
- `POST /api/mobile/merchant/reclamations`
- `POST /api/mobile/ramasseur/scan`

If you change the backend port or host, pass a new `API_BASE_URL` when running or building Flutter.
