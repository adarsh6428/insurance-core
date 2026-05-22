/**
 * Content Type Configuration - Icons, colors, and metadata for content types
 * Supports dark mode and theme colors
 */
import React from 'react';
import {
  Layers,
  BookOpen,
  HelpCircle,
  GitBranch,
  Clock,
  Table2,
  FileText,
  Headphones,
  Video,
} from 'lucide-react';

export type ContentTypeKey =
  | 'flashcards'
  | 'study_guide'
  | 'faq'
  | 'mind_map'
  | 'timeline'
  | 'data_table'
  | 'report'
  | 'audio_overview'
  | 'video_overview';

export interface ContentTypeColor {
  gradient: string;
  bg: string;
  text: string;
  border: string;
}

// Content type icons - returns JSX element with configurable size
export const getContentTypeIcon = (type: string, className = 'w-5 h-5'): React.ReactNode => {
  const icons: Record<string, React.ReactNode> = {
    flashcards: <Layers className={className} />,
    study_guide: <BookOpen className={className} />,
    faq: <HelpCircle className={className} />,
    mind_map: <GitBranch className={className} />,
    timeline: <Clock className={className} />,
    data_table: <Table2 className={className} />,
    report: <FileText className={className} />,
    audio_overview: <Headphones className={className} />,
    video_overview: <Video className={className} />,
  };
  return icons[type] || <FileText className={className} />;
};

// Static icon mapping for backward compatibility
export const CONTENT_TYPE_ICONS: Record<string, React.ReactNode> = {
  flashcards: <Layers className="w-5 h-5" />,
  study_guide: <BookOpen className="w-5 h-5" />,
  faq: <HelpCircle className="w-5 h-5" />,
  mind_map: <GitBranch className="w-5 h-5" />,
  timeline: <Clock className="w-5 h-5" />,
  data_table: <Table2 className="w-5 h-5" />,
  report: <FileText className="w-5 h-5" />,
  audio_overview: <Headphones className="w-5 h-5" />,
  video_overview: <Video className="w-5 h-5" />,
};

// Content type colors with dark mode support
export const CONTENT_TYPE_COLORS: Record<string, ContentTypeColor> = {
  flashcards: {
    gradient: 'from-violet-500 to-purple-600',
    bg: 'bg-violet-100 dark:bg-violet-900/30',
    text: 'text-violet-600 dark:text-violet-400',
    border: 'border-violet-200 dark:border-violet-800',
  },
  study_guide: {
    gradient: 'from-blue-500 to-indigo-600',
    bg: 'bg-blue-100 dark:bg-blue-900/30',
    text: 'text-blue-600 dark:text-blue-400',
    border: 'border-blue-200 dark:border-blue-800',
  },
  faq: {
    gradient: 'from-emerald-500 to-teal-600',
    bg: 'bg-emerald-100 dark:bg-emerald-900/30',
    text: 'text-emerald-600 dark:text-emerald-400',
    border: 'border-emerald-200 dark:border-emerald-800',
  },
  mind_map: {
    gradient: 'from-cyan-500 to-blue-600',
    bg: 'bg-cyan-100 dark:bg-cyan-900/30',
    text: 'text-cyan-600 dark:text-cyan-400',
    border: 'border-cyan-200 dark:border-cyan-800',
  },
  timeline: {
    gradient: 'from-amber-500 to-orange-600',
    bg: 'bg-amber-100 dark:bg-amber-900/30',
    text: 'text-amber-600 dark:text-amber-400',
    border: 'border-amber-200 dark:border-amber-800',
  },
  data_table: {
    gradient: 'from-slate-500 to-slate-600',
    bg: 'bg-slate-100 dark:bg-slate-800',
    text: 'text-slate-600 dark:text-slate-400',
    border: 'border-slate-200 dark:border-slate-700',
  },
  report: {
    gradient: 'from-rose-500 to-pink-600',
    bg: 'bg-rose-100 dark:bg-rose-900/30',
    text: 'text-rose-600 dark:text-rose-400',
    border: 'border-rose-200 dark:border-rose-800',
  },
  audio_overview: {
    gradient: 'from-purple-500 to-violet-600',
    bg: 'bg-purple-100 dark:bg-purple-900/30',
    text: 'text-purple-600 dark:text-purple-400',
    border: 'border-purple-200 dark:border-purple-800',
  },
  video_overview: {
    gradient: 'from-pink-500 to-rose-600',
    bg: 'bg-pink-100 dark:bg-pink-900/30',
    text: 'text-pink-600 dark:text-pink-400',
    border: 'border-pink-200 dark:border-pink-800',
  },
};

// Helper function to get colors with fallback
export const getContentTypeColors = (type: string): ContentTypeColor => {
  return CONTENT_TYPE_COLORS[type] || CONTENT_TYPE_COLORS.flashcards;
};

