// Dedicated Driver Profile Screen (1 of 2 Driver Main Tabs)

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Image,
  Alert,
  Switch,
  ActivityIndicator,
  Platform,
} from 'react-native';
import {
  User,
  Phone,
  Mail,
  MapPin,
  Car,
  FileCheck,
  ShieldCheck,
  AlertTriangle,
  LogOut,
  Edit3,
  ExternalLink,
  Award,
} from 'lucide-react-native';
import { COLORS, RADIUS, SHADOWS } from '../../constants/theme';
import { Header } from '../../components/common/Header';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Modal } from '../../components/common/Modal';
import { Input } from '../../components/common/Input';
import { useAuth } from '../../context/AuthContext';
import { useLocalization } from '../../context/LocalizationContext';
import { authApi } from '../../api/authApi';
import { DocumentViewerModal, DocumentItem } from '../../components/common/DocumentViewerModal';
import { CONFIG } from '../../constants/config';
import { confirmAction } from '../../utils/confirmAlert';

interface DriverMyProfileScreenProps {
  onBack?: () => void;
  onLogout: () => void;
}

export const DriverMyProfileScreen: React.FC<DriverMyProfileScreenProps> = ({
  onBack,
  onLogout,
}) => {
  const { user, logout } = useAuth();
  const { t } = useLocalization();

  const [loading, setLoading] = useState(true);
  const [myApp, setMyApp] = useState<any>(null);
  const [isOnline, setIsOnline] = useState(user?.isOnline !== false);
  const [onlineUpdating, setOnlineUpdating] = useState(false);

  // Edit Profile Modal
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editCity, setEditCity] = useState('');
  const [saving, setSaving] = useState(false);

  // Document Viewer Modal
  const [docModalOpen, setDocModalOpen] = useState(false);
  const [previewDocs, setPreviewDocs] = useState<DocumentItem[]>([]);
  const [previewIndex, setPreviewIndex] = useState(0);

  useEffect(() => {
    let active = true;
    Promise.allSettled([authApi.getMyApplication(), authApi.getMe()]).then(
      ([appRes, meRes]) => {
        if (!active) return;
        if (appRes.status === 'fulfilled' && appRes.value) {
          setMyApp(appRes.value);
        }
        if (meRes.status === 'fulfilled' && meRes.value) {
          setEditName(meRes.value.name || '');
          setEditPhone(meRes.value.phone || '');
          setEditCity(meRes.value.location || 'Bagalkot');
          if (typeof meRes.value.isOnline === 'boolean') {
            setIsOnline(meRes.value.isOnline);
          }
        }
        setLoading(false);
      }
    );

    return () => {
      active = false;
    };
  }, []);

  const [avatarError, setAvatarError] = useState(false);

  const handleToggleOnline = async (val: boolean) => {
    setOnlineUpdating(true);
    setIsOnline(val);
    try {
      await authApi.updateMe({ isOnline: val });
    } catch (err: any) {
      // Revert if error and inform user
      setIsOnline(!val);
      Alert.alert(
        t('Update Failed', 'ನವೀಕರಣ ವಿಫಲವಾಗಿದೆ'),
        err?.message || t('Could not update availability status.', 'ಲಭ್ಯತೆ ಸ್ಥಿತಿಯನ್ನು ನವೀಕರಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ.')
      );
    } finally {
      setOnlineUpdating(false);
    }
  };

  const handleSaveProfile = async () => {
    if (!editName.trim()) {
      Alert.alert('Required', 'Please enter your full name.');
      return;
    }
    setSaving(true);
    try {
      await authApi.updateMe({
        name: editName.trim(),
        phone: editPhone.trim(),
        location: editCity.trim(),
      });
      setEditModalOpen(false);
      Alert.alert('Success', 'Profile details updated.');
    } catch (e: any) {
      Alert.alert('Update Failed', e.message || 'Could not update profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    confirmAction(
      t('Logout', 'ಲಾಗ್ ಔಟ್'),
      t('Are you sure you want to sign out?', 'ನೀವು ಖಚಿತವಾಗಿ ಲಾಗ್ ಔಟ್ ಮಾಡಲು ಬಯಸುವಿರಾ?'),
      async () => {
        await logout();
        onLogout();
      },
      'Sign Out'
    );
  };

  const openDocument = (docType: string, title: string) => {
    const list: DocumentItem[] = [
      {
        id: `driver-${docType}`,
        docType,
        title,
        url: `${CONFIG.API_BASE_URL}/documents/mine/${docType}`,
        isPdf: false,
        format: 'jpg',
      },
    ];
    setPreviewDocs(list);
    setPreviewIndex(0);
    setDocModalOpen(true);
  };

  const displayName = user?.name || myApp?.fullName || 'Commercial Driver';
  const displayPhone = user?.phone || myApp?.phone || '';
  const displayEmail = user?.email || myApp?.email || '';
  const displayLocation = user?.location || myApp?.city || 'Bagalkot, Karnataka';
  const approvalStatus = user?.approvalStatus || myApp?.status || 'pending';
  const rejectionReason = user?.rejectionReason || myApp?.rejectionReason || '';

  const getApprovalBadge = () => {
    if (approvalStatus === 'approved') return <Badge tone="ok" label="Verified Driver" />;
    if (approvalStatus === 'rejected') return <Badge tone="bad" label="Verification Rejected" />;
    return <Badge tone="warn" label="Pending Admin Review" />;
  };

  return (
    <View style={styles.root}>
      <Header
        title={t('Driver Profile', 'ಚಾಲಕರ ಪ್ರೊಫೈಲ್')}
        subtitle="Licence, vehicle RC & credentials"
        onBack={onBack}
        rightAction={
          <TouchableOpacity
            style={styles.editIconBtn}
            onPress={() => setEditModalOpen(true)}
            activeOpacity={0.7}
          >
            <Edit3 size={18} color={COLORS.ink} />
          </TouchableOpacity>
        }
      />

      <ScrollView contentContainerStyle={styles.scroll}>
        {loading ? (
          <View style={styles.centerBox}>
            <ActivityIndicator size="large" color={COLORS.brand} />
            <Text style={styles.loadingText}>Loading driver profile…</Text>
          </View>
        ) : (
          <>
            {/* Identity Card */}
            <View style={[styles.card, SHADOWS.card]}>
              <View style={styles.avatarRow}>
                <View style={styles.avatarBox}>
                  {user?.profileImage?.url && !avatarError ? (
                    <Image
                      source={{ uri: user.profileImage.url }}
                      style={styles.avatarImg}
                      resizeMode="cover"
                      onError={() => setAvatarError(true)}
                    />
                  ) : (
                    <User size={36} color={COLORS.brand} />
                  )}
                </View>
                <View style={styles.infoCol}>
                  <Text style={styles.userName}>{displayName}</Text>
                  <View style={styles.badgeRow}>{getApprovalBadge()}</View>
                </View>
              </View>

              {/* Status Note */}
              {approvalStatus === 'rejected' && rejectionReason ? (
                <View style={styles.rejectionBox}>
                  <AlertTriangle size={16} color={COLORS.bad} style={{ marginRight: 6 }} />
                  <Text style={styles.rejectionText}>
                    Reason: {rejectionReason}
                  </Text>
                </View>
              ) : null}

              <View style={styles.divider} />

              {/* Contact Details */}
              <View style={styles.detailList}>
                {displayPhone ? (
                  <View style={styles.detailItem}>
                    <Phone size={16} color={COLORS.mute} style={styles.detailIcon} />
                    <Text style={styles.detailText}>{displayPhone}</Text>
                  </View>
                ) : null}

                {displayEmail ? (
                  <View style={styles.detailItem}>
                    <Mail size={16} color={COLORS.mute} style={styles.detailIcon} />
                    <Text style={styles.detailText}>{displayEmail}</Text>
                  </View>
                ) : null}

                <View style={styles.detailItem}>
                  <MapPin size={16} color={COLORS.mute} style={styles.detailIcon} />
                  <Text style={styles.detailText}>{displayLocation}</Text>
                </View>
              </View>
            </View>

            {/* Availability Toggle Card */}
            <View style={[styles.card, SHADOWS.card]}>
              <View style={styles.toggleRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.cardHeading}>
                    {t('Dispatch Availability', 'ಲಭ್ಯತೆ ಸ್ಥಿತಿ')}
                  </Text>
                  <Text style={styles.toggleSub}>
                    {isOnline
                      ? t('Online: visible for customer rides on the map', 'ಆನ್‌ಲೈನ್: ರೈಡ್‌ಗಳಿಗೆ ಲಭ್ಯ')
                      : t('Offline: not accepting trips right now', 'ಆಫ್‌ಲೈನ್: ಪ್ರಸ್ತುತ ರೈಡ್‌ಗಳಿಲ್ಲ')}
                  </Text>
                </View>
                <Switch
                  value={isOnline}
                  onValueChange={handleToggleOnline}
                  trackColor={{ false: COLORS.line, true: COLORS.brandTint }}
                  thumbColor={isOnline ? COLORS.brand : '#D1D5DB'}
                  disabled={onlineUpdating}
                />
              </View>
            </View>

            {/* Vehicle & Licence Credentials Card */}
            <View style={[styles.card, SHADOWS.card]}>
              <Text style={styles.cardHeading}>
                {t('Vehicle & Licence Details', 'ವಾಹನ ಮತ್ತು ಲೈಸೆನ್ಸ್ ಮಾಹಿತಿ')}
              </Text>

              <View style={styles.credRow}>
                <View style={styles.credIconBox}>
                  <Car size={20} color={COLORS.brand} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.credLabel}>Registered Vehicle</Text>
                  <Text style={styles.credValue}>
                    {myApp?.vehicleType ? myApp.vehicleType.toUpperCase() : user?.vehicleModel || 'AUTO RICKSHAW'}
                    {myApp?.vehicleRegistrationNumber ? ` · ${myApp.vehicleRegistrationNumber}` : user?.vehicleNumber ? ` · ${user.vehicleNumber}` : ' · Not registered'}
                  </Text>
                </View>
              </View>

              <View style={styles.credRow}>
                <View style={styles.credIconBox}>
                  <Award size={20} color={COLORS.okText} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.credLabel}>Driving Licence (DL)</Text>
                  <Text style={styles.credValue}>
                    {myApp?.drivingLicenceNumber || (user?.phone ? `DL-${user.phone}` : 'Verification Pending')}
                  </Text>
                </View>
              </View>

              <View style={styles.credRow}>
                <View style={styles.credIconBox}>
                  <ShieldCheck size={20} color={COLORS.brand} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.credLabel}>Commercial Insurance & Fitness</Text>
                  <Text style={styles.credValue}>
                    {approvalStatus === 'approved' ? 'Valid & Insured for Commercial Transport' : 'Under Review'}
                  </Text>
                </View>
              </View>

              <View style={styles.credRow}>
                <View style={styles.credIconBox}>
                  <Phone size={20} color={COLORS.bad} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.credLabel}>Emergency Helpline</Text>
                  <Text style={styles.credValue}>
                    112 (National Emergency) · In-App Support Desk
                  </Text>
                </View>
              </View>
            </View>

            {/* Uploaded Verification Documents Card */}
            <View style={[styles.card, SHADOWS.card]}>
              <Text style={styles.cardHeading}>
                {t('Transport Documents', 'ಸಾರಿಗೆ ದಾಖಲೆಗಳು')}
              </Text>

              <TouchableOpacity
                style={styles.docRow}
                onPress={() => openDocument('drivingLicenceDocument', 'Driving Licence (DL)')}
                activeOpacity={0.7}
              >
                <View style={styles.docLeft}>
                  <ShieldCheck size={20} color={COLORS.okText} style={{ marginRight: 10 }} />
                  <View>
                    <Text style={styles.docTitle}>Driving Licence (DL)</Text>
                    <Text style={styles.docSub}>Official Commercial Licence</Text>
                  </View>
                </View>
                <ExternalLink size={16} color={COLORS.mute} />
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.docRow}
                onPress={() => openDocument('vehicleRcDocument', 'Vehicle Registration Certificate (RC)')}
                activeOpacity={0.7}
              >
                <View style={styles.docLeft}>
                  <FileCheck size={20} color={COLORS.info} style={{ marginRight: 10 }} />
                  <View>
                    <Text style={styles.docTitle}>Vehicle RC Document</Text>
                    <Text style={styles.docSub}>Registration certificate</Text>
                  </View>
                </View>
                <ExternalLink size={16} color={COLORS.mute} />
              </TouchableOpacity>
            </View>

            {/* Logout Action */}
            <TouchableOpacity
              style={[styles.logoutBtn, SHADOWS.card]}
              onPress={handleLogout}
              activeOpacity={0.8}
            >
              <LogOut size={18} color={COLORS.bad} style={{ marginRight: 8 }} />
              <Text style={styles.logoutText}>{t('Sign Out', 'ಲಾಗ್ ಔಟ್')}</Text>
            </TouchableOpacity>
          </>
        )}
      </ScrollView>

      {/* Edit Profile Modal */}
      <Modal
        visible={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        title={t('Edit Profile', 'ಪ್ರೊಫೈಲ್ ಸಂಪಾದಿಸಿ')}
      >
        <Input
          label={t('Full Name', 'ಪೂರ್ಣ ಹೆಸರು')}
          value={editName}
          onChangeText={setEditName}
          placeholder="Basavaraj Patil"
        />
        <Input
          label={t('Mobile Number', 'ಮೊಬೈಲ್ ಸಂಖ್ಯೆ')}
          value={editPhone}
          onChangeText={setEditPhone}
          keyboardType="phone-pad"
          placeholder="10-digit mobile number"
        />
        <Input
          label={t('City / Town', 'ನಗರ')}
          value={editCity}
          onChangeText={setEditCity}
          placeholder="Bagalkot"
        />
        <Button
          title={t('Save Changes', 'ಉಳಿಸಿ')}
          onPress={handleSaveProfile}
          loading={saving}
          variant="primary"
          fullWidth
          style={{ marginTop: 12 }}
        />
      </Modal>

      {/* Document Viewer Modal */}
      <DocumentViewerModal
        visible={docModalOpen}
        documents={previewDocs}
        currentIndex={previewIndex}
        onSelectIndex={setPreviewIndex}
        onClose={() => setDocModalOpen(false)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.paper },
  scroll: { padding: 16, paddingBottom: 40 },
  centerBox: { padding: 40, alignItems: 'center', justifyContent: 'center' },
  loadingText: { marginTop: 12, color: COLORS.mute, fontWeight: '600' },
  editIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.paper,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    padding: 16,
    borderWidth: 1.5,
    borderColor: COLORS.line,
    marginBottom: 14,
  },
  avatarRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarBox: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: COLORS.brandTint,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
    overflow: 'hidden',
  },
  avatarImg: {
    width: 60,
    height: 60,
    borderRadius: 30,
  },
  infoCol: {
    flex: 1,
  },
  userName: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.ink,
    letterSpacing: -0.3,
  },
  badgeRow: {
    marginTop: 4,
    flexDirection: 'row',
  },
  rejectionBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEE2E2',
    padding: 10,
    borderRadius: RADIUS.md,
    marginTop: 12,
  },
  rejectionText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.bad,
    flex: 1,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.line,
    marginVertical: 14,
  },
  detailList: {
    gap: 8,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  detailIcon: {
    marginRight: 10,
  },
  detailText: {
    fontSize: 13,
    color: COLORS.ink,
    fontWeight: '600',
  },
  cardHeading: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.ink,
    marginBottom: 10,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  toggleSub: {
    fontSize: 12,
    color: COLORS.mute,
    marginTop: 2,
  },
  credRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  credIconBox: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.paper,
    borderWidth: 1,
    borderColor: COLORS.line,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  credLabel: {
    fontSize: 11,
    color: COLORS.mute,
    fontWeight: '600',
  },
  credValue: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.ink,
    marginTop: 2,
  },
  docRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.line,
  },
  docLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  docTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.ink,
  },
  docSub: {
    fontSize: 11,
    color: COLORS.mute,
    marginTop: 1,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.white,
    borderWidth: 1.5,
    borderColor: '#FECACA',
    borderRadius: RADIUS.lg,
    paddingVertical: 14,
    marginTop: 8,
  },
  logoutText: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.bad,
  },
});
