import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BookCheck,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Clock,
  Download,
  Edit3,
  FileCheck2,
  Lock,
  Medal,
  Megaphone,
  PauseCircle,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Settings,
  ShieldCheck,
  Sliders,
  Trash2,
  Trophy,
  Unlock,
  UserPlus,
  Users,
  X,
  XCircle
} from 'lucide-react';
import type {
  AdminOverviewResponse,
  AppSettings,
  QuestionItem,
  QuestionType,
  QuizMode,
  QuizQuestionFilter,
  RankingEntry,
  StudentCompletionRow,
  TopicSummaryForUser
} from '../../shared/types.ts';
import { api } from '../lib/api.ts';
import { mapFirebaseAuthError } from '../lib/firebase.ts';

interface TeacherAdminViewProps {
  topics: TopicSummaryForUser[];
  onDataUpdated: () => Promise<void>;
}

type AdminTab = 'roster' | 'check' | 'rankings' | 'questions' | 'controls';
type StatusFilter = 'all' | 'completed' | 'notes_only' | 'not_started';

const GAME_OPTIONS: { id: QuizMode; label: string; description: string }[] = [
  {
    id: 'classic',
    label: 'Classic Study Quiz',
    description: 'Standard timed assessment with Next, Previous & Submit review.'
  },
  {
    id: 'heart_quest',
    label: 'Heart Quest Survival (5 Hearts)',
    description: 'Lose 1 Heart on wrong answers; 3-answer streak heals +1 Heart.'
  },
  {
    id: 'pixel_boss',
    label: 'Cyber Boss Battle (3 Hearts)',
    description: 'Fight the System Boss; wrong answers trigger counter-attacks (-1 Heart).'
  },
  {
    id: 'byte_blaster',
    label: 'ByteBlaster Defense',
    description: 'Firewall shield defense game with streak multipliers.'
  },
  {
    id: 'circuit_grid',
    label: 'Circuit Grid Challenge',
    description: 'Interactive logic-node grid unlocked question by question.'
  },
  {
    id: 'tower_climb',
    label: 'Data Tower Climb',
    description: 'Server tower ascent with syllabus clue lifelines.'
  }
];

function formatModeLabel(mode: QuizMode): string {
  if (mode === 'heart_quest') return 'Heart Quest';
  if (mode === 'pixel_boss') return 'Cyber Boss';
  if (mode === 'byte_blaster') return 'ByteBlaster';
  if (mode === 'circuit_grid') return 'Circuit Grid';
  if (mode === 'tower_climb') return 'Tower Climb';
  return 'Classic Quiz';
}

