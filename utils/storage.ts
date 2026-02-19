
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';

// ─── Backend API URL ──────────────────────────────────────────────────────────
export const BACKEND_URL = Constants.expoConfig?.extra?.backendUrl as string;

// ─── Generic API helpers ──────────────────────────────────────────────────────
export async function apiGet<T = any>(path: string): Promise<T> {
  const url = `${BACKEND_URL}${path}`;
  console.log(`[API] GET ${url}`);
  const response = await fetch(url, {
    method: 'GET',
    headers: { 'Content-Type': 'application/json' },
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data?.error || `Request failed with status ${response.status}`);
  }
  return data as T;
}

export async function apiPost<T = any>(path: string, body: object): Promise<T> {
  const url = `${BACKEND_URL}${path}`;
  console.log(`[API] POST ${url}`, body);
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data?.error || `Request failed with status ${response.status}`);
  }
  return data as T;
}

export async function apiPut<T = any>(path: string, body: object): Promise<T> {
  const url = `${BACKEND_URL}${path}`;
  console.log(`[API] PUT ${url}`, body);
  const response = await fetch(url, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data?.error || `Request failed with status ${response.status}`);
  }
  return data as T;
}

// ─── User API ─────────────────────────────────────────────────────────────────
export interface ApiUser {
  id: string;
  email: string | null;
  phone: string | null;
  name: string;
  createdAt: string;
  lastLogin?: string | null;
}

export async function apiCreateOrUpdateUser(name: string, email?: string, phone?: string): Promise<ApiUser> {
  return apiPost<ApiUser>('/api/users', { name, ...(email ? { email } : {}), ...(phone ? { phone } : {}) });
}

export async function apiGetUser(id: string): Promise<ApiUser> {
  return apiGet<ApiUser>(`/api/users/${id}`);
}

export async function apiUpdateUser(id: string, updates: { name?: string; email?: string; phone?: string }): Promise<ApiUser> {
  return apiPut<ApiUser>(`/api/users/${id}`, updates);
}

