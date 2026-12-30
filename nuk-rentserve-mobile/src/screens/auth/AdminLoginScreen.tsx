// Administrator Secure Sign-In Screen (/admin/login) with Lucide Icons

import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { ShieldCheck, Lock, Eye, EyeOff, ArrowLeft } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS, RADIUS, SHADOWS } from '../../constants/theme';
import { Header } from '../../components/common/Header';
import { Logo } from '../../components/common/Logo';
import { Input } from '../../components/common/Input';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { ErrorBanner } from '../../components/common/ErrorBanner';
import { useAuth } from '../../context/AuthContext';
import { checkBackendConnectivity, AppApiError } from '../../api/client';

interface AdminLoginScreenProps {
  onBackToApp: () => void;
  onSuccess: () => void;
}

export const AdminLoginScreen: React.FC<AdminLoginScreenProps> = ({
  onBackToApp,
  onSuccess,
}) => {
  const insets = useSafeAreaInsets();
  const { adminLogin } = useAuth();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [checkingConnection, setCheckingConnection] = useState(false);
  const [error, setError] = useState('');

  const handleAdminLogin = async () => {
    if (loading || checkingConnection) return;
    if (!identifier.trim()) {
      setError('Please enter administrator email or username.');
      return;
    }
    if (!password) {
      setError('Please enter your administrator password.');
      return;
    }

    setError('');
    setLoading(true);

    try {
      await adminLogin(identifier.trim(), password);
      onSuccess();
    } catch (err: any) {
      setError(err.message || 'Administrator authentication failed. Access denied.');
    } finally {
      setLoading(false);
    }
  };

  const handleRetry = async () => {
    if (checkingConnection || loading) return;
    setCheckingConnection(true);
    setError('Checking server connectivity...');

    try {
      const health = await checkBackendConnectivity();
      if (!health.isReachable) {
        if (health.isColdStart) {
          setError('Server is waking up (cold start). Please wait a few moments and tap Retry.');
        } else if (health.isOffline) {
          setError('Device is offline. Please check your Wi-Fi or mobile data.');
        } else {
          setError(health.message);
        }
        return;
      }
      setError('');
      await handleAdminLogin();
    } catch {
      await handleAdminLogin();
    } finally {
      setCheckingConnection(false);
    }
  };

  return (
    <View style={[styles.root, { paddingBottom: insets.bottom }]}>
      <Header
        title="Admin Portal"
        subtitle="Restricted Security Access"
        onBack={onBackToApp}
      />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboard}
      >
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.header}>
            <View style={styles.badgeRow}>
              <Badge tone="ok" label="SECURITY CLEARANCE REQUIRED" />
            </View>
            <Logo size={52} />
            <Text style={styles.title}>Administrator Portal</Text>
            <Text style={styles.sub}>
              Verification desk, registrations review & platform governance
            </Text>
          </View>

          {/* Security Alert Banner */}
          <View style={styles.securityWarning}>
            <Lock size={18} color={COLORS.sunText} style={{ marginRight: 8, marginTop: 1 }} />
            <Text style={styles.warningText}>
              Restricted Area: Authorized personnel only. Every sign-in attempt and action is permanently recorded in the audit log.
            </Text>
          </View>

          {error ? (
            <ErrorBanner
              message={error}
              onRetry={handleRetry}
              loading={checkingConnection}
              retryText="Retry"
            />
          ) : null}

          {/* Form Card */}
          <View style={[styles.card, SHADOWS.card]}>
            <Input
              label="Admin Email or Username"
              placeholder="admin@ukrentserve.in"
              value={identifier}
              onChangeText={setIdentifier}
              autoCapitalize="none"
              keyboardType="email-address"
              returnKeyType="next"
            />

            <Input
              label="Password"
              placeholder="••••••••••••"
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPassword}
              returnKeyType="done"
              onSubmitEditing={handleAdminLogin}
              rightIcon={
                <TouchableOpacity
                  onPress={() => setShowPassword(!showPassword)}
                  activeOpacity={0.8}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                  {showPassword ? (
                    <EyeOff size={20} color={COLORS.mute} />
                  ) : (
                    <Eye size={20} color={COLORS.mute} />
                  )}
                </TouchableOpacity>
              }
            />

            <Button
              title="Authenticate Administrator"
              onPress={handleAdminLogin}
              variant="dark"
              size="lg"
              fullWidth
              loading={loading}
              icon={<ShieldCheck size={18} color={COLORS.white} />}
              style={styles.submitBtn}
            />

            <TouchableOpacity onPress={onBackToApp} style={styles.backLink} activeOpacity={0.8}>
              <ArrowLeft size={14} color={COLORS.mute} strokeWidth={2.2} />
              <Text style={styles.backLinkText}>Return to Public Application</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.paper },
  keyboard: { flex: 1 },
  scroll: { padding: 20, justifyContent: 'center', flexGrow: 1, paddingBottom: 36 },
  header: { alignItems: 'center', marginBottom: 18 },
  badgeRow: { marginBottom: 10 },
  title: { fontSize: 24, fontWeight: '900', color: COLORS.ink, marginTop: 10 },
  sub: { fontSize: 13, color: COLORS.mute, marginTop: 4, textAlign: 'center', lineHeight: 18 },
  securityWarning: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: COLORS.warnTint,
    borderWidth: 1,
    borderColor: COLORS.sun,
    borderRadius: RADIUS.md,
    padding: 12,
    marginBottom: 16,
  },
  warningText: {
    fontSize: 12,
    color: COLORS.sunText,
    fontWeight: '600',
    flex: 1,
    lineHeight: 17,
  },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    padding: 20,
    borderWidth: 1.5,
    borderColor: COLORS.line,
  },
  submitBtn: {
    marginTop: 8,
    marginBottom: 12,
  },
  backLink: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
  },
  backLinkText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.mute,
  },
});
