import { useEffect, useRef, useState } from 'react';
import {
  Award,
  Briefcase,
  CheckCircle2,
  ExternalLink,
  FileText,
  FolderGit2,
  GraduationCap,
  Loader2,
  Star,
  Trash2,
  Upload,
} from 'lucide-react';
import { motion } from 'motion/react';
import {
  deleteResume,
  listResumes,
  setPrimaryResume,
  uploadResume,
} from '../api/resumes';
import { getLatestScore } from '../api/scores';
import {
  Button,
  Card,
  Chip,
  EmptyState,
  Modal,
  SkeletonRow,
} from '../components/ui';
import { cn } from '../lib/cn';
import { useUiStore } from '../store/uiStore';

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_EXTS = ['.pdf', '.docx'];

function safeHref(url) {
  if (!url) return null;
  const trimmed = url.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^[a-z0-9.-]+\.[a-z]{2,}/i.test(trimmed)) return `https://${trimmed}`;
  return null;
}

function formatFileType(mimeType) {
  return mimeType === 'application/pdf' ? 'PDF' : 'DOCX';
}

function formatDate(iso) {
  return new Date(iso).toLocaleDateString('en-PK', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function ParsedResumeDetails({ resume }) {
  const parsed = resume?.parsed || {};

  return (
    <Card className="p-5 sm:p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
        <div>
          <h2 className="text-base font-semibold text-text">
            {resume.filename}
          </h2>
          <p className="text-xs text-muted mt-0.5">
            Parsed structured view • Uploaded {formatDate(resume.createdAt)}
          </p>
        </div>
        {resume.isPrimary && (
          <Chip variant="teal">
            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
            Primary CV
          </Chip>
        )}
      </div>

      {parsed.summary && (
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted mb-2">
            Summary
          </h3>
          <p className="text-sm text-text leading-relaxed">{parsed.summary}</p>
        </div>
      )}

      <div>
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted mb-2.5">
          Extracted Skills ({parsed.skills?.length || 0})
        </h3>
        {parsed.skills?.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {parsed.skills.map((skill) => (
              <Chip key={skill} variant="neutral">
                {skill}
              </Chip>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted">No skills detected.</p>
        )}
      </div>

      <div>
        <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted mb-2.5">
          <GraduationCap className="w-4 h-4" aria-hidden="true" />
          Education ({parsed.education?.length || 0})
        </h3>
        {parsed.education?.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {parsed.education.map((edu, idx) => (
              <div
                key={`${edu.degree}-${idx}`}
                className="bg-surface-2/70 rounded-xl border border-border p-3.5"
              >
                <p className="text-sm font-semibold text-text">
                  {edu.degree || 'Degree'}
                </p>
                {edu.institution && (
                  <p className="text-xs text-muted mt-0.5">{edu.institution}</p>
                )}
                <div className="flex items-center gap-3 mt-1.5 text-xs text-muted">
                  {edu.year && <span>{edu.year}</span>}
                  {edu.grade && <span>Grade: {edu.grade}</span>}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted">No education entries detected.</p>
        )}
      </div>

      <div>
        <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted mb-2.5">
          <FolderGit2 className="w-4 h-4" aria-hidden="true" />
          Projects ({parsed.projects?.length || 0})
        </h3>
        {parsed.projects?.length > 0 ? (
          <div className="space-y-3">
            {parsed.projects.map((proj, idx) => {
              const href = safeHref(proj.link);
              return (
                <div
                  key={`${proj.name}-${idx}`}
                  className="bg-surface-2/70 rounded-xl border border-border p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-semibold text-text">
                      {proj.name || 'Untitled Project'}
                    </p>
                    {href && (
                      <a
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs text-accent-text hover:underline shrink-0"
                      >
                        Link <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                  {proj.description && (
                    <p className="text-xs text-muted mt-1.5 leading-relaxed">
                      {proj.description}
                    </p>
                  )}
                  {proj.tech?.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-2.5">
                      {proj.tech.map((t) => (
                        <Chip key={t} variant="teal">
                          {t}
                        </Chip>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <p className="text-sm text-muted">No projects detected.</p>
        )}
      </div>

      {parsed.experience?.length > 0 && (
        <div>
          <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted mb-2.5">
            <Briefcase className="w-4 h-4" aria-hidden="true" />
            Experience ({parsed.experience.length})
          </h3>
          <div className="space-y-3">
            {parsed.experience.map((exp, idx) => (
              <div
                key={`${exp.title}-${idx}`}
                className="bg-surface-2/70 rounded-xl border border-border p-4"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="text-sm font-semibold text-text">
                    {exp.title}
                    {exp.company ? ` — ${exp.company}` : ''}
                  </p>
                  {exp.duration && (
                    <span className="text-xs text-muted">{exp.duration}</span>
                  )}
                </div>
                {exp.highlights?.length > 0 && (
                  <ul className="mt-2 space-y-1 list-disc list-inside text-xs text-muted">
                    {exp.highlights.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {(parsed.certifications?.length > 0 || parsed.links?.length > 0) && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-border">
          {parsed.certifications?.length > 0 && (
            <div>
              <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted mb-2">
                <Award className="w-4 h-4" aria-hidden="true" />
                Certifications
              </h3>
              <ul className="space-y-1 text-xs text-text list-disc list-inside">
                {parsed.certifications.map((cert, i) => (
                  <li key={i}>{cert}</li>
                ))}
              </ul>
            </div>
          )}

          {parsed.links?.length > 0 && (
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted mb-2">
                Links
              </h3>
              <ul className="space-y-1">
                {parsed.links.map((raw, i) => {
                  const href = safeHref(raw);
                  return (
                    <li key={i} className="text-xs truncate">
                      {href ? (
                        <a
                          href={href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-accent-text hover:underline inline-flex items-center gap-1"
                        >
                          {raw}
                          <ExternalLink className="w-3 h-3 shrink-0" />
                        </a>
                      ) : (
                        <span className="text-muted">{raw}</span>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>
      )}
    </Card>
  );
}

export function MyCVs() {
  const addToast = useUiStore((s) => s.addToast);
  const setCounts = useUiStore((s) => s.setCounts);

  const [resumes, setResumes] = useState([]);
  const [latestReport, setLatestReport] = useState(null);
  const [selectedId, setSelectedId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    let active = true;
    Promise.allSettled([listResumes(), getLatestScore()])
      .then(([resumesRes, scoreRes]) => {
        if (!active) return;
        if (resumesRes.status === 'fulfilled') {
          const list = resumesRes.value;
          setResumes(list);
          setCounts({ cvs: list.length });
          setSelectedId((prev) => {
            if (prev && list.some((r) => r._id === prev)) return prev;
            return list.find((r) => r.isPrimary)?._id || list[0]?._id || null;
          });
        } else {
          addToast({
            type: 'error',
            message:
              resumesRes.reason?.friendlyMessage || 'Failed to load CVs.',
          });
        }
        if (scoreRes.status === 'fulfilled' && scoreRes.value?.report) {
          setLatestReport(scoreRes.value.report);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [addToast, setCounts]);

  async function handleFileUpload(file) {
    if (!file) return;
    const lowerName = file.name.toLowerCase();
    if (!ALLOWED_EXTS.some((ext) => lowerName.endsWith(ext))) {
      addToast({
        type: 'error',
        message: 'Only PDF and DOCX files are supported.',
      });
      return;
    }
    if (file.size > MAX_BYTES) {
      addToast({
        type: 'error',
        message: 'File size must not exceed 5 MB.',
      });
      return;
    }

    setUploading(true);
    try {
      const created = await uploadResume(file);
      const nextList = [created, ...resumes];
      setResumes(nextList);
      setCounts({ cvs: nextList.length });
      setSelectedId(created._id);
      addToast({
        type: 'success',
        message: 'CV uploaded and parsed successfully.',
      });
    } catch (err) {
      addToast({
        type: 'error',
        message: err.friendlyMessage || 'Failed to upload and parse CV.',
      });
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }

  async function handleSetPrimary(id) {
    setBusyId(id);
    try {
      await setPrimaryResume(id);
      setResumes((prev) =>
        prev.map((r) => ({ ...r, isPrimary: r._id === id }))
      );
      addToast({ type: 'success', message: 'Primary CV updated.' });
    } catch (err) {
      addToast({
        type: 'error',
        message: err.friendlyMessage || 'Could not update primary CV.',
      });
    } finally {
      setBusyId(null);
    }
  }

  async function handleConfirmDelete() {
    if (!confirmDelete) return;
    const id = confirmDelete._id;
    setBusyId(id);
    try {
      const { promotedId } = await deleteResume(id);
      const remaining = resumes
        .filter((r) => r._id !== id)
        .map((r) =>
          promotedId && r._id === promotedId ? { ...r, isPrimary: true } : r
        );
      setResumes(remaining);
      setCounts({ cvs: remaining.length });
      if (selectedId === id) {
        setSelectedId(
          remaining.find((r) => r.isPrimary)?._id || remaining[0]?._id || null
        );
      }
      setConfirmDelete(null);
      addToast({ type: 'success', message: 'CV deleted.' });
    } catch (err) {
      addToast({
        type: 'error',
        message: err.friendlyMessage || 'Failed to delete CV.',
      });
    } finally {
      setBusyId(null);
    }
  }

  const selectedResume = resumes.find((r) => r._id === selectedId) || null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-border pb-5">
        <div>
          <h1 className="text-2xl font-bold text-text">My CVs</h1>
          <p className="text-sm text-muted mt-0.5">
            Upload your PDF or DOCX resume. Your primary CV is used for scoring
            and applications.
          </p>
        </div>
        <Button
          variant="primary"
          loading={uploading}
          leftIcon={Upload}
          onClick={() => fileInputRef.current?.click()}
          className="self-start"
        >
          {uploading ? 'Parsing CV...' : 'Upload CV'}
        </Button>
      </div>

      <Card
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragActive(false);
          const file = e.dataTransfer.files?.[0];
          if (file) handleFileUpload(file);
        }}
        onClick={() => !uploading && fileInputRef.current?.click()}
        className={cn(
          'border-2 border-dashed p-7 text-center transition cursor-pointer',
          dragActive
            ? 'border-teal-400 bg-teal-500/10'
            : 'border-border hover:border-teal-500/50 hover:bg-surface-2/50'
        )}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          className="hidden"
          onChange={(e) => handleFileUpload(e.target.files?.[0])}
        />
        <div className="flex flex-col items-center gap-2">
          {uploading ? (
            <>
              <Loader2 className="w-7 h-7 text-accent-text animate-spin" />
              <p className="text-sm font-medium text-text">
                Extracting text and parsing sections with AI...
              </p>
              <div className="w-56 h-1.5 rounded-full bg-surface-2 overflow-hidden mt-1">
                <motion.div
                  initial={{ x: '-100%' }}
                  animate={{ x: '100%' }}
                  transition={{ repeat: Infinity, duration: 1.2, ease: 'linear' }}
                  className="h-full w-1/2 rounded-full bg-teal-400"
                />
              </div>
            </>
          ) : (
            <>
              <div className="w-11 h-11 rounded-2xl bg-teal-500/12 border border-teal-500/25 text-accent-text flex items-center justify-center">
                <Upload className="w-5 h-5" aria-hidden="true" />
              </div>
              <p className="text-sm font-medium text-text">
                Drop your CV here, or click to browse
              </p>
              <p className="text-xs text-muted">PDF or DOCX only • Max 5 MB</p>
            </>
          )}
        </div>
      </Card>

      {loading ? (
        <Card>
          <SkeletonRow />
          <SkeletonRow />
        </Card>
      ) : resumes.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No CVs uploaded yet"
          description="Upload a PDF or DOCX version of your CV above to extract your skills, education, and projects."
        />
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-3">
            {resumes.map((resume) => {
              const isSelected = resume._id === selectedId;
              const isBusy = busyId === resume._id;
              const hasScore =
                latestReport && latestReport.resumeId === resume._id;

              return (
                <Card
                  key={resume._id}
                  hoverable
                  onClick={() => setSelectedId(resume._id)}
                  className={cn(
                    'p-4 flex flex-wrap items-center justify-between gap-3 cursor-pointer transition',
                    isSelected && 'border-teal-500/50 bg-surface-2/60'
                  )}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-teal-500/12 text-accent-text flex items-center justify-center shrink-0">
                      <FileText className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-text truncate">
                          {resume.filename}
                        </span>
                        <Chip variant="neutral">
                          {formatFileType(resume.mimeType)}
                        </Chip>
                        {resume.isPrimary && (
                          <Chip variant="teal">Primary</Chip>
                        )}
                        {hasScore && (
                          <Chip variant="success">
                            Score: {latestReport.overall}/100
                          </Chip>
                        )}
                      </div>
                      <p className="text-xs text-muted mt-0.5">
                        {resume.parsed?.skills?.length || 0} skills •{' '}
                        {resume.parsed?.projects?.length || 0} projects •{' '}
                        {formatDate(resume.createdAt)}
                      </p>
                    </div>
                  </div>

                  <div
                    className="flex items-center gap-2 shrink-0"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {!resume.isPrimary && (
                      <Button
                        variant="secondary"
                        size="sm"
                        disabled={isBusy}
                        leftIcon={Star}
                        onClick={() => handleSetPrimary(resume._id)}
                      >
                        Set Primary
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={isBusy}
                      onClick={() => setConfirmDelete(resume)}
                      aria-label={`Delete ${resume.filename}`}
                      className="text-muted hover:text-danger"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>

          {selectedResume && <ParsedResumeDetails resume={selectedResume} />}
        </div>
      )}

      <Modal
        open={Boolean(confirmDelete)}
        onClose={() => setConfirmDelete(null)}
        title="Delete CV"
      >
        <div className="space-y-4">
          <p className="text-sm text-muted leading-relaxed">
            Are you sure you want to delete{' '}
            <strong className="text-text">{confirmDelete?.filename}</strong>?
            Any score reports linked to this CV will also be removed.
          </p>
          <div className="flex justify-end gap-2">
            <Button
              variant="secondary"
              onClick={() => setConfirmDelete(null)}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              loading={busyId === confirmDelete?._id}
              onClick={handleConfirmDelete}
            >
              Delete CV
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
