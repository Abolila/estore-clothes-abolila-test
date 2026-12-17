'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import { MicrophoneIcon, CameraIcon, XMarkIcon } from '@heroicons/react/24/outline';
import { motion, AnimatePresence } from 'framer-motion';
import { normalizeArabic, debounce } from '@/lib/utils';

interface SpeechRecognitionEvent {
  results: SpeechRecognitionResultList;
}

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  start: () => void;
  stop: () => void;
}

/**
 * Common typos and their corrections for fashion/clothing terms
 */
const TYPO_CORRECTIONS: Record<string, string> = {
  'sheos': 'shoes',
  'shitr': 'shirt',
  'shrits': 'shirts',
  'jeens': 'jeans',
  'jaens': 'jeans',
  'dreses': 'dresses',
  'dres': 'dress',
  'tshrit': 'tshirt',
  'snekers': 'sneakers',
  'accesories': 'accessories',
  'jewlery': 'jewelry',
};

/**
 * Arabic dialect mappings (colloquial → formal)
 */
const ARABIC_DIALECT_MAP: Record<string, string> = {
  'بلوزة': 'قميص',
  'شوز': 'حذاء',
  'تيشيرت': 'قميص',
  'بنطلون': 'سروال',
  'جاكيت': 'سترة',
  'شنطة': 'حقيبة',
  'أوفر سايز': 'مقاس كبير',
};

/**
 * Semantic search mappings for natural language queries
 */
const SEMANTIC_MAPPINGS: Record<string, string[]> = {
  'wedding': ['formal', 'elegant', 'dress', 'suit'],
  'comfortable': ['casual', 'cotton', 'soft', 'relaxed'],
  'summer': ['light', 'breathable', 'shorts', 'sandals'],
  'winter': ['warm', 'coat', 'jacket', 'sweater'],
  'work': ['formal', 'office', 'professional', 'business'],
  'party': ['dress', 'elegant', 'sparkle', 'fancy'],
  'beach': ['swimwear', 'sandals', 'shorts', 'light'],
  'sport': ['athletic', 'sneakers', 'activewear', 'sports'],
};

interface SmartSearchProps {
  onSearch: (query: string, enhancedTerms: string[]) => void;
  placeholder?: string;
  className?: string;
}

/**
 * SmartSearch - AI-enhanced search component
 * 
 * Features:
 * - Typo tolerance
 * - Arabic dialect handling
 * - Semantic search understanding
 * - Voice search (Web Speech API)
 * - Image search placeholder
 * 
 * @example
 * ```tsx
 * <SmartSearch 
 *   onSearch={(query, terms) => handleSearch(query, terms)}
 *   placeholder="Search for products..."
 * />
 * ```
 */
