'use client';

import { useState } from 'react';
import { Dialog, Transition, RadioGroup } from '@headlessui/react';
import { Fragment } from 'react';
import { 
  XMarkIcon, 
  CheckCircleIcon,
  ArrowRightIcon,
  ArrowLeftIcon 
} from '@heroicons/react/24/outline';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';

/**
 * Size recommendation based on user inputs
 */
interface SizeRecommendation {
  size: string;
  confidence: 'high' | 'medium' | 'low';
  note?: string;
}

interface SizeAdvisorProps {
  open: boolean;
  onClose: () => void;
  productCategory: 'men' | 'women' | 'kids';
  availableSizes: string[];
  onSizeSelect: (size: string) => void;
}

interface QuestionnaireData {
  height?: number;
  weight?: number;
  bodyType?: 'slim' | 'regular' | 'athletic' | 'relaxed';
  usualSize?: string;
  fitPreference?: 'tight' | 'regular' | 'loose';
}

const STEPS = ['measurements', 'bodyType', 'preference', 'result'] as const;

/**
 * SizeAdvisor - AI-powered size recommendation component
 * 
 * Features:
 * - Simple questionnaire (height, weight, body type)
 * - Personalized size recommendation
 * - Confidence indicator
 * - Fit preference adjustment
 * 
 * @example
 * ```tsx
 * <SizeAdvisor
 *   open={showAdvisor}
 *   onClose={() => setShowAdvisor(false)}
 *   productCategory="men"
 *   availableSizes={['S', 'M', 'L', 'XL']}
 *   onSizeSelect={(size) => setSelectedSize(size)}
 * />
 * ```
 */
