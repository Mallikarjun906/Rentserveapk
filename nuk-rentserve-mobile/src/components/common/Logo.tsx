// UK RentServe Brand Logo

import React from 'react';
import { Image, View, StyleSheet } from 'react-native';

const BRAND_LOGO = require('../../../assets/icon.png');

interface LogoProps {
  size?: number;
  mono?: boolean;
}

export const BrandLogo: React.FC<LogoProps> = ({ size = 44 }) => {
  const borderRadius = Math.round(size * 0.22);
  return (
    <View style={[styles.container, { width: size, height: size, borderRadius }]}>
      <Image
        source={BRAND_LOGO}
        style={{ width: size, height: size, borderRadius }}
        resizeMode="contain"
        accessibilityLabel="UK RentServe Logo"
      />
    </View>
  );
};

export const Logo = BrandLogo;

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
});
