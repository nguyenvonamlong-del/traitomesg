interface Conversation {
  id: number;
  title: string;
  createdAt: Date;
}

interface Message {
  id: number;
  conversationId: number;
  role: string;
  content: string;
  createdAt: Date;
}

const conversations: Map<number, Conversation> = new Map();
const messages: Map<number, Message> = new Map();
let nextConversationId = 1;
let nextMessageId = 1;

export interface IChatStorage {
  getConversation(id: number): Promise<Conversation | undefined>;
  getAllConversations(): Promise<Conversation[]>;
  createConversation(title: string): Promise<Conversation>;
  deleteConversation(id: number): Promise<void>;
  getMessagesByConversation(conversationId: number): Promise<Message[]>;
  createMessage(conversationId: number, role: string, content: string): Promise<Message>;
}

export const chatStorage: IChatStorage = {
  async getConversation(id: number) {
    return conversations.get(id);
  },

  async getAllConversations() {
    return Array.from(conversations.values()).sort((a, b) => 
      b.createdAt.getTime() - a.createdAt.getTime()
    );
  },

  async createConversation(title: string) {
    const conversation: Conversation = {
      id: nextConversationId++,
      title,
      createdAt: new Date(),
    };
    conversations.set(conversation.id, conversation);
    return conversation;
  },

  async deleteConversation(id: number) {
    conversations.delete(id);
    for (const [msgId, msg] of messages) {
      if (msg.conversationId === id) {
        messages.delete(msgId);
      }
    }
  },

  async getMessagesByConversation(conversationId: number) {
    return Array.from(messages.values())
      .filter(m => m.conversationId === conversationId)
      .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
  },

  async createMessage(conversationId: number, role: string, content: string) {
    const message: Message = {
      id: nextMessageId++,
      conversationId,
      role,
      content,
      createdAt: new Date(),
    };
    messages.set(message.id, message);
    return message;
  },
};
