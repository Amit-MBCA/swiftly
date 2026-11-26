import type React from 'react';
import { Image, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { Colors } from '../../constants/colors';

const logoImage = require('../../../assets/swiftly-logo.png');

interface SwiftlyLogoProps {
  size?: 'xs' | 'sm' | 'md' | 'lg';
  showIconOnly?: boolean;
  showTagline?: boolean;
  style?: ViewStyle;
}

export const SwiftlyLogo: React.FC<SwiftlyLogoProps> = ({
  size = 'md',
  showIconOnly = false,
  showTagline = false,
  style,
}) => {
  const getDimensions = () => {
    switch (size) {
      case 'xs':
        return { iconSize: 28, fontSize: 16, taglineSize: 7 };
      case 'sm':
        return { iconSize: 34, fontSize: 18, taglineSize: 8 };
      case 'lg':
        return { iconSize: 64, fontSize: 32, taglineSize: 11 };
      default:
        return { iconSize: 44, fontSize: 24, taglineSize: 10 };
    }
  };

  const { iconSize, fontSize, taglineSize } = getDimensions();

  return (
    <View style={[styles.container, style]}>
      {showIconOnly ? (
        <Image
          source={logoImage}
          style={{ width: iconSize, height: iconSize, borderRadius: iconSize * 0.22 }}
          resizeMode="contain"
        />
      ) : (
        <View style={styles.brandRow}>
          <Image
            source={logoImage}
            style={{ width: iconSize, height: iconSize, borderRadius: iconSize * 0.22, marginRight: 10 }}
            resizeMode="contain"
          />
          <Text style={[styles.brandName, { fontSize }]}>Swiftly</Text>
        </View>
      )}
      {showTagline && (
        <Text style={[styles.tagline, { fontSize: taglineSize }]}>
          YOUR RIDE. ANYTIME. ANYWHERE.
        </Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  brandName: {
    fontWeight: '800',
    color: Colors.textPrimary,
    letterSpacing: -0.5,
  },
  tagline: {
    fontWeight: '700',
    color: Colors.textSecondary,
    letterSpacing: 2,
    marginTop: 6,
    textAlign: 'center',
  },
});

export default SwiftlyLogo;
