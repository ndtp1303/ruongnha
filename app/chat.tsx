
import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Modal,
} from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { colors } from '@/styles/commonStyles';
import { IconSymbol } from '@/components/IconSymbol';
import {
  getCurrentUserId,
  saveCurrentConsultationId,
  getCurrentConsultationId,
  apiCreateConsultation,
  apiGetMessages,
  apiSendMessage,
  ApiMessage,
} from '@/utils/storage';

interface Message {
  id: string;
  role: string;
  content: string;
  timestamp: string;
}

export default function ChatScreen() {
  const router = useRouter();
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(false);
  const [initializing, setInitializing] = useState(true);
  const [consultationId, setConsultationId] = useState<string | null>(null);
  const [errorModal, setErrorModal] = useState<{ visible: boolean; message: string }>({ visible: false, message: '' });
  const flatListRef = useRef<FlatList>(null);

  const initializeChat = useCallback(async () => {
    try {
      setInitializing(true);
      const userId = await getCurrentUserId();
      if (!userId) {
        setErrorModal({ visible: true, message: 'Không tìm thấy thông tin người dùng. Vui lòng quay lại trang chủ.' });
        setInitializing(false);
        return;
      }

      let currentConsultationId = await getCurrentConsultationId();

      if (currentConsultationId) {
        console.log('[API] Loading existing consultation:', currentConsultationId);
        try {
          const existingMessages = await apiGetMessages(currentConsultationId);
          setMessages(existingMessages as Message[]);
          setConsultationId(currentConsultationId);
        } catch (err) {
          console.warn('[API] Failed to load existing consultation, creating new one:', err);
          currentConsultationId = null;
        }
      }

      if (!currentConsultationId) {
        console.log('[API] Creating new consultation for user:', userId);
        const consultation = await apiCreateConsultation(userId);
        await saveCurrentConsultationId(consultation.id);
        setConsultationId(consultation.id);

        const welcomeMsg: Message = {
          id: 'welcome-' + Date.now(),
          role: 'assistant',
          content: 'Xin chào! Tôi là trợ lý AI chuyên về nông nghiệp Đồng bằng sông Cửu Long. Tôi có thể giúp bạn về các vấn đề như xâm nhập mặn, sâu bệnh, dinh dưỡng đất, thời tiết và thị trường. Bạn đang gặp vấn đề gì với ruộng của mình?',
          timestamp: new Date().toISOString(),
        };
        setMessages([welcomeMsg]);
      }
    } catch (error) {
      console.error('Error initializing chat:', error);
      setErrorModal({ visible: true, message: 'Không thể khởi tạo cuộc trò chuyện. Vui lòng thử lại.' });
    } finally {
      setInitializing(false);
    }
  }, []);

  useEffect(() => {
    console.log('ChatScreen mounted');
    initializeChat();
  }, [initializeChat]);

  async function handleSendMessage() {
    if (!inputText.trim() || !consultationId || loading) {
      return;
    }

    const userMessageText = inputText.trim();
    setInputText('');
    setLoading(true);

    // Optimistically add user message to UI
    const tempUserMsg: Message = {
      id: 'temp-user-' + Date.now(),
      role: 'user',
      content: userMessageText,
      timestamp: new Date().toISOString(),
    };
    setMessages(prev => [...prev, tempUserMsg]);

    try {
      console.log('[API] Sending message to consultation:', consultationId);
      // POST /api/consultations/:id/messages → returns AI response
      const aiResponse = await apiSendMessage(consultationId, userMessageText);
      console.log('[API] Received AI response:', aiResponse.id);

      // Replace temp message with real messages from server
      setMessages(prev => {
        // Remove temp user message and add both user message (reconstructed) and AI response
        const withoutTemp = prev.filter(m => m.id !== tempUserMsg.id);
        const userMsg: Message = {
          id: 'user-' + Date.now(),
          role: 'user',
          content: userMessageText,
          timestamp: tempUserMsg.timestamp,
        };
        return [...withoutTemp, userMsg, aiResponse as Message];
      });
    } catch (error) {
      console.error('Error sending message:', error);
      // Remove temp message on error
      setMessages(prev => prev.filter(m => m.id !== tempUserMsg.id));
      setErrorModal({ visible: true, message: 'Không thể gửi tin nhắn. Vui lòng kiểm tra kết nối và thử lại.' });
    } finally {
      setLoading(false);
    }
  }

  function renderMessage({ item }: { item: Message }) {
    const isUser = item.role === 'user';
    const messageTime = new Date(item.timestamp).toLocaleTimeString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
    });

    return (
      <View style={[styles.messageContainer, isUser ? styles.userMessageContainer : styles.aiMessageContainer]}>
        <View style={[styles.messageBubble, isUser ? styles.userBubble : styles.aiBubble]}>
          <Text style={[styles.messageText, isUser ? styles.userMessageText : styles.aiMessageText]}>
            {item.content}
          </Text>
          <Text style={[styles.messageTime, isUser ? styles.userMessageTime : styles.aiMessageTime]}>
            {messageTime}
          </Text>
        </View>
      </View>
    );
  }

  if (initializing) {
    return (
      <>
        <Stack.Screen options={{ title: 'Tư vấn AI', headerShown: true, headerStyle: { backgroundColor: colors.card }, headerTintColor: colors.text }} />
        <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={{ color: colors.textSecondary, marginTop: 12, fontSize: 16 }}>Đang khởi tạo...</Text>
        </View>
      </>
    );
  }

  return (
    <>
      <Stack.Screen
        options={{
          title: 'Tư vấn AI',
          headerShown: true,
          headerStyle: { backgroundColor: colors.card },
          headerTintColor: colors.text,
          headerBackTitle: 'Quay lại',
        }}
      />

      {/* Error Modal */}
      <Modal
        visible={errorModal.visible}
        transparent
        animationType="fade"
        onRequestClose={() => setErrorModal({ visible: false, message: '' })}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>Thông báo</Text>
            <Text style={styles.modalMessage}>{errorModal.message}</Text>
            <TouchableOpacity
              style={styles.modalButton}
              onPress={() => setErrorModal({ visible: false, message: '' })}
            >
              <Text style={styles.modalButtonText}>Đóng</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
      >
        <FlatList
          ref={flatListRef}
          data={messages}
          renderItem={renderMessage}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.messagesList}
          onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
        />

        {loading && (
          <View style={styles.typingIndicator}>
            <ActivityIndicator size="small" color={colors.primary} />
            <Text style={styles.typingText}>AI đang trả lời...</Text>
          </View>
        )}

        <View style={styles.inputContainer}>
          <TextInput
            style={styles.input}
            placeholder="Nhập câu hỏi của bạn..."
            placeholderTextColor={colors.textSecondary}
            value={inputText}
            onChangeText={setInputText}
            multiline
            maxLength={500}
            editable={!loading}
          />
          <TouchableOpacity
            style={[styles.sendButton, (!inputText.trim() || loading) && styles.sendButtonDisabled]}
            onPress={handleSendMessage}
            disabled={!inputText.trim() || loading}
          >
            {loading ? (
              <ActivityIndicator size="small" color="#ffffff" />
            ) : (
              <IconSymbol
                ios_icon_name="arrow.up"
                android_material_icon_name="send"
                size={24}
                color="#ffffff"
              />
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  messagesList: {
    padding: 16,
    paddingBottom: 8,
  },
  messageContainer: {
    marginBottom: 12,
  },
  userMessageContainer: {
    alignItems: 'flex-end',
  },
  aiMessageContainer: {
    alignItems: 'flex-start',
  },
  messageBubble: {
    maxWidth: '80%',
    borderRadius: 16,
    padding: 12,
  },
  userBubble: {
    backgroundColor: colors.primary,
    borderBottomRightRadius: 4,
  },
  aiBubble: {
    backgroundColor: colors.card,
    borderBottomLeftRadius: 4,
    borderWidth: 1,
    borderColor: colors.border,
  },
  messageText: {
    fontSize: 16,
    lineHeight: 22,
  },
  userMessageText: {
    color: '#ffffff',
  },
  aiMessageText: {
    color: colors.text,
  },
  messageTime: {
    fontSize: 12,
    marginTop: 4,
  },
  userMessageTime: {
    color: '#ffffff',
    opacity: 0.7,
  },
  aiMessageTime: {
    color: colors.textSecondary,
  },
  inputContainer: {
    flexDirection: 'row',
    padding: 12,
    backgroundColor: colors.card,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    alignItems: 'flex-end',
  },
  input: {
    flex: 1,
    backgroundColor: colors.background,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 16,
    color: colors.text,
    maxHeight: 100,
    borderWidth: 1,
    borderColor: colors.border,
  },
  sendButton: {
    backgroundColor: colors.primary,
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
  },
  sendButtonDisabled: {
    opacity: 0.5,
  },
  typingIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: colors.background,
  },
  typingText: {
    color: colors.textSecondary,
    fontSize: 14,
    marginLeft: 8,
    fontStyle: 'italic',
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
