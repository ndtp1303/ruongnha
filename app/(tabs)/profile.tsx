
import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Modal, TextInput, FlatList, SafeAreaView } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { colors } from '@/styles/commonStyles';
import { IconSymbol } from '@/components/IconSymbol';
import {
  getCurrentUserId,
  getCurrentUserData,
  saveCurrentUserData,
  apiGetUser,
  apiUpdateUser,
  apiGetConsultations,
  apiGetContactRequests,
  apiExpertLogin,
  apiExpertSignIn,
  apiExpertMe,
  apiGetExpertDashboard,
  apiGetExpertContactRequests,
  apiUpdateContactRequestStatus,
  apiSeedExperts,
  saveExpertAuthToken,
  getExpertAuthToken,
  saveExpertAuthData,
  getExpertAuthData,
  clearExpertAuthData,
  ApiUser,
  ApiExpert,
  ApiContactRequest,
  ApiExpertDashboard,
  EXPERT_EMAILS,
} from '@/utils/storage';

// ─── Expert Panel Screen Component ───────────────────────────────────────────
function ExpertPanelScreen({ onClose }: { onClose: () => void }) {
  const [expert, setExpert] = useState<ApiExpert | null>(null);
  const [dashboard, setDashboard] = useState<ApiExpertDashboard | null>(null);
  const [requests, setRequests] = useState<ApiContactRequest[]>([]);
  const [activeTab, setActiveTab] = useState<'pending' | 'accepted'>('pending');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [logging, setLogging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [initializing, setInitializing] = useState(true);
  const [showEmailList, setShowEmailList] = useState(false);
  const [infoModal, setInfoModal] = useState<{ visible: boolean; message: string; isSuccess?: boolean }>({ visible: false, message: '' });

  // On mount, try to restore session from stored token
  useEffect(() => {
    restoreSession();
  }, []);

  async function restoreSession() {
    try {
      setInitializing(true);
      const token = await getExpertAuthToken();
      if (token) {
        console.log('[API] Restoring expert session from stored token');
        try {
          const meData = await apiExpertMe(token);
          const expertData = meData.expert as ApiExpert;
          if (expertData && expertData.id) {
            setExpert(expertData);
            await loadDashboard(expertData.id);
          }
        } catch (err) {
          console.warn('[API] Stored expert token invalid, clearing session:', err);
          await clearExpertAuthData();
        }
      }
    } catch (error) {
      console.error('Error restoring expert session:', error);
    } finally {
      setInitializing(false);
    }
  }

  async function handleLogin() {
    if (!loginEmail.trim()) { setInfoModal({ visible: true, message: 'Vui lòng nhập email' }); return; }
    if (!loginPassword.trim()) { setInfoModal({ visible: true, message: 'Vui lòng nhập mật khẩu' }); return; }
    try {
      setLogging(true);
      console.log('[API] Expert sign-in with email:', loginEmail);
      const authResult = await apiExpertSignIn(loginEmail.trim(), loginPassword.trim());
      // Save token for session persistence
      await saveExpertAuthToken(authResult.token);
      await saveExpertAuthData(authResult.user);
      // Fetch full expert profile using /me endpoint
      const meData = await apiExpertMe(authResult.token);
      const expertData = meData.expert as ApiExpert;
      setExpert(expertData);
      await loadDashboard(expertData.id);
    } catch (error: any) {
      console.error('Expert login error:', error);
      // Fallback to email-only login if password auth fails
      try {
        console.log('[API] Falling back to email-only login for:', loginEmail);
        const expertData = await apiExpertLogin(loginEmail.trim());
        setExpert(expertData);
        await loadDashboard(expertData.id);
      } catch (fallbackError: any) {
        console.error('Expert email-only login also failed:', fallbackError);
        setInfoModal({ visible: true, message: 'Không thể đăng nhập. Vui lòng kiểm tra email/mật khẩu và thử lại.' });
      }
    } finally {
      setLogging(false);
    }
  }

  async function handleLogout() {
    try {
      await clearExpertAuthData();
    } finally {
      setExpert(null);
      setDashboard(null);
      setRequests([]);
      setLoginEmail('');
      setLoginPassword('');
    }
  }

  async function loadDashboard(expertId: string) {
    try {
      setLoading(true);
      console.log('[API] Loading expert dashboard:', expertId);
      const [dash, reqs] = await Promise.all([
        apiGetExpertDashboard(expertId),
        apiGetExpertContactRequests(expertId),
      ]);
      setDashboard(dash);
      setRequests(reqs);
    } catch (error) {
      console.error('Error loading dashboard:', error);
      setInfoModal({ visible: true, message: 'Không thể tải dữ liệu. Vui lòng thử lại.' });
    } finally {
      setLoading(false);
    }
  }

  async function handleUpdateStatus(requestId: string, status: 'accepted' | 'rejected' | 'completed') {
    if (!expert) return;
    try {
      console.log('[API] Updating contact request status:', requestId, status);
      await apiUpdateContactRequestStatus(requestId, status);
      const statusText = status === 'accepted' ? 'chấp nhận' : status === 'rejected' ? 'từ chối' : 'hoàn thành';
      setInfoModal({ visible: true, message: `Đã ${statusText} yêu cầu.`, isSuccess: true });
      await loadDashboard(expert.id);
    } catch (error) {
      console.error('Error updating status:', error);
      setInfoModal({ visible: true, message: 'Không thể cập nhật trạng thái. Vui lòng thử lại.' });
    }
  }

  const filteredRequests = requests.filter(r => r.status === activeTab);

  function selectEmail(email: string) {
    setLoginEmail(email);
    setShowEmailList(false);
  }

  if (initializing) {
    return (
      <SafeAreaView style={epStyles.container}>
        <View style={epStyles.header}>
          <TouchableOpacity onPress={onClose} style={epStyles.backBtn}>
            <IconSymbol ios_icon_name="chevron.left" android_material_icon_name="chevron-left" size={24} color={colors.text} />
          </TouchableOpacity>
          <Text style={epStyles.headerTitle}>Bảng điều khiển chuyên gia</Text>
          <View style={{ width: 40 }} />
        </View>
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={{ color: colors.textSecondary, marginTop: 12 }}>Đang khởi tạo...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={epStyles.container}>
      <View style={epStyles.header}>
        <TouchableOpacity onPress={onClose} style={epStyles.backBtn}>
          <IconSymbol ios_icon_name="chevron.left" android_material_icon_name="chevron-left" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={epStyles.headerTitle}>Bảng điều khiển chuyên gia</Text>
        <View style={{ width: 40 }} />
      </View>

      <Modal visible={infoModal.visible} transparent animationType="fade" onRequestClose={() => setInfoModal({ visible: false, message: '' })}>
        <View style={epStyles.modalOverlay}>
          <View style={epStyles.modalBox}>
            <Text style={[epStyles.modalTitle, infoModal.isSuccess && { color: colors.primary }]}>{infoModal.isSuccess ? '✓ Thành công' : 'Thông báo'}</Text>
            <Text style={epStyles.modalMessage}>{infoModal.message}</Text>
            <TouchableOpacity style={epStyles.modalButton} onPress={() => setInfoModal({ visible: false, message: '' })}>
              <Text style={epStyles.modalButtonText}>Đóng</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Email List Modal */}
      <Modal visible={showEmailList} transparent animationType="slide" onRequestClose={() => setShowEmailList(false)}>
        <View style={epStyles.modalOverlay}>
          <View style={[epStyles.modalBox, { maxHeight: '70%' }]}>
            <Text style={epStyles.modalTitle}>Chọn chuyên gia</Text>
            <ScrollView style={{ maxHeight: 400 }}>
              {EXPERT_EMAILS.map((item, index) => (
                <TouchableOpacity
                  key={index}
                  style={epStyles.emailItem}
                  onPress={() => selectEmail(item.email)}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={epStyles.emailName}>{item.name}</Text>
                    <Text style={epStyles.emailSpecialty}>{item.specialty}</Text>
                    <Text style={epStyles.emailAddress}>{item.email}</Text>
                  </View>
                  <IconSymbol ios_icon_name="chevron.right" android_material_icon_name="chevron-right" size={20} color={colors.textSecondary} />
                </TouchableOpacity>
              ))}
            </ScrollView>
            <TouchableOpacity style={[epStyles.modalButton, { marginTop: 16, backgroundColor: colors.border }]} onPress={() => setShowEmailList(false)}>
              <Text style={[epStyles.modalButtonText, { color: colors.text }]}>Đóng</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {!expert ? (
        <View style={epStyles.loginContainer}>
          <IconSymbol ios_icon_name="person.badge.key.fill" android_material_icon_name="admin-panel-settings" size={64} color={colors.primary} />
          <Text style={epStyles.loginTitle}>Đăng nhập chuyên gia</Text>
          <Text style={epStyles.loginSubtitle}>Nhập email và mật khẩu để truy cập bảng điều khiển</Text>
          <TextInput
            style={epStyles.loginInput}
            value={loginEmail}
            onChangeText={setLoginEmail}
            placeholder="Email của bạn"
            placeholderTextColor={colors.textSecondary}
            keyboardType="email-address"
            autoCapitalize="none"
          />
          <TextInput
            style={epStyles.loginInput}
            value={loginPassword}
            onChangeText={setLoginPassword}
            placeholder="Mật khẩu"
            placeholderTextColor={colors.textSecondary}
            secureTextEntry
            autoCapitalize="none"
          />
          <TouchableOpacity style={[epStyles.loginButton, logging && { opacity: 0.7 }]} onPress={handleLogin} disabled={logging}>
            {logging ? <ActivityIndicator size="small" color="#fff" /> : <Text style={epStyles.loginButtonText}>Đăng nhập</Text>}
          </TouchableOpacity>
          <TouchableOpacity style={epStyles.emailListButton} onPress={() => setShowEmailList(true)}>
            <IconSymbol ios_icon_name="list.bullet" android_material_icon_name="list" size={18} color={colors.primary} />
            <Text style={epStyles.emailListButtonText}>Xem danh sách email chuyên gia</Text>
          </TouchableOpacity>
          <Text style={{ fontSize: 12, color: colors.textSecondary, marginTop: 12, textAlign: 'center' }}>
            Mật khẩu mặc định: <Text style={{ fontWeight: '700', color: colors.text }}>Expert@123</Text>
          </Text>
        </View>
      ) : (
        <ScrollView>
          {/* Expert Info */}
          <View style={epStyles.expertInfo}>
            <View style={epStyles.expertAvatar}><Text style={{ fontSize: 28, fontWeight: 'bold', color: '#fff' }}>{expert.name.charAt(0)}</Text></View>
            <View style={{ flex: 1 }}>
              <Text style={epStyles.expertName}>{expert.name}</Text>
              <Text style={{ fontSize: 14, color: colors.primary }}>{expert.specialty}</Text>
              <Text style={{ fontSize: 13, color: colors.textSecondary }}>{expert.location}</Text>
            </View>
            <TouchableOpacity onPress={handleLogout} style={{ padding: 8 }}>
              <Text style={{ color: colors.danger, fontSize: 14 }}>Đăng xuất</Text>
            </TouchableOpacity>
          </View>

          {/* Dashboard Stats */}
          {loading ? (
            <View style={{ padding: 24, alignItems: 'center' }}><ActivityIndicator size="large" color={colors.primary} /></View>
          ) : dashboard ? (
            <View style={epStyles.statsRow}>
              <View style={epStyles.statCard}>
                <Text style={epStyles.statValue}>{dashboard.total}</Text>
                <Text style={epStyles.statLabel}>Tổng yêu cầu</Text>
              </View>
              <View style={epStyles.statCard}>
                <Text style={[epStyles.statValue, { color: colors.warning }]}>{dashboard.pending}</Text>
                <Text style={epStyles.statLabel}>Chờ xử lý</Text>
              </View>
              <View style={epStyles.statCard}>
                <Text style={[epStyles.statValue, { color: colors.primary }]}>{dashboard.accepted}</Text>
                <Text style={epStyles.statLabel}>Đã chấp nhận</Text>
              </View>
            </View>
          ) : null}

          {/* Tabs */}
          <View style={epStyles.tabRow}>
            <TouchableOpacity style={[epStyles.tab, activeTab === 'pending' && epStyles.tabActive]} onPress={() => setActiveTab('pending')}>
              <Text style={[epStyles.tabText, activeTab === 'pending' && epStyles.tabTextActive]}>Yêu cầu mới ({requests.filter(r => r.status === 'pending').length})</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[epStyles.tab, activeTab === 'accepted' && epStyles.tabActive]} onPress={() => setActiveTab('accepted')}>
              <Text style={[epStyles.tabText, activeTab === 'accepted' && epStyles.tabTextActive]}>Đang tư vấn ({requests.filter(r => r.status === 'accepted').length})</Text>
            </TouchableOpacity>
          </View>

          {/* Requests List */}
          {filteredRequests.length === 0 ? (
            <View style={{ padding: 32, alignItems: 'center' }}>
              <Text style={{ color: colors.textSecondary, fontSize: 16 }}>Không có yêu cầu nào</Text>
            </View>
          ) : (
            filteredRequests.map(req => (
              <View key={req.id} style={epStyles.requestCard}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
                  <Text style={epStyles.requestFarmer}>{req.farmerName || 'Nông dân'}</Text>
                  <Text style={{ fontSize: 12, color: colors.textSecondary }}>{new Date(req.createdAt).toLocaleDateString('vi-VN')}</Text>
                </View>
                <Text style={epStyles.requestSubject}>{req.subject}</Text>
                <Text style={epStyles.requestMessage} numberOfLines={3}>{req.message}</Text>
                <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
                  <View style={epStyles.methodBadge}><Text style={{ fontSize: 12, color: colors.primary }}>{req.contactMethod}</Text></View>
                  {req.preferredTime ? <View style={epStyles.methodBadge}><Text style={{ fontSize: 12, color: colors.textSecondary }}>{req.preferredTime}</Text></View> : null}
                </View>
                {req.farmerPhone ? <Text style={{ fontSize: 13, color: colors.textSecondary, marginTop: 6 }}>📞 {req.farmerPhone}</Text> : null}
                {req.farmerEmail ? <Text style={{ fontSize: 13, color: colors.textSecondary }}>✉️ {req.farmerEmail}</Text> : null}
                {activeTab === 'pending' ? (
                  <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
                    <TouchableOpacity style={[epStyles.actionBtn, { backgroundColor: colors.danger }]} onPress={() => handleUpdateStatus(req.id, 'rejected')}>
                      <Text style={{ color: '#fff', fontWeight: '600', fontSize: 14 }}>Từ chối</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={[epStyles.actionBtn, { backgroundColor: colors.primary, flex: 1 }]} onPress={() => handleUpdateStatus(req.id, 'accepted')}>
                      <Text style={{ color: '#fff', fontWeight: '600', fontSize: 14 }}>Chấp nhận</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <TouchableOpacity style={[epStyles.actionBtn, { backgroundColor: colors.primary, marginTop: 12 }]} onPress={() => handleUpdateStatus(req.id, 'completed')}>
                    <Text style={{ color: '#fff', fontWeight: '600', fontSize: 14 }}>Hoàn thành</Text>
                  </TouchableOpacity>
                )}
              </View>
            ))
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const epStyles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.border, backgroundColor: colors.card },
  backBtn: { width: 40, height: 40, justifyContent: 'center', alignItems: 'center' },
  headerTitle: { fontSize: 18, fontWeight: '700', color: colors.text },
  loginContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32 },
  loginTitle: { fontSize: 24, fontWeight: '700', color: colors.text, marginTop: 16, marginBottom: 8 },
  loginSubtitle: { fontSize: 16, color: colors.textSecondary, textAlign: 'center', marginBottom: 32 },
  loginInput: { width: '100%', backgroundColor: colors.card, borderRadius: 12, padding: 16, fontSize: 16, color: colors.text, borderWidth: 1, borderColor: colors.border, marginBottom: 16 },
  loginButton: { width: '100%', backgroundColor: colors.primary, borderRadius: 12, padding: 18, alignItems: 'center' },
  loginButtonText: { fontSize: 18, fontWeight: '700', color: '#ffffff' },
  emailListButton: { flexDirection: 'row', alignItems: 'center', marginTop: 16, paddingHorizontal: 20, paddingVertical: 12, borderRadius: 20, borderWidth: 1, borderColor: colors.primary },
  emailListButtonText: { fontSize: 14, color: colors.primary, marginLeft: 8, fontWeight: '600' },
  expertInfo: { flexDirection: 'row', alignItems: 'center', padding: 16, backgroundColor: colors.card, borderBottomWidth: 1, borderBottomColor: colors.border },
  expertAvatar: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.primary, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  expertName: { fontSize: 18, fontWeight: '700', color: colors.text, marginBottom: 2 },
  statsRow: { flexDirection: 'row', padding: 16, gap: 12 },
  statCard: { flex: 1, backgroundColor: colors.card, borderRadius: 12, padding: 16, alignItems: 'center', borderWidth: 1, borderColor: colors.border },
  statValue: { fontSize: 28, fontWeight: '700', color: colors.text },
  statLabel: { fontSize: 12, color: colors.textSecondary, marginTop: 4, textAlign: 'center' },
  tabRow: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: colors.border },
  tab: { flex: 1, paddingVertical: 14, alignItems: 'center' },
  tabActive: { borderBottomWidth: 2, borderBottomColor: colors.primary },
  tabText: { fontSize: 14, color: colors.textSecondary, fontWeight: '500' },
  tabTextActive: { color: colors.primary, fontWeight: '700' },
  requestCard: { backgroundColor: colors.card, margin: 16, marginBottom: 0, borderRadius: 12, padding: 16, borderWidth: 1, borderColor: colors.border },
  requestFarmer: { fontSize: 16, fontWeight: '700', color: colors.text },
  requestSubject: { fontSize: 15, fontWeight: '600', color: colors.text, marginBottom: 6 },
  requestMessage: { fontSize: 14, color: colors.textSecondary, lineHeight: 20 },
  methodBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, backgroundColor: colors.background, borderWidth: 1, borderColor: colors.border },
  actionBtn: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 8, alignItems: 'center' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', alignItems: 'center', padding: 24 },
  modalBox: { backgroundColor: colors.card, borderRadius: 16, padding: 24, width: '100%', maxWidth: 400, borderWidth: 1, borderColor: colors.border },
  modalTitle: { fontSize: 20, fontWeight: '700', color: colors.text, marginBottom: 12 },
  modalMessage: { fontSize: 16, color: colors.textSecondary, lineHeight: 24, marginBottom: 20 },
  modalButton: { backgroundColor: colors.primary, borderRadius: 10, padding: 14, alignItems: 'center' },
  modalButtonText: { fontSize: 16, fontWeight: '600', color: '#ffffff' },
  emailItem: { flexDirection: 'row', alignItems: 'center', padding: 16, borderBottomWidth: 1, borderBottomColor: colors.border },
  emailName: { fontSize: 16, fontWeight: '700', color: colors.text, marginBottom: 2 },
  emailSpecialty: { fontSize: 14, color: colors.primary, marginBottom: 2 },
  emailAddress: { fontSize: 13, color: colors.textSecondary },
});