function formatDurationShort(secs: number): string {
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

function formatDateShort(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
}

export function TeacherAdminView({ topics, onDataUpdated }: TeacherAdminViewProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('roster');
  const [overview, setOverview] = useState<AdminOverviewResponse | null>(null);
  const [loadingOverview, setLoadingOverview] = useState(true);
  const [bannerError, setBannerError] = useState<string | null>(null);
  const [bannerSuccess, setBannerSuccess] = useState<string | null>(null);

  // Student Roster state
  const [rosterSearch, setRosterSearch] = useState('');
  const [rosterClassFilter, setRosterClassFilter] = useState<string>('all');
  const [showAddStudent, setShowAddStudent] = useState(false);
  const [newStuName, setNewStuName] = useState('');
  const [newStuEmail, setNewStuEmail] = useState('');
  const [newStuClass, setNewStuClass] = useState('');
  const [newStuPassword, setNewStuPassword] = useState('');
  const [creatingStudent, setCreatingStudent] = useState(false);
  const [editingStudentId, setEditingStudentId] = useState<string | null>(null);
  const [editStuName, setEditStuName] = useState('');
  const [editStuClass, setEditStuClass] = useState('');
  const [savingStudentEdit, setSavingStudentEdit] = useState(false);

  // Students Check state
  const [studentSearch, setStudentSearch] = useState('');
  const [classFilter, setClassFilter] = useState<string>('all');
  const [topicFilter, setTopicFilter] = useState<number | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [expandedStudentId, setExpandedStudentId] = useState<string | null>(null);
  const [confirmActionKey, setConfirmActionKey] = useState<string | null>(null);
  const [busyStudentId, setBusyStudentId] = useState<string | null>(null);
  const [busyCheckKey, setBusyCheckKey] = useState<string | null>(null);

  // Rankings & Attempts state
  const [rankingViewMode, setRankingViewMode] = useState<'attempts' | 'leaderboard'>('leaderboard');
  const [rankTopicFilter, setRankTopicFilter] = useState<number | 'all'>('all');
  const [rankClassFilter, setRankClassFilter] = useState<string>('all');
  const [rankModeFilter, setRankModeFilter] = useState<QuizMode | 'all'>('all');
  const [rankFormatFilter, setRankFormatFilter] = useState<QuizQuestionFilter | 'all'>('all');
  const [rankSearch, setRankSearch] = useState('');
  const [confirmDeleteAttemptId, setConfirmDeleteAttemptId] = useState<string | null>(null);
  const [confirmClearScope, setConfirmClearScope] = useState<'topic' | 'all' | null>(null);
  const [busyRankings, setBusyRankings] = useState(false);

  // Question bank manager state
  const [qTopicFilter, setQTopicFilter] = useState<number>(1);
  const [qTypeFilter, setQTypeFilter] = useState<'all' | QuestionType>('all');
  const [qSearch, setQSearch] = useState('');
  const [questions, setQuestions] = useState<QuestionItem[]>([]);
  const [loadingQuestions, setLoadingQuestions] = useState(false);
  const [visibleLimit, setVisibleLimit] = useState(25);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<QuestionItem | null>(null);
  const [confirmDeleteQId, setConfirmDeleteQId] = useState<string | null>(null);

  // Add / Edit Question Form fields
  const [formTopicId, setFormTopicId] = useState<number>(1);
  const [formSubtopic, setFormSubtopic] = useState('1.1');
  const [formType, setFormType] = useState<QuestionType>('mcq');
  const [formPrompt, setFormPrompt] = useState('');
  const [formOptions, setFormOptions] = useState<string[]>(['', '', '', '']);
  const [formCorrectAnswer, setFormCorrectAnswer] = useState('');
  const [formAcceptedExtras, setFormAcceptedExtras] = useState('');
  const [formExplanation, setFormExplanation] = useState('');
  const [savingQuestion, setSavingQuestion] = useState(false);

  // Whole-App Controls draft
  const [settingsDraft, setSettingsDraft] = useState<AppSettings | null>(null);
  const [savingSettings, setSavingSettings] = useState(false);
  const [announcementInput, setAnnouncementInput] = useState('');
  const [maintenanceMsgInput, setMaintenanceMsgInput] = useState('');
  const [poolResetTopic, setPoolResetTopic] = useState<number | 'all'>('all');
  const [confirmResetPool, setConfirmResetPool] = useState(false);

  async function loadOverview() {
    setLoadingOverview(true);
    setBannerError(null);
    try {
      const res = await api.getAdminOverview();
      setOverview(res);
      setSettingsDraft(res.settings);
      setAnnouncementInput(res.settings.announcementText || '');
      setMaintenanceMsgInput(
        res.settings.maintenanceMessage ||
          'Classroom workspace is currently paused by your teacher. Please check back shortly.'
      );
    } catch (err) {
      setBannerError(mapFirebaseAuthError(err, 'Unable to load teacher overview.'));
    } finally {
      setLoadingOverview(false);
    }
  }

  async function loadQuestions() {
    setLoadingQuestions(true);
    setBannerError(null);
    try {
      const res = await api.getAdminQuestions({
        topicId: qTopicFilter,
        type: qTypeFilter,
        search: qSearch.trim() || undefined
      });
      setQuestions(res.questions);
      setVisibleLimit(25);
    } catch (err) {
      setBannerError(mapFirebaseAuthError(err, 'Unable to load questions.'));
    } finally {
      setLoadingQuestions(false);
    }
  }

  useEffect(() => {
    void loadOverview();
  }, []);

  useEffect(() => {
    if (activeTab === 'questions') {
      void loadQuestions();
    }
  }, [activeTab, qTopicFilter, qTypeFilter]);

  const distinctClasses = useMemo(() => {
    if (!overview) return [];
    const set = new Set(overview.students.map((s) => s.className).filter(Boolean));
    return Array.from(set).sort();
  }, [overview]);

  const classRosterSummary = useMemo(() => {
    if (!overview) return [];
    const map = new Map<
      string,
      { className: string; count: number; active: number; scores: number[] }
    >();
    for (const s of overview.students) {
      const cls = s.className || 'Unassigned';
      const entry = map.get(cls) || { className: cls, count: 0, active: 0, scores: [] };
      entry.count++;
      if (s.notesReadCount > 0 || s.topicsCompletedCount > 0) entry.active++;
      if (s.averagePercentage !== null) entry.scores.push(s.averagePercentage);
      map.set(cls, entry);
    }
    return Array.from(map.values())
      .map((c) => ({
        className: c.className,
        count: c.count,
        active: c.active,
        avg:
          c.scores.length > 0
            ? Math.round(c.scores.reduce((a, b) => a + b, 0) / c.scores.length)
            : null
      }))
      .sort((a, b) => a.className.localeCompare(b.className));
  }, [overview]);

  const rosterStudents = useMemo(() => {
    if (!overview) return [];
    const term = rosterSearch.trim().toLowerCase();
    return overview.students.filter((stu) => {
      if (rosterClassFilter !== 'all' && stu.className !== rosterClassFilter) return false;
      if (
        term &&
        !stu.name.toLowerCase().includes(term) &&
        !stu.email.toLowerCase().includes(term) &&
        !stu.className.toLowerCase().includes(term)
      ) {
        return false;
      }
      return true;
    });
  }, [overview, rosterSearch, rosterClassFilter]);

  const filteredStudents = useMemo(() => {
    if (!overview) return [];
    return overview.students.filter((stu) => {
      if (classFilter !== 'all' && stu.className !== classFilter) return false;
      if (
        studentSearch.trim() &&
        !stu.name.toLowerCase().includes(studentSearch.trim().toLowerCase()) &&
        !stu.className.toLowerCase().includes(studentSearch.trim().toLowerCase())
      ) {
        return false;
      }
      if (statusFilter !== 'all') {
        if (topicFilter === 'all') {
          if (statusFilter === 'completed' && stu.topicsCompletedCount === 0) return false;
          if (
            statusFilter === 'notes_only' &&
            (stu.notesReadCount === 0 || stu.topicsCompletedCount > 0)
          ) {
            return false;
          }
          if (
            statusFilter === 'not_started' &&
            (stu.notesReadCount > 0 || stu.topicsCompletedCount > 0)
          ) {
            return false;
          }
        } else {
          const ts = stu.topicStatus[topicFilter];
          if (!ts) return false;
          if (statusFilter === 'completed' && !ts.attempted) return false;
          if (statusFilter === 'notes_only' && (!ts.notesCompleted || ts.attempted)) return false;
          if (statusFilter === 'not_started' && (ts.notesCompleted || ts.attempted)) return false;
        }
      }
      return true;
    });
  }, [overview, classFilter, studentSearch, statusFilter, topicFilter]);

  const allAttemptsList = useMemo(() => {
    if (!overview) return [];
    return overview.allAttempts || overview.recentAttempts || [];
  }, [overview]);

  const filteredAttempts = useMemo(() => {
    const term = rankSearch.trim().toLowerCase();
    const list = allAttemptsList.filter((att) => {
      if (rankTopicFilter !== 'all' && att.topicId !== rankTopicFilter) return false;
      if (rankClassFilter !== 'all' && att.className !== rankClassFilter) return false;
      if (rankModeFilter !== 'all' && att.mode !== rankModeFilter) return false;
      if (rankFormatFilter !== 'all' && att.questionFilter !== rankFormatFilter) return false;
      if (
        term &&
        !att.studentName.toLowerCase().includes(term) &&
        !att.className.toLowerCase().includes(term)
      ) {
        return false;
      }
      return true;
    });

    if (rankingViewMode === 'leaderboard') {
      return [...list].sort((a, b) => {
        if (b.percentage !== a.percentage) return b.percentage - a.percentage;
        if (b.score !== a.score) return b.score - a.score;
        if (a.timeTakenSeconds !== b.timeTakenSeconds) {
          return a.timeTakenSeconds - b.timeTakenSeconds;
        }
        return b.completedAt.localeCompare(a.completedAt);
      });
    }

    return [...list].sort((a, b) => b.completedAt.localeCompare(a.completedAt));
  }, [
    allAttemptsList,
    rankTopicFilter,
    rankClassFilter,
    rankModeFilter,
    rankFormatFilter,
    rankSearch,
    rankingViewMode
  ]);

  const attemptStats = useMemo(() => {
    if (filteredAttempts.length === 0) {
      return { count: 0, topPct: '—', avgPct: '—', avgTime: '—' };
    }
    const top = Math.max(...filteredAttempts.map((a) => a.percentage));
    const avgPct = Math.round(
      filteredAttempts.reduce((acc, a) => acc + a.percentage, 0) / filteredAttempts.length
    );
    const avgSec = Math.round(
      filteredAttempts.reduce((acc, a) => acc + a.timeTakenSeconds, 0) /
        filteredAttempts.length
    );
    return {
      count: filteredAttempts.length,
      topPct: `${top}%`,
      avgPct: `${avgPct}%`,
      avgTime: formatDurationShort(avgSec)
    };
  }, [filteredAttempts]);

  const overallStats = useMemo(() => {
    if (!overview) {
      return { totalStudents: 0, activeStudents: 0, avgScore: '-', totalAttempts: 0 };
    }
    const totalStudents = overview.students.length;
    const withScores = overview.students.filter((s) => s.averagePercentage !== null);
    const avgScore =
      withScores.length > 0
        ? `${Math.round(
            withScores.reduce((acc, s) => acc + (s.averagePercentage || 0), 0) /
              withScores.length
          )}%`
        : '-';
    const activeStudents = overview.students.filter(
      (s) => s.topicsCompletedCount > 0 || s.notesReadCount > 0
    ).length;
    return {
      totalStudents,
      activeStudents,
      avgScore,
      totalAttempts: (overview.allAttempts || overview.recentAttempts).length
    };
  }, [overview]);

  async function handleAddStudent(e: React.FormEvent) {
    e.preventDefault();
    setCreatingStudent(true);
    setBannerError(null);
    setBannerSuccess(null);
    try {
      const res = await api.createRosterStudent({
        name: newStuName,
        email: newStuEmail,
        className: newStuClass,
        password: newStuPassword
      });
      setNewStuName('');
      setNewStuEmail('');
      setNewStuClass('');
      setNewStuPassword('');
      setShowAddStudent(false);
      setBannerSuccess(
        `Added ${res.student.name} (Class ${res.student.className}) to the student roster.`
      );
      await loadOverview();
    } catch (err) {
      setBannerError(mapFirebaseAuthError(err, 'Unable to add student to roster.'));
    } finally {
      setCreatingStudent(false);
    }
  }

  function startEditStudent(stu: StudentCompletionRow) {
    setEditingStudentId(stu.userId);
    setEditStuName(stu.name);
    setEditStuClass(stu.className);
    setBannerError(null);
  }

  async function handleSaveStudentEdit(userId: string) {
    setSavingStudentEdit(true);
    setBannerError(null);
    setBannerSuccess(null);
    try {
      await api.updateRosterStudent(userId, {
        name: editStuName,
        className: editStuClass
      });
      setEditingStudentId(null);
      setBannerSuccess('Student roster details updated and synced with rankings.');
      await loadOverview();
    } catch (err) {
      setBannerError(mapFirebaseAuthError(err, 'Unable to update student details.'));
    } finally {
      setSavingStudentEdit(false);
    }
  }

  async function handleToggleStudentTopicNotes(
    userId: string,
    topicId: number,
    currentlyCompleted: boolean
  ) {
    const key = `notes:${userId}:${topicId}`;
    setBusyCheckKey(key);
    setBannerError(null);
    setBannerSuccess(null);
    try {
      await api.setStudentTopicNotes(userId, topicId, !currentlyCompleted);
      setBannerSuccess(
        !currentlyCompleted
          ? `Marked Topic ${topicId} Mind Map notes as completed for student.`
          : `Reset Topic ${topicId} Mind Map notes progress for student.`
      );
      await loadOverview();
    } catch (err) {
      setBannerError(mapFirebaseAuthError(err, 'Unable to update student notes check.'));
    } finally {
      setBusyCheckKey(null);
    }
  }

  async function handleResetStudentTopicAssignments(userId: string, topicId: number) {
    const key = `assign:${userId}:${topicId}`;
    setBusyCheckKey(key);
    setBannerError(null);
    setBannerSuccess(null);
    try {
      await api.resetStudentTopicAssignments(userId, topicId);
      setBannerSuccess(
        `Cleared Topic ${topicId} seen-question history so student gets fresh questions.`
      );
    } catch (err) {
      setBannerError(mapFirebaseAuthError(err, 'Unable to reset topic question history.'));
    } finally {
      setBusyCheckKey(null);
    }
  }

  async function handleDeleteAttempt(attemptId: string) {
    setBusyRankings(true);
    setBannerError(null);
    setBannerSuccess(null);
    try {
      await api.deleteRankingAttempt(attemptId);
      setConfirmDeleteAttemptId(null);
      setBannerSuccess('Attempt removed from rankings and history.');
      await Promise.all([loadOverview(), onDataUpdated()]);
    } catch (err) {
      setBannerError(mapFirebaseAuthError(err, 'Unable to delete attempt.'));
    } finally {
      setBusyRankings(false);
    }
  }

  async function handleClearRankings(scope: 'topic' | 'all') {
    setBusyRankings(true);
    setBannerError(null);
    setBannerSuccess(null);
    try {
      const topicId = scope === 'topic' && rankTopicFilter !== 'all' ? rankTopicFilter : undefined;
      const res = await api.clearRankings(topicId);
      setConfirmClearScope(null);
      setBannerSuccess(
        `Cleared ${res.deletedCount} attempt${res.deletedCount === 1 ? '' : 's'}${
          typeof topicId === 'number' ? ` for Topic ${topicId}` : ' across all topics'
        }.`
      );
      await Promise.all([loadOverview(), onDataUpdated()]);
    } catch (err) {
      setBannerError(mapFirebaseAuthError(err, 'Unable to clear rankings.'));
    } finally {
      setBusyRankings(false);
    }
  }

  function openAddQuestionForm() {
    setEditingQuestion(null);
    setFormTopicId(qTopicFilter);
    setFormSubtopic(`${qTopicFilter}.1`);
    setFormType(qTypeFilter === 'fill_blank' ? 'fill_blank' : 'mcq');
    setFormPrompt('');
    setFormOptions(['', '', '', '']);
    setFormCorrectAnswer('');
    setFormAcceptedExtras('');
    setFormExplanation('');
    setShowAddForm(true);
    setBannerError(null);
    setBannerSuccess(null);
  }

  function openEditQuestionForm(q: QuestionItem) {
    setShowAddForm(false);
    setEditingQuestion(q);
    setFormTopicId(q.topicId);
    setFormSubtopic(q.subtopicCode);
    setFormType(q.type);
    setFormPrompt(q.prompt);
    const opts = q.options ? [...q.options] : ['', '', '', ''];
    while (opts.length < 4) opts.push('');
    setFormOptions(opts.slice(0, 4));
    setFormCorrectAnswer(q.correctAnswer);
    setFormAcceptedExtras(
      (q.acceptedAnswers || [])
        .filter((a) => a.toLowerCase() !== q.correctAnswer.toLowerCase())
        .join(', ')
    );
    setFormExplanation(q.explanation);
    setBannerError(null);
    setBannerSuccess(null);
  }

  async function handleSaveQuestion(e: React.FormEvent) {
    e.preventDefault();
    setBannerError(null);
    setBannerSuccess(null);
    setSavingQuestion(true);
    try {
      const cleanedOpts = formOptions.map((o) => o.trim()).filter(Boolean);
      const payload = {
        topicId: formTopicId,
        subtopicCode: formSubtopic.trim() || `${formTopicId}.1`,
        type: formType,
        prompt: formPrompt.trim(),
        options: formType === 'mcq' ? cleanedOpts : undefined,
        correctAnswer: formCorrectAnswer.trim(),
        acceptedAnswers:
          formType === 'fill_blank'
            ? formAcceptedExtras
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean)
            : undefined,
        explanation: formExplanation.trim() || 'Verified syllabus answer.'
      };

      if (editingQuestion) {
        await api.updateAdminQuestion(editingQuestion.id, payload);
        setEditingQuestion(null);
        setBannerSuccess('Question updated in syllabus bank.');
      } else {
        await api.createAdminQuestion(payload);
        setShowAddForm(false);
        setBannerSuccess('New question added to syllabus bank.');
      }
      await Promise.all([loadQuestions(), loadOverview(), onDataUpdated()]);
    } catch (err) {
      setBannerError(mapFirebaseAuthError(err, 'Unable to save question.'));
    } finally {
      setSavingQuestion(false);
    }
  }

  async function handleDeleteQuestion(id: string) {
    setBannerError(null);
    setBannerSuccess(null);
    try {
      await api.deleteAdminQuestion(id);
      setConfirmDeleteQId(null);
      setBannerSuccess('Question removed.');
      await Promise.all([loadQuestions(), loadOverview(), onDataUpdated()]);
    } catch (err) {
      setBannerError(mapFirebaseAuthError(err, 'Unable to delete question.'));
    }
  }

  async function handleStudentAction(
    userId: string,
    action: 'reset_progress' | 'remove_account'
  ) {
    setBusyStudentId(userId);
    setBannerError(null);
    setBannerSuccess(null);
    try {
      await api.resetStudent(userId, action);
      setConfirmActionKey(null);
      setBannerSuccess(
        action === 'remove_account'
          ? 'Student account and history removed.'
          : 'Student progress reset.'
      );
      await loadOverview();
    } catch (err) {
      setBannerError(mapFirebaseAuthError(err, 'Action failed.'));
    } finally {
      setBusyStudentId(null);
    }
  }

  async function handleUpdateSettings(next: AppSettings) {
    setSettingsDraft(next);
    setSavingSettings(true);
    setBannerError(null);
    setBannerSuccess(null);
    try {
      const res = await api.updateAdminSettings(next);
      setSettingsDraft(res.settings);
      setBannerSuccess('App controls saved and applied across BelajarBuddy.');
      await onDataUpdated();
    } catch (err) {
      setBannerError(mapFirebaseAuthError(err, 'Unable to save settings.'));
    } finally {
      setSavingSettings(false);
    }
  }

  async function handleResetGlobalPool() {
    setSavingSettings(true);
    setBannerError(null);
    setBannerSuccess(null);
    try {
      await api.resetGlobalQuestionUsage(
        poolResetTopic === 'all' ? undefined : poolResetTopic
      );
      setConfirmResetPool(false);
      setBannerSuccess(
        poolResetTopic === 'all'
          ? 'Global non-overlapping question rotation pool reset for all 11 topics.'
          : `Global question rotation pool reset for Topic ${poolResetTopic}.`
      );
    } catch (err) {
      setBannerError(mapFirebaseAuthError(err, 'Unable to reset question rotation pool.'));
    } finally {
      setSavingSettings(false);
    }
  }

  function exportCsv(rowsToExport: StudentCompletionRow[], filenamePrefix: string) {
    if (!overview) return;
    const headers = [
      'Name',
      'Class',
      'Email',
      'Joined Date',
      'Last Active',
      'Notes Read (of 11)',
      'Topics Completed (of 11)',
      'Total Attempts',
      'Average %',
      ...topics.map((t) => `T${t.id} Status`)
    ];
    const escapeCell = (val: string | number) =>
      `"${String(val).replace(/"/g, '""')}"`;

    const rows = rowsToExport.map((stu) => {
      const topicCols = topics.map((t) => {
        const ts = stu.topicStatus[t.id];
        if (!ts) return 'Not Started';
        if (ts.attempted) return `Done (${ts.bestPercentage}%)`;
        if (ts.notesCompleted) return 'Notes Read Only';
        return 'Not Started';
      });
      return [
        stu.name,
        stu.className,
        stu.email,
        formatDateShort(stu.createdAt),
        formatDateShort(stu.lastActiveAt),
        stu.notesReadCount,
        stu.topicsCompletedCount,
        stu.totalAttemptsCount ?? 0,
        stu.averagePercentage !== null ? `${stu.averagePercentage}%` : 'N/A',
        ...topicCols
      ]
        .map(escapeCell)
        .join(',');
    });

    const csvContent = [headers.map(escapeCell).join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${filenamePrefix}-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  function exportAttemptsCsv(rowsToExport: RankingEntry[]) {
    const headers = [
      'Student Name',
      'Class',
      'Topic',
      'Mode',
      'Format',
      'Score',
      'Total Questions',
      'Percentage',
      'Time (s)',
      'Completed At'
    ];
    const escapeCell = (val: string | number) =>
      `"${String(val).replace(/"/g, '""')}"`;

    const rows = rowsToExport.map((r) =>
      [
        r.studentName,
        r.className,
        `Topic ${r.topicId}: ${r.topicTitle}`,
        formatModeLabel(r.mode),
        r.questionFilter,
        r.score,
        r.totalQuestions,
        `${r.percentage}%`,
        r.timeTakenSeconds,
        r.completedAt
      ]
        .map(escapeCell)
        .join(',')
    );

    const csvContent = [headers.map(escapeCell).join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `belajarbuddy-attempts-rankings-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  function renderTopicStatusLabel(stu: StudentCompletionRow) {
    if (topicFilter === 'all') {
      return (
        <span className="text-xs text-[#98BEB6] font-mono tabular-nums">
          {stu.topicsCompletedCount}/11 quizzed · {stu.notesReadCount}/11 notes
        </span>
      );
    }
    const ts = stu.topicStatus[topicFilter];
    if (!ts) {
      return <span className="text-xs text-[#98BEB6]">Not started</span>;
    }
    if (ts.attempted) {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5EEAD4]">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          <span className="font-mono tabular-nums">
            Completed · {ts.bestScore}/{ts.bestTotal} ({ts.bestPercentage}%)
          </span>
        </span>
      );
    }
    if (ts.notesCompleted) {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#38BDF8]">
          <BookOpen className="w-3.5 h-3.5 shrink-0" />
          <span>Notes Read · Quiz Pending</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 text-xs text-[#98BEB6]">
        <XCircle className="w-3.5 h-3.5 shrink-0 text-[#658C84]" />
        <span>Not Started ({ts.readNodesCount}/{ts.totalNodesCount} notes)</span>
      </span>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      {/* Header + 5 Admin Section Tabs */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-[#98BEB6]">
            <ShieldCheck className="w-3.5 h-3.5 text-[#5EEAD4]" />
            <span>Teacher Administration</span>
            <span aria-hidden="true">·</span>
            <span>Full School & App Control Center</span>
          </div>
          <h1 className="font-display text-2xl font-bold text-[#E9F5F2] mt-0.5">
            BelajarBuddy Control Center
          </h1>
        </div>

        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-1.5 p-1.5 bg-[#091E1C] border border-[#1E4D48] rounded-xl">
          <button
            type="button"
            onClick={() => setActiveTab('roster')}
            className={`px-3 py-2 rounded-lg text-xs font-medium flex items-center justify-center sm:justify-start gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'roster'
                ? 'bg-[#16423E] text-[#5EEAD4]'
                : 'text-[#98BEB6] hover:text-[#E9F5F2]'
            }`}
          >
            <Users className="w-3.5 h-3.5 shrink-0" />
            <span>Student Roster</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('check')}
            className={`px-3 py-2 rounded-lg text-xs font-medium flex items-center justify-center sm:justify-start gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'check'
                ? 'bg-[#16423E] text-[#5EEAD4]'
                : 'text-[#98BEB6] hover:text-[#E9F5F2]'
            }`}
          >
            <ClipboardCheck className="w-3.5 h-3.5 shrink-0" />
            <span>Students Check</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('rankings')}
            className={`px-3 py-2 rounded-lg text-xs font-medium flex items-center justify-center sm:justify-start gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'rankings'
                ? 'bg-[#16423E] text-[#5EEAD4]'
                : 'text-[#98BEB6] hover:text-[#E9F5F2]'
            }`}
          >
            <Trophy className="w-3.5 h-3.5 shrink-0" />
            <span>Rankings & Attempts</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('questions')}
            className={`px-3 py-2 rounded-lg text-xs font-medium flex items-center justify-center sm:justify-start gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'questions'
                ? 'bg-[#16423E] text-[#5EEAD4]'
                : 'text-[#98BEB6] hover:text-[#E9F5F2]'
            }`}
          >
            <FileCheck2 className="w-3.5 h-3.5 shrink-0" />
            <span>Question Bank</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('controls')}
            className={`col-span-2 sm:col-span-1 px-3 py-2 rounded-lg text-xs font-medium flex items-center justify-center sm:justify-start gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'controls'
                ? 'bg-[#16423E] text-[#5EEAD4]'
                : 'text-[#98BEB6] hover:text-[#E9F5F2]'
            }`}
          >
            <Sliders className="w-3.5 h-3.5 shrink-0" />
            <span>Control Whole App</span>
          </button>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#0E2927] border border-[#1E4D48] rounded-xl p-4">
          <span className="text-xs text-[#98BEB6] block">Student Roster</span>
          <span className="font-mono tabular-nums text-2xl font-bold text-[#E9F5F2] mt-1 block">
            {overallStats.totalStudents}
          </span>
        </div>
        <div className="bg-[#0E2927] border border-[#1E4D48] rounded-xl p-4">
          <span className="text-xs text-[#98BEB6] block">Active Learners</span>
          <span className="font-mono tabular-nums text-2xl font-bold text-[#38BDF8] mt-1 block">
            {overallStats.activeStudents}
          </span>
        </div>
        <div className="bg-[#0E2927] border border-[#1E4D48] rounded-xl p-4">
          <span className="text-xs text-[#98BEB6] block">Class Avg Score</span>
          <span className="font-mono tabular-nums text-2xl font-bold text-[#5EEAD4] mt-1 block">
            {overallStats.avgScore}
          </span>
        </div>
        <div className="bg-[#0E2927] border border-[#1E4D48] rounded-xl p-4">
          <span className="text-xs text-[#98BEB6] block">Recorded Attempts</span>
          <span className="font-mono tabular-nums text-2xl font-bold text-[#FBBF24] mt-1 block">
            {overallStats.totalAttempts}
          </span>
        </div>
      </div>

      {bannerError && (
        <div
          role="alert"
          className="px-4 py-3 rounded-xl bg-[#2D101B] border border-[#881337] text-[#FECDD3] text-sm flex items-start justify-between gap-3"
        >
          <span className="break-words">{bannerError}</span>
          <button
            type="button"
            aria-label="Dismiss error message"
            onClick={() => setBannerError(null)}
            className="text-[#FDA4AF] hover:text-[#FFF1F2] shrink-0 cursor-pointer mt-0.5"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {bannerSuccess && (
        <div className="px-4 py-3 rounded-xl bg-[#0D3833] border border-[#1F6B62] text-[#99F6E4] text-sm flex items-start justify-between gap-3">
          <span className="break-words">{bannerSuccess}</span>
          <button
            type="button"
            aria-label="Dismiss message"
            onClick={() => setBannerSuccess(null)}
            className="text-[#5EEAD4] hover:text-[#E9F5F2] shrink-0 cursor-pointer mt-0.5"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 1: STUDENT ROSTER                                                 */}
      {/* ===================================================================== */}
      {activeTab === 'roster' && (
        <div className="space-y-5">
          {/* Class Breakdown Cards */}
          {classRosterSummary.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {classRosterSummary.map((cls) => (
                <button
                  key={cls.className}
                  type="button"
                  onClick={() =>
                    setRosterClassFilter(
                      rosterClassFilter === cls.className ? 'all' : cls.className
                    )
                  }
                  className={`text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                    rosterClassFilter === cls.className
                      ? 'bg-[#133C38] border-[#14B8A6]'
                      : 'bg-[#0E2927] border-[#1E4D48] hover:bg-[#133633]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#5EEAD4]">
                      Class {cls.className}
                    </span>
                    <span className="font-mono text-xs text-[#98BEB6]">
                      {cls.count} student{cls.count === 1 ? '' : 's'}
                    </span>
                  </div>
                  <div className="mt-2 flex items-center justify-between text-xs text-[#B5D5CE]">
                    <span>Active: {cls.active}/{cls.count}</span>
                    <span className="font-mono font-semibold text-[#E9F5F2]">
                      Avg: {cls.avg !== null ? `${cls.avg}%` : '—'}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}

          {/* Add Student Drawer */}
          {showAddStudent && (
            <form
              onSubmit={(e) => void handleAddStudent(e)}
              className="bg-[#0E2927] border border-[#14B8A6] rounded-2xl p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-display text-lg font-semibold text-[#E9F5F2]">
                    Add Student to Roster
                  </h2>
                  <p className="text-xs text-[#98BEB6] mt-0.5">
                    Creates a student login account immediately without signing you out of Teacher Admin.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAddStudent(false)}
                  className="text-[#98BEB6] hover:text-[#E9F5F2] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#E9F5F2] mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={newStuName}
                    onChange={(e) => setNewStuName(e.target.value)}
                    placeholder="e.g. Aisyah Rahman"
                    className="w-full px-3 py-2 text-sm border border-[#255A54] bg-[#091E1C] text-[#E9F5F2] placeholder-[#658C84] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#E9F5F2] mb-1">
                    Class
                  </label>
                  <input
                    type="text"
                    required
                    value={newStuClass}
                    onChange={(e) => setNewStuClass(e.target.value)}
                    placeholder="e.g. 10A"
                    className="w-full px-3 py-2 text-sm border border-[#255A54] bg-[#091E1C] text-[#E9F5F2] placeholder-[#658C84] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#E9F5F2] mb-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={newStuEmail}
                    onChange={(e) => setNewStuEmail(e.target.value)}
                    placeholder="student@school.edu"
                    className="w-full px-3 py-2 text-sm border border-[#255A54] bg-[#091E1C] text-[#E9F5F2] placeholder-[#658C84] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#E9F5F2] mb-1">
                    Initial Password (min 6)
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={newStuPassword}
                    onChange={(e) => setNewStuPassword(e.target.value)}
                    placeholder="Temporary password"
                    className="w-full px-3 py-2 text-sm border border-[#255A54] bg-[#091E1C] text-[#E9F5F2] placeholder-[#658C84] rounded-lg"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddStudent(false)}
                  className="px-4 py-2 rounded-lg border border-[#255A54] bg-[#091E1C] hover:bg-[#133633] text-xs font-medium text-[#E9F5F2] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creatingStudent}
                  className="px-5 py-2 rounded-lg bg-[#14B8A6] hover:bg-[#0D9488] disabled:opacity-60 text-[#051B19] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>{creatingStudent ? 'Adding Student...' : 'Create Student Account'}</span>
                </button>
              </div>
            </form>
          )}

          {/* Roster Table */}
          <div className="bg-[#0E2927] border border-[#1E4D48] rounded-2xl overflow-hidden">
            <div className="p-5 border-b border-[#1E4D48] flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-3 flex-1">
                <div className="relative min-w-[200px] flex-1 max-w-xs">
                  <Search className="w-4 h-4 text-[#658C84] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={rosterSearch}
                    onChange={(e) => setRosterSearch(e.target.value)}
                    placeholder="Search name, email, or class..."
                    className="w-full pl-9 pr-3 py-2 text-sm border border-[#255A54] bg-[#091E1C] rounded-lg text-[#E9F5F2] placeholder-[#658C84] focus:outline-none focus:ring-2 focus:ring-[#14B8A6]"
                  />
                </div>

                <select
                  value={rosterClassFilter}
                  onChange={(e) => setRosterClassFilter(e.target.value)}
                  aria-label="Filter roster by class"
                  className="px-3 py-2 text-sm border border-[#255A54] rounded-lg bg-[#091E1C] text-[#E9F5F2]"
                >
                  <option value="all" className="bg-[#091E1C] text-[#E9F5F2]">
                    All Classes ({overview?.students.length ?? 0})
                  </option>
                  {distinctClasses.map((cls) => (
                    <option key={cls} value={cls} className="bg-[#091E1C] text-[#E9F5F2]">
                      Class {cls}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void loadOverview()}
                  className="px-3 py-2 rounded-lg border border-[#255A54] bg-[#091E1C] hover:bg-[#133633] text-xs font-medium text-[#E9F5F2] flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Refresh</span>
                </button>
                <button
                  type="button"
                  disabled={rosterStudents.length === 0}
                  onClick={() => exportCsv(rosterStudents, 'belajarbuddy-student-roster')}
                  className="px-3 py-2 rounded-lg border border-[#255A54] bg-[#091E1C] hover:bg-[#133633] disabled:opacity-40 text-xs font-medium text-[#E9F5F2] flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export Roster CSV</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddStudent((v) => !v)}
                  className="px-3.5 py-2 rounded-lg bg-[#14B8A6] hover:bg-[#0D9488] text-[#051B19] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Add Student</span>
                </button>
              </div>
            </div>

            {loadingOverview ? (
              <div className="p-10 text-center text-sm text-[#98BEB6]">
                Loading student roster...
              </div>
            ) : rosterStudents.length === 0 ? (
              <div className="p-10 text-center space-y-2">
                <Users className="w-8 h-8 text-[#658C84] mx-auto" />
                <p className="text-sm font-medium text-[#E9F5F2]">
                  No students matched your roster filter.
                </p>
                <p className="text-xs text-[#98BEB6]">
                  Click Add Student above or wait for students to register.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#1E4D48] bg-[#091E1C] text-xs font-semibold text-[#98BEB6]">
                      <th className="py-3 px-5">Student</th>
                      <th className="py-3 px-5">Class</th>
                      <th className="py-3 px-5">Joined / Active</th>
                      <th className="py-3 px-5">Progress</th>
                      <th className="py-3 px-5">Avg Score</th>
                      <th className="py-3 px-5">Roster Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1E4D48] text-sm">
                    {rosterStudents.map((stu) => {
                      const isEditing = editingStudentId === stu.userId;
                      const resetKey = `roster-reset:${stu.userId}`;
                      const removeKey = `roster-remove:${stu.userId}`;
                      return (
                        <tr key={stu.userId} className="hover:bg-[#133633]">
                          <td className="py-3.5 px-5">
                            {isEditing ? (
                              <input
                                type="text"
                                value={editStuName}
                                onChange={(e) => setEditStuName(e.target.value)}
                                aria-label="Edit student name"
                                className="px-2.5 py-1.5 text-sm border border-[#14B8A6] bg-[#091E1C] text-[#E9F5F2] rounded-md w-48"
                              />
                            ) : (
                              <>
                                <div className="font-medium text-[#E9F5F2]">{stu.name}</div>
                                <div className="text-xs text-[#98BEB6]">{stu.email}</div>
                              </>
                            )}
                          </td>
                          <td className="py-3.5 px-5 text-[#98BEB6]">
                            {isEditing ? (
                              <input
                                type="text"
                                value={editStuClass}
                                onChange={(e) => setEditStuClass(e.target.value)}
                                aria-label="Edit student class"
                                className="px-2.5 py-1.5 text-sm border border-[#14B8A6] bg-[#091E1C] text-[#E9F5F2] rounded-md w-28"
                              />
                            ) : (
                              <span>Class {stu.className}</span>
                            )}
                          </td>
                          <td className="py-3.5 px-5 text-xs text-[#98BEB6]">
                            <div>Joined: {formatDateShort(stu.createdAt)}</div>
                            <div className="text-[#658C84]">
                              Active: {formatDateShort(stu.lastActiveAt)}
                            </div>
                          </td>
                          <td className="py-3.5 px-5 font-mono tabular-nums text-xs text-[#98BEB6]">
                            <div>{stu.notesReadCount}/11 notes</div>
                            <div className="text-[#5EEAD4]">
                              {stu.topicsCompletedCount}/11 topics · {stu.totalAttemptsCount ?? 0} tries
                            </div>
                          </td>
                          <td className="py-3.5 px-5 font-mono tabular-nums font-semibold text-[#E9F5F2]">
                            {stu.averagePercentage !== null ? `${stu.averagePercentage}%` : '—'}
                          </td>
                          <td className="py-3.5 px-5">
                            <div className="flex flex-wrap items-center gap-2">
                              {isEditing ? (
                                <>
                                  <button
                                    type="button"
                                    disabled={savingStudentEdit}
                                    onClick={() => void handleSaveStudentEdit(stu.userId)}
                                    className="px-2.5 py-1.5 rounded-md bg-[#14B8A6] hover:bg-[#0D9488] text-[#051B19] text-xs font-semibold flex items-center gap-1 cursor-pointer"
                                  >
                                    <Save className="w-3 h-3" />
                                    <span>{savingStudentEdit ? 'Saving...' : 'Save'}</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setEditingStudentId(null)}
                                    className="px-2.5 py-1.5 rounded-md border border-[#255A54] bg-[#091E1C] text-xs text-[#98BEB6] cursor-pointer"
                                  >
                                    Cancel
                                  </button>
                                </>
                              ) : (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => startEditStudent(stu)}
                                    className="px-2.5 py-1.5 rounded-md border border-[#255A54] bg-[#091E1C] hover:bg-[#16423E] text-xs font-medium text-[#E9F5F2] flex items-center gap-1 cursor-pointer"
                                  >
                                    <Edit3 className="w-3 h-3" />
                                    <span>Edit</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setActiveTab('check');
                                      setExpandedStudentId(stu.userId);
                                    }}
                                    className="px-2.5 py-1.5 rounded-md border border-[#255A54] bg-[#091E1C] hover:bg-[#16423E] text-xs font-medium text-[#5EEAD4] flex items-center gap-1 cursor-pointer"
                                  >
                                    <ClipboardCheck className="w-3 h-3" />
                                    <span>Check</span>
                                  </button>
                                  {confirmActionKey === resetKey ? (
                                    <button
                                      type="button"
                                      disabled={busyStudentId === stu.userId}
                                      onClick={() =>
                                        void handleStudentAction(stu.userId, 'reset_progress')
                                      }
                                      className="px-2.5 py-1.5 rounded-md bg-[#F59E0B] hover:bg-[#D97706] text-[#1F1303] text-xs font-semibold cursor-pointer"
                                    >
                                      Confirm Reset
                                    </button>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => setConfirmActionKey(resetKey)}
                                      className="px-2.5 py-1.5 rounded-md border border-[#255A54] bg-[#091E1C] hover:bg-[#291E0B] text-xs font-medium text-[#FBBF24] flex items-center gap-1 cursor-pointer"
                                    >
                                      <RotateCcw className="w-3 h-3" />
                                      <span>Reset</span>
                                    </button>
                                  )}
                                  {confirmActionKey === removeKey ? (
                                    <button
                                      type="button"
                                      disabled={busyStudentId === stu.userId}
                                      onClick={() =>
                                        void handleStudentAction(stu.userId, 'remove_account')
                                      }
                                      className="px-2.5 py-1.5 rounded-md bg-[#E11D48] hover:bg-[#BE123C] text-[#FFF1F2] text-xs font-semibold cursor-pointer"
                                    >
                                      Confirm Remove
                                    </button>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => setConfirmActionKey(removeKey)}
                                      className="px-2.5 py-1.5 rounded-md border border-[#255A54] bg-[#091E1C] hover:bg-[#2D101B] text-xs font-medium text-[#FB7185] flex items-center gap-1 cursor-pointer"
                                    >
                                      <Trash2 className="w-3 h-3" />
                                      <span>Remove</span>
                                    </button>
                                  )}
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 2: STUDENTS CHECK (11-TOPIC MATRIX + CHECK OVERRIDES)             */}
      {/* ===================================================================== */}
      {activeTab === 'check' && (
        <div className="space-y-5">
          <div className="bg-[#0E2927] border border-[#1E4D48] rounded-2xl overflow-hidden">
            <div className="p-5 border-b border-[#1E4D48] flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-3 flex-1">
                <div className="relative min-w-[200px] flex-1 max-w-xs">
                  <Search className="w-4 h-4 text-[#658C84] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={studentSearch}
                    onChange={(e) => setStudentSearch(e.target.value)}
                    placeholder="Search student or class..."
                    className="w-full pl-9 pr-3 py-2 text-sm border border-[#255A54] bg-[#091E1C] focus:bg-[#0B2220] rounded-lg text-[#E9F5F2] placeholder-[#658C84] focus:outline-none focus:ring-2 focus:ring-[#14B8A6]"
                  />
                </div>

                <select
                  value={classFilter}
                  onChange={(e) => setClassFilter(e.target.value)}
                  aria-label="Filter by class"
                  className="px-3 py-2 text-sm border border-[#255A54] rounded-lg bg-[#091E1C] text-[#E9F5F2]"
                >
                  <option value="all" className="bg-[#091E1C] text-[#E9F5F2]">
                    All Classes
                  </option>
                  {distinctClasses.map((cls) => (
                    <option key={cls} value={cls} className="bg-[#091E1C] text-[#E9F5F2]">
                      Class {cls}
                    </option>
                  ))}
                </select>

                <select
                  value={topicFilter === 'all' ? 'all' : String(topicFilter)}
                  onChange={(e) =>
                    setTopicFilter(e.target.value === 'all' ? 'all' : Number(e.target.value))
                  }
                  aria-label="Filter by topic"
                  className="px-3 py-2 text-sm border border-[#255A54] rounded-lg bg-[#091E1C] text-[#E9F5F2] max-w-xs"
                >
                  <option value="all" className="bg-[#091E1C] text-[#E9F5F2]">
                    All Topics (1–11 Overview)
                  </option>
                  {topics.map((t) => (
                    <option key={t.id} value={t.id} className="bg-[#091E1C] text-[#E9F5F2]">
                      Topic {t.id}: {t.title}
                    </option>
                  ))}
                </select>

                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
                  aria-label="Filter by completion status"
                  className="px-3 py-2 text-sm border border-[#255A54] rounded-lg bg-[#091E1C] text-[#E9F5F2]"
                >
                  <option value="all" className="bg-[#091E1C] text-[#E9F5F2]">
                    All Statuses
                  </option>
                  <option value="completed" className="bg-[#091E1C] text-[#E9F5F2]">
                    Completed Quiz
                  </option>
                  <option value="notes_only" className="bg-[#091E1C] text-[#E9F5F2]">
                    Notes Read Only
                  </option>
                  <option value="not_started" className="bg-[#091E1C] text-[#E9F5F2]">
                    Not Started
                  </option>
                </select>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void loadOverview()}
                  className="px-3 py-2 rounded-lg border border-[#255A54] bg-[#091E1C] hover:bg-[#133633] text-xs font-medium text-[#E9F5F2] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Refresh</span>
                </button>
                <button
                  type="button"
                  disabled={filteredStudents.length === 0}
                  onClick={() => exportCsv(filteredStudents, 'belajarbuddy-students-check')}
                  className="px-3.5 py-2 rounded-lg bg-[#14B8A6] hover:bg-[#0D9488] disabled:opacity-40 text-[#051B19] text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export CSV</span>
                </button>
              </div>
            </div>

            {loadingOverview ? (
              <div className="p-10 text-center text-sm text-[#98BEB6]">
                Loading student completion matrix...
              </div>
            ) : filteredStudents.length === 0 ? (
              <div className="p-10 text-center space-y-2">
                <ClipboardCheck className="w-8 h-8 text-[#658C84] mx-auto" />
                <p className="text-sm font-medium text-[#E9F5F2]">
                  No matching student accounts found.
                </p>
                <p className="text-xs text-[#98BEB6]">
                  Adjust your filters or add students in the Student Roster tab.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#1E4D48] bg-[#091E1C] text-xs font-semibold text-[#98BEB6]">
                      <th className="py-3 px-4">Student</th>
                      <th className="py-3 px-3">Class</th>
                      <th className="py-3 px-3">Summary</th>
                      {topics.map((t) => (
                        <th key={t.id} className="py-3 px-2 text-center font-mono">
                          T{t.id}
                        </th>
                      ))}
                      <th className="py-3 px-4">Inspect</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1E4D48] text-sm">
                    {filteredStudents.map((stu) => {
                      const isExpanded = expandedStudentId === stu.userId;
                      const stuAttempts = allAttemptsList
                        .filter((a) => a.userId === stu.userId)
                        .slice(0, 8);
                      return (
                        <React.Fragment key={stu.userId}>
                          <tr className="hover:bg-[#133633]">
                            <td className="py-3 px-4">
                              <div className="font-medium text-[#E9F5F2] whitespace-nowrap">
                                {stu.name}
                              </div>
                              <div className="text-xs text-[#98BEB6]">
                                Avg: {stu.averagePercentage !== null ? `${stu.averagePercentage}%` : '—'}
                              </div>
                            </td>
                            <td className="py-3 px-3 text-xs text-[#98BEB6] whitespace-nowrap">
                              {stu.className}
                            </td>
                            <td className="py-3 px-3 whitespace-nowrap">
                              {renderTopicStatusLabel(stu)}
                            </td>
                            {topics.map((t) => {
                              const ts = stu.topicStatus[t.id];
                              const badge = ts?.attempted
                                ? `${ts.bestPercentage}%`
                                : ts?.notesCompleted
                                  ? 'Notes'
                                  : ts && ts.readNodesCount > 0
                                    ? `${ts.readNodesCount}/${ts.totalNodesCount}`
                                    : '—';
                              return (
                                <td key={t.id} className="py-3 px-1.5 text-center">
                                  <button
                                    type="button"
                                    title={`Topic ${t.id}: ${t.title}`}
                                    onClick={() =>
                                      setExpandedStudentId(isExpanded ? null : stu.userId)
                                    }
                                    className={`min-w-[44px] px-1.5 py-1 rounded-md font-mono text-[11px] font-semibold border cursor-pointer ${
                                      ts?.attempted
                                        ? 'bg-[#0D3833] border-[#1F6B62] text-[#5EEAD4]'
                                        : ts?.notesCompleted
                                          ? 'bg-[#0E2E47] border-[#0284C7] text-[#7DD3FC]'
                                          : ts && ts.readNodesCount > 0
                                            ? 'bg-[#291E0B] border-[#785314] text-[#FDE68A]'
                                            : 'bg-[#091E1C] border-[#1E4D48] text-[#658C84]'
                                    }`}
                                  >
                                    {badge}
                                  </button>
                                </td>
                              );
                            })}
                            <td className="py-3 px-4">
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedStudentId(isExpanded ? null : stu.userId)
                                }
                                className="px-2.5 py-1.5 rounded-md border border-[#255A54] bg-[#091E1C] hover:bg-[#16423E] text-xs font-medium text-[#E9F5F2] flex items-center gap-1 cursor-pointer whitespace-nowrap"
                              >
                                {isExpanded ? (
                                  <ChevronUp className="w-3.5 h-3.5" />
                                ) : (
                                  <ChevronDown className="w-3.5 h-3.5" />
                                )}
                                <span>{isExpanded ? 'Hide' : 'Check'}</span>
                              </button>
                            </td>
                          </tr>

                          {isExpanded && (
                            <tr className="bg-[#091E1C]">
                              <td colSpan={topics.length + 4} className="p-5 space-y-5">
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                  <div>
                                    <h3 className="font-display text-base font-semibold text-[#E9F5F2]">
                                      {stu.name} — Topic-by-Topic Student Check
                                    </h3>
                                    <p className="text-xs text-[#98BEB6]">
                                      Class {stu.className} · {stu.email} · Verify notes, inspect quiz marks, or reset seen questions.
                                    </p>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    {confirmActionKey === `check-reset:${stu.userId}` ? (
                                      <button
                                        type="button"
                                        disabled={busyStudentId === stu.userId}
                                        onClick={() =>
                                          void handleStudentAction(stu.userId, 'reset_progress')
                                        }
                                        className="px-3 py-1.5 rounded-lg bg-[#F59E0B] text-[#1F1303] text-xs font-semibold cursor-pointer"
                                      >
                                        Confirm Reset All Progress
                                      </button>
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setConfirmActionKey(`check-reset:${stu.userId}`)
                                        }
                                        className="px-3 py-1.5 rounded-lg border border-[#785314] bg-[#291E0B] text-[#FDE68A] text-xs font-medium flex items-center gap-1.5 cursor-pointer"
                                      >
                                        <RotateCcw className="w-3.5 h-3.5" />
                                        <span>Reset All Student Progress</span>
                                      </button>
                                    )}
                                  </div>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                                  {topics.map((t) => {
                                    const ts = stu.topicStatus[t.id];
                                    const notesBusy =
                                      busyCheckKey === `notes:${stu.userId}:${t.id}`;
                                    const assignBusy =
                                      busyCheckKey === `assign:${stu.userId}:${t.id}`;
                                    return (
                                      <div
                                        key={t.id}
                                        className="p-4 rounded-xl bg-[#0E2927] border border-[#1E4D48] space-y-2.5"
                                      >
                                        <div className="text-xs font-semibold text-[#E9F5F2]">
                                          Topic {t.id}: {t.title}
                                        </div>
                                        <div className="text-xs text-[#98BEB6] flex items-center justify-between">
                                          <span>Mind Map Notes</span>
                                          <span
                                            className={
                                              ts?.notesCompleted
                                                ? 'font-medium text-[#5EEAD4]'
                                                : 'text-[#98BEB6]'
                                            }
                                          >
                                            {ts?.notesCompleted
                                              ? 'Complete'
                                              : `${ts?.readNodesCount || 0}/${ts?.totalNodesCount || t.branches.length} read`}
                                          </span>
                                        </div>
                                        <div className="text-xs text-[#98BEB6] flex items-center justify-between">
                                          <span>Best Quiz / Game</span>
                                          <span
                                            className={`font-mono tabular-nums ${
                                              ts?.attempted
                                                ? 'font-semibold text-[#38BDF8]'
                                                : 'text-[#658C84]'
                                            }`}
                                          >
                                            {ts?.attempted
                                              ? `${ts.bestScore}/${ts.bestTotal} (${ts.bestPercentage}%) · ${ts.attemptsCount}x`
                                              : 'Not Done'}
                                          </span>
                                        </div>

                                        <div className="pt-2 border-t border-[#1E4D48] flex flex-wrap gap-2">
                                          <button
                                            type="button"
                                            disabled={notesBusy}
                                            onClick={() =>
                                              void handleToggleStudentTopicNotes(
                                                stu.userId,
                                                t.id,
                                                Boolean(ts?.notesCompleted)
                                              )
                                            }
                                            className={`px-2.5 py-1 rounded-md text-[11px] font-medium border cursor-pointer flex items-center gap-1 ${
                                              ts?.notesCompleted
                                                ? 'border-[#255A54] bg-[#091E1C] text-[#98BEB6] hover:text-[#E9F5F2]'
                                                : 'border-[#1F6B62] bg-[#0D3833] text-[#5EEAD4] hover:bg-[#134E47]'
                                            }`}
                                          >
                                            <BookCheck className="w-3 h-3" />
                                            <span>
                                              {notesBusy
                                                ? 'Saving...'
                                                : ts?.notesCompleted
                                                  ? 'Unmark Notes'
                                                  : 'Mark Notes Done'}
                                            </span>
                                          </button>

                                          <button
                                            type="button"
                                            disabled={assignBusy}
                                            onClick={() =>
                                              void handleResetStudentTopicAssignments(
                                                stu.userId,
                                                t.id
                                              )
                                            }
                                            className="px-2.5 py-1 rounded-md text-[11px] font-medium border border-[#255A54] bg-[#091E1C] hover:bg-[#133633] text-[#FBBF24] cursor-pointer"
                                          >
                                            {assignBusy ? 'Resetting...' : 'Reset Seen Qs'}
                                          </button>
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>

                                {stuAttempts.length > 0 && (
                                  <div className="pt-2 space-y-2">
                                    <h4 className="text-xs font-semibold text-[#98BEB6]">
                                      Recent Attempts by {stu.name}
                                    </h4>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                                      {stuAttempts.map((att) => (
                                        <div
                                          key={att.attemptId}
                                          className="px-3.5 py-2.5 rounded-lg bg-[#0E2927] border border-[#1E4D48] flex items-center justify-between text-xs"
                                        >
                                          <div>
                                            <span className="font-semibold text-[#E9F5F2]">
                                              Topic {att.topicId}
                                            </span>{' '}
                                            <span className="text-[#98BEB6]">
                                              · {formatModeLabel(att.mode)} ({att.questionFilter})
                                            </span>
                                          </div>
                                          <div className="font-mono tabular-nums text-[#5EEAD4] font-semibold">
                                            {att.score}/{att.totalQuestions} ({att.percentage}%)
                                          </div>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                )}
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 3: RANKINGS & ATTEMPTS                                            */}
      {/* ===================================================================== */}
      {activeTab === 'rankings' && (
        <div className="space-y-5">
          {/* Metrics Row */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-[#0E2927] border border-[#1E4D48] rounded-xl p-4">
              <span className="text-xs text-[#98BEB6] block">Filtered Attempts</span>
              <span className="font-mono tabular-nums text-xl font-bold text-[#E9F5F2] mt-1 block">
                {attemptStats.count}
              </span>
            </div>
            <div className="bg-[#0E2927] border border-[#1E4D48] rounded-xl p-4">
              <span className="text-xs text-[#98BEB6] block">Top Score</span>
              <span className="font-mono tabular-nums text-xl font-bold text-[#FBBF24] mt-1 block">
                {attemptStats.topPct}
              </span>
            </div>
            <div className="bg-[#0E2927] border border-[#1E4D48] rounded-xl p-4">
              <span className="text-xs text-[#98BEB6] block">Filtered Avg</span>
              <span className="font-mono tabular-nums text-xl font-bold text-[#5EEAD4] mt-1 block">
                {attemptStats.avgPct}
              </span>
            </div>
            <div className="bg-[#0E2927] border border-[#1E4D48] rounded-xl p-4">
              <span className="text-xs text-[#98BEB6] block">Avg Time Taken</span>
              <span className="font-mono tabular-nums text-xl font-bold text-[#38BDF8] mt-1 block">
                {attemptStats.avgTime}
              </span>
            </div>
          </div>

          <div className="bg-[#0E2927] border border-[#1E4D48] rounded-2xl overflow-hidden">
            <div className="p-5 border-b border-[#1E4D48] space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-1 p-1 bg-[#091E1C] border border-[#1E4D48] rounded-lg">
                  <button
                    type="button"
                    onClick={() => setRankingViewMode('leaderboard')}
                    className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer flex items-center gap-1.5 ${
                      rankingViewMode === 'leaderboard'
                        ? 'bg-[#14B8A6] text-[#051B19]'
                        : 'text-[#98BEB6] hover:text-[#E9F5F2]'
                    }`}
                  >
                    <Trophy className="w-3.5 h-3.5" />
                    <span>Ranked Leaderboard</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setRankingViewMode('attempts')}
                    className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer flex items-center gap-1.5 ${
                      rankingViewMode === 'attempts'
                        ? 'bg-[#14B8A6] text-[#051B19]'
                        : 'text-[#98BEB6] hover:text-[#E9F5F2]'
                    }`}
                  >
                    <Clock className="w-3.5 h-3.5" />
                    <span>All Attempts Log</span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={filteredAttempts.length === 0}
                    onClick={() => exportAttemptsCsv(filteredAttempts)}
                    className="px-3 py-2 rounded-lg border border-[#255A54] bg-[#091E1C] hover:bg-[#133633] disabled:opacity-40 text-xs font-medium text-[#E9F5F2] flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Export CSV</span>
                  </button>

                  {rankTopicFilter !== 'all' &&
                    (confirmClearScope === 'topic' ? (
                      <button
                        type="button"
                        disabled={busyRankings}
                        onClick={() => void handleClearRankings('topic')}
                        className="px-3 py-2 rounded-lg bg-[#E11D48] text-[#FFF1F2] text-xs font-semibold cursor-pointer"
                      >
                        Confirm Clear Topic {rankTopicFilter}
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={filteredAttempts.length === 0 || busyRankings}
                        onClick={() => setConfirmClearScope('topic')}
                        className="px-3 py-2 rounded-lg border border-[#881337] bg-[#2D101B] hover:bg-[#3B1524] disabled:opacity-40 text-xs font-medium text-[#FDA4AF] cursor-pointer"
                      >
                        Clear Topic {rankTopicFilter} Attempts
                      </button>
                    ))}

                  {confirmClearScope === 'all' ? (
                    <button
                      type="button"
                      disabled={busyRankings}
                      onClick={() => void handleClearRankings('all')}
                      className="px-3 py-2 rounded-lg bg-[#E11D48] text-[#FFF1F2] text-xs font-semibold cursor-pointer"
                    >
                      Confirm Clear ALL Rankings
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={allAttemptsList.length === 0 || busyRankings}
                      onClick={() => setConfirmClearScope('all')}
                      className="px-3 py-2 rounded-lg border border-[#881337] bg-[#2D101B] hover:bg-[#3B1524] disabled:opacity-40 text-xs font-medium text-[#FB7185] cursor-pointer"
                    >
                      Clear All Rankings
                    </button>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <div className="relative min-w-[180px] flex-1 max-w-xs">
                  <Search className="w-4 h-4 text-[#658C84] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={rankSearch}
                    onChange={(e) => setRankSearch(e.target.value)}
                    placeholder="Search student or class..."
                    className="w-full pl-9 pr-3 py-2 text-sm border border-[#255A54] bg-[#091E1C] rounded-lg text-[#E9F5F2] placeholder-[#658C84]"
                  />
                </div>

                <select
                  value={rankTopicFilter === 'all' ? 'all' : String(rankTopicFilter)}
                  onChange={(e) => {
                    setConfirmClearScope(null);
                    setRankTopicFilter(
                      e.target.value === 'all' ? 'all' : Number(e.target.value)
                    );
                  }}
                  aria-label="Filter rankings by topic"
                  className="px-3 py-2 text-sm border border-[#255A54] rounded-lg bg-[#091E1C] text-[#E9F5F2] max-w-xs"
                >
                  <option value="all" className="bg-[#091E1C] text-[#E9F5F2]">
                    All Topics (1–11)
                  </option>
                  {topics.map((t) => (
                    <option key={t.id} value={t.id} className="bg-[#091E1C] text-[#E9F5F2]">
                      Topic {t.id}: {t.title}
                    </option>
                  ))}
                </select>

                <select
                  value={rankClassFilter}
                  onChange={(e) => setRankClassFilter(e.target.value)}
                  aria-label="Filter rankings by class"
                  className="px-3 py-2 text-sm border border-[#255A54] rounded-lg bg-[#091E1C] text-[#E9F5F2]"
                >
                  <option value="all" className="bg-[#091E1C] text-[#E9F5F2]">
                    All Classes
                  </option>
                  {distinctClasses.map((cls) => (
                    <option key={cls} value={cls} className="bg-[#091E1C] text-[#E9F5F2]">
                      Class {cls}
                    </option>
                  ))}
                </select>

                <select
                  value={rankModeFilter}
                  onChange={(e) => setRankModeFilter(e.target.value as QuizMode | 'all')}
                  aria-label="Filter rankings by mode"
                  className="px-3 py-2 text-sm border border-[#255A54] rounded-lg bg-[#091E1C] text-[#E9F5F2]"
                >
                  <option value="all" className="bg-[#091E1C] text-[#E9F5F2]">
                    All Game Modes
                  </option>
                  {GAME_OPTIONS.map((g) => (
                    <option key={g.id} value={g.id} className="bg-[#091E1C] text-[#E9F5F2]">
                      {g.label}
                    </option>
                  ))}
                </select>

                <select
                  value={rankFormatFilter}
                  onChange={(e) =>
                    setRankFormatFilter(e.target.value as QuizQuestionFilter | 'all')
                  }
                  aria-label="Filter rankings by question format"
                  className="px-3 py-2 text-sm border border-[#255A54] rounded-lg bg-[#091E1C] text-[#E9F5F2]"
                >
                  <option value="all" className="bg-[#091E1C] text-[#E9F5F2]">
                    All Formats
                  </option>
                  <option value="mcq" className="bg-[#091E1C] text-[#E9F5F2]">
                    MCQ Only
                  </option>
                  <option value="fill_blank" className="bg-[#091E1C] text-[#E9F5F2]">
                    Fill Blank Only
                  </option>
                  <option value="mixed" className="bg-[#091E1C] text-[#E9F5F2]">
                    Mixed
                  </option>
                </select>
              </div>
            </div>

            {loadingOverview ? (
              <div className="p-10 text-center text-sm text-[#98BEB6]">
                Loading rankings and attempts...
              </div>
            ) : filteredAttempts.length === 0 ? (
              <div className="p-10 text-center space-y-2">
                <Award className="w-8 h-8 text-[#658C84] mx-auto" />
                <p className="text-sm font-medium text-[#E9F5F2]">
                  No recorded attempts matched your filters.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#1E4D48] bg-[#091E1C] text-xs font-semibold text-[#98BEB6]">
                      <th className="py-3 px-4">
                        {rankingViewMode === 'leaderboard' ? 'Rank' : 'Date'}
                      </th>
                      <th className="py-3 px-4">Student</th>
                      <th className="py-3 px-4">Class</th>
                      <th className="py-3 px-4">Topic</th>
                      <th className="py-3 px-4">Score</th>
                      <th className="py-3 px-4">Mode / Format</th>
                      <th className="py-3 px-4">Time</th>
                      <th className="py-3 px-4">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1E4D48] text-sm">
                    {filteredAttempts.map((entry, idx) => (
                      <tr key={entry.attemptId} className="hover:bg-[#133633]">
                        <td className="py-3 px-4 font-mono tabular-nums text-xs font-semibold text-[#E9F5F2] whitespace-nowrap">
                          {rankingViewMode === 'leaderboard' ? (
                            <span className="inline-flex items-center gap-1.5">
                              {idx < 3 && (
                                <Medal
                                  className={`w-4 h-4 ${
                                    idx === 0
                                      ? 'text-[#FBBF24]'
                                      : idx === 1
                                        ? 'text-[#98BEB6]'
                                        : 'text-[#F59E0B]'
                                  }`}
                                />
                              )}
                              <span>#{idx + 1}</span>
                            </span>
                          ) : (
                            formatDateShort(entry.completedAt)
                          )}
                        </td>
                        <td className="py-3 px-4 font-medium text-[#E9F5F2]">
                          {entry.studentName}
                        </td>
                        <td className="py-3 px-4 text-[#98BEB6]">{entry.className}</td>
                        <td className="py-3 px-4 text-xs text-[#E9F5F2]">
                          Topic {entry.topicId}
                        </td>
                        <td className="py-3 px-4 font-mono tabular-nums whitespace-nowrap">
                          <span className="font-semibold text-[#E9F5F2]">
                            {entry.score}/{entry.totalQuestions}
                          </span>
                          <span className="text-[#5EEAD4] ml-2 font-medium">
                            ({entry.percentage}%)
                          </span>
                        </td>
                        <td className="py-3 px-4 text-xs text-[#98BEB6] whitespace-nowrap">
                          {formatModeLabel(entry.mode)} · {entry.questionFilter}
                        </td>
                        <td className="py-3 px-4 font-mono tabular-nums text-xs text-[#98BEB6]">
                          {formatDurationShort(entry.timeTakenSeconds)}
                        </td>
                        <td className="py-3 px-4">
                          {confirmDeleteAttemptId === entry.attemptId ? (
                            <button
                              type="button"
                              disabled={busyRankings}
                              onClick={() => void handleDeleteAttempt(entry.attemptId)}
                              className="px-2.5 py-1 rounded-md bg-[#E11D48] hover:bg-[#BE123C] text-[#FFF1F2] text-xs font-semibold cursor-pointer whitespace-nowrap"
                            >
                              Confirm Delete
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteAttemptId(entry.attemptId)}
                              className="px-2.5 py-1 rounded-md border border-[#255A54] bg-[#091E1C] hover:bg-[#2D101B] text-xs font-medium text-[#FB7185] flex items-center gap-1 cursor-pointer whitespace-nowrap"
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>Delete</span>
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 4: QUESTION BANK MANAGER                                          */}
      {/* ===================================================================== */}
      {activeTab === 'questions' && (
        <div className="space-y-4">
          <div className="bg-[#0E2927] border border-[#1E4D48] rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3 flex-1">
              <select
                value={qTopicFilter}
                onChange={(e) => setQTopicFilter(Number(e.target.value))}
                aria-label="Question Topic Filter"
                className="px-3 py-2 text-sm border border-[#255A54] rounded-lg bg-[#091E1C] text-[#E9F5F2] max-w-xs"
              >
                {topics.map((t) => (
                  <option key={t.id} value={t.id} className="bg-[#091E1C] text-[#E9F5F2]">
                    Topic {t.id}: {t.title}
                  </option>
                ))}
              </select>

              <select
                value={qTypeFilter}
                onChange={(e) => setQTypeFilter(e.target.value as 'all' | QuestionType)}
                aria-label="Question Type Filter"
                className="px-3 py-2 text-sm border border-[#255A54] rounded-lg bg-[#091E1C] text-[#E9F5F2]"
              >
                <option value="all" className="bg-[#091E1C] text-[#E9F5F2]">
                  All Types
                </option>
                <option value="mcq" className="bg-[#091E1C] text-[#E9F5F2]">
                  Multiple Choice (MCQ)
                </option>
                <option value="fill_blank" className="bg-[#091E1C] text-[#E9F5F2]">
                  Fill in the Blank
                </option>
              </select>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void loadQuestions();
                }}
                className="flex items-center gap-2 flex-1 min-w-[220px] max-w-sm"
              >
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-[#658C84] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={qSearch}
                    onChange={(e) => setQSearch(e.target.value)}
                    placeholder="Search prompt or answer..."
                    className="w-full pl-9 pr-3 py-2 text-sm border border-[#255A54] bg-[#091E1C] focus:bg-[#0B2220] rounded-lg text-[#E9F5F2] placeholder-[#658C84]"
                  />
                </div>
                <button
                  type="submit"
                  className="px-3 py-2 rounded-lg border border-[#255A54] bg-[#091E1C] hover:bg-[#133633] text-xs font-medium text-[#E9F5F2] cursor-pointer"
                >
                  Filter
                </button>
              </form>
            </div>

            <button
              type="button"
              onClick={openAddQuestionForm}
              className="px-4 py-2 rounded-lg bg-[#14B8A6] hover:bg-[#0D9488] text-[#051B19] text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>Add Question</span>
            </button>
          </div>

          {(showAddForm || editingQuestion) && (
            <form
              onSubmit={(e) => void handleSaveQuestion(e)}
              className="bg-[#0E2927] border border-[#14B8A6] rounded-2xl p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-semibold text-[#E9F5F2]">
                  {editingQuestion ? 'Edit Question' : 'Add New Syllabus Question'}
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setShowAddForm(false);
                    setEditingQuestion(null);
                  }}
                  className="text-[#98BEB6] hover:text-[#E9F5F2] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#E9F5F2] mb-1">Topic</label>
                  <select
                    value={formTopicId}
                    disabled={Boolean(editingQuestion)}
                    onChange={(e) => setFormTopicId(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm border border-[#255A54] rounded-lg bg-[#091E1C] text-[#E9F5F2] disabled:opacity-60"
                  >
                    {topics.map((t) => (
                      <option key={t.id} value={t.id} className="bg-[#091E1C] text-[#E9F5F2]">
                        Topic {t.id}: {t.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#E9F5F2] mb-1">
                    Format
                  </label>
                  <select
                    value={formType}
                    onChange={(e) => setFormType(e.target.value as QuestionType)}
                    className="w-full px-3 py-2 text-sm border border-[#255A54] rounded-lg bg-[#091E1C] text-[#E9F5F2]"
                  >
                    <option value="mcq" className="bg-[#091E1C] text-[#E9F5F2]">
                      Multiple Choice (MCQ)
                    </option>
                    <option value="fill_blank" className="bg-[#091E1C] text-[#E9F5F2]">
                      Fill in the Blank
                    </option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#E9F5F2] mb-1">
                    Subtopic Code
                  </label>
                  <input
                    type="text"
                    value={formSubtopic}
                    onChange={(e) => setFormSubtopic(e.target.value)}
                    placeholder="e.g. 1.2"
                    className="w-full px-3 py-2 text-sm border border-[#255A54] bg-[#091E1C] text-[#E9F5F2] placeholder-[#658C84] rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#E9F5F2] mb-1">
                  Question Prompt
                </label>
                <textarea
                  rows={2}
                  required
                  value={formPrompt}
                  onChange={(e) => setFormPrompt(e.target.value)}
                  placeholder="Enter the question (use _____ for blanks)..."
                  className="w-full px-3 py-2 text-sm border border-[#255A54] bg-[#091E1C] text-[#E9F5F2] placeholder-[#658C84] rounded-lg"
                />
              </div>

              {formType === 'mcq' ? (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {formOptions.map((opt, idx) => (
                      <div key={idx}>
                        <label className="block text-xs font-medium text-[#E9F5F2] mb-1">
                          Option {idx + 1}
                        </label>
                        <input
                          type="text"
                          required={idx < 2}
                          value={opt}
                          onChange={(e) => {
                            const next = [...formOptions];
                            next[idx] = e.target.value;
                            setFormOptions(next);
                          }}
                          placeholder={`Option ${String.fromCharCode(65 + idx)}`}
                          className="w-full px-3 py-2 text-sm border border-[#255A54] bg-[#091E1C] text-[#E9F5F2] placeholder-[#658C84] rounded-lg"
                        />
                      </div>
                    ))}
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#E9F5F2] mb-1">
                      Correct Answer (must match one option above)
                    </label>
                    <select
                      required
                      value={formCorrectAnswer}
                      onChange={(e) => setFormCorrectAnswer(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-[#255A54] rounded-lg bg-[#091E1C] text-[#E9F5F2]"
                    >
                      <option value="" className="bg-[#091E1C] text-[#E9F5F2]">
                        -- Select exact correct option --
                      </option>
                      {formOptions
                        .map((o) => o.trim())
                        .filter(Boolean)
                        .map((o, idx) => (
                          <option key={idx} value={o} className="bg-[#091E1C] text-[#E9F5F2]">
                            {o}
                          </option>
                        ))}
                    </select>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#E9F5F2] mb-1">
                      Primary Correct Answer
                    </label>
                    <input
                      type="text"
                      required
                      value={formCorrectAnswer}
                      onChange={(e) => setFormCorrectAnswer(e.target.value)}
                      placeholder="Exact answer word or phrase"
                      className="w-full px-3 py-2 text-sm border border-[#255A54] bg-[#091E1C] text-[#E9F5F2] placeholder-[#658C84] rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#E9F5F2] mb-1">
                      Alternate Accepted Answers (comma-separated)
                    </label>
                    <input
                      type="text"
                      value={formAcceptedExtras}
                      onChange={(e) => setFormAcceptedExtras(e.target.value)}
                      placeholder="e.g. ram, random access memory"
                      className="w-full px-3 py-2 text-sm border border-[#255A54] bg-[#091E1C] text-[#E9F5F2] placeholder-[#658C84] rounded-lg"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-[#E9F5F2] mb-1">
                  Syllabus Explanation
                </label>
                <input
                  type="text"
                  value={formExplanation}
                  onChange={(e) => setFormExplanation(e.target.value)}
                  placeholder="Why this answer is correct..."
                  className="w-full px-3 py-2 text-sm border border-[#255A54] bg-[#091E1C] text-[#E9F5F2] placeholder-[#658C84] rounded-lg"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddForm(false);
                    setEditingQuestion(null);
                  }}
                  className="px-4 py-2 rounded-lg border border-[#255A54] bg-[#091E1C] hover:bg-[#133633] text-xs font-medium text-[#E9F5F2] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingQuestion}
                  className="px-5 py-2 rounded-lg bg-[#14B8A6] hover:bg-[#0D9488] text-[#051B19] text-xs font-semibold cursor-pointer"
                >
                  {savingQuestion ? 'Saving...' : 'Save Question'}
                </button>
              </div>
            </form>
          )}

          <div className="bg-[#0E2927] border border-[#1E4D48] rounded-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-[#1E4D48] flex items-center justify-between">
              <span className="text-sm font-semibold text-[#E9F5F2]">
                Topic {qTopicFilter} Questions
              </span>
              <span className="text-xs font-mono tabular-nums text-[#98BEB6]">
                Showing {Math.min(visibleLimit, questions.length)} of {questions.length}
              </span>
            </div>

            {loadingQuestions ? (
              <div className="p-8 text-center text-sm text-[#98BEB6]">
                Loading Topic {qTopicFilter} question bank...
              </div>
            ) : questions.length === 0 ? (
              <div className="p-8 text-center text-sm text-[#98BEB6]">
                No questions matched your filter.
              </div>
            ) : (
              <div className="divide-y divide-[#1E4D48]">
                {questions.slice(0, visibleLimit).map((q) => (
                  <div
                    key={q.id}
                    className="p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
                  >
                    <div className="space-y-1.5 flex-1">
                      <div className="flex items-center gap-2 text-xs text-[#98BEB6] font-mono">
                        <span>Section {q.subtopicCode}</span>
                        <span aria-hidden="true">·</span>
                        <span>{q.type === 'mcq' ? 'MCQ' : 'Fill Blank'}</span>
                      </div>
                      <p className="text-sm font-medium text-[#E9F5F2]">{q.prompt}</p>
                      <p className="text-xs text-[#5EEAD4] font-medium">
                        Answer: {q.correctAnswer}
                        {q.acceptedAnswers && q.acceptedAnswers.length > 1
                          ? ` (Also: ${q.acceptedAnswers
                              .filter((a) => a !== q.correctAnswer)
                              .join(', ')})`
                          : ''}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditQuestionForm(q)}
                        className="px-3 py-1.5 rounded-lg border border-[#255A54] bg-[#091E1C] hover:bg-[#133633] text-xs font-medium text-[#E9F5F2] flex items-center gap-1 cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>

                      {confirmDeleteQId === q.id ? (
                        <button
                          type="button"
                          onClick={() => void handleDeleteQuestion(q.id)}
                          className="px-3 py-1.5 rounded-lg bg-[#E11D48] hover:bg-[#BE123C] text-[#FFF1F2] text-xs font-semibold cursor-pointer"
                        >
                          Confirm Delete
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteQId(q.id)}
                          className="px-3 py-1.5 rounded-lg border border-[#255A54] bg-[#091E1C] hover:bg-[#2D101B] hover:border-[#881337] text-xs font-medium text-[#FB7185] flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete</span>
                        </button>
                      )}
                    </div>
                  </div>
                ))}

                {visibleLimit < questions.length && (
                  <div className="p-4 text-center bg-[#091E1C]">
                    <button
                      type="button"
                      onClick={() => setVisibleLimit((v) => v + 25)}
                      className="px-4 py-2 rounded-lg border border-[#255A54] bg-[#0E2927] hover:bg-[#133633] text-xs font-medium text-[#E9F5F2] cursor-pointer"
                    >
                      Show 25 More Questions
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 5: CONTROL WHOLE APP                                              */}
      {/* ===================================================================== */}
      {activeTab === 'controls' && settingsDraft && (
        <div className="space-y-6">
          {/* App Access, Pause / Maintenance & Signups */}
          <div className="bg-[#0E2927] border border-[#1E4D48] rounded-2xl p-6 space-y-5">
            <div>
              <h2 className="font-display text-base font-semibold text-[#E9F5F2]">
                Global App Access & Classroom Visibility
              </h2>
              <p className="text-xs text-[#98BEB6] mt-0.5">
                Control student access across the entire BelajarBuddy platform, self-registrations, and leaderboard visibility.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Maintenance / Pause Mode */}
              <div className="p-4 rounded-xl bg-[#091E1C] border border-[#255A54] space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#E9F5F2]">
                      <PauseCircle className="w-4 h-4 text-[#FBBF24]" />
                      <span>Pause Student Workspace</span>
                    </div>
                    <p className="text-xs text-[#98BEB6] mt-1">
                      Lock the entire student workspace (shows pause notice while teachers retain full access).
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={savingSettings}
                    onClick={() =>
                      void handleUpdateSettings({
                        ...settingsDraft,
                        maintenanceMode: !settingsDraft.maintenanceMode
                      })
                    }
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold shrink-0 cursor-pointer ${
                      settingsDraft.maintenanceMode
                        ? 'bg-[#F59E0B] text-[#1F1303]'
                        : 'bg-[#0E2927] border border-[#255A54] text-[#98BEB6]'
                    }`}
                  >
                    {settingsDraft.maintenanceMode ? 'Paused (Locked)' : 'Live (Open)'}
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    maxLength={300}
                    value={maintenanceMsgInput}
                    onChange={(e) => setMaintenanceMsgInput(e.target.value)}
                    placeholder="Message shown when workspace is paused..."
                    className="flex-1 px-3 py-1.5 text-xs border border-[#255A54] bg-[#0E2927] text-[#E9F5F2] rounded-lg"
                  />
                  <button
                    type="button"
                    disabled={savingSettings}
                    onClick={() =>
                      void handleUpdateSettings({
                        ...settingsDraft,
                        maintenanceMessage: maintenanceMsgInput.trim()
                      })
                    }
                    className="px-3 py-1.5 rounded-lg bg-[#14B8A6] text-[#051B19] text-xs font-semibold cursor-pointer"
                  >
                    Save
                  </button>
                </div>
              </div>

              {/* Self-Signups & Public Leaderboard */}
              <div className="space-y-3">
                <div className="p-4 rounded-xl bg-[#091E1C] border border-[#255A54] flex items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-semibold text-[#E9F5F2]">
                      Allow Student Self-Registration
                    </div>
                    <p className="text-xs text-[#98BEB6] mt-0.5">
                      Pause public Sign Up so only teacher-rostered students can join.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={savingSettings}
                    onClick={() =>
                      void handleUpdateSettings({
                        ...settingsDraft,
                        allowStudentSignups: !(settingsDraft.allowStudentSignups ?? true)
                      })
                    }
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold shrink-0 cursor-pointer ${
                      settingsDraft.allowStudentSignups !== false
                        ? 'bg-[#14B8A6] text-[#051B19]'
                        : 'bg-[#2D101B] border border-[#881337] text-[#FDA4AF]'
                    }`}
                  >
                    {settingsDraft.allowStudentSignups !== false ? 'Open' : 'Paused'}
                  </button>
                </div>

                <div className="p-4 rounded-xl bg-[#091E1C] border border-[#255A54] flex items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-semibold text-[#E9F5F2]">
                      Show Public Rankings Tab to Students
                    </div>
                    <p className="text-xs text-[#98BEB6] mt-0.5">
                      Hide class leaderboard during live exams while teachers still view everything in Admin.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={savingSettings}
                    onClick={() =>
                      void handleUpdateSettings({
                        ...settingsDraft,
                        showPublicRankings: !(settingsDraft.showPublicRankings ?? true)
                      })
                    }
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold shrink-0 cursor-pointer ${
                      settingsDraft.showPublicRankings !== false
                        ? 'bg-[#14B8A6] text-[#051B19]'
                        : 'bg-[#2D101B] border border-[#881337] text-[#FDA4AF]'
                    }`}
                  >
                    {settingsDraft.showPublicRankings !== false ? 'Visible' : 'Hidden'}
                  </button>
                </div>
              </div>
            </div>

            {/* Global Classroom Announcement Banner */}
            <div className="p-4 rounded-xl bg-[#091E1C] border border-[#255A54] space-y-2.5">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#E9F5F2]">
                <Megaphone className="w-4 h-4 text-[#5EEAD4]" />
                <span>Classroom Announcement Banner</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  maxLength={300}
                  value={announcementInput}
                  onChange={(e) => setAnnouncementInput(e.target.value)}
                  placeholder="Optional notice shown to all students (e.g. Complete Topic 4 before Friday)..."
                  className="flex-1 min-w-[240px] px-3 py-2 text-sm border border-[#255A54] bg-[#0E2927] text-[#E9F5F2] placeholder-[#658C84] rounded-lg"
                />
                <button
                  type="button"
                  disabled={savingSettings}
                  onClick={() =>
                    void handleUpdateSettings({
                      ...settingsDraft,
                      announcementText: announcementInput.trim()
                    })
                  }
                  className="px-4 py-2 rounded-lg bg-[#14B8A6] hover:bg-[#0D9488] text-[#051B19] text-xs font-semibold cursor-pointer"
                >
                  Save Banner
                </button>
                {settingsDraft.announcementText && (
                  <button
                    type="button"
                    disabled={savingSettings}
                    onClick={() => {
                      setAnnouncementInput('');
                      void handleUpdateSettings({
                        ...settingsDraft,
                        announcementText: ''
                      });
                    }}
                    className="px-3 py-2 rounded-lg border border-[#255A54] bg-[#0E2927] text-xs text-[#98BEB6] cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Quiz & Assessment Enforcement Rules */}
          <div className="bg-[#0E2927] border border-[#1E4D48] rounded-2xl p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-base font-semibold text-[#E9F5F2]">
                  Assessment Rules & Timer Control
                </h2>
                <p className="text-xs text-[#98BEB6] mt-0.5">
                  Configure Mind Map lock, allowed question formats, question limits, and countdown speed.
                </p>
              </div>
              <button
                type="button"
                disabled={savingSettings}
                onClick={() =>
                  void handleUpdateSettings({
                    ...settingsDraft,
                    requireNotesBeforeQuiz: !settingsDraft.requireNotesBeforeQuiz
                  })
                }
                className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap flex items-center gap-2 ${
                  settingsDraft.requireNotesBeforeQuiz
                    ? 'bg-[#14B8A6] text-[#051B19] hover:bg-[#0D9488]'
                    : 'bg-[#091E1C] border border-[#255A54] text-[#98BEB6] hover:bg-[#133633] hover:text-[#E9F5F2]'
                }`}
              >
                <Settings className="w-3.5 h-3.5" />
                <span>
                  Mind Map Gate:{' '}
                  {settingsDraft.requireNotesBeforeQuiz ? 'Mandatory' : 'Optional'}
                </span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#E9F5F2] mb-1.5">
                  Allowed Question Format
                </label>
                <select
                  disabled={savingSettings}
                  value={settingsDraft.allowedQuestionFilter ?? 'all'}
                  onChange={(e) =>
                    void handleUpdateSettings({
                      ...settingsDraft,
                      allowedQuestionFilter: e.target.value as 'all' | QuizQuestionFilter
                    })
                  }
                  className="w-full px-3 py-2 text-sm border border-[#255A54] rounded-lg bg-[#091E1C] text-[#E9F5F2]"
                >
                  <option value="all" className="bg-[#091E1C] text-[#E9F5F2]">
                    Student Choice (All)
                  </option>
                  <option value="mcq" className="bg-[#091E1C] text-[#E9F5F2]">
                    Lock to MCQ Only
                  </option>
                  <option value="fill_blank" className="bg-[#091E1C] text-[#E9F5F2]">
                    Lock to Fill Blank Only
                  </option>
                  <option value="mixed" className="bg-[#091E1C] text-[#E9F5F2]">
                    Lock to Mixed
                  </option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#E9F5F2] mb-1.5">
                  Default Questions
                </label>
                <select
                  disabled={savingSettings}
                  value={settingsDraft.defaultQuestionCount ?? 10}
                  onChange={(e) =>
                    void handleUpdateSettings({
                      ...settingsDraft,
                      defaultQuestionCount: Number(e.target.value)
                    })
                  }
                  className="w-full px-3 py-2 text-sm border border-[#255A54] rounded-lg bg-[#091E1C] text-[#E9F5F2]"
                >
                  {[10, 15, 20, 25, 30, 40, 50, 55]
                    .filter((n) => n <= (settingsDraft.maxQuestionCount ?? 55))
                    .map((n) => (
                      <option key={n} value={n} className="bg-[#091E1C] text-[#E9F5F2]">
                        {n} Questions
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#E9F5F2] mb-1.5">
                  Max Questions Allowed
                </label>
                <select
                  disabled={savingSettings}
                  value={settingsDraft.maxQuestionCount ?? 55}
                  onChange={(e) =>
                    void handleUpdateSettings({
                      ...settingsDraft,
                      maxQuestionCount: Number(e.target.value)
                    })
                  }
                  className="w-full px-3 py-2 text-sm border border-[#255A54] rounded-lg bg-[#091E1C] text-[#E9F5F2]"
                >
                  {[10, 20, 30, 40, 50, 55].map((n) => (
                    <option key={n} value={n} className="bg-[#091E1C] text-[#E9F5F2]">
                      Up to {n} Questions
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#E9F5F2] mb-1.5">
                  Timer Speed
                </label>
                <select
                  disabled={savingSettings}
                  value={settingsDraft.secondsPerQuestion ?? 30}
                  onChange={(e) =>
                    void handleUpdateSettings({
                      ...settingsDraft,
                      secondsPerQuestion: Number(e.target.value)
                    })
                  }
                  className="w-full px-3 py-2 text-sm border border-[#255A54] rounded-lg bg-[#091E1C] text-[#E9F5F2]"
                >
                  <option value={15} className="bg-[#091E1C] text-[#E9F5F2]">
                    15s / Q (2.5m / 10 Qs)
                  </option>
                  <option value={20} className="bg-[#091E1C] text-[#E9F5F2]">
                    20s / Q (3.3m / 10 Qs)
                  </option>
                  <option value={30} className="bg-[#091E1C] text-[#E9F5F2]">
                    30s / Q (5m / 10 Qs Default)
                  </option>
                  <option value={45} className="bg-[#091E1C] text-[#E9F5F2]">
                    45s / Q (7.5m / 10 Qs)
                  </option>
                  <option value={60} className="bg-[#091E1C] text-[#E9F5F2]">
                    60s / Q (10m / 10 Qs)
                  </option>
                  <option value={90} className="bg-[#091E1C] text-[#E9F5F2]">
                    90s / Q (15m / 10 Qs)
                  </option>
                </select>
              </div>
            </div>
          </div>

          {/* Topic Locks */}
          <div className="bg-[#0E2927] border border-[#1E4D48] rounded-2xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-semibold text-[#E9F5F2]">
                  Topic Availability (Topics 1–11)
                </h2>
                <p className="text-xs text-[#98BEB6] mt-0.5">
                  Enable or lock specific Cambridge 0417 topics for students across the platform.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={savingSettings}
                  onClick={() =>
                    void handleUpdateSettings({
                      ...settingsDraft,
                      enabledTopics: topics.map((t) => t.id)
                    })
                  }
                  className="px-3 py-1.5 rounded-lg border border-[#255A54] bg-[#091E1C] hover:bg-[#133633] text-xs font-medium text-[#E9F5F2] cursor-pointer"
                >
                  Enable All
                </button>
                <button
                  type="button"
                  disabled={savingSettings}
                  onClick={() =>
                    void handleUpdateSettings({
                      ...settingsDraft,
                      enabledTopics: []
                    })
                  }
                  className="px-3 py-1.5 rounded-lg border border-[#881337] bg-[#2D101B] hover:bg-[#3B1524] text-xs font-medium text-[#FDA4AF] cursor-pointer"
                >
                  Lock All
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {topics.map((t) => {
                const isEnabled = settingsDraft.enabledTopics.includes(t.id);
                return (
                  <button
                    key={t.id}
                    type="button"
                    disabled={savingSettings}
                    onClick={() => {
                      const nextTopics = isEnabled
                        ? settingsDraft.enabledTopics.filter((id) => id !== t.id)
                        : [...settingsDraft.enabledTopics, t.id];
                      void handleUpdateSettings({
                        ...settingsDraft,
                        enabledTopics: nextTopics
                      });
                    }}
                    className={`p-4 rounded-xl border text-left transition-colors flex items-start justify-between gap-3 cursor-pointer ${
                      isEnabled
                        ? 'border-[#1F6B62] bg-[#0D3833] text-[#E9F5F2]'
                        : 'border-[#255A54] bg-[#091E1C] text-[#98BEB6]'
                    }`}
                  >
                    <div>
                      <span className="text-xs font-mono font-semibold text-[#5EEAD4] block">
                        Topic {t.id}
                      </span>
                      <span className="text-sm font-medium">{t.title}</span>
                    </div>
                    {isEnabled ? (
                      <Unlock className="w-4 h-4 text-[#5EEAD4] shrink-0 mt-0.5" />
                    ) : (
                      <Lock className="w-4 h-4 text-[#658C84] shrink-0 mt-0.5" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quiz & Game Modes Toggle */}
          <div className="bg-[#0E2927] border border-[#1E4D48] rounded-2xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-semibold text-[#E9F5F2]">
                  Enabled Quiz & Arcade Game Modes
                </h2>
                <p className="text-xs text-[#98BEB6] mt-0.5">
                  Control which game modes students can launch (at least one mode must stay enabled).
                </p>
              </div>
              <button
                type="button"
                disabled={savingSettings}
                onClick={() =>
                  void handleUpdateSettings({
                    ...settingsDraft,
                    enabledGames: GAME_OPTIONS.map((g) => g.id)
                  })
                }
                className="px-3 py-1.5 rounded-lg border border-[#255A54] bg-[#091E1C] hover:bg-[#133633] text-xs font-medium text-[#E9F5F2] cursor-pointer"
              >
                Enable All Modes
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {GAME_OPTIONS.map((g) => {
                const isEnabled = settingsDraft.enabledGames.includes(g.id);
                return (
                  <button
                    key={g.id}
                    type="button"
                    disabled={
                      savingSettings ||
                      (isEnabled && settingsDraft.enabledGames.length <= 1)
                    }
                    onClick={() => {
                      const nextGames = isEnabled
                        ? settingsDraft.enabledGames.filter((id) => id !== g.id)
                        : [...settingsDraft.enabledGames, g.id];
                      if (nextGames.length === 0) return;
                      void handleUpdateSettings({
                        ...settingsDraft,
                        enabledGames: nextGames
                      });
                    }}
                    className={`p-4 rounded-xl border text-left transition-colors flex items-start justify-between gap-3 cursor-pointer ${
                      isEnabled
                        ? 'border-[#14B8A6] bg-[#0D3833] text-[#E9F5F2]'
                        : 'border-[#255A54] bg-[#091E1C] text-[#98BEB6]'
                    }`}
                  >
                    <div>
                      <span className="text-sm font-semibold block">{g.label}</span>
                      <span className="text-xs opacity-80">{g.description}</span>
                    </div>
                    <span
                      className={`text-xs font-semibold shrink-0 ${
                        isEnabled ? 'text-[#5EEAD4]' : 'text-[#658C84]'
                      }`}
                    >
                      {isEnabled ? 'Active' : 'Disabled'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Global Question Rotation Pool Reset */}
          <div className="bg-[#0E2927] border border-[#1E4D48] rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1 max-w-2xl">
              <div className="text-sm font-semibold text-[#E9F5F2]">
                Global Question Rotation Pool Reset
              </div>
              <p className="text-xs text-[#98BEB6] leading-relaxed">
                Reset the classroom-wide unique question pool so a fresh non-overlapping cycle begins for your selected topic or all 11 topics.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <select
                value={poolResetTopic === 'all' ? 'all' : String(poolResetTopic)}
                onChange={(e) => {
                  setConfirmResetPool(false);
                  setPoolResetTopic(
                    e.target.value === 'all' ? 'all' : Number(e.target.value)
                  );
                }}
                aria-label="Select topic for question pool reset"
                className="px-3 py-2 text-xs border border-[#255A54] rounded-lg bg-[#091E1C] text-[#E9F5F2]"
              >
                <option value="all" className="bg-[#091E1C] text-[#E9F5F2]">
                  All Topics (1–11)
                </option>
                {topics.map((t) => (
                  <option key={t.id} value={t.id} className="bg-[#091E1C] text-[#E9F5F2]">
                    Topic {t.id}: {t.title}
                  </option>
                ))}
              </select>

              {confirmResetPool ? (
                <button
                  type="button"
                  disabled={savingSettings}
                  onClick={() => void handleResetGlobalPool()}
                  className="px-4 py-2 rounded-lg bg-[#F59E0B] hover:bg-[#D97706] text-[#1F1303] text-xs font-semibold cursor-pointer"
                >
                  Confirm Pool Reset
                </button>
              ) : (
                <button
                  type="button"
                  disabled={savingSettings}
                  onClick={() => setConfirmResetPool(true)}
                  className="px-4 py-2 rounded-lg border border-[#785314] bg-[#291E0B] hover:bg-[#3A2A0F] text-[#FDE68A] text-xs font-medium flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset Question Pool</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
