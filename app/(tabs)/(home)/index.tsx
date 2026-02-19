
import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, ActivityIndicator, Modal, FlatList, SafeAreaView } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { colors, commonStyles } from '@/styles/commonStyles';
import { IconSymbol } from '@/components/IconSymbol';
import {
  saveCurrentUserId,
  getCurrentUserId,
  saveCurrentUserData,
  getCurrentUserData,
  apiCreateOrUpdateUser,
  apiGetUser,
  apiGetExperts,
  apiCreateContactRequest,
  apiCreateFarmerProfile,
  apiGetFarmerProfile,
  apiUpdateFarmerProfile,
  ApiUser,
  ApiExpert,
  ApiFarmerProfile,
} from '@/utils/storage';

// ─── Experts Screen Component ─────────────────────────────────────────────────
const SPECIALTIES = ['Tất cả', 'Xâm nhập mặn', 'Sâu bệnh lúa', 'Dinh dưỡng đất', 'Thủy lợi', 'Lúa-Tôm', 'Cây ăn trái', 'Bệnh cây'];
const CONTACT_METHODS = ['Nhắn tin', 'Video call', 'Điện thoại'];

function ExpertsScreen({ onClose, userId }: { onClose: () => void; userId: string | null }) {
  const [experts, setExperts] = useState<ApiExpert[]>([]);
  const [filteredExperts, setFilteredExperts] = useState<ApiExpert[]>([]);
  const [selectedSpecialty, setSelectedSpecialty] = useState('Tất cả');
  const [loading, setLoading] = useState(true);
  const [contactModal, setContactModal] = useState<{ visible: boolean; expert: ApiExpert | null }>({ visible: false, expert: null });
  const [contactSubject, setContactSubject] = useState('');
  const [contactMessage, setContactMessage] = useState('');
  const [contactMethod, setContactMethod] = useState('Nhắn tin');
  const [preferredTime, setPreferredTime] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [infoModal, setInfoModal] = useState<{ visible: boolean; message: string; isSuccess?: boolean }>({ visible: false, message: '' });

  const loadExperts = useCallback(async () => {
    try {
      setLoading(true);
      console.log('[API] Loading experts...');
      const data = await apiGetExperts();
      setExperts(data);
      setFilteredExperts(data);
    } catch (error) {
      console.error('Error loading experts:', error);
      setInfoModal({ visible: true, message: 'Không thể tải danh sách chuyên gia. Vui lòng thử lại.' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadExperts(); }, [loadExperts]);
  useEffect(() => {
    if (selectedSpecialty === 'Tất cả') setFilteredExperts(experts);
    else setFilteredExperts(experts.filter(e => e.specialty.includes(selectedSpecialty)));
  }, [selectedSpecialty, experts]);

  function openContactModal(expert: ApiExpert) {
    setContactModal({ visible: true, expert });
    setContactSubject(''); setContactMessage(''); setContactMethod('Nhắn tin'); setPreferredTime('');
  }

  async function handleSubmitContact() {
    if (!contactSubject.trim()) { setInfoModal({ visible: true, message: 'Vui lòng nhập chủ đề liên hệ' }); return; }
    if (!contactMessage.trim()) { setInfoModal({ visible: true, message: 'Vui lòng nhập nội dung tin nhắn' }); return; }
    if (!userId) { setInfoModal({ visible: true, message: 'Không tìm thấy thông tin người dùng.' }); return; }
    if (!contactModal.expert) return;
    try {
      setSubmitting(true);
      console.log('[API] Creating contact request for expert:', contactModal.expert.id);
      await apiCreateContactRequest({ userId, expertId: contactModal.expert.id, subject: contactSubject.trim(), message: contactMessage.trim(), contactMethod, preferredTime: preferredTime.trim() || undefined });
      setContactModal({ visible: false, expert: null });
      setInfoModal({ visible: true, message: `Đã gửi yêu cầu liên hệ đến ${contactModal.expert.name}. Chuyên gia sẽ phản hồi sớm nhất có thể.`, isSuccess: true });
    } catch (error) {
      console.error('Error creating contact request:', error);
      setInfoModal({ visible: true, message: 'Không thể gửi yêu cầu. Vui lòng thử lại.' });
    } finally {
      setSubmitting(false);
    }
  }

  function formatPrice(price: number | null) {
    if (!price) return 'Liên hệ';
    return new Intl.NumberFormat('vi-VN').format(price) + ' đ/buổi';
  }

  return (
    <SafeAreaView style={expertStyles.container}>
      {/* Header */}
      <View style={expertStyles.header}>
        <TouchableOpacity onPress={onClose} style={expertStyles.backBtn}>
          <IconSymbol ios_icon_name="chevron.left" android_material_icon_name="chevron-left" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={expertStyles.headerTitle}>Chuyên gia nông nghiệp</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* Info Modal */}
      <Modal visible={infoModal.visible} transparent animationType="fade" onRequestClose={() => setInfoModal({ visible: false, message: '' })}>
        <View style={expertStyles.modalOverlay}>
          <View style={expertStyles.modalBox}>
            <Text style={[expertStyles.modalTitle, infoModal.isSuccess && { color: colors.primary }]}>{infoModal.isSuccess ? '✓ Thành công' : 'Thông báo'}</Text>
            <Text style={expertStyles.modalMessage}>{infoModal.message}</Text>
            <TouchableOpacity style={expertStyles.modalButton} onPress={() => setInfoModal({ visible: false, message: '' })}>
              <Text style={expertStyles.modalButtonText}>Đóng</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Contact Modal */}
      <Modal visible={contactModal.visible} transparent animationType="slide" onRequestClose={() => setContactModal({ visible: false, expert: null })}>
        <View style={expertStyles.modalOverlay}>
          <ScrollView style={{ width: '100%' }} contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 24 }}>
            <View style={expertStyles.modalBox}>
              <Text style={expertStyles.modalTitle}>Liên hệ {contactModal.expert?.name}</Text>
              <Text style={{ fontSize: 14, color: colors.primary, marginBottom: 16 }}>{contactModal.expert?.specialty}</Text>
              <Text style={expertStyles.inputLabel}>Phương thức liên hệ</Text>
              <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap', marginBottom: 4 }}>
                {CONTACT_METHODS.map(m => (
                  <TouchableOpacity key={m} style={[expertStyles.methodPill, contactMethod === m && expertStyles.methodPillActive]} onPress={() => setContactMethod(m)}>
                    <Text style={[expertStyles.methodPillText, contactMethod === m && { color: '#fff', fontWeight: '600' }]}>{m}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <Text style={expertStyles.inputLabel}>Chủ đề *</Text>
              <TextInput style={expertStyles.editInput} value={contactSubject} onChangeText={setContactSubject} placeholder="Vd: Tư vấn về xâm nhập mặn" placeholderTextColor={colors.textSecondary} />
              <Text style={expertStyles.inputLabel}>Nội dung *</Text>
              <TextInput style={[expertStyles.editInput, { height: 100, textAlignVertical: 'top' }]} value={contactMessage} onChangeText={setContactMessage} placeholder="Mô tả vấn đề của bạn..." placeholderTextColor={colors.textSecondary} multiline />
              <Text style={expertStyles.inputLabel}>Thời gian mong muốn</Text>
              <TextInput style={expertStyles.editInput} value={preferredTime} onChangeText={setPreferredTime} placeholder="Vd: Buổi sáng, 8-10h" placeholderTextColor={colors.textSecondary} />
              <View style={{ flexDirection: 'row', gap: 12, marginTop: 16 }}>
                <TouchableOpacity style={[expertStyles.modalButton, { flex: 1, backgroundColor: colors.border }]} onPress={() => setContactModal({ visible: false, expert: null })}>
                  <Text style={[expertStyles.modalButtonText, { color: colors.text }]}>Hủy</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[expertStyles.modalButton, { flex: 1 }, submitting && { opacity: 0.7 }]} onPress={handleSubmitContact} disabled={submitting}>
                  {submitting ? <ActivityIndicator size="small" color="#fff" /> : <Text style={expertStyles.modalButtonText}>Gửi yêu cầu</Text>}
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>
        </View>
      </Modal>

      {/* Specialty Filter */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ maxHeight: 56, borderBottomWidth: 1, borderBottomColor: colors.border }} contentContainerStyle={{ paddingHorizontal: 16, paddingVertical: 10, gap: 8 }}>
        {SPECIALTIES.map(s => (
          <TouchableOpacity key={s} style={[expertStyles.filterPill, selectedSpecialty === s && expertStyles.filterPillActive]} onPress={() => setSelectedSpecialty(s)}>
            <Text style={[expertStyles.filterPillText, selectedSpecialty === s && { color: '#fff' }]}>{s}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {loading ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={{ color: colors.textSecondary, marginTop: 12 }}>Đang tải...</Text>
        </View>
      ) : (
        <FlatList
          data={filteredExperts}
          keyExtractor={item => item.id}
          contentContainerStyle={{ padding: 16 }}
          renderItem={({ item }) => (
            <View style={expertStyles.expertCard}>
              <View style={{ flexDirection: 'row', marginBottom: 12 }}>
                <View style={expertStyles.expertAvatar}><Text style={{ fontSize: 22, fontWeight: 'bold', color: '#fff' }}>{item.name.charAt(0)}</Text></View>
                <View style={{ flex: 1 }}>
                  <Text style={expertStyles.expertName}>{item.name}</Text>
                  <Text style={{ fontSize: 14, color: colors.primary, fontWeight: '500', marginBottom: 4 }}>{item.specialty}</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <IconSymbol ios_icon_name="location.fill" android_material_icon_name="location-on" size={14} color={colors.textSecondary} />
                    <Text style={{ fontSize: 13, color: colors.textSecondary, marginLeft: 4 }}>{item.location || 'N/A'}</Text>
                  </View>
                </View>
              </View>
              <View style={{ flexDirection: 'row', gap: 16, paddingVertical: 10, borderTopWidth: 1, borderBottomWidth: 1, borderColor: colors.border, marginBottom: 10 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  <IconSymbol ios_icon_name="star.fill" android_material_icon_name="star" size={16} color="#f59e0b" />
                  <Text style={{ fontSize: 13, color: colors.textSecondary }}>{parseFloat(item.ratingAvg).toFixed(1)}</Text>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  <IconSymbol ios_icon_name="clock.fill" android_material_icon_name="schedule" size={16} color={colors.textSecondary} />
                  <Text style={{ fontSize: 13, color: colors.textSecondary }}>{item.experienceYears} năm</Text>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  <IconSymbol ios_icon_name="person.fill" android_material_icon_name="person" size={16} color={colors.textSecondary} />
                  <Text style={{ fontSize: 13, color: colors.textSecondary }}>{item.totalConsultations} tư vấn</Text>
                </View>
              </View>
              {item.bio ? <Text style={{ fontSize: 14, color: colors.textSecondary, lineHeight: 20, marginBottom: 12 }} numberOfLines={2}>{item.bio}</Text> : null}
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text style={{ fontSize: 16, fontWeight: '700', color: colors.primary }}>{formatPrice(item.pricePerSession)}</Text>
                <TouchableOpacity style={expertStyles.contactButton} onPress={() => openContactModal(item)}>
                  <Text style={{ color: '#fff', fontSize: 15, fontWeight: '600' }}>Liên hệ</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
          ListEmptyComponent={<View style={{ alignItems: 'center', paddingTop: 60 }}><Text style={{ color: colors.textSecondary, fontSize: 16 }}>Không tìm thấy chuyên gia</Text></View>}
        />
      )}
    </SafeAreaView>
  );
}

const expertStyles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.border, backgroundColor: colors.card },
  backBtn: { width: 40, height: 40, justifyContent: 'center', alignItems: 'center' },
  headerTitle: { fontSize: 18, fontWeight: '700', color: colors.text },
  filterPill: { paddingHorizontal: 16, paddingVertical: 6, borderRadius: 20, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, marginRight: 8 },
  filterPillActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  filterPillText: { fontSize: 14, color: colors.textSecondary, fontWeight: '500' },
  expertCard: { backgroundColor: colors.card, borderRadius: 16, padding: 16, marginBottom: 16, borderWidth: 1, borderColor: colors.border },
  expertAvatar: { width: 52, height: 52, borderRadius: 26, backgroundColor: colors.primary, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  expertName: { fontSize: 18, fontWeight: '700', color: colors.text, marginBottom: 2 },
  contactButton: { backgroundColor: colors.primary, paddingHorizontal: 20, paddingVertical: 10, borderRadius: 10 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', alignItems: 'center', padding: 24 },
  modalBox: { backgroundColor: colors.card, borderRadius: 16, padding: 24, width: '100%', maxWidth: 400, borderWidth: 1, borderColor: colors.border },
  modalTitle: { fontSize: 20, fontWeight: '700', color: colors.text, marginBottom: 4 },
  modalMessage: { fontSize: 16, color: colors.textSecondary, lineHeight: 24, marginBottom: 20 },
  modalButton: { backgroundColor: colors.primary, borderRadius: 10, padding: 14, alignItems: 'center' },
  modalButtonText: { fontSize: 16, fontWeight: '600', color: '#ffffff' },
  inputLabel: { fontSize: 14, color: colors.textSecondary, marginBottom: 6, marginTop: 12 },
  editInput: { backgroundColor: colors.background, borderRadius: 10, padding: 12, fontSize: 16, color: colors.text, borderWidth: 1, borderColor: colors.border },
  methodPill: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: colors.background, borderWidth: 1, borderColor: colors.border },
  methodPillActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  methodPillText: { fontSize: 14, color: colors.textSecondary },
});

// ─── Farmer Profile Screen Component ─────────────────────────────────────────
const PROVINCES = ['An Giang', 'Bến Tre', 'Bạc Liêu', 'Cà Mau', 'Cần Thơ', 'Đồng Tháp', 'Hậu Giang', 'Kiên Giang', 'Long An', 'Sóc Trăng', 'Tiền Giang', 'Trà Vinh', 'Vĩnh Long'];
const SOIL_TYPES = ['Phù sa', 'Cát', 'Sét', 'Phèn', 'Mặn'];
const WATER_SOURCES = ['Sông', 'Kênh', 'Mưa', 'Giếng'];
const CROPS_LIST = ['Lúa', 'Tôm', 'Cá', 'Rau', 'Trái cây'];
const PRODUCTION_MODELS = ['Lúa thuần', 'Lúa-Tôm', 'Lúa-Cá', 'Rau màu', 'Cây ăn trái'];

function FarmerProfileScreen({ onClose, userId }: { onClose: () => void; userId: string | null }) {
  const [profile, setProfile] = useState<ApiFarmerProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [province, setProvince] = useState('');
  const [district, setDistrict] = useState('');
  const [area, setArea] = useState('');
  const [salinity, setSalinity] = useState('');
  const [soilType, setSoilType] = useState('');
  const [waterSource, setWaterSource] = useState('');
  const [selectedCrops, setSelectedCrops] = useState<string[]>([]);
  const [productionModel, setProductionModel] = useState('');
  const [seasonsPerYear, setSeasonsPerYear] = useState('');
  const [avgYield, setAvgYield] = useState('');
  const [notes, setNotes] = useState('');
  const [infoModal, setInfoModal] = useState<{ visible: boolean; message: string; isSuccess?: boolean }>({ visible: false, message: '' });

  const loadProfile = useCallback(async () => {
    try {
      setLoading(true);
      console.log('[API] Loading farmer profile for user:', userId);
      const data = await apiGetFarmerProfile(userId!);
      setProfile(data);
      setProvince(data.province || '');
      setDistrict(data.district || '');
      setArea(data.area || '');
      setSalinity(data.salinity || '');
      setSoilType(data.soilType || '');
      setWaterSource(data.waterSource || '');
      setSelectedCrops(Array.isArray(data.crops) ? data.crops : []);
      setProductionModel(data.productionModel || '');
      setSeasonsPerYear(data.seasonsPerYear?.toString() || '');
      setAvgYield(data.avgYield || '');
      setNotes(data.notes || '');
    } catch (error: any) {
      if (error?.message?.includes('404') || error?.message?.includes('not found')) {
        console.log('[API] No farmer profile found, will create new one');
      } else {
        console.error('Error loading farmer profile:', error);
      }
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => { if (userId) loadProfile(); else setLoading(false); }, [userId, loadProfile]);

  function toggleCrop(crop: string) {
    setSelectedCrops(prev => prev.includes(crop) ? prev.filter(c => c !== crop) : [...prev, crop]);
  }

  async function handleSave() {
    if (!userId) { setInfoModal({ visible: true, message: 'Không tìm thấy thông tin người dùng.' }); return; }
    try {
      setSaving(true);
      const data = { province, district, area, salinity, soilType, waterSource, crops: selectedCrops, productionModel, seasonsPerYear: seasonsPerYear ? parseInt(seasonsPerYear) : undefined, avgYield, notes };
      if (profile) {
        console.log('[API] Updating farmer profile for user:', userId);
        const updated = await apiUpdateFarmerProfile(userId, data);
        setProfile(updated);
      } else {
        console.log('[API] Creating farmer profile for user:', userId);
        const created = await apiCreateFarmerProfile({ userId, ...data });
        setProfile(created);
      }
      setInfoModal({ visible: true, message: 'Đã lưu thông tin ruộng thành công!', isSuccess: true });
    } catch (error) {
      console.error('Error saving farmer profile:', error);
      setInfoModal({ visible: true, message: 'Không thể lưu thông tin. Vui lòng thử lại.' });
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <SafeAreaView style={fpStyles.container}>
        <View style={fpStyles.header}>
          <TouchableOpacity onPress={onClose} style={fpStyles.backBtn}><IconSymbol ios_icon_name="chevron.left" android_material_icon_name="chevron-left" size={24} color={colors.text} /></TouchableOpacity>
          <Text style={fpStyles.headerTitle}>Thông tin ruộng</Text>
          <View style={{ width: 40 }} />
        </View>
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={fpStyles.container}>
      <View style={fpStyles.header}>
        <TouchableOpacity onPress={onClose} style={fpStyles.backBtn}><IconSymbol ios_icon_name="chevron.left" android_material_icon_name="chevron-left" size={24} color={colors.text} /></TouchableOpacity>
        <Text style={fpStyles.headerTitle}>Thông tin ruộng</Text>
        <View style={{ width: 40 }} />
      </View>

      <Modal visible={infoModal.visible} transparent animationType="fade" onRequestClose={() => setInfoModal({ visible: false, message: '' })}>
        <View style={fpStyles.modalOverlay}>
          <View style={fpStyles.modalBox}>
            <Text style={[fpStyles.modalTitle, infoModal.isSuccess && { color: colors.primary }]}>{infoModal.isSuccess ? '✓ Thành công' : 'Thông báo'}</Text>
            <Text style={fpStyles.modalMessage}>{infoModal.message}</Text>
            <TouchableOpacity style={fpStyles.modalButton} onPress={() => setInfoModal({ visible: false, message: '' })}>
              <Text style={fpStyles.modalButtonText}>Đóng</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <Text style={fpStyles.sectionTitle}>Vị trí</Text>
        <Text style={fpStyles.label}>Tỉnh/Thành phố</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }} contentContainerStyle={{ gap: 8 }}>
          {PROVINCES.map(p => (
            <TouchableOpacity key={p} style={[fpStyles.pill, province === p && fpStyles.pillActive]} onPress={() => setProvince(p)}>
              <Text style={[fpStyles.pillText, province === p && { color: '#fff' }]}>{p}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
        <Text style={fpStyles.label}>Huyện/Quận</Text>
        <TextInput style={fpStyles.input} value={district} onChangeText={setDistrict} placeholder="Nhập huyện/quận" placeholderTextColor={colors.textSecondary} />

        <Text style={fpStyles.sectionTitle}>Thông tin canh tác</Text>
        <Text style={fpStyles.label}>Diện tích (ha)</Text>
        <TextInput style={fpStyles.input} value={area} onChangeText={setArea} placeholder="Vd: 2.5" placeholderTextColor={colors.textSecondary} keyboardType="decimal-pad" />
        <Text style={fpStyles.label}>Độ mặn (‰)</Text>
        <TextInput style={fpStyles.input} value={salinity} onChangeText={setSalinity} placeholder="Vd: 3.5" placeholderTextColor={colors.textSecondary} keyboardType="decimal-pad" />

        <Text style={fpStyles.label}>Loại đất</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
          {SOIL_TYPES.map(s => (
            <TouchableOpacity key={s} style={[fpStyles.pill, soilType === s && fpStyles.pillActive]} onPress={() => setSoilType(s)}>
              <Text style={[fpStyles.pillText, soilType === s && { color: '#fff' }]}>{s}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={fpStyles.label}>Nguồn nước</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
          {WATER_SOURCES.map(w => (
            <TouchableOpacity key={w} style={[fpStyles.pill, waterSource === w && fpStyles.pillActive]} onPress={() => setWaterSource(w)}>
              <Text style={[fpStyles.pillText, waterSource === w && { color: '#fff' }]}>{w}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={fpStyles.label}>Cây trồng/Vật nuôi</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
          {CROPS_LIST.map(c => (
            <TouchableOpacity key={c} style={[fpStyles.pill, selectedCrops.includes(c) && fpStyles.pillActive]} onPress={() => toggleCrop(c)}>
              <Text style={[fpStyles.pillText, selectedCrops.includes(c) && { color: '#fff' }]}>{c}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={fpStyles.label}>Mô hình sản xuất</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
          {PRODUCTION_MODELS.map(m => (
            <TouchableOpacity key={m} style={[fpStyles.pill, productionModel === m && fpStyles.pillActive]} onPress={() => setProductionModel(m)}>
              <Text style={[fpStyles.pillText, productionModel === m && { color: '#fff' }]}>{m}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={fpStyles.label}>Số vụ/năm</Text>
        <TextInput style={fpStyles.input} value={seasonsPerYear} onChangeText={setSeasonsPerYear} placeholder="Vd: 3" placeholderTextColor={colors.textSecondary} keyboardType="number-pad" />
        <Text style={fpStyles.label}>Năng suất trung bình (tấn/ha)</Text>
        <TextInput style={fpStyles.input} value={avgYield} onChangeText={setAvgYield} placeholder="Vd: 5.5" placeholderTextColor={colors.textSecondary} keyboardType="decimal-pad" />
        <Text style={fpStyles.label}>Ghi chú</Text>
        <TextInput style={[fpStyles.input, { height: 80, textAlignVertical: 'top' }]} value={notes} onChangeText={setNotes} placeholder="Thông tin thêm về ruộng của bạn..." placeholderTextColor={colors.textSecondary} multiline />

        <TouchableOpacity style={[fpStyles.saveButton, saving && { opacity: 0.7 }]} onPress={handleSave} disabled={saving}>
          {saving ? <ActivityIndicator size="small" color="#fff" /> : <Text style={fpStyles.saveButtonText}>Lưu thông tin ruộng</Text>}
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const fpStyles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.border, backgroundColor: colors.card },
  backBtn: { width: 40, height: 40, justifyContent: 'center', alignItems: 'center' },
  headerTitle: { fontSize: 18, fontWeight: '700', color: colors.text },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: colors.text, marginTop: 16, marginBottom: 12 },
  label: { fontSize: 14, color: colors.textSecondary, marginBottom: 6 },
  input: { backgroundColor: colors.card, borderRadius: 10, padding: 12, fontSize: 16, color: colors.text, borderWidth: 1, borderColor: colors.border, marginBottom: 12 },
  pill: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  pillActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  pillText: { fontSize: 14, color: colors.textSecondary },
  saveButton: { backgroundColor: colors.primary, borderRadius: 12, padding: 18, alignItems: 'center', marginTop: 16, marginBottom: 32 },
  saveButtonText: { fontSize: 18, fontWeight: '700', color: '#ffffff' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', alignItems: 'center', padding: 24 },
  modalBox: { backgroundColor: colors.card, borderRadius: 16, padding: 24, width: '100%', maxWidth: 400, borderWidth: 1, borderColor: colors.border },
  modalTitle: { fontSize: 20, fontWeight: '700', color: colors.text, marginBottom: 12 },
  modalMessage: { fontSize: 16, color: colors.textSecondary, lineHeight: 24, marginBottom: 20 },
  modalButton: { backgroundColor: colors.primary, borderRadius: 10, padding: 14, alignItems: 'center' },
  modalButtonText: { fontSize: 16, fontWeight: '600', color: '#ffffff' },
});

export default function HomeScreen() {
  const router = useRouter();
  const [userName, setUserName] = useState('');
  const [userPhone, setUserPhone] = useState('');
  const [currentUser, setCurrentUser] = useState<ApiUser | null>(null);
  const [showNameInput, setShowNameInput] = useState(false);
  const [greeting, setGreeting] = useState('');
  const [savingUser, setSavingUser] = useState(false);
  const [initializing, setInitializing] = useState(true);
  const [errorModal, setErrorModal] = useState<{ visible: boolean; message: string }>({ visible: false, message: '' });
  const [showExperts, setShowExperts] = useState(false);
  const [showFarmerProfile, setShowFarmerProfile] = useState(false);

  const updateGreeting = useCallback(() => {
    const hour = new Date().getHours();
    let greetingText = '';

    if (hour >= 5 && hour < 12) {
      greetingText = 'Chào buổi sáng';
    } else if (hour >= 12 && hour < 18) {
      greetingText = 'Chào buổi chiều';
    } else {
      greetingText = 'Chào buổi tối';
    }

    const name = currentUser?.name || '';
    const fullGreeting = name ? `${greetingText}, ${name}!` : greetingText;
    setGreeting(fullGreeting);
  }, [currentUser]);

  const initializeApp = useCallback(async () => {
    try {
      console.log('Initializing app...');
      setInitializing(true);

      const userId = await getCurrentUserId();
      console.log('Current user ID from storage:', userId);

      if (userId) {
        // Try to load from local cache first for fast startup
        const cachedUser = await getCurrentUserData();
        if (cachedUser) {
          console.log('Loaded user from cache:', cachedUser.name);
          setCurrentUser(cachedUser);
          setInitializing(false);
        }

        // Then refresh from backend
        try {
          console.log('[API] Fetching user from backend:', userId);
          const user = await apiGetUser(userId);
          setCurrentUser(user);
          await saveCurrentUserData(user);
          console.log('[API] User refreshed from backend:', user.name);
        } catch (err) {
          console.warn('[API] Could not refresh user from backend:', err);
          if (!cachedUser) {
            // No cache and backend failed - show name input
            setShowNameInput(true);
          }
        }
      } else {
        console.log('No user ID in storage, showing name input');
        setShowNameInput(true);
      }
    } catch (error) {
      console.error('Error initializing app:', error);
      setErrorModal({ visible: true, message: 'Không thể khởi tạo ứng dụng. Vui lòng thử lại.' });
    } finally {
      setInitializing(false);
    }
  }, []);

  useEffect(() => {
    console.log('HomeScreen mounted');
    initializeApp();
  }, [initializeApp]);

  useEffect(() => {
    updateGreeting();
    const interval = setInterval(updateGreeting, 60000);
    return () => clearInterval(interval);
  }, [updateGreeting]);

  async function handleSaveName() {
    if (!userName.trim()) {
      setErrorModal({ visible: true, message: 'Vui lòng nhập tên của bạn' });
      return;
    }

    try {
      setSavingUser(true);
      console.log('[API] Creating user with name:', userName);
      const user = await apiCreateOrUpdateUser(userName.trim(), undefined, userPhone.trim() || undefined);
      await saveCurrentUserId(user.id);
      await saveCurrentUserData(user);
      setCurrentUser(user);
      setShowNameInput(false);
      console.log('[API] User created:', user.id);
    } catch (error) {
      console.error('Error saving user:', error);
      setErrorModal({ visible: true, message: 'Không thể lưu thông tin. Vui lòng kiểm tra kết nối và thử lại.' });
    } finally {
      setSavingUser(false);
    }
  }

  function handleAIConsultation() {
    console.log('User tapped AI Consultation button');
    router.push('/chat');
  }

  function handleExperts() {
    console.log('User tapped Experts button');
    setShowExperts(true);
  }

  function handleFarmerProfile() {
    console.log('User tapped Farmer Profile button');
    setShowFarmerProfile(true);
  }

  if (initializing) {
    return (
      <>
        <Stack.Screen options={{ title: 'Nông Nghiệp Thông Minh', headerShown: false }} />
        <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
          <IconSymbol ios_icon_name="leaf.fill" android_material_icon_name="eco" size={60} color={colors.primary} />
          <Text style={{ color: colors.text, fontSize: 22, fontWeight: 'bold', marginTop: 16 }}>Nông Nghiệp Thông Minh</Text>
          <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 24 }} />
        </View>
      </>
    );
  }

  if (showNameInput) {
    return (
      <>
        <Stack.Screen options={{ title: 'Nông Nghiệp Thông Minh', headerShown: false }} />
        <View style={styles.container}>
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

          <View style={styles.nameInputContainer}>
            <IconSymbol
              ios_icon_name="person.circle.fill"
              android_material_icon_name="account-circle"
              size={80}
              color={colors.primary}
              style={styles.icon}
            />
            <Text style={styles.welcomeTitle}>Chào mừng!</Text>
            <Text style={styles.welcomeText}>Vui lòng nhập thông tin để bắt đầu</Text>

            <TextInput
              style={styles.input}
              placeholder="Tên của bạn *"
              placeholderTextColor={colors.textSecondary}
              value={userName}
              onChangeText={setUserName}
              autoFocus
            />

            <TextInput
              style={styles.input}
              placeholder="Số điện thoại (tùy chọn)"
              placeholderTextColor={colors.textSecondary}
              value={userPhone}
              onChangeText={setUserPhone}
              keyboardType="phone-pad"
            />

            <TouchableOpacity style={[styles.saveButton, savingUser && { opacity: 0.7 }]} onPress={handleSaveName} disabled={savingUser}>
              {savingUser ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <Text style={styles.saveButtonText}>Bắt đầu</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </>
    );
  }

  // Full-screen Experts overlay
  if (showExperts) {
    return (
      <>
        <Stack.Screen options={{ headerShown: false }} />
        <ExpertsScreen onClose={() => setShowExperts(false)} userId={currentUser?.id || null} />
      </>
    );
  }

  // Full-screen Farmer Profile overlay
  if (showFarmerProfile) {
    return (
      <>
        <Stack.Screen options={{ headerShown: false }} />
        <FarmerProfileScreen onClose={() => setShowFarmerProfile(false)} userId={currentUser?.id || null} />
      </>
    );
  }

  return (
    <>
      <Stack.Screen options={{ title: 'Trang chủ', headerShown: false }} />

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

      <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <Text style={styles.greeting}>{greeting}</Text>
        </View>

        <View style={styles.mainButtons}>
          <TouchableOpacity style={styles.mainButton} onPress={handleAIConsultation}>
            <IconSymbol
              ios_icon_name="message.fill"
              android_material_icon_name="chat"
              size={40}
              color="#ffffff"
            />
            <Text style={styles.mainButtonText}>Hỏi về vấn đề ruộng</Text>
            <Text style={styles.mainButtonSubtext}>Tư vấn AI miễn phí</Text>
          </TouchableOpacity>

          <TouchableOpacity style={[styles.mainButton, styles.disabledButton]}>
            <IconSymbol
              ios_icon_name="cloud.sun.fill"
              android_material_icon_name="wb-sunny"
              size={40}
              color="#ffffff"
            />
            <Text style={styles.mainButtonText}>Thời tiết & Độ mặn</Text>
            <Text style={styles.mainButtonSubtext}>Sắp ra mắt</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.mainButton} onPress={handleExperts}>
            <IconSymbol
              ios_icon_name="person.2.fill"
              android_material_icon_name="group"
              size={40}
              color="#ffffff"
            />
            <Text style={styles.mainButtonText}>Gọi chuyên gia</Text>
            <Text style={styles.mainButtonSubtext}>Kết nối chuyên gia nông nghiệp</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.mainButton} onPress={handleFarmerProfile}>
            <IconSymbol
              ios_icon_name="doc.text.fill"
              android_material_icon_name="description"
              size={40}
              color="#ffffff"
            />
            <Text style={styles.mainButtonText}>Thông tin ruộng</Text>
            <Text style={styles.mainButtonSubtext}>Quản lý thông tin canh tác</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.tipsSection}>
          <Text style={styles.tipsTitle}>Mẹo nông nghiệp</Text>
          
          <View style={styles.tipCard}>
            <IconSymbol
              ios_icon_name="drop.fill"
              android_material_icon_name="water-drop"
              size={24}
              color={colors.primary}
            />
            <Text style={styles.tipText}>
              Kiểm tra độ mặn định kỳ để chọn giống lúa phù hợp
            </Text>
          </View>

          <View style={styles.tipCard}>
            <IconSymbol
              ios_icon_name="leaf.fill"
              android_material_icon_name="eco"
              size={24}
              color={colors.primary}
            />
            <Text style={styles.tipText}>
              Luân canh lúa-tôm giúp tăng thu nhập và cải thiện đất
            </Text>
          </View>

          <View style={styles.tipCard}>
            <IconSymbol
              ios_icon_name="calendar"
              android_material_icon_name="calendar-today"
              size={24}
              color={colors.primary}
            />
            <Text style={styles.tipText}>
              Mùa khô (tháng 1-5) cần chú ý xâm nhập mặn cao hơn
            </Text>
          </View>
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
  nameInputContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  icon: {
    marginBottom: 24,
  },
  welcomeTitle: {
    fontSize: 32,
    fontWeight: 'bold',
    color: colors.text,
    marginBottom: 12,
  },
  welcomeText: {
    fontSize: 18,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: 32,
  },
  input: {
    width: '100%',
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 16,
    fontSize: 18,
    color: colors.text,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 24,
  },
  saveButton: {
    width: '100%',
    backgroundColor: colors.primary,
    borderRadius: 12,
    padding: 18,
    alignItems: 'center',
  },
  saveButtonText: {
    fontSize: 20,
    fontWeight: '600',
    color: '#ffffff',
  },
  header: {
    marginBottom: 24,
  },
  greeting: {
    fontSize: 28,
    fontWeight: 'bold',
    color: colors.text,
  },
  mainButtons: {
    marginBottom: 24,
  },
  mainButton: {
    backgroundColor: colors.primary,
    borderRadius: 16,
    padding: 24,
    marginBottom: 16,
    alignItems: 'center',
  },
  disabledButton: {
    backgroundColor: colors.card,
    opacity: 0.6,
  },
  mainButtonText: {
    fontSize: 20,
    fontWeight: '600',
    color: '#ffffff',
    marginTop: 12,
  },
  mainButtonSubtext: {
    fontSize: 14,
    color: '#ffffff',
    marginTop: 4,
    opacity: 0.8,
  },
  tipsSection: {
    marginBottom: 24,
  },
  tipsTitle: {
    fontSize: 22,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 16,
  },
  tipCard: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  tipText: {
    fontSize: 16,
    color: colors.text,
    marginLeft: 12,
    flex: 1,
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
});