export default function ProfileScreen() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<ApiUser | null>(null);
  const [consultationCount, setConsultationCount] = useState(0);
  const [contactRequestCount, setContactRequestCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [editModal, setEditModal] = useState(false);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [errorModal, setErrorModal] = useState<{ visible: boolean; message: string }>({ visible: false, message: '' });
  const [successModal, setSuccessModal] = useState<{ visible: boolean; message: string }>({ visible: false, message: '' });
  const [showExpertPanel, setShowExpertPanel] = useState(false);

  useEffect(() => {
    console.log('ProfileScreen mounted');
    loadUserData();
  }, []);

  function showError(message: string) {
    setErrorModal({ visible: true, message });
  }

  function showSuccess(message: string) {
    setSuccessModal({ visible: true, message });
  }

  async function loadUserData() {
    try {
      setLoading(true);
      const userId = await getCurrentUserId();
      if (!userId) {
        setLoading(false);
        return;
      }

      // Load from cache first
      const cached = await getCurrentUserData();
      if (cached) setCurrentUser(cached);

      // Refresh from backend
      try {
        console.log('[API] Loading user profile:', userId);
        const user = await apiGetUser(userId);
        setCurrentUser(user);
        await saveCurrentUserData(user);

        // Load consultation count
        const consultations = await apiGetConsultations(userId);
        setConsultationCount(consultations.length);

        // Load contact request count
        const contactRequests = await apiGetContactRequests(userId);
        setContactRequestCount(contactRequests.length);
      } catch (err) {
        console.warn('[API] Could not refresh user data:', err);
      }
    } catch (error) {
      console.error('Error loading user data:', error);
    } finally {
      setLoading(false);
    }
  }

  function openEditModal() {
    setEditName(currentUser?.name || '');
    setEditPhone(currentUser?.phone || '');
    setEditEmail(currentUser?.email || '');
    setEditModal(true);
  }

  async function handleSaveProfile() {
    if (!editName.trim()) {
      showError('Vui lòng nhập tên của bạn');
      return;
    }
    const userId = await getCurrentUserId();
    if (!userId) return;

    try {
      setSaving(true);
      console.log('[API] Updating user profile:', userId);
      const updated = await apiUpdateUser(userId, {
        name: editName.trim(),
        phone: editPhone.trim() || undefined,
        email: editEmail.trim() || undefined,
      });
      setCurrentUser(updated);
      await saveCurrentUserData(updated);
      setEditModal(false);
      showSuccess('Cập nhật thông tin thành công!');
    } catch (error) {
      console.error('Error updating profile:', error);
      showError('Không thể cập nhật thông tin. Vui lòng thử lại.');
    } finally {
      setSaving(false);
    }
  }

  async function handleSeedExperts() {
    try {
      setSeeding(true);
      console.log('[API] Seeding expert data...');
      const result = await apiSeedExperts();
      showSuccess(`Đã tạo ${result.count} chuyên gia thành công! Bạn có thể đăng nhập với email của họ.`);
    } catch (error: any) {
      console.error('Error seeding experts:', error);
      showError(error.message || 'Không thể tạo dữ liệu chuyên gia. Vui lòng thử lại.');
    } finally {
      setSeeding(false);
    }
  }

  const userName = currentUser?.name || 'Người dùng';
  const userPhone = currentUser?.phone || 'Chưa cập nhật';
  const userEmail = currentUser?.email || 'Chưa cập nhật';

  if (showExpertPanel) {
    return (
      <>
        <Stack.Screen options={{ headerShown: false }} />
        <ExpertPanelScreen onClose={() => setShowExpertPanel(false)} />
      </>
    );
  }

  if (loading && !currentUser) {
    return (
      <>
        <Stack.Screen options={{ title: 'Cá nhân', headerShown: false }} />
        <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </>
    );
  }

  return (
    <>
      <Stack.Screen options={{ title: 'Cá nhân', headerShown: false }} />

      {/* Error Modal */}
      <Modal visible={errorModal.visible} transparent animationType="fade" onRequestClose={() => setErrorModal({ visible: false, message: '' })}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>Thông báo</Text>
            <Text style={styles.modalMessage}>{errorModal.message}</Text>
            <TouchableOpacity style={styles.modalButton} onPress={() => setErrorModal({ visible: false, message: '' })}>
              <Text style={styles.modalButtonText}>Đóng</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Success Modal */}
      <Modal visible={successModal.visible} transparent animationType="fade" onRequestClose={() => setSuccessModal({ visible: false, message: '' })}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={[styles.modalTitle, { color: colors.primary }]}>✓ Thành công</Text>
            <Text style={styles.modalMessage}>{successModal.message}</Text>
            <TouchableOpacity style={styles.modalButton} onPress={() => setSuccessModal({ visible: false, message: '' })}>
              <Text style={styles.modalButtonText}>Đóng</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Edit Profile Modal */}
      <Modal visible={editModal} transparent animationType="slide" onRequestClose={() => setEditModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalBox, { maxHeight: '80%' }]}>
            <Text style={styles.modalTitle}>Chỉnh sửa thông tin</Text>

            <Text style={styles.inputLabel}>Tên *</Text>
            <TextInput
              style={styles.editInput}
              value={editName}
              onChangeText={setEditName}
              placeholder="Tên của bạn"
              placeholderTextColor={colors.textSecondary}
            />

            <Text style={styles.inputLabel}>Số điện thoại</Text>
            <TextInput
              style={styles.editInput}
              value={editPhone}
              onChangeText={setEditPhone}
              placeholder="Số điện thoại"
              placeholderTextColor={colors.textSecondary}
              keyboardType="phone-pad"
            />

            <Text style={styles.inputLabel}>Email</Text>
            <TextInput
              style={styles.editInput}
              value={editEmail}
              onChangeText={setEditEmail}
              placeholder="Email"
              placeholderTextColor={colors.textSecondary}
              keyboardType="email-address"
              autoCapitalize="none"
            />

            <View style={{ flexDirection: 'row', gap: 12, marginTop: 8 }}>
              <TouchableOpacity style={[styles.modalButton, { flex: 1, backgroundColor: colors.border }]} onPress={() => setEditModal(false)}>
                <Text style={[styles.modalButtonText, { color: colors.text }]}>Hủy</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.modalButton, { flex: 1 }, saving && { opacity: 0.7 }]} onPress={handleSaveProfile} disabled={saving}>
                {saving ? <ActivityIndicator size="small" color="#fff" /> : <Text style={styles.modalButtonText}>Lưu</Text>}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <IconSymbol
            ios_icon_name="person.circle.fill"
            android_material_icon_name="account-circle"
            size={80}
            color={colors.primary}
          />
          <Text style={styles.userName}>{userName}</Text>
          <TouchableOpacity style={styles.editButton} onPress={openEditModal}>
            <IconSymbol ios_icon_name="pencil" android_material_icon_name="edit" size={18} color={colors.primary} />
            <Text style={styles.editButtonText}>Chỉnh sửa</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Thông tin cá nhân</Text>

          <View style={styles.infoCard}>
            <IconSymbol ios_icon_name="person.fill" android_material_icon_name="person" size={24} color={colors.primary} />
            <View style={styles.infoContent}>
              <Text style={styles.infoLabel}>Tên</Text>
              <Text style={styles.infoValue}>{userName}</Text>
            </View>
          </View>

          <View style={styles.infoCard}>
            <IconSymbol ios_icon_name="phone.fill" android_material_icon_name="phone" size={24} color={colors.primary} />
            <View style={styles.infoContent}>
              <Text style={styles.infoLabel}>Số điện thoại</Text>
              <Text style={styles.infoValue}>{userPhone}</Text>
            </View>
          </View>

          <View style={styles.infoCard}>
            <IconSymbol ios_icon_name="envelope.fill" android_material_icon_name="email" size={24} color={colors.primary} />
            <View style={styles.infoContent}>
              <Text style={styles.infoLabel}>Email</Text>
              <Text style={styles.infoValue}>{userEmail}</Text>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Hoạt động</Text>

          <View style={styles.statsRow}>
            <View style={styles.statCard}>
              <IconSymbol ios_icon_name="message.fill" android_material_icon_name="chat" size={32} color={colors.primary} />
              <View style={styles.statContent}>
                <Text style={styles.statValue}>{consultationCount}</Text>
                <Text style={styles.statLabel}>Tư vấn AI</Text>
              </View>
            </View>

            <View style={styles.statCard}>
              <IconSymbol ios_icon_name="person.2.fill" android_material_icon_name="group" size={32} color={colors.primary} />
              <View style={styles.statContent}>
                <Text style={styles.statValue}>{contactRequestCount}</Text>
                <Text style={styles.statLabel}>Liên hệ chuyên gia</Text>
              </View>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Tính năng</Text>

          <TouchableOpacity style={styles.featureCard} onPress={() => router.push('/(tabs)/(home)')}>
            <IconSymbol ios_icon_name="doc.text.fill" android_material_icon_name="description" size={24} color={colors.primary} />
            <Text style={styles.featureText}>Quản lý thông tin ruộng</Text>
            <IconSymbol ios_icon_name="chevron.right" android_material_icon_name="chevron-right" size={20} color={colors.textSecondary} />
          </TouchableOpacity>

          <TouchableOpacity style={styles.featureCard} onPress={() => router.push('/(tabs)/(home)')}>
            <IconSymbol ios_icon_name="person.2.fill" android_material_icon_name="group" size={24} color={colors.primary} />
            <Text style={styles.featureText}>Danh sách chuyên gia</Text>
            <IconSymbol ios_icon_name="chevron.right" android_material_icon_name="chevron-right" size={20} color={colors.textSecondary} />
          </TouchableOpacity>

          <TouchableOpacity style={styles.featureCard} onPress={() => setShowExpertPanel(true)}>
            <IconSymbol ios_icon_name="chart.bar.fill" android_material_icon_name="bar-chart" size={24} color={colors.primary} />
            <Text style={styles.featureText}>Bảng điều khiển chuyên gia</Text>
            <IconSymbol ios_icon_name="chevron.right" android_material_icon_name="chevron-right" size={20} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Quản trị</Text>

          <TouchableOpacity 
            style={[styles.featureCard, seeding && { opacity: 0.7 }]} 
            onPress={handleSeedExperts}
            disabled={seeding}
          >
            <IconSymbol ios_icon_name="person.3.fill" android_material_icon_name="group-add" size={24} color={colors.primary} />
            {seeding ? (
              <ActivityIndicator size="small" color={colors.primary} style={{ marginLeft: 16 }} />
            ) : (
              <Text style={styles.featureText}>Tạo dữ liệu chuyên gia (Seed)</Text>
            )}
            {!seeding && <IconSymbol ios_icon_name="chevron.right" android_material_icon_name="chevron-right" size={20} color={colors.textSecondary} />}
          </TouchableOpacity>
        </View>
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    padding: 16,
    paddingTop: 60,
  },
  header: {
    alignItems: 'center',
    marginBottom: 32,
  },
  userName: {
    fontSize: 28,
    fontWeight: 'bold',
    color: colors.text,
    marginTop: 16,
  },
  section: {
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 16,
  },
  infoCard: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  infoContent: {
    marginLeft: 16,
    flex: 1,
  },
  infoLabel: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 4,
  },
  infoValue: {
    fontSize: 16,
    color: colors.text,
    fontWeight: '500',
  },
  statCard: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    flex: 1,
  },
  statContent: {
    marginLeft: 20,
  },
  statValue: {
    fontSize: 32,
    fontWeight: 'bold',
    color: colors.primary,
  },
  statLabel: {
    fontSize: 16,
    color: colors.textSecondary,
    marginTop: 4,
  },
  featureCard: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  featureText: {
    fontSize: 16,
    color: colors.text,
    marginLeft: 16,
    flex: 1,
  },
  editButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  editButtonText: {
    color: colors.primary,
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 6,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalBox: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 24,
    width: '100%',
    maxWidth: 400,
    borderWidth: 1,
    borderColor: colors.border,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 12,
  },
  modalMessage: {
    fontSize: 16,
    color: colors.textSecondary,
    lineHeight: 24,
    marginBottom: 20,
  },
  modalButton: {
    backgroundColor: colors.primary,
    borderRadius: 10,
    padding: 14,
    alignItems: 'center',
  },
  modalButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
  },
  inputLabel: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 6,
    marginTop: 12,
  },
  editInput: {
    backgroundColor: colors.background,
    borderRadius: 10,
    padding: 12,
    fontSize: 16,
    color: colors.text,
    borderWidth: 1,
    borderColor: colors.border,
  },
});
