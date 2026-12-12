import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  TextInput,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { FamilyContact } from '../types';
import { COLORS, RADIUS, SHADOWS, SPACING } from '../utils/theme';
import { useSafeRoute, useAppTheme } from '../hooks/useSafeRouteState';
import { ScreenHeader } from '../components/ScreenHeader';
import { ContactItem } from '../components/ContactItem';
import { SafeButton } from '../components/SafeButton';
import { WebHeader } from '../components/WebHeader';
import { PhoneCountryInput, COUNTRY_DIAL_OPTIONS, CountryDialOption } from '../components/PhoneCountryInput';
import { useResponsiveLayout } from '../hooks/useResponsiveLayout';
import { ErrorBanner } from '../components/ui/ErrorBanner';
import { IMAGES } from '../utils/imageAssets';

export const ContactsScreen: React.FC = () => {
  const { isDesktopWeb, isWideDesktop } = useResponsiveLayout();
  const { colors } = useAppTheme();
  const {
    contacts,
    addContact,
    deleteContact,
    refreshContacts,
    toggleContactDeparture,
    toggleContactArrival,
  } = useSafeRoute();

  const [modalVisible, setModalVisible] = useState(false);
  const [name, setName] = useState('');
  const [selectedCountry, setSelectedCountry] = useState<CountryDialOption>(COUNTRY_DIAL_OPTIONS[0]);
  const [phoneDigits, setPhoneDigits] = useState('');
  const [relationship, setRelationship] = useState<FamilyContact['relationship']>('Mother');
  const [isSaving, setIsSaving] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [modalErrorMsg, setModalErrorMsg] = useState<string | null>(null);

  const relationshipOptions: FamilyContact['relationship'][] = [
    'Mother',
    'Father',
    'Guardian',
    'Sibling',
    'Partner',
    'Friend',
    'Other',
  ];

  const handleSaveContact = async () => {
    const cleanDigits = phoneDigits.replace(/\D/g, '');
    if (!name.trim()) {
      setModalErrorMsg('Please enter the family member name.');
      return;
    }
    if (cleanDigits.length < selectedCountry.minDigits || cleanDigits.length > selectedCountry.maxDigits) {
      const expected =
        selectedCountry.minDigits === selectedCountry.maxDigits
          ? `${selectedCountry.minDigits}`
          : `${selectedCountry.minDigits}-${selectedCountry.maxDigits}`;
      setModalErrorMsg(`Enter a valid ${expected}-digit mobile number for ${selectedCountry.name}.`);
      return;
    }

    setModalErrorMsg(null);
    setErrorMsg(null);
    setIsSaving(true);
    try {
      await addContact({
        name: name.trim(),
        phone: `${selectedCountry.dialCode} ${cleanDigits}`,
        relationship,
        notifyOnDeparture: true,
        notifyOnArrival: true,
        isEmergencyContact: contacts.length < 2,
      });

      setName('');
      setPhoneDigits('');
      setModalVisible(false);
    } catch (e: any) {
      setModalErrorMsg(e?.message || 'Unable to save family contact.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await refreshContacts();
    setIsRefreshing(false);
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.porcelain }]}>
      <WebHeader
        activeRoute="ContactsTab"
        title="Family Contacts"
        subtitle="Trusted people automatically alerted when you depart and arrive safely"
        rightAction={
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => setModalVisible(true)}
            style={styles.webAddContactBtn}
          >
            <Ionicons name="person-add" size={16} color={COLORS.white} />
            <Text style={styles.webAddContactBtnText}>Add Contact</Text>
          </TouchableOpacity>
        }
      />

      <ScrollView
        style={styles.mainScrollView}
        contentContainerStyle={[styles.scrollContent, isDesktopWeb && styles.webScrollContent]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.responsiveShell, isDesktopWeb && styles.webResponsiveShell]}>
          {errorMsg && (
            <ErrorBanner
              title="Contact Notice"
              message={errorMsg}
              onDismiss={() => setErrorMsg(null)}
            />
          )}
          {!isDesktopWeb && (
            <ScreenHeader
              title="Family Contacts"
              subtitle="Trusted people alerted when you travel"
              rightAction={
                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={() => setModalVisible(true)}
                  style={styles.addBtn}
                >
                  <Ionicons name="person-add" size={18} color={COLORS.white} />
                </TouchableOpacity>
              }
            />
          )}
          {/* Family Safety Circle Summary Bar */}
          <View style={[styles.syncRow, { backgroundColor: colors.cream, borderColor: colors.sand }]}>
            <View style={styles.syncStatusLeft}>
              <View style={[styles.syncDot, { backgroundColor: colors.forest }]} />
              <Text style={[styles.syncStatusText, { color: colors.textPrimary }]}>
                {contacts.length > 0
                  ? `${contacts.length} Trusted Family ${contacts.length === 1 ? 'Contact' : 'Contacts'} Ready`
                  : 'Safety Circle Ready'}
              </Text>
            </View>
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={handleRefresh}
              style={[styles.syncRefreshBtn, { backgroundColor: colors.coralSoft }]}
              disabled={isRefreshing}
            >
              <Ionicons
                name={isRefreshing ? 'sync' : 'refresh'}
                size={13}
                color={colors.coral}
                style={{ marginRight: 4 }}
              />
              <Text style={[styles.syncRefreshText, { color: colors.coral }]}>
                {isRefreshing ? 'Updating...' : 'Refresh'}
              </Text>
            </TouchableOpacity>
          </View>

          <View style={isWideDesktop ? styles.webColumnsRow : undefined}>
            <View style={isWideDesktop ? styles.webLeftCol : undefined}>
              {/* Editorial Peace of Mind Family Banner */}
              <View style={styles.familyHeroCard}>
                <Image source={IMAGES.family} style={[styles.familyHeroImg, isWideDesktop && { height: 220 }]} resizeMode="cover" />
                <View style={styles.familyHeroOverlay}>
                  <View style={styles.familyHeroBadge}>
                    <Ionicons name="shield-checkmark" size={12} color="#166534" />
                    <Text style={styles.familyHeroBadgeText}>PEACE OF MIND</Text>
                  </View>
                  <Text style={styles.familyHeroTitle}>Connected With Family</Text>
                  <Text style={styles.familyHeroSubtitle}>
                    SafeTrip automatically shares real-time departure and arrival notifications with your chosen contacts.
                  </Text>
                </View>
              </View>
            </View>

            <View style={isWideDesktop ? styles.webRightCol : undefined}>
              {/* Contacts List */}
              {contacts.length > 0 ? (
                <View style={styles.contactsList}>
                  {contacts.map((contact) => (
                    <ContactItem
                      key={contact.id}
                      contact={contact}
                      onToggleDeparture={() => toggleContactDeparture(contact.id)}
                      onToggleArrival={() => toggleContactArrival(contact.id)}
                      onDelete={() => deleteContact(contact.id)}
                    />
                  ))}
                </View>
              ) : (
                <View style={[styles.emptyContactsCard, { backgroundColor: colors.cream, borderColor: colors.sand }]}>
                  <View style={[styles.emptyIconCircle, { backgroundColor: colors.coralSoft }]}>
                    <Ionicons name="people-outline" size={32} color={colors.coral} />
                  </View>
                  <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>No Emergency Contacts Added</Text>
                  <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
                    Contacts added to this account will receive automatic alerts when you leave home or complete a journey.
                  </Text>
                  <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={() => setModalVisible(true)}
                    style={[styles.emptyAddBtn, { backgroundColor: colors.coral }]}
                  >
                    <Ionicons name="person-add" size={16} color="#FFFFFF" />
                    <Text style={styles.emptyAddBtnText}>Add First Contact</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          </View>
        </View>
      </ScrollView>

      {/* Add New Contact Modal */}
      <Modal visible={modalVisible} transparent animationType={isDesktopWeb ? 'fade' : 'slide'}>
        <View style={[styles.modalOverlay, isDesktopWeb && styles.webModalOverlay]}>
          <View
            style={[
              styles.modalContent,
              isDesktopWeb && styles.webModalContent,
              { backgroundColor: colors.cream, borderColor: colors.sand, borderWidth: 1 },
            ]}
          >
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>Add Family Member</Text>
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => {
                  setModalErrorMsg(null);
                  setModalVisible(false);
                }}
              >
                <Ionicons name="close" size={22} color={colors.textPrimary} />
              </TouchableOpacity>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ paddingBottom: SPACING.xs }}
            >
              {modalErrorMsg ? (
                <ErrorBanner
                  title="Check Details"
                  message={modalErrorMsg}
                  onDismiss={() => setModalErrorMsg(null)}
                />
              ) : null}

              <View style={styles.inputGroup}>
                <Text style={[styles.label, { color: colors.textPrimary }]}>Full Name</Text>
                <TextInput
                  style={[
                    styles.input,
                    {
                      backgroundColor: colors.graySubtle,
                      borderColor: colors.grayBorder,
                      color: colors.textPrimary,
                    },
                  ]}
                  placeholder="e.g. Mom, Dad, Sarah Johnson"
                  placeholderTextColor={colors.textMuted}
                  value={name}
                  onChangeText={setName}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={[styles.label, { color: colors.textPrimary }]}>Mobile Phone Number (SMS alerts)</Text>
                <PhoneCountryInput
                  selectedCountry={selectedCountry}
                  onSelectCountry={setSelectedCountry}
                  phoneDigits={phoneDigits}
                  onChangePhoneDigits={setPhoneDigits}
                  onSubmitEditing={handleSaveContact}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={[styles.label, { color: colors.textPrimary }]}>Relationship</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipsRow}>
                  {relationshipOptions.map((rel) => {
                    const active = relationship === rel;
                    return (
                      <TouchableOpacity
                        key={rel}
                        activeOpacity={0.7}
                        onPress={() => setRelationship(rel)}
                        style={[
                          styles.relChip,
                          { backgroundColor: colors.graySubtle, borderColor: colors.grayBorder },
                          active && { backgroundColor: colors.coralSoft, borderColor: colors.coral },
                        ]}
                      >
                        <Text
                          style={[
                            styles.relChipText,
                            { color: colors.textPrimary },
                            active && { color: colors.coral, fontWeight: '700' },
                          ]}
                        >
                          {rel}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>

              <SafeButton
                title="Save Family Member"
                variant="teal"
                size="lg"
                loading={isSaving}
                onPress={handleSaveContact}
                style={{ marginTop: SPACING.md }}
              />
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.grayLight,
    width: '100%',
  },
  mainScrollView: {
    flex: 1,
    width: '100%',
  },
  responsiveShell: {
    width: '100%',
    alignSelf: 'center',
  },
  webResponsiveShell: {
    maxWidth: 1180,
  },
  scrollContent: {
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.xxl,
    width: '100%',
  },
  webScrollContent: {
    paddingHorizontal: 24,
    paddingTop: 22,
    paddingBottom: 110,
  },
  webAddContactBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.tealPrimary,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: RADIUS.full,
    ...SHADOWS.glowTeal,
  },
  webAddContactBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.white,
  },
  webColumnsRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 24,
  },
  webLeftCol: {
    flex: 0.9,
    minWidth: 0,
  },
  webRightCol: {
    flex: 1.3,
    minWidth: 0,
  },
  webModalOverlay: {
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  webModalContent: {
    width: '100%',
    maxWidth: 500,
    maxHeight: '88%',
    borderRadius: RADIUS.xl,
  },
  addBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.tealPrimary,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOWS.glowTeal,
  },
  syncRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.grayBorder,
    marginTop: SPACING.xs,
    marginBottom: SPACING.sm,
  },
  syncStatusLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  syncDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    marginRight: 6,
  },
  syncDotActive: {
    backgroundColor: COLORS.forest,
  },
  syncDotOffline: {
    backgroundColor: COLORS.amber,
  },
  syncStatusText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.navyPrimary,
  },
  syncRefreshBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.tealSoft,
  },
  syncRefreshText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.tealPrimary,
  },
  familyHeroCard: {
    backgroundColor: COLORS.cream,
    borderRadius: RADIUS.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.sand,
    marginBottom: SPACING.md,
    marginTop: SPACING.xs,
    ...SHADOWS.subtle,
  },
  familyHeroImg: {
    width: '100%',
    height: 140,
  },
  familyHeroOverlay: {
    padding: SPACING.md,
    backgroundColor: COLORS.porcelain,
    borderTopWidth: 1,
    borderTopColor: COLORS.sand,
  },
  familyHeroBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: COLORS.forestSoft,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.full,
    marginBottom: 6,
    borderWidth: 1,
    borderColor: COLORS.forestBorder,
    gap: 4,
  },
  familyHeroBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.forest,
    letterSpacing: 0.5,
  },
  familyHeroTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.navyPrimary,
  },
  familyHeroSubtitle: {
    fontSize: 12,
    color: COLORS.grayTextSecondary,
    marginTop: 3,
    lineHeight: 17,
  },
  contactsList: {
    gap: SPACING.xs,
  },
  emptyContactsCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg,
    padding: SPACING.xl,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.grayBorder,
    marginTop: SPACING.sm,
    ...SHADOWS.subtle,
  },
  emptyIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: COLORS.tealSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.sm,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.navyPrimary,
    marginTop: 4,
  },
  emptySubtitle: {
    fontSize: 13,
    color: COLORS.grayTextSecondary,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 19,
    maxWidth: 360,
  },
  emptyAddBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.tealPrimary,
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: RADIUS.md,
    marginTop: 16,
    ...SHADOWS.subtle,
  },
  emptyAddBtnText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '700',
    marginLeft: 6,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(16, 24, 40, 0.6)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: COLORS.white,
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    padding: SPACING.xl,
    maxHeight: '88%',
    ...SHADOWS.float,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.lg,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.navyPrimary,
  },
  inputGroup: {
    marginBottom: SPACING.md,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.navyPrimary,
    marginBottom: 6,
  },
  input: {
    height: 48,
    backgroundColor: COLORS.graySubtle,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    fontSize: 14,
    color: COLORS.navyPrimary,
    borderWidth: 1,
    borderColor: COLORS.grayBorder,
  },
  chipsRow: {
    flexDirection: 'row',
  },
  relChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.graySubtle,
    marginRight: 8,
    borderWidth: 1,
    borderColor: COLORS.grayBorder,
  },
  relChipActive: {
    backgroundColor: COLORS.tealSoft,
    borderColor: COLORS.tealPrimary,
  },
  relChipText: {
    fontSize: 13,
    color: COLORS.navyPrimary,
    fontWeight: '500',
  },
  relChipTextActive: {
    color: COLORS.tealPrimary,
    fontWeight: '700',
  },
});