// ─── Farmer Profile API ───────────────────────────────────────────────────────
export interface ApiFarmerProfile {
  id: string;
  userId: string;
  province: string | null;
  district: string | null;
  area: string | null;
  salinity: string | null;
  soilType: string | null;
  waterSource: string | null;
  crops: string[] | null;
  productionModel: string | null;
  seasonsPerYear: number | null;
  avgYield: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface FarmerProfileInput {
  userId: string;
  province?: string;
  district?: string;
  area?: string;
  salinity?: string;
  soilType?: string;
  waterSource?: string;
  crops?: string[];
  productionModel?: string;
  seasonsPerYear?: number;
  avgYield?: string;
  notes?: string;
}

export async function apiCreateFarmerProfile(data: FarmerProfileInput): Promise<ApiFarmerProfile> {
  return apiPost<ApiFarmerProfile>('/api/farmer-profiles', data);
}

export async function apiGetFarmerProfile(userId: string): Promise<ApiFarmerProfile> {
  return apiGet<ApiFarmerProfile>(`/api/farmer-profiles/${userId}`);
}

export async function apiUpdateFarmerProfile(userId: string, updates: Partial<Omit<FarmerProfileInput, 'userId'>>): Promise<ApiFarmerProfile> {
  return apiPut<ApiFarmerProfile>(`/api/farmer-profiles/${userId}`, updates);
}

// ─── Consultation API ─────────────────────────────────────────────────────────
export interface ApiConsultation {
  id: string;
  userId: string;
  createdAt: string;
  status: string;
  firstMessage?: string | null;
}

export interface ApiMessage {
  id: string;
  consultationId: string;
  role: string;
  content: string;
  timestamp: string;
}

export async function apiCreateConsultation(userId: string): Promise<ApiConsultation> {
  return apiPost<ApiConsultation>('/api/consultations', { userId });
}

export async function apiGetConsultations(userId: string): Promise<ApiConsultation[]> {
  return apiGet<ApiConsultation[]>(`/api/consultations/${userId}/list`);
}

export async function apiGetMessages(consultationId: string): Promise<ApiMessage[]> {
  return apiGet<ApiMessage[]>(`/api/consultations/${consultationId}/messages`);
}

export async function apiSendMessage(consultationId: string, message: string): Promise<ApiMessage> {
  return apiPost<ApiMessage>(`/api/consultations/${consultationId}/messages`, { message });
}

// ─── Expert API ───────────────────────────────────────────────────────────────
export interface ApiExpert {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  specialty: string;
  bio: string | null;
  experienceYears: number | null;
  location: string | null;
  pricePerSession: number | null;
  ratingAvg: string;
  totalReviews: number;
  totalConsultations: number;
  isActive: boolean;
}

export async function apiGetExperts(specialty?: string): Promise<ApiExpert[]> {
  const query = specialty ? `?specialty=${encodeURIComponent(specialty)}` : '';
  return apiGet<ApiExpert[]>(`/api/experts${query}`);
}

export async function apiGetExpert(id: string): Promise<ApiExpert> {
  return apiGet<ApiExpert>(`/api/experts/${id}`);
}

export async function apiExpertLogin(email: string): Promise<ApiExpert> {
  return apiPost<ApiExpert>('/api/experts/login', { email });
}

export interface ApiExpertDashboard {
  total: number;
  pending: number;
  accepted: number;
}

export async function apiGetExpertDashboard(expertId: string): Promise<ApiExpertDashboard> {
  return apiGet<ApiExpertDashboard>(`/api/experts/${expertId}/dashboard`);
}

export interface ApiSeedResponse {
  success: boolean;
  count: number;
  experts: ApiExpert[];
}

export async function apiSeedExperts(): Promise<ApiSeedResponse> {
  console.log('[API] POST /api/experts/seed');
  return apiPost<ApiSeedResponse>('/api/experts/seed', {});
}

// ─── Expert Auth API ──────────────────────────────────────────────────────────
export interface ApiExpertAuthResponse {
  token: string;
  user: object;
}

export async function apiExpertSignIn(email: string, password: string): Promise<ApiExpertAuthResponse> {
  console.log('[API] POST /api/expert-auth/sign-in', { email });
  return apiPost<ApiExpertAuthResponse>('/api/expert-auth/sign-in', { email, password });
}

export async function apiExpertSignUp(email: string, password: string, name?: string): Promise<ApiExpertAuthResponse> {
  console.log('[API] POST /api/expert-auth/sign-up', { email, name });
  return apiPost<ApiExpertAuthResponse>('/api/expert-auth/sign-up', { email, password, ...(name ? { name } : {}) });
}

export async function apiExpertMe(token: string): Promise<{ user: object; expert: object }> {
  const url = `${BACKEND_URL}/api/expert-auth/me`;
  console.log(`[API] GET ${url}`);
  const response = await fetch(url, {
    method: 'GET',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data?.error || `Request failed with status ${response.status}`);
  }
  return data;
}

// ─── Contact Request API ──────────────────────────────────────────────────────
export interface ApiContactRequest {
  id: string;
  userId: string;
  expertId: string;
  expertName?: string;
  farmerName?: string;
  farmerEmail?: string | null;
  farmerPhone?: string | null;
  subject: string;
  message: string;
  contactMethod: string;
  preferredTime: string | null;
  status: string;
  createdAt: string;
}

export interface ContactRequestInput {
  userId: string;
  expertId: string;
  subject: string;
  message: string;
  contactMethod: string;
  preferredTime?: string;
}

export async function apiCreateContactRequest(data: ContactRequestInput): Promise<ApiContactRequest> {
  return apiPost<ApiContactRequest>('/api/contact-requests', data);
}

export async function apiGetContactRequests(userId: string): Promise<ApiContactRequest[]> {
  return apiGet<ApiContactRequest[]>(`/api/contact-requests/${userId}`);
}

export async function apiGetExpertContactRequests(expertId: string, status?: string): Promise<ApiContactRequest[]> {
  const query = status ? `?status=${encodeURIComponent(status)}` : '';
  return apiGet<ApiContactRequest[]>(`/api/experts/${expertId}/contact-requests${query}`);
}

export async function apiUpdateContactRequestStatus(id: string, status: 'accepted' | 'rejected' | 'completed'): Promise<ApiContactRequest> {
  return apiPut<ApiContactRequest>(`/api/contact-requests/${id}/status`, { status });
}

// ─── AsyncStorage Keys ────────────────────────────────────────────────────────
const CURRENT_USER_KEY = '@smart_agriculture_current_user';
const CURRENT_CONSULTATION_KEY = '@smart_agriculture_current_consultation';
const CURRENT_USER_DATA_KEY = '@smart_agriculture_current_user_data';
const EXPERT_AUTH_TOKEN_KEY = '@smart_agriculture_expert_auth_token';
const EXPERT_AUTH_DATA_KEY = '@smart_agriculture_expert_auth_data';

export async function saveCurrentUserId(userId: string) {
  try {
    await AsyncStorage.setItem(CURRENT_USER_KEY, userId);
    console.log('Saved current user ID:', userId);
  } catch (error) {
    console.error('Error saving current user ID:', error);
  }
}

export async function getCurrentUserId(): Promise<string | null> {
  try {
    const userId = await AsyncStorage.getItem(CURRENT_USER_KEY);
    console.log('Retrieved current user ID:', userId);
    return userId;
  } catch (error) {
    console.error('Error getting current user ID:', error);
    return null;
  }
}

export async function saveCurrentConsultationId(consultationId: string) {
  try {
    await AsyncStorage.setItem(CURRENT_CONSULTATION_KEY, consultationId);
    console.log('Saved current consultation ID:', consultationId);
  } catch (error) {
    console.error('Error saving current consultation ID:', error);
  }
}

export async function getCurrentConsultationId(): Promise<string | null> {
  try {
    const consultationId = await AsyncStorage.getItem(CURRENT_CONSULTATION_KEY);
    console.log('Retrieved current consultation ID:', consultationId);
    return consultationId;
  } catch (error) {
    console.error('Error getting current consultation ID:', error);
    return null;
  }
}

export async function clearCurrentConsultation() {
  try {
    await AsyncStorage.removeItem(CURRENT_CONSULTATION_KEY);
    console.log('Cleared current consultation');
  } catch (error) {
    console.error('Error clearing current consultation:', error);
  }
}

export async function saveCurrentUserData(userData: object) {
  try {
    await AsyncStorage.setItem(CURRENT_USER_DATA_KEY, JSON.stringify(userData));
  } catch (error) {
    console.error('Error saving current user data:', error);
  }
}

export async function getCurrentUserData(): Promise<any | null> {
  try {
    const data = await AsyncStorage.getItem(CURRENT_USER_DATA_KEY);
    return data ? JSON.parse(data) : null;
  } catch (error) {
    console.error('Error getting current user data:', error);
    return null;
  }
}

export async function clearAllUserData() {
  try {
    await AsyncStorage.multiRemove([CURRENT_USER_KEY, CURRENT_CONSULTATION_KEY, CURRENT_USER_DATA_KEY]);
    console.log('Cleared all user data');
  } catch (error) {
    console.error('Error clearing all user data:', error);
  }
}

export async function saveExpertAuthToken(token: string) {
  try {
    await AsyncStorage.setItem(EXPERT_AUTH_TOKEN_KEY, token);
    console.log('Saved expert auth token');
  } catch (error) {
    console.error('Error saving expert auth token:', error);
  }
}

export async function getExpertAuthToken(): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(EXPERT_AUTH_TOKEN_KEY);
  } catch (error) {
    console.error('Error getting expert auth token:', error);
    return null;
  }
}

