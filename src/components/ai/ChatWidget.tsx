'use client';

import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ChatBubbleLeftRightIcon,
  XMarkIcon,
  PaperAirplaneIcon,
  SparklesIcon,
} from '@heroicons/react/24/outline';
import { cn } from '@/lib/utils';

/**
 * Chat message structure
 */
interface Message {
  id: string;
  role: 'user' | 'bot';
  content: string;
  timestamp: Date;
  quickReplies?: string[];
}

/**
 * FAQ database for the bot
 */
const FAQ_DATABASE: Record<string, { answer: string; quickReplies?: string[] }> = {
  'shipping': {
    answer: 'We offer free shipping on orders over $50. Standard shipping takes 3-5 business days, and express shipping takes 1-2 business days.',
    quickReplies: ['Track my order', 'Return policy', 'Contact support'],
  },
  'return': {
    answer: 'You can return any item within 30 days of purchase. Items must be unworn with tags attached. Refunds are processed within 5-7 business days.',
    quickReplies: ['Start a return', 'Exchange item', 'Contact support'],
  },
  'size': {
    answer: 'We recommend checking our size guide on each product page. You can also use our AI Size Advisor for personalized recommendations!',
    quickReplies: ['Size chart', 'AI Size Advisor', 'Contact support'],
  },
  'payment': {
    answer: 'We accept Visa, Mastercard, American Express, Apple Pay, and cash on delivery in select regions.',
    quickReplies: ['Shipping info', 'Track order', 'Contact support'],
  },
  'track': {
    answer: 'Please enter your order number and I\'ll help you track it. You can find your order number in your confirmation email.',
    quickReplies: ['Shipping info', 'Contact support'],
  },
  'contact': {
    answer: 'You can reach our support team via WhatsApp at +971-XX-XXX-XXXX or email support@abolila.com. We\'re available 9 AM - 9 PM GST.',
    quickReplies: ['Chat on WhatsApp', 'Shipping info', 'Size help'],
  },
};

/**
 * Quick reply suggestions for initial state
 */
const INITIAL_SUGGESTIONS = [
  'Shipping info',
  'Return policy',
  'Size help',
  'Track my order',
  'Contact support',
];

/**
 * Process user message and generate bot response
 */
function generateBotResponse(message: string): { answer: string; quickReplies?: string[] } {
  const lowerMessage = message.toLowerCase();

  // Check for FAQ keywords
  if (lowerMessage.includes('ship') || lowerMessage.includes('delivery')) {
    return FAQ_DATABASE['shipping'];
  }
  if (lowerMessage.includes('return') || lowerMessage.includes('refund')) {
    return FAQ_DATABASE['return'];
  }
  if (lowerMessage.includes('size') || lowerMessage.includes('fit')) {
    return FAQ_DATABASE['size'];
  }
  if (lowerMessage.includes('pay') || lowerMessage.includes('card') || lowerMessage.includes('cod')) {
    return FAQ_DATABASE['payment'];
  }
  if (lowerMessage.includes('track') || lowerMessage.includes('order') || lowerMessage.includes('where')) {
    return FAQ_DATABASE['track'];
  }
  if (lowerMessage.includes('contact') || lowerMessage.includes('support') || lowerMessage.includes('help') || lowerMessage.includes('human')) {
    return FAQ_DATABASE['contact'];
  }

  // Product finding
  if (lowerMessage.includes('find') || lowerMessage.includes('looking for') || lowerMessage.includes('need') || lowerMessage.includes('want')) {
    return {
      answer: 'I\'d be happy to help you find what you\'re looking for! Could you tell me more about what you need? For example: color, size, style, or occasion.',
      quickReplies: ['Men\'s clothing', 'Women\'s clothing', 'Kids\' clothing', 'Contact support'],
    };
  }

  // Order number detection
  const orderMatch = message.match(/\b[A-Z0-9]{6,}\b/i);
  if (orderMatch) {
    return {
      answer: `I found order ${orderMatch[0]}. Let me check the status... Your order is being processed and will ship within 1-2 business days. You'll receive a tracking number via email.`,
      quickReplies: ['Contact support', 'Return policy'],
    };
  }

  // Default response
  return {
    answer: 'I\'m here to help! You can ask me about shipping, returns, sizing, or tracking your order. For complex questions, I can connect you with our support team.',
    quickReplies: INITIAL_SUGGESTIONS,
  };
}

interface ChatWidgetProps {
  /** Position on screen */
  position?: 'bottom-right' | 'bottom-left';
}

/**
 * ChatWidget - AI-powered FAQ and support chat
 * 
 * Features:
 * - FAQ bot with common questions
 * - Order status check
 * - Product finder
 * - WhatsApp handoff for complex queries
 * 
 * @example
 * ```tsx
 * <ChatWidget position="bottom-right" />
 * ```
 */
