'use client';

import { useState, useRef, useEffect } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ChatBubbleLeftRightIcon,
  XMarkIcon,
  PaperAirplaneIcon,
} from '@heroicons/react/24/outline';
import { cn } from '@/lib/utils';
import { buildWhatsAppUrl, normalizeWhatsAppNumber } from '@/lib/whatsapp';

interface Message {
  id: string;
  role: 'user' | 'bot';
  content: string;
  timestamp: Date;
  quickReplies?: string[];
}

interface ChatWidgetProps {
  position?: 'bottom-right' | 'bottom-left';
}

const ORDER_RE = /\bABL-\d{8}-[A-Z0-9]{4}\b/i;

export default function ChatWidget({ position = 'bottom-right' }: ChatWidgetProps) {
  const t = useTranslations('chat');
  const locale = useLocale();
  const isRTL = locale === 'ar' || locale === 'he';
  const side = isRTL ? 'bottom-left' : position;

  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [whatsapp, setWhatsapp] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    fetch('/api/store/settings/public')
      .then((r) => r.json())
      .then((data) => setWhatsapp(normalizeWhatsAppNumber(data.whatsapp)))
      .catch(() => setWhatsapp(null));
  }, []);

  const suggestions = [
    t('qShipping'),
    t('qReturns'),
    t('qSize'),
    t('qPay'),
    t('qTrack'),
    t('qContact'),
  ];

  const openChat = () => {
    setIsOpen(true);
    if (messages.length === 0) {
      setMessages([{
        id: '1',
        role: 'bot',
        content: t('greeting'),
        timestamp: new Date(),
        quickReplies: suggestions,
      }]);
    }
  };

  async function lookupOrder(orderNumber: string, phone?: string) {
    if (!phone) {
      return t('needPhone', { order: orderNumber });
    }
    try {
      const res = await fetch(
        `/api/orders/track?orderNumber=${encodeURIComponent(orderNumber)}&phone=${encodeURIComponent(phone)}`,
      );
      if (res.status === 404) return t('orderMissing', { order: orderNumber });
      if (!res.ok) return t('trackUnavailable');
      const data = await res.json();
      const statusKey = String(data.order?.status || '').toLowerCase();
      const status = t.has(`status.${statusKey}`) ? t(`status.${statusKey}`) : data.order?.status;
      return t('orderFound', { order: data.order.orderNumber, status });
    } catch {
      return t('trackUnavailable');
    }
  }

  async function answer(content: string): Promise<{ answer: string; quickReplies?: string[] }> {
    const lower = content.toLowerCase();
    const orderMatch = content.match(ORDER_RE);
    const phoneMatch = content.match(/(\+?97[02]\d{8,9}|0\d{8,9})/);

    if (orderMatch) {
      return {
        answer: await lookupOrder(orderMatch[0].toUpperCase(), phoneMatch?.[0]),
        quickReplies: [t('qTrack'), t('qContact')],
      };
    }
    if (/(ship|deliver|توصيل|משלוח)/i.test(content) || lower.includes('shipping')) {
      return { answer: t('aShipping'), quickReplies: [t('qPay'), t('qTrack')] };
    }
    if (/(return|refund|exchange|إرجاع|החזר)/i.test(content)) {
      return { answer: t('aReturns'), quickReplies: [t('qContact')] };
    }
    if (/(size|fit|مقاس|מידה)/i.test(content)) {
      return { answer: t('aSize'), quickReplies: [t('qContact')] };
    }
    if (/(pay|card|cod|visa|دفع|תשלום)/i.test(content)) {
      return { answer: t('aPay'), quickReplies: [t('qShipping')] };
    }
    if (/(track|order|طلب|הזמנה)/i.test(content)) {
      return { answer: t('aTrack'), quickReplies: [t('qContact')] };
    }
    if (/(product|size available|منتج|מוצר)/i.test(content)) {
      return { answer: t('aProducts'), quickReplies: [t('qSize'), t('qContact')] };
    }
    if (/(contact|support|help|whatsapp|تواصل|צור קשר)/i.test(content)) {
      return { answer: t('aContact'), quickReplies: suggestions };
    }
    return { answer: t('aFallback'), quickReplies: suggestions };
  }

  const sendMessage = async (content: string) => {
    if (!content.trim()) return;
    setMessages((prev) => [...prev, {
      id: Date.now().toString(),
      role: 'user',
      content,
      timestamp: new Date(),
    }]);
    setInput('');
    setIsTyping(true);
    const response = await answer(content);
    setIsTyping(false);
    setMessages((prev) => [...prev, {
      id: `${Date.now()}-bot`,
      role: 'bot',
      content: response.answer,
      timestamp: new Date(),
      quickReplies: response.quickReplies,
    }]);
  };

  const waUrl = whatsapp ? buildWhatsAppUrl('general', locale, whatsapp) : null;

  return (
    <>
      <motion.button
        type="button"
        onClick={openChat}
        aria-label={t('open')}
        className={cn(
          'fixed z-40 p-4 bg-black text-white rounded-full shadow-xl',
          side === 'bottom-right' ? 'bottom-24 right-4 md:bottom-6 md:right-6' : 'bottom-24 left-4 md:bottom-6 md:left-6',
          isOpen && 'hidden',
        )}
      >
        <ChatBubbleLeftRightIcon className="w-6 h-6" />
      </motion.button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className={cn(
              'fixed z-50 w-96 max-w-[calc(100vw-2rem)] bg-white rounded-2xl shadow-2xl overflow-hidden',
              side === 'bottom-right' ? 'bottom-6 right-4' : 'bottom-6 left-4',
            )}
            role="dialog"
            aria-label={t('title')}
          >
            <div className="flex items-center justify-between p-4 bg-black text-white">
              <div>
                <h3 className="font-semibold">{t('title')}</h3>
                <p className="text-xs text-white/70">{t('subtitle')}</p>
              </div>
              <button type="button" onClick={() => setIsOpen(false)} className="p-2 hover:bg-white/20 rounded-lg" aria-label={t('close')}>
                <XMarkIcon className="w-5 h-5" />
              </button>
            </div>

            <div className="h-80 overflow-y-auto p-4 space-y-4">
              {messages.map((msg) => (
                <div key={msg.id} className={cn('flex', msg.role === 'user' ? 'justify-end' : 'justify-start')}>
                  <div className={cn(
                    'max-w-[80%] rounded-2xl px-4 py-2',
                    msg.role === 'user' ? 'bg-black text-white rounded-br-none' : 'bg-primary-100 rounded-bl-none',
                  )}>
                    <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                  </div>
                </div>
              ))}

              {messages.length > 0 && messages[messages.length - 1].quickReplies && (
                <div className="flex flex-wrap gap-2">
                  {messages[messages.length - 1].quickReplies!.map((reply) => (
                    <button
                      key={reply}
                      type="button"
                      onClick={() => sendMessage(reply)}
                      className="px-3 py-1.5 text-sm border border-primary-300 rounded-full hover:bg-primary-50"
                    >
                      {reply}
                    </button>
                  ))}
                </div>
              )}

              {isTyping && (
                <p className="text-sm text-primary-500">{t('lookingUp')}</p>
              )}
              <div ref={messagesEndRef} />
            </div>

            {waUrl && (
              <div className="px-4 py-2 bg-primary-50 border-t border-primary-100">
                <a href={waUrl} target="_blank" rel="noopener noreferrer" className="w-full flex items-center justify-center gap-2 py-2 text-sm text-green-700">
                  {t('whatsapp')}
                </a>
              </div>
            )}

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
                placeholder={t('placeholder')}
                className="flex-1 px-4 py-2 bg-primary-50 rounded-full focus:outline-none focus:ring-2 focus:ring-black"
              />
              <button
                type="submit"
                disabled={!input.trim()}
                className={cn(
                  'p-2 rounded-full',
                  input.trim() ? 'bg-black text-white' : 'bg-primary-200 text-primary-400',
                )}
                aria-label={t('send')}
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
