import BaseService from '../core/BaseService.js';
import Message from '../models/Message.js';
import ApiError from '../utils/ApiError.js';

/**
 * MessageService manages direct messaging, conversation history, and read receipts.
 */
class MessageService extends BaseService {
  async sendMessage(senderId, { receiverId, text, bookingId }, io) {
    const trimmedText = typeof text === 'string' ? text.trim() : '';
    if (!receiverId || !trimmedText) {
      throw new ApiError(400, 'Receiver and message text are required');
    }

    const message = await Message.create({
      sender: senderId,
      receiver: receiverId,
      bookingId,
      text: trimmedText
    });

    await message.populate('sender', 'name avatar role');
    this.emitSocket(io, 'receive_message', message, `user_${receiverId}`);

    return message;
  }

  async getConversation(currentUserId, otherUserId) {
    const [messages] = await Promise.all([
      Message.find({
        $or: [
          { sender: currentUserId, receiver: otherUserId },
          { sender: otherUserId, receiver: currentUserId }
        ]
      })
        .populate('sender', 'name avatar role')
        .sort('createdAt')
        .lean(),
      Message.updateMany(
        { sender: otherUserId, receiver: currentUserId, isRead: false },
        { $set: { isRead: true } }
      )
    ]);

    return messages;
  }

  async getConversationsList(userId) {
    const messages = await Message.find({
      $or: [{ sender: userId }, { receiver: userId }]
    })
      .sort('-createdAt')
      .lean();

    const conversationsMap = new Map();
    const userIdStr = userId.toString();

    for (const msg of messages) {
      const otherUser = msg.sender.toString() === userIdStr
        ? msg.receiver.toString()
        : msg.sender.toString();
      if (!conversationsMap.has(otherUser)) {
        conversationsMap.set(otherUser, msg);
      }
    }

    return Array.from(conversationsMap.values());
  }
}

export default new MessageService();

