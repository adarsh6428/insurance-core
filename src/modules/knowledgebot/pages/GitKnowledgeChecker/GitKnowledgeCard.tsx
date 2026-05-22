import React, { useState } from 'react';
import { useTranslation } from '@/context/LanguageContext';
import {
  CheckCircle2,
  XCircle,
  Edit3,
  ChevronDown,
  ChevronUp,
  AlertTriangle,
  Clock,
  Tag,
  FileCode,
  Eye,
} from 'lucide-react';
import { Card } from '@/components/ui';
import { Button } from '@/components/ui/Button';
import { DiffPreview } from './DiffPreview';
import { RelatedUnitsChip } from './RelatedUnitsChip';
import type { KnowledgeUnit } from '../../types';

interface RelatedUnit {
  id: number;
  title: string;
  similarity?: number;
  relationshiptype?: string;
}

interface GitKnowledgeCardProps {
  unit: KnowledgeUnit;
  isSelected: boolean;
  onToggleSelect: (id: number) => void;
  onApprove: (id: number) => void;
  onReject: (id: number, reason: string) => void;
  onEditApprove?: (id: number, content: string, summary: string) => void;
  isBreaking?: boolean;
  diff?: string;
  relatedUnits?: RelatedUnit[];
  onNavigateToUnit?: (unitId: number) => void;
}

const impactColors: Record<string, string> = {
  critical: 'bg-red-100 text-red-800 border-red-200 dark:bg-red-950/50 dark:text-red-300 dark:border-red-800',
  high: 'bg-orange-100 text-orange-800 border-orange-200 dark:bg-orange-950/50 dark:text-orange-300 dark:border-orange-800',
  medium: 'bg-yellow-100 text-yellow-800 border-yellow-200 dark:bg-yellow-950/50 dark:text-yellow-300 dark:border-yellow-800',
  low: 'bg-green-100 text-green-800 border-green-200 dark:bg-green-950/50 dark:text-green-300 dark:border-green-800',
  regulatory: 'bg-purple-100 text-purple-800 border-purple-200 dark:bg-purple-950/50 dark:text-purple-300 dark:border-purple-800',
};