export async function saveExpertAuthData(data: object) {
  try {
    await AsyncStorage.setItem(EXPERT_AUTH_DATA_KEY, JSON.stringify(data));
  } catch (error) {
    console.error('Error saving expert auth data:', error);
  }
}

export async function getExpertAuthData(): Promise<any | null> {
  try {
    const data = await AsyncStorage.getItem(EXPERT_AUTH_DATA_KEY);
    return data ? JSON.parse(data) : null;
  } catch (error) {
    console.error('Error getting expert auth data:', error);
    return null;
  }
}

export async function clearExpertAuthData() {
  try {
    await AsyncStorage.multiRemove([EXPERT_AUTH_TOKEN_KEY, EXPERT_AUTH_DATA_KEY]);
    console.log('Cleared expert auth data');
  } catch (error) {
    console.error('Error clearing expert auth data:', error);
  }
}

// ─── Expert Email List (for easy login) ───────────────────────────────────────
export const EXPERT_EMAILS = [
  { email: 'nguyenvanan@expert.vn', name: 'Nguyễn Văn An', specialty: 'Xâm nhập mặn' },
  { email: 'tranthibinh@expert.vn', name: 'Trần Thị Bình', specialty: 'Sâu bệnh lúa' },
  { email: 'leminhcuong@expert.vn', name: 'Lê Minh Cường', specialty: 'Dinh dưỡng đất' },
  { email: 'phamthidung@expert.vn', name: 'Phạm Thị Dung', specialty: 'Thủy lợi' },
  { email: 'vovanem@expert.vn', name: 'Võ Văn Em', specialty: 'Lúa-Tôm' },
  { email: 'hoangthiphuong@expert.vn', name: 'Hoàng Thị Phượng', specialty: 'Cây ăn trái' },
  { email: 'dangvangiang@expert.vn', name: 'Đặng Văn Giang', specialty: 'Thủy lợi & Mặn' },
  { email: 'buithihoa@expert.vn', name: 'Bùi Thị Hoa', specialty: 'Bệnh cây' },
];