export default function SizeAdvisor({
  open,
  onClose,
  productCategory,
  availableSizes,
  onSizeSelect,
}: SizeAdvisorProps) {
  const [step, setStep] = useState(0);
  const [data, setData] = useState<QuestionnaireData>({});
  const [recommendation, setRecommendation] = useState<SizeRecommendation | null>(null);

  const currentStep = STEPS[step];

  const calculateRecommendation = (): SizeRecommendation => {
    const { height = 170, weight = 70, bodyType = 'regular', fitPreference = 'regular' } = data;
    
    // Simple BMI-based calculation (can be enhanced with ML)
    const bmi = weight / Math.pow(height / 100, 2);
    
    let baseSize: string;
    if (productCategory === 'kids') {
      // Kids sizing based on height
      if (height < 110) baseSize = '3-4Y';
      else if (height < 122) baseSize = '5-6Y';
      else if (height < 134) baseSize = '7-8Y';
      else if (height < 146) baseSize = '9-10Y';
      else baseSize = '11-12Y';
    } else {
      // Adult sizing based on BMI
      if (bmi < 18.5) baseSize = productCategory === 'women' ? 'XS' : 'S';
      else if (bmi < 23) baseSize = productCategory === 'women' ? 'S' : 'M';
      else if (bmi < 26) baseSize = 'M';
      else if (bmi < 29) baseSize = 'L';
      else baseSize = 'XL';
    }

    // Adjust for body type
    if (bodyType === 'athletic' && productCategory !== 'kids') {
      const sizeIndex = availableSizes.indexOf(baseSize);
      if (sizeIndex < availableSizes.length - 1) {
        baseSize = availableSizes[sizeIndex + 1];
      }
    }

    // Adjust for fit preference
    if (fitPreference === 'loose' && productCategory !== 'kids') {
      const sizeIndex = availableSizes.indexOf(baseSize);
      if (sizeIndex < availableSizes.length - 1) {
        baseSize = availableSizes[sizeIndex + 1];
      }
    } else if (fitPreference === 'tight') {
      const sizeIndex = availableSizes.indexOf(baseSize);
      if (sizeIndex > 0) {
        baseSize = availableSizes[sizeIndex - 1];
      }
    }

    // Ensure size is available
    if (!availableSizes.includes(baseSize)) {
      baseSize = availableSizes[Math.floor(availableSizes.length / 2)];
    }

    // Calculate confidence
    let confidence: 'high' | 'medium' | 'low' = 'high';
    if (!data.bodyType || !data.fitPreference) confidence = 'medium';
    if (!data.height || !data.weight) confidence = 'low';

    return {
      size: baseSize,
      confidence,
      note: confidence === 'high' 
        ? 'Based on your measurements and preferences'
        : 'Provide more details for better accuracy',
    };
  };

  const handleNext = () => {
    if (step < STEPS.length - 2) {
      setStep(step + 1);
    } else if (step === STEPS.length - 2) {
      setRecommendation(calculateRecommendation());
      setStep(step + 1);
    }
  };

  const handleBack = () => {
    if (step > 0) setStep(step - 1);
  };

  const handleSelectRecommendation = () => {
    if (recommendation) {
      onSizeSelect(recommendation.size);
      onClose();
      setStep(0);
      setData({});
      setRecommendation(null);
    }
  };

  const bodyTypes = [
    { id: 'slim', label: 'Slim', description: 'Narrow shoulders and hips' },
    { id: 'regular', label: 'Regular', description: 'Balanced proportions' },
    { id: 'athletic', label: 'Athletic', description: 'Broad shoulders, narrow waist' },
    { id: 'relaxed', label: 'Relaxed', description: 'Fuller build' },
  ];

  const fitPreferences = [
    { id: 'tight', label: 'Fitted', description: 'Close to body' },
    { id: 'regular', label: 'Regular', description: 'Comfortable fit' },
    { id: 'loose', label: 'Relaxed', description: 'Extra room' },
  ];

  return (
    <Transition show={open} as={Fragment}>
      <Dialog onClose={onClose} className="relative z-50">
        <Transition.Child
          as={Fragment}
          enter="ease-out duration-300"
          enterFrom="opacity-0"
          enterTo="opacity-100"
          leave="ease-in duration-200"
          leaveFrom="opacity-100"
          leaveTo="opacity-0"
        >
          <div className="fixed inset-0 bg-black/50" />
        </Transition.Child>

        <div className="fixed inset-0 overflow-y-auto">
          <div className="flex min-h-full items-center justify-center p-4">
            <Transition.Child
              as={Fragment}
              enter="ease-out duration-300"
              enterFrom="opacity-0 scale-95"
              enterTo="opacity-100 scale-100"
              leave="ease-in duration-200"
              leaveFrom="opacity-100 scale-100"
              leaveTo="opacity-0 scale-95"
            >
              <Dialog.Panel className="w-full max-w-md bg-white rounded-2xl shadow-xl overflow-hidden">
                {/* Header */}
                <div className="flex items-center justify-between p-4 border-b">
                  <Dialog.Title className="text-lg font-semibold">
                    AI Size Advisor
                  </Dialog.Title>
                  <button
                    onClick={onClose}
                    className="p-2 hover:bg-primary-100 rounded-lg"
                  >
                    <XMarkIcon className="w-5 h-5" />
                  </button>
                </div>

                {/* Progress */}
                <div className="px-4 pt-4">
                  <div className="flex gap-1">
                    {STEPS.map((_, i) => (
                      <div
                        key={i}
                        className={cn(
                          'h-1 flex-1 rounded-full transition-colors',
                          i <= step ? 'bg-black' : 'bg-primary-200'
                        )}
                      />
                    ))}
                  </div>
                </div>

                <div className="p-6">
                  <AnimatePresence mode="wait">
                    {/* Step 1: Measurements */}
                    {currentStep === 'measurements' && (
                      <motion.div
                        key="measurements"
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -20 }}
                        className="space-y-6"
                      >
                        <h3 className="text-lg font-medium">Your Measurements</h3>
                        
                        <div className="space-y-4">
                          <div>
                            <label className="block text-sm font-medium mb-2">
                              Height (cm)
                            </label>
                            <input
                              type="number"
                              value={data.height || ''}
                              onChange={(e) => setData({ ...data, height: Number(e.target.value) })}
                              placeholder="170"
                              className="w-full px-4 py-3 border border-primary-200 rounded-lg focus:outline-none focus:border-black"
                            />
                          </div>

                          <div>
                            <label className="block text-sm font-medium mb-2">
                              Weight (kg)
                            </label>
                            <input
                              type="number"
                              value={data.weight || ''}
                              onChange={(e) => setData({ ...data, weight: Number(e.target.value) })}
                              placeholder="70"
                              className="w-full px-4 py-3 border border-primary-200 rounded-lg focus:outline-none focus:border-black"
                            />
                          </div>

                          <div>
                            <label className="block text-sm font-medium mb-2">
                              Your usual size (optional)
                            </label>
                            <select
                              value={data.usualSize || ''}
                              onChange={(e) => setData({ ...data, usualSize: e.target.value })}
                              className="w-full px-4 py-3 border border-primary-200 rounded-lg focus:outline-none focus:border-black"
                            >
                              <option value="">Select...</option>
                              {availableSizes.map((size) => (
                                <option key={size} value={size}>{size}</option>
                              ))}
                            </select>
                          </div>
                        </div>
                      </motion.div>
                    )}

                    {/* Step 2: Body Type */}
                    {currentStep === 'bodyType' && (
                      <motion.div
                        key="bodyType"
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -20 }}
                        className="space-y-6"
                      >
                        <h3 className="text-lg font-medium">Your Body Type</h3>
                        
                        <RadioGroup
                          value={data.bodyType}
                          onChange={(value) => setData({ ...data, bodyType: value })}
                          className="space-y-3"
                        >
                          {bodyTypes.map((type) => (
                            <RadioGroup.Option
                              key={type.id}
                              value={type.id}
                              className={({ checked }) => cn(
                                'p-4 border rounded-lg cursor-pointer transition-colors',
                                checked ? 'border-black bg-primary-50' : 'border-primary-200 hover:border-primary-400'
                              )}
                            >
                              {({ checked }) => (
                                <div className="flex items-center justify-between">
                                  <div>
                                    <p className="font-medium">{type.label}</p>
                                    <p className="text-sm text-primary-500">{type.description}</p>
                                  </div>
                                  {checked && <CheckCircleIcon className="w-5 h-5" />}
                                </div>
                              )}
                            </RadioGroup.Option>
                          ))}
                        </RadioGroup>
                      </motion.div>
                    )}

                    {/* Step 3: Fit Preference */}
                    {currentStep === 'preference' && (
                      <motion.div
                        key="preference"
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -20 }}
                        className="space-y-6"
                      >
                        <h3 className="text-lg font-medium">How do you like your clothes to fit?</h3>
                        
                        <RadioGroup
                          value={data.fitPreference}
                          onChange={(value) => setData({ ...data, fitPreference: value })}
                          className="space-y-3"
                        >
                          {fitPreferences.map((pref) => (
                            <RadioGroup.Option
                              key={pref.id}
                              value={pref.id}
                              className={({ checked }) => cn(
                                'p-4 border rounded-lg cursor-pointer transition-colors',
                                checked ? 'border-black bg-primary-50' : 'border-primary-200 hover:border-primary-400'
                              )}
                            >
                              {({ checked }) => (
                                <div className="flex items-center justify-between">
                                  <div>
                                    <p className="font-medium">{pref.label}</p>
                                    <p className="text-sm text-primary-500">{pref.description}</p>
                                  </div>
                                  {checked && <CheckCircleIcon className="w-5 h-5" />}
                                </div>
                              )}
                            </RadioGroup.Option>
                          ))}
                        </RadioGroup>
                      </motion.div>
                    )}

                    {/* Step 4: Result */}
                    {currentStep === 'result' && recommendation && (
                      <motion.div
                        key="result"
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="text-center space-y-6"
                      >
                        <div className="w-24 h-24 mx-auto bg-black text-white rounded-full flex items-center justify-center">
                          <span className="text-3xl font-bold">{recommendation.size}</span>
                        </div>

                        <div>
                          <h3 className="text-xl font-semibold mb-2">
                            We recommend size {recommendation.size}
                          </h3>
                          <p className="text-primary-500">{recommendation.note}</p>
                        </div>

                        <div className="flex items-center justify-center gap-2">
                          <span className="text-sm text-primary-500">Confidence:</span>
                          <div className="flex gap-1">
                            {['high', 'medium', 'low'].map((level, i) => (
                              <div
                                key={level}
                                className={cn(
                                  'w-3 h-3 rounded-full',
                                  i === 0 && 'bg-green-500',
                                  i === 1 && (recommendation.confidence !== 'low' ? 'bg-green-500' : 'bg-primary-200'),
                                  i === 2 && (recommendation.confidence === 'high' ? 'bg-green-500' : 'bg-primary-200')
                                )}
                              />
                            ))}
                          </div>
                          <span className="text-sm capitalize">{recommendation.confidence}</span>
                        </div>

                        <button
                          onClick={handleSelectRecommendation}
                          className="w-full py-3 bg-black text-white rounded-lg hover:bg-primary-800 transition-colors"
                        >
                          Select Size {recommendation.size}
                        </button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Navigation */}
                {currentStep !== 'result' && (
                  <div className="flex items-center justify-between p-4 border-t">
                    <button
                      onClick={handleBack}
                      disabled={step === 0}
                      className={cn(
                        'flex items-center gap-2 px-4 py-2 rounded-lg transition-colors',
                        step === 0 ? 'opacity-50 cursor-not-allowed' : 'hover:bg-primary-100'
                      )}
                    >
                      <ArrowLeftIcon className="w-4 h-4" />
                      Back
                    </button>
                    <button
                      onClick={handleNext}
                      className="flex items-center gap-2 px-6 py-2 bg-black text-white rounded-lg hover:bg-primary-800"
                    >
                      {step === STEPS.length - 2 ? 'Get Recommendation' : 'Next'}
                      <ArrowRightIcon className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </Dialog.Panel>
            </Transition.Child>
          </div>
        </div>
      </Dialog>
    </Transition>
  );
}