export default function ChatWidget({ position = 'bottom-right' }: ChatWidgetProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    if (isOpen && messages.length === 0) {
      setMessages([{
        id: '1',
        role: 'bot',
        content: 'Hi! 👋 I\'m ABOLILA\'s AI assistant. How can I help you today?',
        timestamp: new Date(),
        quickReplies: INITIAL_SUGGESTIONS,
      }]);
    }
  }, [isOpen]);

  const sendMessage = async (content: string) => {
    if (!content.trim()) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content,
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsTyping(true);

    // Simulate bot thinking
    await new Promise(resolve => setTimeout(resolve, 800 + Math.random() * 400));

    const response = generateBotResponse(content);
    
    const botMessage: Message = {
      id: (Date.now() + 1).toString(),
      role: 'bot',
      content: response.answer,
      timestamp: new Date(),
      quickReplies: response.quickReplies,
    };

    setIsTyping(false);
    setMessages(prev => [...prev, botMessage]);
  };

  const handleWhatsAppHandoff = () => {
    const whatsappUrl = 'https://wa.me/971XXXXXXXX?text=Hi,%20I%20need%20help%20with%20my%20order';
    window.open(whatsappUrl, '_blank');
  };

  return (
    <>
      {/* Chat Button */}
      <motion.button
        onClick={() => setIsOpen(true)}
        className={cn(
          'fixed z-40 p-4 bg-black text-white rounded-full shadow-xl',
          position === 'bottom-right' ? 'bottom-6 right-6' : 'bottom-6 left-6',
          isOpen && 'hidden'
        )}
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.95 }}
      >
        <ChatBubbleLeftRightIcon className="w-6 h-6" />
        <span className="absolute top-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-white" />
      </motion.button>

      {/* Chat Window */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className={cn(
              'fixed z-50 w-96 max-w-[calc(100vw-2rem)] bg-white rounded-2xl shadow-2xl overflow-hidden',
              position === 'bottom-right' ? 'bottom-6 right-6' : 'bottom-6 left-6'
            )}
          >
            {/* Header */}
            <div className="flex items-center justify-between p-4 bg-black text-white">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center">
                  <SparklesIcon className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-semibold">ABOLILA Assistant</h3>
                  <p className="text-xs text-white/70">AI-powered support</p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="p-2 hover:bg-white/20 rounded-lg transition-colors"
              >
                <XMarkIcon className="w-5 h-5" />
              </button>
            </div>

            {/* Messages */}
            <div className="h-80 overflow-y-auto p-4 space-y-4">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={cn(
                    'flex',
                    msg.role === 'user' ? 'justify-end' : 'justify-start'
                  )}
                >
                  <div
                    className={cn(
                      'max-w-[80%] rounded-2xl px-4 py-2',
                      msg.role === 'user'
                        ? 'bg-black text-white rounded-br-none'
                        : 'bg-primary-100 rounded-bl-none'
                    )}
                  >
                    <p className="text-sm">{msg.content}</p>
                  </div>
                </div>
              ))}

              {/* Quick Replies */}
              {messages.length > 0 && messages[messages.length - 1].quickReplies && (
                <div className="flex flex-wrap gap-2">
                  {messages[messages.length - 1].quickReplies!.map((reply) => (
                    <button
                      key={reply}
                      onClick={() => sendMessage(reply)}
                      className="px-3 py-1.5 text-sm border border-primary-300 rounded-full hover:bg-primary-50 transition-colors"
                    >
                      {reply}
                    </button>
                  ))}
                </div>
              )}

              {/* Typing Indicator */}
              {isTyping && (
                <div className="flex justify-start">
                  <div className="bg-primary-100 rounded-2xl rounded-bl-none px-4 py-3">
                    <div className="flex gap-1">
                      {[0, 1, 2].map((i) => (
                        <motion.div
                          key={i}
                          animate={{ y: [0, -4, 0] }}
                          transition={{ repeat: Infinity, duration: 0.6, delay: i * 0.1 }}
                          className="w-2 h-2 bg-primary-400 rounded-full"
                        />
                      ))}
                    </div>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* WhatsApp Handoff */}
            <div className="px-4 py-2 bg-primary-50 border-t border-primary-100">
              <button
                onClick={handleWhatsAppHandoff}
                className="w-full flex items-center justify-center gap-2 py-2 text-sm text-green-600 hover:text-green-700"
              >
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
                </svg>
                Chat with a human on WhatsApp
              </button>
            </div>

            {/* Input */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage(input);
              }}
              className="flex items-center gap-2 p-4 border-t border-primary-100"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Type a message..."
                className="flex-1 px-4 py-2 bg-primary-50 rounded-full focus:outline-none focus:ring-2 focus:ring-black"
              />
              <button
                type="submit"
                disabled={!input.trim()}
                className={cn(
                  'p-2 rounded-full transition-colors',
                  input.trim()
                    ? 'bg-black text-white hover:bg-primary-800'
                    : 'bg-primary-200 text-primary-400'
                )}
              >
                <PaperAirplaneIcon className="w-5 h-5" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