export const GitKnowledgeCard: React.FC<GitKnowledgeCardProps> = ({
  unit,
  isSelected,
  onToggleSelect,
  onApprove,
  onReject,
  onEditApprove,
  isBreaking,
  diff,
  relatedUnits,
  onNavigateToUnit,
}) => {
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState(false);
  const [showDiff, setShowDiff] = useState(false);
  const [showRejectInput, setShowRejectInput] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [editedContent, setEditedContent] = useState(unit.content);
  const [editedSummary, setEditedSummary] = useState(unit.summary);

  const isBreakingUnit = isBreaking || unit.tags?.some(t => t.includes('breaking'));
  const impactLevel = unit.tags?.find(t => t.startsWith('git:impact_level:'))?.replace('git:impact_level:', '') || 'medium';
  const impactStyle = impactColors[impactLevel] || impactColors.medium;

  // Extract git metadata from tags
  const commitSha = unit.tags?.find(t => t.match(/^git:[a-f0-9]{7,}/))?.replace('git:', '') || undefined;

  const handleReject = () => {
    if (rejectReason.trim()) {
      onReject(unit.id, rejectReason);
      setShowRejectInput(false);
      setRejectReason('');
    }
  };

  const handleEditApprove = () => {
    if (onEditApprove) {
      onEditApprove(unit.id, editedContent, editedSummary);
    }
    setIsEditing(false);
  };

  const handleCancelEdit = () => {
    setEditedContent(unit.content);
    setEditedSummary(unit.summary);
    setIsEditing(false);
  };

  return (
    <Card className={`p-4 mb-3 transition-all dark:bg-slate-800/70 dark:border-slate-700 ${isBreakingUnit ? 'border-l-4 border-l-red-500 dark:border-l-red-400' : 'border-l-4 border-l-blue-400 dark:border-l-blue-500'} ${isSelected ? 'ring-2 ring-blue-500 dark:ring-blue-400' : ''}`}>
      <div className="flex items-start gap-3">
        {/* Checkbox */}
        <input
          type="checkbox"
          checked={isSelected}
          onChange={() => onToggleSelect(unit.id)}
          aria-label={`${t('knowledgehub.gitChecker.pending.selectAll', 'Select')} ${unit.title}`}
          className="mt-1 h-4 w-4 rounded border-gray-300 dark:border-slate-600 text-blue-600 focus:ring-blue-500 dark:bg-slate-700"
        />

        <div className="flex-1 min-w-0">
          {/* Header row */}
          <div className="flex items-center gap-2 flex-wrap mb-1">
            {isBreakingUnit && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-red-100 text-red-800 dark:bg-red-950/50 dark:text-red-300">
                <AlertTriangle size={12} /> {t('knowledgehub.gitChecker.card.breaking', 'BREAKING')}
              </span>
            )}
            <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${impactStyle}`}>
              {impactLevel}
            </span>
            {unit.categorycode && (
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-700 dark:bg-slate-700 dark:text-slate-300">
                {unit.categorycode}
              </span>
            )}
            <span className="text-xs text-gray-400 dark:text-slate-500 flex items-center gap-1">
              <Clock size={12} />
              {new Date(unit.addeddate || '').toLocaleDateString()}
            </span>
          </div>

          {/* Title */}
          <h3 className="text-sm font-semibold text-gray-900 dark:text-slate-100 mb-1">{unit.title}</h3>

          {/* Summary — editable or readonly */}
          {isEditing ? (
            <textarea
              value={editedSummary}
              onChange={e => setEditedSummary(e.target.value)}
              rows={2}
              aria-label={t('knowledgehub.gitChecker.card.summaryPlaceholder', 'Summary')}
              className="w-full text-sm border border-blue-300 dark:border-blue-700 rounded px-2 py-1 mb-2 focus:ring-1 focus:ring-blue-500 focus:border-blue-500 dark:bg-slate-900 dark:text-slate-200"
              placeholder={t('knowledgehub.gitChecker.card.summaryPlaceholder', 'Summary')}
            />
          ) : (
            <p className="text-sm text-gray-600 dark:text-slate-400 mb-2">{unit.summary}</p>
          )}

          {/* Tags */}
          {unit.tags && unit.tags.length > 0 && (
            <div className="flex items-center gap-1 flex-wrap mb-2">
              <Tag size={12} className="text-gray-400 dark:text-slate-500" />
              {unit.tags.filter(t => !t.startsWith('git:')).slice(0, 5).map(tag => (
                <span key={tag} className="px-1.5 py-0.5 rounded text-xs bg-gray-50 text-gray-600 border border-gray-200 dark:bg-slate-700/50 dark:text-slate-400 dark:border-slate-600">
                  {tag}
                </span>
              ))}
            </div>
          )}

          {/* Confidence score */}
          {unit.confidencescore != null && (
            <div className="flex items-center gap-2 mb-2">
              <span className="text-xs text-gray-500 dark:text-slate-400">{t('knowledgehub.gitChecker.card.aiConfidence', 'AI Confidence:')}</span>
              <div className="w-20 h-1.5 bg-gray-200 dark:bg-slate-700 rounded-full">
                <div
                  className={`h-full rounded-full ${unit.confidencescore >= 0.8 ? 'bg-green-500' : unit.confidencescore >= 0.6 ? 'bg-yellow-500' : 'bg-red-500'}`}
                  style={{ width: `${(unit.confidencescore ?? 0) * 100}%` }}
                />
              </div>
              <span className="text-xs font-mono text-gray-600 dark:text-slate-400">{((unit.confidencescore ?? 0) * 100).toFixed(0)}%</span>
            </div>
          )}

          {/* Related Units */}
          <RelatedUnitsChip
            relatedUnits={relatedUnits || []}
            onNavigate={onNavigateToUnit}
          />

          {/* Expandable content */}
          {expanded && (
            <div className="mt-3 pt-3 border-t border-gray-100 dark:border-slate-700">
              {isEditing ? (
                <textarea
                  value={editedContent}
                  onChange={e => setEditedContent(e.target.value)}
                  rows={12}
                  aria-label={t('knowledgehub.gitChecker.card.contentPlaceholder', 'Knowledge unit content')}
                  className="w-full text-sm font-mono border border-blue-300 dark:border-blue-700 rounded px-3 py-2 mb-3 focus:ring-1 focus:ring-blue-500 focus:border-blue-500 bg-blue-50/30 dark:bg-slate-900 dark:text-slate-200"
                  placeholder={t('knowledgehub.gitChecker.card.contentPlaceholder', 'Knowledge unit content')}
                />
              ) : (
                <div className="prose prose-sm max-w-none text-gray-700 dark:text-slate-300 whitespace-pre-wrap mb-3">
                  {unit.content}
                </div>
              )}

              {/* Questions */}
              {unit.questions && unit.questions.length > 0 && (
                <div className="mt-2">
                  <h4 className="text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase mb-1">
                    {t('knowledgehub.gitChecker.card.questionsAnswered', 'Questions This Answers')}
                  </h4>
                  <ul className="list-disc list-inside text-sm text-gray-600 dark:text-slate-400">
                    {unit.questions.map((q, i) => <li key={i}>{q}</li>)}
                  </ul>
                </div>
              )}

              {/* Keywords */}
              {unit.keywords && unit.keywords.length > 0 && (
                <div className="mt-2 flex items-center gap-1 flex-wrap">
                  <FileCode size={12} className="text-gray-400 dark:text-slate-500" />
                  {unit.keywords.map(kw => (
                    <span key={kw} className="px-1.5 py-0.5 rounded text-xs bg-blue-50 text-blue-700 border border-blue-100 font-mono dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800">
                      {kw}
                    </span>
                  ))}
                </div>
              )}

              {/* Diff Preview */}
              {showDiff && diff && (
                <DiffPreview diff={diff} commitSha={commitSha} />
              )}
            </div>
          )}

          {/* Toggle buttons */}
          <div className="flex items-center gap-3 mt-1">
            <button
              onClick={() => setExpanded(!expanded)}
              className="flex items-center gap-1 text-xs text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
            >
              {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
              {expanded
                ? t('knowledgehub.gitChecker.card.collapse', 'Collapse')
                : t('knowledgehub.gitChecker.card.expandContent', 'Expand Full Content')}
            </button>
            {diff && (
              <button
                onClick={() => { setShowDiff(!showDiff); if (!expanded) setExpanded(true); }}
                className="flex items-center gap-1 text-xs text-gray-500 hover:text-gray-700 dark:text-slate-400 dark:hover:text-slate-300"
              >
                <Eye size={14} />
                {showDiff
                  ? t('knowledgehub.gitChecker.card.hideDiff', 'Hide Diff')
                  : t('knowledgehub.gitChecker.card.viewDiff', 'View Diff')}
              </button>
            )}
          </div>

          {/* Reject reason input */}
          {showRejectInput && (
            <div className="flex items-center gap-2 mt-3">
              <input
                type="text"
                placeholder={t('knowledgehub.gitChecker.card.rejectPlaceholder', 'Rejection reason (required)')}
                aria-label={t('knowledgehub.gitChecker.card.rejectPlaceholder', 'Rejection reason')}
                value={rejectReason}
                onChange={e => setRejectReason(e.target.value)}
                className="flex-1 text-sm border border-gray-300 dark:border-slate-600 rounded px-2 py-1 focus:ring-1 focus:ring-red-500 focus:border-red-500 dark:bg-slate-900 dark:text-slate-200"
                onKeyDown={e => e.key === 'Enter' && handleReject()}
              />
              <Button size="sm" variant="danger" onClick={handleReject} disabled={!rejectReason.trim()}>
                {t('knowledgehub.gitChecker.card.confirmReject', 'Confirm Reject')}
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setShowRejectInput(false)}>
                {t('knowledgehub.gitChecker.card.cancel', 'Cancel')}
              </Button>
            </div>
          )}

          {/* Edit mode actions */}
          {isEditing && (
            <div className="flex items-center gap-2 mt-3">
              <Button size="sm" onClick={handleEditApprove} className="gap-1">
                <CheckCircle2 size={14} /> {t('knowledgehub.gitChecker.card.saveApprove', 'Save & Approve')}
              </Button>
              <Button size="sm" variant="ghost" onClick={handleCancelEdit}>
                {t('knowledgehub.gitChecker.card.cancelEdit', 'Cancel Edit')}
              </Button>
            </div>
          )}

          {/* Actions */}
          {!showRejectInput && !isEditing && (
            <div className="flex items-center gap-2 mt-3">
              <Button size="sm" onClick={() => onApprove(unit.id)} className="gap-1">
                <CheckCircle2 size={14} /> {t('knowledgehub.gitChecker.card.approve', 'Approve')}
              </Button>
              {onEditApprove && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => { setIsEditing(true); if (!expanded) setExpanded(true); }}
                  className="gap-1"
                >
                  <Edit3 size={14} /> {t('knowledgehub.gitChecker.card.editApprove', 'Edit & Approve')}
                </Button>
              )}
              <Button size="sm" variant="outline" onClick={() => setShowRejectInput(true)} className="gap-1 text-red-600 border-red-200 hover:bg-red-50 dark:text-red-400 dark:border-red-800 dark:hover:bg-red-950/30">
                <XCircle size={14} /> {t('knowledgehub.gitChecker.card.reject', 'Reject')}
              </Button>
            </div>
          )}
        </div>
      </div>
    </Card>
  );
};
