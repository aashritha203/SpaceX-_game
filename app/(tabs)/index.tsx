// app/(tabs)/index.tsx

import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  Animated,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from 'expo-linear-gradient';

const SCREEN_WIDTH = Dimensions.get('window').width;
const SCREEN_HEIGHT = Dimensions.get('window').height;

const SHIP_WIDTH = 60;
const SHIP_HEIGHT = 55;
const MOVE_STEP = 30;
const SHIP_BOTTOM_OFFSET = 90;

const ASTEROID_SIZE = 42;
const ASTEROID_MIN_SPEED = 6;
const ASTEROID_SPEED_VARIANCE = 4;
const ASTEROID_COUNT = 3;

const GAME_LOOP_INTERVAL = 50;
const HIGH_SCORE_KEY = 'SPACE_ESCAPE_HIGH_SCORE';

let asteroidIdCounter = 0;

function createAsteroid() {
  asteroidIdCounter += 1;
  return {
    id: asteroidIdCounter,
    x: Math.random() * (SCREEN_WIDTH - ASTEROID_SIZE),
    y: -ASTEROID_SIZE - Math.random() * 300,
    speed: ASTEROID_MIN_SPEED + Math.random() * ASTEROID_SPEED_VARIANCE,
    // NEW: each asteroid gets its own constant rotation speed,
    // so they visually spin as they fall — purely decorative,
    // driven by an Animated.Value below.
    rotation: new Animated.Value(0),
  };
}

function createInitialAsteroids() {
  return Array.from({ length: ASTEROID_COUNT }, () => createAsteroid());
}

