// Property Owner Portal & Listing Management Dashboard

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  Platform,
} from 'react-native';
import {
  Home,
  Plus,
  MapPin,
  Building2,
  Eye,
  CheckCircle2,
  Clock,
  Sparkles,
  LogOut,
  Trash2,
} from 'lucide-react-native';
import { COLORS, RADIUS, SHADOWS } from '../../constants/theme';
import { Header } from '../../components/common/Header';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Modal } from '../../components/common/Modal';
import { Input } from '../../components/common/Input';
import { ErrorBanner } from '../../components/common/ErrorBanner';
import { formatINR } from '../../utils/formatters';
import { useLocalization } from '../../context/LocalizationContext';
import { useAuth } from '../../context/AuthContext';
import { rentalApi, Property } from '../../api/rentalApi';
import { confirmAction } from '../../utils/confirmAlert';

interface OwnerProperty {
  id: string;
  title: string;
  type: string;
  rent: number;
  deposit: number;
  location: string;
  status: 'published' | 'rented' | 'draft';
  visits: number;
}

interface OwnerDashboardScreenProps {
  onBack: () => void;
  onLogout?: () => void;
  onNavigateSupport?: () => void;
}

export const OwnerDashboardScreen: React.FC<OwnerDashboardScreenProps> = ({
  onBack,
  onLogout,
  onNavigateSupport,
}) => {
  const { t } = useLocalization();
  const { user, logout } = useAuth();

  const handleLogout = () => {
    confirmAction(
      t('Logout', 'ಲಾಗ್ ಔಟ್'),
      t('Are you sure you want to sign out?', 'ನೀವು ಖಚಿತವಾಗಿ ಲಾಗ್ ಔಟ್ ಮಾಡಲು ಬಯಸುವಿರಾ?'),
      async () => {
        await logout();
        if (onLogout) onLogout();
        else onBack();
      },
      'Sign Out'
    );
  };

  const [properties, setProperties] = useState<OwnerProperty[]>([]);
  const [enquiryCount, setEnquiryCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [addModalOpen, setAddModalOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newType, setNewType] = useState('House');
  const [newRent, setNewRent] = useState('');
  const [newDeposit, setNewDeposit] = useState('');
  const [newAddress, setNewAddress] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const mapPropertyRecord = (p: any, receivedBookings: any[] = []): OwnerProperty => {
    const pid = String(p._id || p.id || '');
    const visits = receivedBookings.filter((b: any) => {
      const bPropId = typeof b.propertyId === 'object' ? b.propertyId?._id || b.propertyId?.id : b.propertyId;
      return bPropId && String(bPropId) === pid;
    }).length;
    return {
      id: pid,
      title: p.title || 'Residential Property',
      type: p.type || 'House',
      rent: Number(p.rent || 0),
      deposit: Number(p.deposit || 0),
      location: p.location || p.address || 'Bagalkot',
      status: (p.status as any) || 'published',
      visits,
    };
  };

  const loadOwnerData = async () => {
    setLoading(true);
    setLoadError('');
    try {
      const [propsRes, bookingsResult] = await Promise.all([
        rentalApi.getMyProperties(),
        rentalApi.getReceivedBookings().then(
          (v) => ({ ok: true as const, data: v }),
          () => ({ ok: false as const, data: [] })
        ),
      ]);
      const bookingsList = Array.isArray(bookingsResult.data) ? bookingsResult.data : [];
      setEnquiryCount(bookingsList.length);
      setProperties(
        Array.isArray(propsRes) ? propsRes.map((p: any) => mapPropertyRecord(p, bookingsList)) : []
      );
      if (!bookingsResult.ok) {
        setLoadError('Could not refresh tenant visit enquiries.');
      }
    } catch (err: any) {
      setLoadError(err.message || 'Could not load your property listings.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOwnerData();
  }, []);

  const handleAddProperty = async () => {
    if (!newTitle.trim() || !newRent) {
      Alert.alert('Required Fields', 'Please enter a property title and monthly rent.');
      return;
    }
    const rentValue = parseInt(newRent, 10);
    if (!Number.isFinite(rentValue) || rentValue <= 0) {
      Alert.alert('Invalid Rent', 'Please enter a valid monthly rent amount.');
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('title', newTitle.trim());
      formData.append('type', newType);
      formData.append('rent', String(rentValue));
      formData.append('deposit', String(parseInt(newDeposit, 10) || 0));
      formData.append('address', newAddress.trim() || 'Bagalkot');
      formData.append('location', user?.location || 'Bagalkot');
      formData.append('rentPeriod', 'month');
      formData.append('description', `${newType} property available at ${newAddress.trim() || user?.location || 'Bagalkot'}.`);

      const created = await rentalApi.createProperty(formData);
      const mapped = mapPropertyRecord(created);
      setProperties((prev) => [mapped, ...prev]);
      setAddModalOpen(false);
      setNewTitle('');
      setNewRent('');
      setNewDeposit('');
      setNewAddress('');
      Alert.alert('Listing Created', 'Your rental listing has been saved to the database.');
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Could not save property listing.');
    } finally {
      setSubmitting(false);
    }
  };

  const toggleStatus = async (id: string) => {
    const target = properties.find((p) => p.id === id);
    if (!target) return;
    const nextStatus = target.status === 'published' ? 'rented' : 'published';
    try {
      await rentalApi.updateProperty(id, {
        status: nextStatus,
        availability: nextStatus === 'published',
      });
      setProperties((prev) =>
        prev.map((p) => (p.id === id ? { ...p, status: nextStatus } : p))
      );
    } catch (err: any) {
      Alert.alert('Update Failed', err.message || 'Could not update property availability.');
    }
  };

  const handleDeleteProperty = (id: string, title: string) => {
    confirmAction(
      t('Delete Property', 'ಆಸ್ತಿಯನ್ನು ಅಳಿಸಿ'),
      `Are you sure you want to remove "${title}"?`,
      async () => {
        try {
          await rentalApi.deleteProperty(id);
          setProperties((prev) => prev.filter((p) => p.id !== id));
        } catch (err: any) {
          Alert.alert('Delete Failed', err.message || 'Could not delete property listing.');
        }
      },
      'Delete'
    );
  };

  return (
    <View style={styles.container}>
      <Header
        title={t('ownerDashboard', 'ಆಸ್ತಿ ಮಾಲೀಕರ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್')}
        subtitle="Manage your houses, rooms & tenant visits"
        onBack={onBack}
        rightAction={
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Button
              title="+ Add"
              onPress={() => setAddModalOpen(true)}
              variant="yellow"
              size="sm"
            />
            {onNavigateSupport && (
              <TouchableOpacity
                onPress={onNavigateSupport}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 4,
                  backgroundColor: '#FEF3C7',
                  paddingVertical: 6,
                  paddingHorizontal: 10,
                  borderRadius: RADIUS.full,
                  borderWidth: 1,
                  borderColor: '#FDE68A',
                }}
              >
                <Text style={{ fontSize: 12, fontWeight: '700', color: '#D97706' }}>
                  {t('Help', 'ಸಹಾಯ')}
                </Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              onPress={handleLogout}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 4,
                backgroundColor: '#FEE2E2',
                paddingVertical: 6,
                paddingHorizontal: 10,
                borderRadius: RADIUS.full,
                borderWidth: 1,
                borderColor: '#FECACA',
              }}
              accessibilityLabel="Sign Out"
            >
              <LogOut size={13} color={COLORS.bad} />
              <Text style={{ fontSize: 11, fontWeight: '800', color: COLORS.bad }}>Sign Out</Text>
            </TouchableOpacity>
          </View>
        }
      />

      <ScrollView contentContainerStyle={styles.scroll}>
        {loadError ? <ErrorBanner message={loadError} onRetry={loadOwnerData} /> : null}

        {/* Stats */}
        <View style={styles.statsRow}>
          <View style={[styles.statBox, SHADOWS.card]}>
            <Text style={styles.statLabel}>Total Listings</Text>
            <Text style={styles.statValue}>{properties.length}</Text>
          </View>
          <View style={[styles.statBox, SHADOWS.card]}>
            <Text style={styles.statLabel}>Tenant Enquiries</Text>
            <Text style={styles.statValue}>{enquiryCount}</Text>
          </View>
          <View style={[styles.statBox, SHADOWS.card]}>
            <Text style={styles.statLabel}>Active Rented</Text>
            <Text style={styles.statValue}>
              {properties.filter((p) => p.status === 'rented').length}
            </Text>
          </View>
        </View>

        {/* Listings List */}
        <Text style={styles.sectionTitle}>{t('My Listed Properties', 'ನನ್ನ ಪಟ್ಟಿಗಳು')}</Text>

        {loading ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="large" color={COLORS.brand} />
            <Text style={styles.loadingText}>Loading property listings…</Text>
          </View>
        ) : properties.length === 0 ? (
          <View style={[styles.emptyCard, SHADOWS.card]}>
            <Building2 size={36} color={COLORS.muteLight} />
            <Text style={styles.emptyTitle}>No properties listed yet</Text>
            <Text style={styles.emptySub}>
              Tap '+ Add' above to publish houses, rooms, PGs, or commercial shops in Karnataka.
            </Text>
          </View>
        ) : (
          properties.map((p) => (
            <View key={p.id} style={[styles.propertyCard, SHADOWS.card]}>
              <View style={styles.propTop}>
                <Badge tone="sun" label={p.type} />
                <TouchableOpacity onPress={() => toggleStatus(p.id)}>
                  <Badge
                    tone={p.status === 'published' ? 'ok' : 'mute'}
                    label={p.status === 'published' ? '● Available' : 'Rented'}
                  />
                </TouchableOpacity>
              </View>

              <Text style={styles.propTitle}>{p.title}</Text>
              <View style={styles.locRow}>
                <MapPin size={13} color={COLORS.mute} />
                <Text style={styles.propLoc}>{p.location}</Text>
              </View>

              <View style={styles.propFooter}>
                <View>
                  <Text style={styles.rentText}>
                    {formatINR(p.rent)} <Text style={styles.periodText}>/ mo</Text>
                  </Text>
                  <Text style={styles.depositText}>
                    Deposit: {formatINR(p.deposit)}
                  </Text>
                </View>

                <View style={styles.visitsCol}>
                  <View style={styles.visitsRow}>
                    <Eye size={12} color={COLORS.mute} />
                    <Text style={styles.visitsCount}>{p.visits} visits</Text>
                  </View>
                  <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
                    <TouchableOpacity
                      style={styles.toggleBtn}
                      onPress={() => toggleStatus(p.id)}
                    >
                      <Text style={styles.toggleBtnText}>
                        {p.status === 'published' ? 'Mark Rented' : 'Mark Available'}
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.toggleBtn, { borderColor: '#FECACA', backgroundColor: '#FEF2F2' }]}
                      onPress={() => handleDeleteProperty(p.id, p.title)}
                      accessibilityLabel="Delete property"
                    >
                      <Trash2 size={13} color={COLORS.bad} />
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            </View>
          ))
        )}

        <View style={{ height: 20 }} />
      </ScrollView>

      {/* Add Property Modal */}
      <Modal
        visible={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        title={t('Add New Property', 'ಹೊಸ ಆಸ್ತಿ ಸೇರಿಸಿ')}
        footer={
          <>
            <Button
              title={t('cancel', 'ರದ್ದು')}
              onPress={() => setAddModalOpen(false)}
              variant="outline"
              size="sm"
            />
            <Button
              title={t('Publish Listing', 'ಪ್ರಕಟಿಸಿ')}
              onPress={handleAddProperty}
              variant="primary"
              size="sm"
              loading={submitting}
            />
          </>
        }
      >
        <Input
          label={t('Property Title', 'ಶೀರ್ಷಿಕೆ')}
          placeholder="e.g. 2 BHK House with Garden"
          value={newTitle}
          onChangeText={setNewTitle}
        />
        <View style={styles.typeRow}>
          {['House', 'Room', 'PG', 'Shop'].map((tType) => (
            <TouchableOpacity
              key={tType}
              style={[
                styles.typeChip,
                newType === tType && styles.typeChipActive,
              ]}
              onPress={() => setNewType(tType)}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.typeChipText,
                  newType === tType && styles.typeChipTextActive,
                ]}
              >
                {tType}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.row}>
          <View style={styles.col}>
            <Input
              label={t('Monthly Rent (₹)', 'ಮಾಸಿಕ ಬಾಡಿಗೆ (₹)')}
              placeholder="9500"
              keyboardType="numeric"
              value={newRent}
              onChangeText={setNewRent}
            />
          </View>
          <View style={styles.col}>
            <Input
              label={t('Deposit (₹)', 'ಮುಂಗಡ ಠೇವಣಿ (₹)')}
              placeholder="30000"
              keyboardType="numeric"
              value={newDeposit}
              onChangeText={setNewDeposit}
            />
          </View>
        </View>

        <Input
          label={t('Address / Locality', 'ವಿಳಾಸ / ಪ್ರದೇಶ')}
          placeholder="e.g. Navanagar Main Road, Bagalkot"
          value={newAddress}
          onChangeText={setNewAddress}
        />
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.paper,
  },
  scroll: {
    padding: 16,
    paddingBottom: 40,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  statBox: {
    flex: 1,
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg,
    padding: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.line,
  },
  statLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.mute,
    textTransform: 'uppercase',
  },
  statValue: {
    fontSize: 20,
    fontWeight: '900',
    color: COLORS.ink,
    marginTop: 4,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.ink,
    marginBottom: 12,
  },
  loadingBox: {
    padding: 30,
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 13,
    color: COLORS.mute,
    marginTop: 8,
  },
  emptyCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.line,
  },
  emptyTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.ink,
    marginTop: 10,
  },
  emptySub: {
    fontSize: 12,
    color: COLORS.mute,
    marginTop: 4,
    textAlign: 'center',
    paddingHorizontal: 16,
  },
  propertyCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.line,
    marginBottom: 14,
  },
  propTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  propTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.ink,
  },
  locRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
    marginBottom: 12,
  },
  propLoc: {
    fontSize: 12,
    color: COLORS.mute,
  },
  propFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.line,
  },
  rentText: {
    fontSize: 17,
    fontWeight: '900',
    color: COLORS.ink,
  },
  periodText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.mute,
  },
  depositText: {
    fontSize: 11,
    color: COLORS.mute,
    marginTop: 2,
  },
  visitsCol: {
    alignItems: 'flex-end',
  },
  visitsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 4,
  },
  visitsCount: {
    fontSize: 11,
    color: COLORS.mute,
    fontWeight: '600',
  },
  toggleBtn: {
    backgroundColor: COLORS.paper,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.line,
  },
  toggleBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.ink,
  },
  typeRow: {
    flexDirection: 'row',
    gap: 8,
    marginVertical: 10,
  },
  typeChip: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.paper,
    borderWidth: 1,
    borderColor: COLORS.line,
  },
  typeChipActive: {
    backgroundColor: COLORS.brandTint,
    borderColor: COLORS.brand,
  },
  typeChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.ink,
  },
  typeChipTextActive: {
    color: COLORS.brand,
  },
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  col: {
    flex: 1,
  },
});