// Content type labels for i18n keys
export const CONTENT_TYPE_LABELS: Record<string, { nameKey: string; descKey: string }> = {
  flashcards: { nameKey: 'knowledgehub.contentStudio.types.flashcards', descKey: 'knowledgehub.contentStudio.types.flashcardsDesc' },
  study_guide: { nameKey: 'knowledgehub.contentStudio.types.studyGuide', descKey: 'knowledgehub.contentStudio.types.studyGuideDesc' },
  faq: { nameKey: 'knowledgehub.contentStudio.types.faq', descKey: 'knowledgehub.contentStudio.types.faqDesc' },
  mind_map: { nameKey: 'knowledgehub.contentStudio.types.mindMap', descKey: 'knowledgehub.contentStudio.types.mindMapDesc' },
  timeline: { nameKey: 'knowledgehub.contentStudio.types.timeline', descKey: 'knowledgehub.contentStudio.types.timelineDesc' },
  data_table: { nameKey: 'knowledgehub.contentStudio.types.dataTable', descKey: 'knowledgehub.contentStudio.types.dataTableDesc' },
  report: { nameKey: 'knowledgehub.contentStudio.types.report', descKey: 'knowledgehub.contentStudio.types.reportDesc' },
  audio_overview: { nameKey: 'knowledgehub.contentStudio.types.audioOverview', descKey: 'knowledgehub.contentStudio.types.audioOverviewDesc' },
  video_overview: { nameKey: 'knowledgehub.contentStudio.types.videoOverview', descKey: 'knowledgehub.contentStudio.types.videoOverviewDesc' },
};

// Audio/Video language and voice configuration
export const LANGUAGE_OPTIONS = [
  { value: 'en-gb', label: 'English (UK)' },
  { value: 'en-us', label: 'English (US)' },
  { value: 'hi', label: 'Hindi (हिन्दी)' },
  { value: 'te', label: 'Telugu (తెలుగు)' },
  { value: 'ml', label: 'Malayalam (മലയാളം)' },
  { value: 'ne', label: 'Nepali (नेपाली)' },
];

// Voice information with gender for proper host pairing
export interface VoiceOption {
  value: string;
  label: string;
  gender: 'male' | 'female' | 'neutral';
  speakerName: string; // Name used in dialogue (must match gender)
}

// Available voices - matched to backend TTS models in appsettings.json
// To add more voices: download Piper ONNX models and update TTS:Voices config
export const VOICE_OPTIONS_BY_LANGUAGE: Record<string, VoiceOption[]> = {
  'en-gb': [
    { value: 'alba-medium', label: 'Alba (Female)', gender: 'female', speakerName: 'Emma' },
    { value: 'jenny-medium', label: 'Jenny (Female)', gender: 'female', speakerName: 'Sarah' },
  ],
  'en-us': [
    { value: 'lessac-medium', label: 'Lessac (Male)', gender: 'male', speakerName: 'Alex' },
    { value: 'amy-medium', label: 'Amy (Female)', gender: 'female', speakerName: 'Jordan' },
  ],
  hi: [
    { value: 'rohan-medium', label: 'Rohan (Male)', gender: 'male', speakerName: 'Rohan' },
    { value: 'priyamvada-medium', label: 'Priyamvada (Female)', gender: 'female', speakerName: 'Priya' },
  ],
  te: [
    { value: 'venkatesh-medium', label: 'Venkatesh (Male)', gender: 'male', speakerName: 'Ravi' },
    { value: 'maya-medium', label: 'Maya (Female)', gender: 'female', speakerName: 'Maya' },
  ],
  ml: [
    { value: 'arjun-medium', label: 'Arjun (Male)', gender: 'male', speakerName: 'Arjun' },
    { value: 'meera-medium', label: 'Meera (Female)', gender: 'female', speakerName: 'Meera' },
  ],
  ne: [
    { value: 'google-nepali', label: 'Google Voice', gender: 'neutral', speakerName: 'Host' },
    { value: 'chitwan-medium', label: 'Chitwan Voice', gender: 'neutral', speakerName: 'Co-Host' },
  ],
};

// Default voice pairs for two-host dialogue (Host A, Host B)
// Languages with only 1 voice will use same voice for both hosts
export const DEFAULT_VOICE_PAIRS: Record<string, { hostA: string; hostB: string }> = {
  'en-gb': { hostA: 'alba-medium', hostB: 'jenny-medium' },
  'en-us': { hostA: 'lessac-medium', hostB: 'amy-medium' },
  hi: { hostA: 'rohan-medium', hostB: 'priyamvada-medium' },
  te: { hostA: 'venkatesh-medium', hostB: 'maya-medium' },
  ml: { hostA: 'arjun-medium', hostB: 'meera-medium' },
  ne: { hostA: 'google-nepali', hostB: 'chitwan-medium' },
};

export const DEFAULT_LANGUAGE = 'en-us';
export const DEFAULT_VOICE = 'lessac-medium';

// Get default voice for a language
export const getDefaultVoice = (language: string): string => {
  const voices = VOICE_OPTIONS_BY_LANGUAGE[language];
  return voices?.[0]?.value || DEFAULT_VOICE;
};

// Get default voice pair for a language
export const getDefaultVoicePair = (language: string): { hostA: string; hostB: string } => {
  return DEFAULT_VOICE_PAIRS[language] || DEFAULT_VOICE_PAIRS['en-us'];
};

// Get voice info by value
export const getVoiceInfo = (language: string, voiceValue: string): VoiceOption | undefined => {
  const voices = VOICE_OPTIONS_BY_LANGUAGE[language] || [];
  return voices.find((v) => v.value === voiceValue);
};
