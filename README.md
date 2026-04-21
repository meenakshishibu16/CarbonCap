# CarbonCap — React Native App
Carbon capture capsule lifecycle management with NFC scanning.

---

## Setup: Step by Step

### 1. Install dependencies
```bash
npm install
```

### 2. Firebase setup
1. Go to https://console.firebase.google.com
2. Create project "CarbonCap"
3. Enable **Authentication → Email/Password**
4. Enable **Firestore Database**
5. Add a **Web app** → copy the config object
6. Open `src/services/firebase.ts` and replace all `YOUR_*` values

Paste Firestore rules from `firestore.rules` into Firebase Console → Firestore → Rules.

### 3. Build the APK (required for NFC)

NFC does not work in Expo Go. You must build the APK.

```bash
npm install -g eas-cli
eas login
eas build:configure   # select Android
npm install
git add .
git commit -m "ready to build"
eas build -p android --profile preview
```

Download the APK from the link EAS provides and install it on your phone.
You may need to allow "Install from unknown sources" in Android settings.

---

## Writing NFC Tags

Use the **NFC Tools** app (free, Android/iOS):
1. Open NFC Tools → Write → Add a record → Text
2. Type the capsule's Firestore document ID (e.g. `abc123xyz`)
3. Tap "Write" and hold your phone to the tag

The app will read this ID when scanning.

---

## ESP32 Unlock Setup

Change `ESP32_BASE_URL` in `src/services/unlock.ts` to your ESP32's IP.

Arduino sketch (upload to ESP32):
```cpp
#include <WiFi.h>
#include <WebServer.h>

const char* ssid = "YOUR_WIFI";
const char* password = "YOUR_PASS";
const int LOCK_PIN = 26;

WebServer server(80);

void handleUnlock() {
  digitalWrite(LOCK_PIN, HIGH);
  delay(3000);
  digitalWrite(LOCK_PIN, LOW);
  server.send(200, "application/json", "{\"unlocked\":true}");
}

void setup() {
  pinMode(LOCK_PIN, OUTPUT);
  WiFi.begin(ssid, password);
  while (WiFi.status() != WL_CONNECTED) delay(500);
  server.on("/unlock", HTTP_POST, handleUnlock);
  server.begin();
}

void loop() { server.handleClient(); }
```

---

## Project Structure

```
src/
  services/
    firebase.ts    ← PUT YOUR FIREBASE CONFIG HERE
    auth.ts        ← login / register / logout
    db.ts          ← all Firestore operations
    nfc.ts         ← NFC scanning + CO₂ estimation
    unlock.ts      ← secure unlock logic + ESP32
  screens/
    LoginScreen.tsx
    ScanScreen.tsx      ← NFC scan + manual fallback
    HomeScreen.tsx
    Screens.tsx         ← ScanResult, Detail, Regen, History, Dashboard, Profile
  navigation/
    AppNavigator.tsx
  components/
    UI.tsx
  hooks/
    useAuth.tsx
  types.ts
  theme.ts
```

---

## Testing without hardware

On the Home screen tap **"Add demo capsule"** to seed a test capsule into Firestore. All screens, the regeneration workflow, and history will work without any physical hardware.
