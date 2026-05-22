/**
 * Knowledge Hub Module Navigation Configuration
 *
 * Navigation structure for the Knowledge Hub module (AI Knowledge Base).
 * Includes: Dashboard, Knowledge Units, Categories, Upload
 *
 * NOTE: Access is controlled by backend template (licencemoduleuimap).
 * Translation keys follow module-prefixed pattern: knowledgehub.nav.*
 */
import {
  LayoutDashboard,
  BookOpen,
  FolderTree,
  Upload,
  Search,
  BarChart3,
  Shield,
  MessageCircle,
  Activity,
  ListTodo,
  AudioLines,
  Sparkles,
  Layers,
  BookText,
  GitCommit,
} from 'lucide-react';
import type { ModuleNavGroup } from '@/types/module.types';

export const knowledgehubNavGroups: ModuleNavGroup[] = [
  {
    id: 'overview',
    titleKey: 'knowledgehub.nav.groups.overview',
    icon: LayoutDashboard,
    defaultExpanded: true,
    items: [
      {
        id: 'knowledgehubDashboard',
        path: '/knowledgehub/dashboard',
        translationKey: 'knowledgehub.nav.dashboard',
        icon: LayoutDashboard,
      },
    ],
  },
  {
    id: 'content',
    titleKey: 'knowledgehub.nav.groups.content',
    icon: BookOpen,
    defaultExpanded: true,
    items: [
      {
        id: 'units',
        path: '/knowledgehub/units',
        translationKey: 'knowledgehub.nav.units',
        icon: BookOpen,
      },
      {
        id: 'categories',
        path: '/knowledgehub/categories',
        translationKey: 'knowledgehub.nav.categories',
        icon: FolderTree,
      },
      {
        id: 'upload',
        path: '/knowledgehub/upload',
        translationKey: 'knowledgehub.nav.upload',
        icon: Upload,
      },
      {
        id: 'transcriptions',
        path: '/knowledgehub/transcriptions',
        translationKey: 'knowledgehub.nav.transcriptions',
        icon: AudioLines,
      },
    ],
  },
  {
    id: 'tools',
    titleKey: 'knowledgehub.nav.groups.tools',
    icon: Search,
    items: [
      {
        id: 'chat',
        path: '/knowledgehub/chat',
        translationKey: 'knowledgehub.nav.chat',
        icon: MessageCircle,
      },
      {
        id: 'workspace',
        path: '/knowledgehub/workspace',
        translationKey: 'knowledgehub.nav.workspace',
        icon: Layers,
      },
      {
        id: 'search',
        path: '/knowledgehub/search',
        translationKey: 'knowledgehub.nav.search',
        icon: Search,
      },
      {
        id: 'analytics',
        path: '/knowledgehub/analytics',
        translationKey: 'knowledgehub.nav.analytics',
        icon: BarChart3,
      },
      {
        id: 'metrics',
        path: '/knowledgehub/metrics',
        translationKey: 'knowledgehub.nav.metrics',
        icon: Activity,
      },
      {
        id: 'processing',
        path: '/knowledgehub/processing',
        translationKey: 'knowledgehub.nav.processing',
        icon: ListTodo,
      },
      {
        id: 'content-studio',
        path: '/knowledgehub/content-studio',
        translationKey: 'knowledgehub.nav.contentStudio',
        icon: Sparkles,
      },
      {
        id: 'git-checker',
        path: '/knowledgehub/git-checker',
        translationKey: 'knowledgehub.nav.gitChecker',
        icon: GitCommit,
      },
      {
        id: 'admin',
        path: '/knowledgehub/admin',
        translationKey: 'knowledgehub.nav.admin',
        icon: Shield,
      },
      {
        id: 'documentation',
        path: '/knowledgehub/documentation',
        translationKey: 'knowledgehub.nav.documentation',
        icon: BookText,
      },
    ],
  },
];