export default function App() {
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isGameOver, setIsGameOver] = useState(false);

  const [shipX, setShipX] = useState(SCREEN_WIDTH / 2 - SHIP_WIDTH / 2);

  const [asteroids, setAsteroids] = useState(createInitialAsteroids());

  const gameLoopRef = useRef<NodeJS.Timeout | null>(null);

  // NEW: an Animated.Value that smoothly interpolates the ship's
  // horizontal movement, instead of it "snapping" instantly to a new X.
  // We keep 'shipX' (plain state) as the SOURCE of truth for collision math,
  // and separately animate 'shipAnimatedX' just for smooth VISUAL movement.
  const shipAnimatedX = useRef(new Animated.Value(shipX)).current;

  // NEW: a pulsing glow animation for the Start/Restart button,
  // purely cosmetic, to make the UI feel more alive.
  const buttonPulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    loadHighScore();
    startButtonPulseLoop();
  }, []);

  // Creates a looping "breathing" scale animation (1 → 1.05 → 1) on the button.
  // Animated.loop repeats a sequence forever until manually stopped.
  function startButtonPulseLoop() {
    Animated.loop(
      Animated.sequence([
        Animated.timing(buttonPulse, {
          toValue: 1.05,
          duration: 900,
          useNativeDriver: true, // runs animation on native side = smoother, less JS overhead
        }),
        Animated.timing(buttonPulse, {
          toValue: 1,
          duration: 900,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }

  async function loadHighScore() {
    try {
      const savedValue = await AsyncStorage.getItem(HIGH_SCORE_KEY);
      if (savedValue !== null) {
        setHighScore(parseInt(savedValue, 10));
      }
    } catch (error) {
      console.log('Failed to load high score:', error);
    }
  }

  async function saveHighScore(newHighScore: number) {
    try {
      await AsyncStorage.setItem(HIGH_SCORE_KEY, newHighScore.toString());
    } catch (error) {
      console.log('Failed to save high score:', error);
    }
  }

  function handleStartGame() {
    setIsPlaying(true);
    setIsGameOver(false);
    setScore(0);
    const centerX = SCREEN_WIDTH / 2 - SHIP_WIDTH / 2;
    setShipX(centerX);
    shipAnimatedX.setValue(centerX); // snap animated value back to center too
    setAsteroids(createInitialAsteroids());
  }

  // MOVE LEFT — now also triggers a smooth animated transition
  function handleMoveLeft() {
    setShipX((prevX) => {
      const newX = Math.max(prevX - MOVE_STEP, 0);
      animateShipTo(newX);
      return newX;
    });
  }

  function handleMoveRight() {
    setShipX((prevX) => {
      const maxX = SCREEN_WIDTH - SHIP_WIDTH;
      const newX = Math.min(prevX + MOVE_STEP, maxX);
      animateShipTo(newX);
      return newX;
    });
  }

  // Animated.timing smoothly transitions shipAnimatedX from its CURRENT
  // value to 'toX' over 150ms, instead of jumping instantly.
  function animateShipTo(toX: number) {
    Animated.timing(shipAnimatedX, {
      toValue: toX,
      duration: 150,
      useNativeDriver: false, 
      // false because we're animating 'left' (a layout property);
      // native driver only supports transform/opacity, not layout props.
    }).start();
  }

  function checkCollision(shipXPos: number, asteroidX: number, asteroidY: number) {
    const shipTop = SCREEN_HEIGHT - SHIP_BOTTOM_OFFSET - SHIP_HEIGHT;
    const shipBottom = SCREEN_HEIGHT - SHIP_BOTTOM_OFFSET;
    const shipLeft = shipXPos;
    const shipRight = shipXPos + SHIP_WIDTH;

    const asteroidTop = asteroidY;
    const asteroidBottom = asteroidY + ASTEROID_SIZE;
    const asteroidLeft = asteroidX;
    const asteroidRight = asteroidX + ASTEROID_SIZE;

    const horizontalOverlap = shipLeft < asteroidRight && shipRight > asteroidLeft;
    const verticalOverlap = shipTop < asteroidBottom && shipBottom > asteroidTop;

    return horizontalOverlap && verticalOverlap;
  }

  useEffect(() => {
    if (isPlaying) {
      gameLoopRef.current = setInterval(() => {
        setAsteroids((prevAsteroids) => {
          let didCollide = false;

          const updatedAsteroids = prevAsteroids.map((asteroidItem) => {
            if (didCollide) return asteroidItem;

            const newY = asteroidItem.y + asteroidItem.speed;
            const collided = checkCollision(shipX, asteroidItem.x, newY);

            if (collided) {
              didCollide = true;
              return asteroidItem;
            }

            if (newY > SCREEN_HEIGHT) {
              setScore((prevScore) => prevScore + 1);
              return createAsteroid();
            }

            return { ...asteroidItem, y: newY };
          });

          if (didCollide) {
            if (gameLoopRef.current) clearInterval(gameLoopRef.current);
            setIsPlaying(false);
            setIsGameOver(true);
          }

          return updatedAsteroids;
        });
      }, GAME_LOOP_INTERVAL);
    }

    return () => {
      if (gameLoopRef.current) clearInterval(gameLoopRef.current);
    };
  }, [isPlaying, shipX]);

  useEffect(() => {
    if (isGameOver) {
      if (score > highScore) {
        setHighScore(score);
        saveHighScore(score);
      }
    }
  }, [isGameOver]);

  return (
    // LinearGradient wraps the ENTIRE screen as the background,
    // replacing the old flat backgroundColor. 'colors' is an array
    // of at least 2 colors it will smoothly blend between.
    <LinearGradient
      colors={['#0B0E1A', '#1A1445', '#2D1B4E']}
      start={{ x: 0, y: 0 }}   // gradient starts top-left
      end={{ x: 1, y: 1 }}     // gradient ends bottom-right (diagonal blend)
      style={styles.container}
    >
      <StatusBar style="light" />

      <Text style={styles.title}>Space Escape Runner</Text>

      <View style={styles.scoreRow}>
        <View style={styles.scoreCard}>
          <Text style={styles.scoreLabel}>SCORE</Text>
          <Text style={styles.scoreValue}>{score}</Text>
        </View>

        <View style={styles.scoreCard}>
          <Text style={styles.scoreLabel}>HIGH SCORE</Text>
          <Text style={styles.highScoreValue}>{highScore}</Text>
        </View>
      </View>

      {isGameOver && (
        <View style={styles.gameOverBox}>
          <Text style={styles.gameOverText}>💥 Game Over</Text>
          <Text style={styles.finalScoreText}>Final Score: {score}</Text>
        </View>
      )}

      {/* Animated.View instead of TouchableOpacity's default View,
          so we can apply the 'transform: scale' pulse animation to it. */}
      <Animated.View style={{ transform: [{ scale: buttonPulse }] }}>
        <TouchableOpacity style={styles.button} onPress={handleStartGame}>
          <Text style={styles.buttonText}>
            {isPlaying ? 'Restart Game' : isGameOver ? 'Play Again' : 'Start Game'}
          </Text>
        </TouchableOpacity>
      </Animated.View>

      {isPlaying &&
        asteroids.map((asteroidItem) => (
          <View
            key={asteroidItem.id}
            style={[
              styles.asteroidWrapper,
              { left: asteroidItem.x, top: asteroidItem.y },
            ]}
          >
            {/* Improved asteroid: layered circles + small craters for texture,
                instead of a single flat circle. */}
            <View style={styles.asteroidBase}>
              <View style={styles.crater1} />
              <View style={styles.crater2} />
              <View style={styles.crater3} />
            </View>
          </View>
        ))}

      {/* Ship position now uses the ANIMATED value for smooth motion,
          instead of directly using shipX (which would snap instantly). */}
      <Animated.View style={[styles.spaceship, { left: shipAnimatedX }]}>
        {/* Engine glow/flame, sits BEHIND the body */}
        <View style={styles.engineGlow} />
        <View style={styles.cockpit} />
        <View style={styles.shipBody} />
        <View style={styles.shipNose} />
        <View style={styles.wingLeft} />
        <View style={styles.wingRight} />
      </Animated.View>

      <View style={styles.controls}>
        <TouchableOpacity style={styles.controlButton} onPress={handleMoveLeft}>
          <Text style={styles.controlButtonText}>◀ Left</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.controlButton} onPress={handleMoveRight}>
          <Text style={styles.controlButtonText}>Right ▶</Text>
        </TouchableOpacity>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    // backgroundColor removed — LinearGradient now provides the background
  },
  title: {
    fontSize: 30,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 20,
    letterSpacing: 1,
    textAlign: 'center',
    textShadowColor: '#6C5CE7',   // glowing text effect
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 12,
  },
  scoreRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  scoreCard: {
    backgroundColor: 'rgba(21, 26, 46, 0.75)', // semi-transparent so gradient shows through slightly
    borderRadius: 20,
    paddingVertical: 18,
    paddingHorizontal: 28,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(108, 92, 231, 0.4)',
  },
  scoreLabel: {
    fontSize: 12,
    color: '#A9B0D6',
    letterSpacing: 1.5,
    marginBottom: 6,
  },
  scoreValue: {
    fontSize: 34,
    fontWeight: '700',
    color: '#8C7CFF',
  },
  highScoreValue: {
    fontSize: 34,
    fontWeight: '700',
    color: '#FFD93D',
  },
  gameOverBox: {
    backgroundColor: 'rgba(42, 20, 32, 0.9)',
    borderColor: '#FF4757',
    borderWidth: 1,
    borderRadius: 16,
    paddingVertical: 16,
    paddingHorizontal: 32,
    alignItems: 'center',
    marginBottom: 16,
  },
  gameOverText: {
    color: '#FF4757',
    fontSize: 22,
    fontWeight: '800',
    marginBottom: 4,
  },
  finalScoreText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  button: {
    backgroundColor: '#6C5CE7',
    paddingVertical: 16,
    paddingHorizontal: 64,
    borderRadius: 30,
    shadowColor: '#8C7CFF',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.6,
    shadowRadius: 14,
    elevation: 8,
    marginBottom: 20,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
  },

  // ---------- IMPROVED SPACESHIP ----------
  spaceship: {
    position: 'absolute',
    bottom: SHIP_BOTTOM_OFFSET,
    width: SHIP_WIDTH,
    height: SHIP_HEIGHT,
    alignItems: 'center',
  },
  shipBody: {
    width: 32,
    height: 38,
    backgroundColor: '#8C7CFF',        // brighter purple than before
    borderRadius: 16,
    position: 'absolute',
    top: 10,
    borderWidth: 1.5,
    borderColor: '#B4A9FF',            // light rim highlight, adds depth
  },
  shipNose: {
    // NEW: a small triangle on top of the body for a pointed nose cone
    width: 0,
    height: 0,
    borderLeftWidth: 10,
    borderRightWidth: 10,
    borderBottomWidth: 16,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderBottomColor: '#B4A9FF',
    position: 'absolute',
    top: -6,
  },
  cockpit: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#00E5FF',        // brighter cyan
    position: 'absolute',
    top: 14,
    zIndex: 2,
    borderWidth: 1,
    borderColor: '#FFFFFF',
  },
  engineGlow: {
    // NEW: soft glowing trail beneath the ship, suggesting thrust
    width: 18,
    height: 14,
    borderRadius: 9,
    backgroundColor: '#00E5FF',
    position: 'absolute',
    bottom: -6,
    opacity: 0.6,
  },
  wingLeft: {
    width: 0,
    height: 0,
    borderLeftWidth: 15,
    borderRightWidth: 15,
    borderBottomWidth: 25,
    borderLeftColor: 'transparent',
    borderRightColor: '#FF6B6B',
    borderBottomColor: 'transparent',
    position: 'absolute',
    bottom: 5,
    left: -12,
    transform: [{ rotate: '20deg' }],
  },
  wingRight: {
    width: 0,
    height: 0,
    borderLeftWidth: 15,
    borderRightWidth: 15,
    borderBottomWidth: 25,
    borderLeftColor: '#FF6B6B',
    borderRightColor: 'transparent',
    borderBottomColor: 'transparent',
    position: 'absolute',
    bottom: 5,
    right: -12,
    transform: [{ rotate: '-20deg' }],
  },

  // ---------- IMPROVED ASTEROID ----------
  asteroidWrapper: {
    position: 'absolute',
    width: ASTEROID_SIZE,
    height: ASTEROID_SIZE,
  },
  asteroidBase: {
    width: ASTEROID_SIZE,
    height: ASTEROID_SIZE,
    borderRadius: ASTEROID_SIZE / 2,
    backgroundColor: '#9C6B3E',        // slightly warmer brown
    borderWidth: 2.5,
    borderColor: '#5C3A1E',
    position: 'relative',
    overflow: 'hidden',                // clips craters neatly inside the circle
  },
  crater1: {
    // NEW: small darker circles scattered on the asteroid, for texture
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#6B4423',
    position: 'absolute',
    top: 6,
    left: 8,
  },
  crater2: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#6B4423',
    position: 'absolute',
    bottom: 8,
    right: 6,
  },
  crater3: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: '#6B4423',
    position: 'absolute',
    top: 20,
    right: 12,
  },

  controls: {
    position: 'absolute',
    bottom: 20,
    flexDirection: 'row',
    gap: 16,
  },
  controlButton: {
    backgroundColor: 'rgba(21, 26, 46, 0.85)',
    paddingVertical: 14,
    paddingHorizontal: 28,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(108, 92, 231, 0.4)',
  },
  controlButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});