import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type React from 'react';
import { useEffect, useRef } from 'react';
import { Animated, Image, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SwiftlyLogo } from '../../components/common/SwiftlyLogo';
import { Colors } from '../../constants/colors';
import type { AuthStackParamList } from '../../navigation/types';
import { useAuthStore } from '../../store/authStore';

type Props = Partial<NativeStackScreenProps<AuthStackParamList, 'Splash'>> & {
  onFinish?: () => void;
};

const splashBackground = require('../../assets/images/splash_car_skyline.png');

export const SplashScreen: React.FC<Props> = ({ navigation, onFinish }) => {
  const insets = useSafeAreaInsets();
  const progressAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.9)).current;

  useEffect(() => {
    // Smooth fade in & spring scale for Swiftly logo
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 8,
        tension: 40,
        useNativeDriver: true,
      }),
    ]).start();

    Animated.timing(progressAnim, {
      toValue: 1,
      duration: 2200,
      useNativeDriver: false,
    }).start(() => {
      if (onFinish) {
        onFinish();
        return;
      }
      const { isAuthenticated, hasGrantedLocation, hasCompletedOnboarding } =
        useAuthStore.getState();
      if (isAuthenticated && hasGrantedLocation) {
        return;
      }
      if (hasCompletedOnboarding) {
        navigation?.replace('Login');
      } else {
        navigation?.replace('Onboarding');
      }
    });
  }, [navigation, onFinish, progressAnim, fadeAnim, scaleAnim]);

  const barWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <View style={styles.container}>
      {/* Background Skyline & Bridge Artwork */}
      <Image source={splashBackground} style={styles.backgroundImage} resizeMode="cover" />

      {/* Top Header Branding Container with Swiftly Logo & Tagline */}
      <Animated.View
        style={[
          styles.brandContainer,
          {
            paddingTop: insets.top + 50,
            opacity: fadeAnim,
            transform: [{ scale: scaleAnim }],
          },
        ]}
      >
        <SwiftlyLogo size="lg" showTagline={true} />
      </Animated.View>

      {/* Interactive Animated Progress Bar Footer */}
      <Animated.View
        style={[
          styles.footer,
          {
            opacity: fadeAnim,
            bottom: Math.max(insets.bottom + 36, 50),
          },
        ]}
      >
        <View style={styles.progressBarTrack}>
          <Animated.View style={[styles.progressBarFill, { width: barWidth }]} />
        </View>
        <Text style={styles.loadingText}>Getting things ready...</Text>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    position: 'relative',
  },
  backgroundImage: {
    width: '100%',
    height: '100%',
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  brandContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  progressBarTrack: {
    width: 175,
    height: 6,
    backgroundColor: Colors.primarySubtle,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: Colors.primary,
    borderRadius: 3,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 13,
    color: '#6B7280',
    fontWeight: '400',
    letterSpacing: 0.1,
  },
});

export default SplashScreen;

