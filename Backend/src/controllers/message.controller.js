import BaseController from '../core/BaseController.js';
import messageService from '../services/MessageService.js';

/**
 * MessageController handles chat messaging and conversation queries.
 */
class MessageController extends BaseController {
  sendMessage = this.handle(async (req, res) => {
    const message = await messageService.sendMessage(
      req.user._id,
      req.body,
      req.app.get('io')
    );
    this.created(res, 'Message sent', { message });
  });

  getConversation = this.handle(async (req, res) => {
    const messages = await messageService.getConversation(req.user._id, req.params.userId);
    this.ok(res, 'Conversation fetched', { messages });
  });

  getConversationsList = this.handle(async (req, res) => {
    const conversations = await messageService.getConversationsList(req.user._id);
    this.ok(res, 'Conversations list fetched', { conversations });
  });
}

const controller = new MessageController();

export const { sendMessage, getConversation, getConversationsList } = controller;
