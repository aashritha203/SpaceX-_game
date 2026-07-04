# 🚀 Space Escape Runner

A simple 2D arcade-style game built with **React Native** and **Expo**. Navigate a spaceship left and right to dodge falling asteroids, rack up points, and try to beat your personal high score — all without a single image asset, using pure React Native Views for the graphics.

---

## 📱 Preview

> *(Add a screenshot or screen recording of your game here once you have one — drag an image into this section on GitHub, or link it like below)*

```
![Gameplay Screenshot](./assets/screenshot.png)
```

---

## ✨ Features

- 🎮 **Real-time gameplay** with a custom game loop
- 🪐 **Multiple falling asteroids** with randomized speed and spawn position
- 🛰️ **Custom-drawn spaceship & asteroids** — built entirely from React Native `View` shapes, no images
- 💥 **Collision detection** using AABB (Axis-Aligned Bounding Box) logic
- 🏆 **Persistent high score** saved locally on-device with AsyncStorage
- 🎨 **Smooth animations** for ship movement and UI elements (React Native `Animated` API)
- 🌌 **Gradient background** and modern, polished UI
- 🔄 **Restart / Play Again** flow with full state reset

---

## 🛠️ Tech Stack

| Category | Technology |
|---|---|
| Framework | [React Native](https://reactnative.dev/) |
| Platform | [Expo](https://expo.dev/) (Expo Router) |
| Language | TypeScript |
| Local Storage | `@react-native-async-storage/async-storage` |
| Animations | React Native `Animated` API |
| UI | `expo-linear-gradient` |
| Build/Deploy | EAS Build (Android APK/AAB) |

---

## 📂 Project Structure

```
SpaceX/
├── app/
│   └── (tabs)/
│       └── index.tsx      # Main game screen — UI, game loop, logic
├── assets/                # App icons, images (if any)
├── components/            # Reusable components
├── constants/             # Shared constant values
├── hooks/                 # Custom React hooks
├── app.json               # Expo app configuration
├── package.json
└── README.md
```

---

## 🚀 Getting Started

### Prerequisites
- [Node.js](https://nodejs.org/) (LTS version)
- [Expo Go](https://expo.dev/go) app installed on your phone (for testing)

### Installation

```bash
# Clone the repository
git clone https://github.com/your-username/SpaceX.git

# Navigate into the project folder
cd SpaceX

# Install dependencies
npm install
```

### Running the App

```bash
npx expo start
```

Scan the QR code shown in your terminal using the **Expo Go** app (Android) or your **Camera app** (iOS) to run it on your phone.

---

## 🎮 How to Play

1. Tap **Start Game**
2. Use the **◀ Left** and **Right ▶** buttons to move your spaceship
3. Dodge the falling asteroids — each successful dodge adds to your score
4. Colliding with an asteroid ends the game and shows your final score
5. Beat your **High Score** to have it saved automatically for next time

---

## 📦 Building for Android

This project uses **EAS Build** to generate installable Android builds.

```bash
# Install EAS CLI globally
npm install -g eas-cli

# Log in to your Expo account
eas login

# Configure the project for EAS
eas build:configure

# Build an APK (for direct testing/sharing)
eas build --platform android --profile preview

# Build an AAB (for Google Play Store submission)
eas build --platform android --profile production
```

---

## 🔮 Future Improvements

- [ ] Swipe-based controls in addition to buttons
- [ ] Increasing difficulty as score rises
- [ ] Sound effects and background music
- [ ] Power-ups (shields, slow-motion, etc.)
- [ ] Global leaderboard using a backend service

---

## 📄 License

This project is open source and available under the [MIT License](LICENSE).

---

## 🙋‍♀️ Author

Built as a learning project to practice React Native fundamentals — state management, animations, game loops, and mobile deployment with Expo/EAS.
