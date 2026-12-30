// One-Time Password (OTP) Verification Screen

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  KeyboardAvoidingView,
  ScrollView,
  Platform,
  Keyboard,
} from 'react-native';
import { ArrowLeft } from 'lucide-react-native';
import { COLORS, RADIUS, SPACING } from '../../constants/theme';
import { Logo } from '../../components/common/Logo';
import { Input } from '../../components/common/Input';
import { Button } from '../../components/common/Button';
import { ErrorBanner } from '../../components/common/ErrorBanner';
import { authApi } from '../../api/authApi';
import { useLocalization } from '../../context/LocalizationContext';

interface OtpScreenProps {
  phone: string;
  purpose?: string;
  onSuccess: (verificationToken?: string) => void;
  onBack: () => void;
}

export const OtpScreen: React.FC<OtpScreenProps> = ({
  phone,
  purpose = 'customer-registration',
  onSuccess,
  onBack,
}) => {
  const { t } = useLocalization();
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [countdown, setCountdown] = useState(30);

  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [countdown]);

  const handleVerify = async () => {
    Keyboard.dismiss();
    if (otp.length < 4) {
      setError(t('Enter valid OTP code', 'ಸರಿಯಾದ OTP ಕೋಡ್ ನಮೂದಿಸಿ'));
      return;
    }
    setError('');
    setLoading(true);
    try {
      const res = await authApi.verifyOtp(phone, otp, purpose);
      onSuccess(res?.verificationToken);
    } catch (err: any) {
      setError(err.response?.data?.message || err.message || t('Invalid OTP code. Please try again.', 'ತಪ್ಪಾದ OTP ಕೋಡ್. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.'));
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (countdown > 0) return;
    setError('');
    try {
      await authApi.sendOtp(phone, purpose);
      setCountdown(30);
    } catch (err: any) {
      setError(
        err?.response?.data?.message ||
          err?.message ||
          t('Could not resend OTP. Please try again.', 'OTP ಮರುಕಳುಹಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.')
      );
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={styles.keyboard}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <TouchableOpacity onPress={onBack} style={styles.backBtn} activeOpacity={0.8}>
            <ArrowLeft size={18} color={COLORS.ink} strokeWidth={2.2} />
            <Text style={styles.backText}>{t('back', 'ಹಿಂದಕ್ಕೆ')}</Text>
          </TouchableOpacity>

          <View style={styles.content}>
            <Logo size={52} />
            <Text style={styles.title}>{t('enterOtp', '6-ಅಂಕಿಯ OTP ನಮೂದಿಸಿ')}</Text>
            <Text style={styles.sub}>
              {t('Sent to', 'ಕಳುಹಿಸಲಾದ ಸಂಖ್ಯೆ')}: <Text style={styles.bold}>{phone}</Text>
            </Text>

            {error ? <ErrorBanner message={error} onRetry={handleVerify} /> : null}

            <View style={styles.card}>
              <Input
                label={t('OTP Code', 'OTP ಕೋಡ್')}
                placeholder="••••••"
                keyboardType="number-pad"
                returnKeyType="done"
                onSubmitEditing={handleVerify}
                maxLength={6}
                value={otp}
                onChangeText={setOtp}
                style={styles.otpInput}
              />

              <Button
                title={t('verifyOtp', 'OTP ಪರಿಶೀಲಿಸಿ')}
                onPress={handleVerify}
                variant="primary"
                size="lg"
                fullWidth
                loading={loading}
                disabled={otp.length < 4}
              />

              <TouchableOpacity
                onPress={handleResend}
                disabled={countdown > 0}
                style={styles.resendBtn}
                activeOpacity={0.8}
              >
                <Text style={[styles.resendText, countdown > 0 && styles.resendDisabled]}>
                  {countdown > 0
                    ? `${t('Resend OTP in', 'ಮರುಕಳುಹಿಸಿ')} ${countdown}s`
                    : t('Resend OTP', 'ಮತ್ತೆ OTP ಕಳುಹಿಸಿ')}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: COLORS.paper,
  },
  keyboard: {
    flex: 1,
  },
  container: {
    flexGrow: 1,
    padding: SPACING.xl,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    paddingVertical: 4,
    marginBottom: 20,
  },
  backText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.ink,
  },
  content: {
    alignItems: 'center',
    marginTop: 20,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.ink,
    marginTop: 14,
  },
  sub: {
    fontSize: 14,
    color: COLORS.mute,
    marginTop: 4,
    marginBottom: 20,
  },
  bold: {
    fontWeight: '800',
    color: COLORS.ink,
  },
  card: {
    width: '100%',
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    padding: 20,
    borderWidth: 1.5,
    borderColor: COLORS.line,
  },
  otpInput: {
    textAlign: 'center',
    fontSize: 22,
    letterSpacing: 6,
    fontWeight: '800',
  },
  resendBtn: {
    alignItems: 'center',
    marginTop: 18,
  },
  resendText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.brand,
  },
  resendDisabled: {
    color: COLORS.mute,
  },
});