export default function SmartSearch({ onSearch, placeholder, className }: SmartSearchProps) {
  const [query, setQuery] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [showImageUpload, setShowImageUpload] = useState(false);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  /**
   * Process query with AI enhancements
   */
  const processQuery = useCallback((rawQuery: string): { corrected: string; terms: string[] } => {
    let processed = rawQuery.toLowerCase().trim();
    const enhancedTerms: string[] = [];

    // Fix typos
    Object.entries(TYPO_CORRECTIONS).forEach(([typo, correction]) => {
      if (processed.includes(typo)) {
        processed = processed.replace(typo, correction);
        enhancedTerms.push(correction);
      }
    });

    // Handle Arabic dialects
    Object.entries(ARABIC_DIALECT_MAP).forEach(([dialect, formal]) => {
      if (processed.includes(dialect)) {
        processed = processed.replace(dialect, formal);
        enhancedTerms.push(formal);
      }
    });

    // Normalize Arabic text
    const normalizedArabic = normalizeArabic(processed);
    if (normalizedArabic !== processed) {
      enhancedTerms.push(normalizedArabic);
    }

    // Extract semantic meanings
    Object.entries(SEMANTIC_MAPPINGS).forEach(([trigger, related]) => {
      if (processed.includes(trigger)) {
        enhancedTerms.push(...related);
      }
    });

    return { corrected: processed, terms: Array.from(new Set(enhancedTerms)) };
  }, []);

  const debouncedSearch = useCallback(
    debounce((searchQuery: string) => {
      const { corrected, terms } = processQuery(searchQuery);
      onSearch(corrected, terms);
      
      // Generate suggestions based on query
      const newSuggestions: string[] = [];
      if (searchQuery.length > 2) {
        Object.entries(SEMANTIC_MAPPINGS).forEach(([key, values]) => {
          if (key.startsWith(searchQuery.toLowerCase())) {
            newSuggestions.push(key);
          }
        });
      }
      setSuggestions(newSuggestions.slice(0, 5));
    }, 300),
    [processQuery, onSearch]
  );

  /**
   * Initialize voice recognition
   */
  const startVoiceSearch = () => {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      alert('Voice search is not supported in this browser');
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = 'ar-SA'; // Arabic, can be made dynamic

    recognition.onstart = () => setIsListening(true);
    recognition.onend = () => setIsListening(false);
    recognition.onerror = () => setIsListening(false);
    
    recognition.onresult = (event) => {
      const transcript = Array.from(event.results)
        .map(result => result[0].transcript)
        .join('');
      setQuery(transcript);
      debouncedSearch(transcript);
    };

    recognitionRef.current = recognition;
    recognition.start();
  };

  const stopVoiceSearch = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
    setIsListening(false);
  };

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
  }, []);

  return (
    <div className={className}>
      <div className="relative">
        <input
          type="search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            debouncedSearch(e.target.value);
          }}
          placeholder={placeholder || 'Search with AI...'}
          className="w-full pl-4 pr-24 py-3 border border-primary-200 rounded-xl focus:outline-none focus:border-black focus:ring-1 focus:ring-black"
        />

        <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
          {/* Image Search (placeholder) */}
          <button
            onClick={() => setShowImageUpload(true)}
            className="p-2 hover:bg-primary-100 rounded-lg transition-colors"
            title="Search by image (coming soon)"
          >
            <CameraIcon className="w-5 h-5 text-primary-400" />
          </button>

          {/* Voice Search */}
          <button
            onClick={isListening ? stopVoiceSearch : startVoiceSearch}
            className={`p-2 rounded-lg transition-colors ${
              isListening 
                ? 'bg-red-100 text-red-500 animate-pulse' 
                : 'hover:bg-primary-100 text-primary-400'
            }`}
            title="Voice search"
          >
            <MicrophoneIcon className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Voice Listening Indicator */}
      <AnimatePresence>
        {isListening && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="mt-2 p-3 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2"
          >
            <div className="flex items-center gap-1">
              {[...Array(3)].map((_, i) => (
                <motion.div
                  key={i}
                  animate={{ scaleY: [1, 1.5, 1] }}
                  transition={{ repeat: Infinity, duration: 0.5, delay: i * 0.1 }}
                  className="w-1 h-4 bg-red-500 rounded-full"
                />
              ))}
            </div>
            <span className="text-sm text-red-600">Listening...</span>
            <button onClick={stopVoiceSearch} className="ml-auto">
              <XMarkIcon className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Search Suggestions */}
      <AnimatePresence>
        {suggestions.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="mt-2 p-2 bg-white border border-primary-200 rounded-lg shadow-lg"
          >
            {suggestions.map((suggestion, i) => (
              <button
                key={i}
                onClick={() => {
                  setQuery(suggestion);
                  debouncedSearch(suggestion);
                  setSuggestions([]);
                }}
                className="w-full px-3 py-2 text-left hover:bg-primary-50 rounded-lg text-sm"
              >
                {suggestion}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Image Upload Modal (placeholder) */}
      <AnimatePresence>
        {showImageUpload && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4"
            onClick={() => setShowImageUpload(false)}
          >
            <motion.div
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.9 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-2xl p-6 max-w-md w-full"
            >
              <h3 className="text-lg font-semibold mb-4">Search by Image</h3>
              <div className="border-2 border-dashed border-primary-200 rounded-xl p-8 text-center">
                <CameraIcon className="w-12 h-12 mx-auto text-primary-300 mb-4" />
                <p className="text-primary-500 mb-2">Coming Soon!</p>
                <p className="text-sm text-primary-400">
                  Upload a photo and we'll find similar products
                </p>
              </div>
              <button
                onClick={() => setShowImageUpload(false)}
                className="w-full mt-4 py-3 bg-black text-white rounded-lg hover:bg-primary-800"
              >
                Close
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// Web Speech API types
declare global {
  interface Window {
    SpeechRecognition: new () => SpeechRecognitionInstance;
    webkitSpeechRecognition: new () => SpeechRecognitionInstance;
  }
}
