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
import {
  deleteResume,
  listResumes,
  setPrimaryResume,
  uploadResume,
} from '../api/resumes';
import { EmptyState } from '../components/EmptyState';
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
    <div className="bg-slate-50/70 border border-slate-200/80 rounded-2xl p-5 sm:p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/70 pb-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            {resume.filename}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Parsed structured view • Uploaded {formatDate(resume.createdAt)}
          </p>
        </div>
        {resume.isPrimary && (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-blue-50 text-blue-700 border border-blue-200">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Primary CV
          </span>
        )}
      </div>

      {parsed.summary && (
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
            Summary
          </h3>
          <p className="text-sm text-slate-700 leading-relaxed">
            {parsed.summary}
          </p>
        </div>
      )}

      <div>
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2.5">
          Extracted Skills ({parsed.skills?.length || 0})
        </h3>
        {parsed.skills?.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {parsed.skills.map((skill) => (
              <span
                key={skill}
                className="px-2.5 py-1 rounded-full text-xs font-medium bg-white border border-slate-200 text-slate-700"
              >
                {skill}
              </span>
            ))}
          </div>
        ) : (
          <p className="text-sm text-slate-400">No skills detected.</p>
        )}
      </div>

      <div>
        <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2.5">
          <GraduationCap className="w-4 h-4" />
          Education ({parsed.education?.length || 0})
        </h3>
        {parsed.education?.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {parsed.education.map((edu, idx) => (
              <div
                key={`${edu.degree}-${idx}`}
                className="bg-white rounded-xl border border-slate-200/80 p-3.5"
              >
                <p className="text-sm font-semibold text-slate-900">
                  {edu.degree || 'Degree'}
                </p>
                {edu.institution && (
                  <p className="text-xs text-slate-600 mt-0.5">
                    {edu.institution}
                  </p>
                )}
                <div className="flex items-center gap-3 mt-1.5 text-xs text-slate-500">
                  {edu.year && <span>{edu.year}</span>}
                  {edu.grade && <span>Grade: {edu.grade}</span>}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-slate-400">No education entries detected.</p>
        )}
      </div>

      <div>
        <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2.5">
          <FolderGit2 className="w-4 h-4" />
          Projects ({parsed.projects?.length || 0})
        </h3>
        {parsed.projects?.length > 0 ? (
          <div className="space-y-3">
            {parsed.projects.map((proj, idx) => {
              const href = safeHref(proj.link);
              return (
                <div
                  key={`${proj.name}-${idx}`}
                  className="bg-white rounded-xl border border-slate-200/80 p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-semibold text-slate-900">
                      {proj.name || 'Untitled Project'}
                    </p>
                    {href && (
                      <a
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs text-blue-600 hover:underline shrink-0"
                      >
                        Link <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                  {proj.description && (
                    <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                      {proj.description}
                    </p>
                  )}
                  {proj.tech?.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-2.5">
                      {proj.tech.map((t) => (
                        <span
                          key={t}
                          className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 text-[11px] font-medium"
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <p className="text-sm text-slate-400">No projects detected.</p>
        )}
      </div>

      {parsed.experience?.length > 0 && (
        <div>
          <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2.5">
            <Briefcase className="w-4 h-4" />
            Experience ({parsed.experience.length})
          </h3>
          <div className="space-y-3">
            {parsed.experience.map((exp, idx) => (
              <div
                key={`${exp.title}-${idx}`}
                className="bg-white rounded-xl border border-slate-200/80 p-4"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="text-sm font-semibold text-slate-900">
                    {exp.title}
                    {exp.company ? ` — ${exp.company}` : ''}
                  </p>
                  {exp.duration && (
                    <span className="text-xs text-slate-500">
                      {exp.duration}
                    </span>
                  )}
                </div>
                {exp.highlights?.length > 0 && (
                  <ul className="mt-2 space-y-1 list-disc list-inside text-xs text-slate-600">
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
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-200/70">
          {parsed.certifications?.length > 0 && (
            <div>
              <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                <Award className="w-4 h-4" />
                Certifications
              </h3>
              <ul className="space-y-1 text-xs text-slate-700 list-disc list-inside">
                {parsed.certifications.map((cert, i) => (
                  <li key={i}>{cert}</li>
                ))}
              </ul>
            </div>
          )}

          {parsed.links?.length > 0 && (
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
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
                          className="text-blue-600 hover:underline inline-flex items-center gap-1"
                        >
                          {raw}
                          <ExternalLink className="w-3 h-3 shrink-0" />
                        </a>
                      ) : (
                        <span className="text-slate-600">{raw}</span>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function MyCVs() {
  const addToast = useUiStore((s) => s.addToast);
  const setCounts = useUiStore((s) => s.setCounts);

  const [resumes, setResumes] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    let active = true;
    listResumes()
      .then((list) => {
        if (!active) return;
        setResumes(list);
        setCounts({ cvs: list.length });
        setSelectedId((prev) => {
          if (prev && list.some((r) => r._id === prev)) return prev;
          return list.find((r) => r.isPrimary)?._id || list[0]?._id || null;
        });
      })
      .catch((err) => {
        if (!active) return;
        addToast({
          type: 'error',
          message: err.friendlyMessage || 'Failed to load CVs.',
        });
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

  async function handleDelete(id) {
    setBusyId(id);
    try {
      const { promotedId } = await deleteResume(id);
      const remaining = resumes
        .filter((r) => r._id !== id)
        .map((r) => (promotedId && r._id === promotedId ? { ...r, isPrimary: true } : r));
      setResumes(remaining);
      setCounts({ cvs: remaining.length });
      if (selectedId === id) {
        setSelectedId(
          remaining.find((r) => r.isPrimary)?._id || remaining[0]?._id || null
        );
      }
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
    <div className="p-6 sm:p-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-100 pb-5">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">My CVs</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Upload your PDF or DOCX resume. Your primary CV is used for scoring
            and applications.
          </p>
        </div>
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
          className="inline-flex items-center justify-center gap-2 px-5 h-10 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium shadow-xs transition cursor-pointer disabled:opacity-60 self-start"
        >
          {uploading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Upload className="w-4 h-4" />
          )}
          <span>{uploading ? 'Parsing CV...' : 'Upload CV'}</span>
        </button>
      </div>

      <div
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
        className={`rounded-2xl border-2 border-dashed p-6 text-center transition cursor-pointer ${
          dragActive
            ? 'border-blue-500 bg-blue-50/70'
            : 'border-slate-200 hover:border-blue-400 hover:bg-slate-50/60'
        }`}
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
              <Loader2 className="w-7 h-7 text-blue-600 animate-spin" />
              <p className="text-sm font-medium text-slate-800">
                Extracting text and parsing sections with AI...
              </p>
              <p className="text-xs text-slate-500">
                This usually takes a few seconds.
              </p>
            </>
          ) : (
            <>
              <Upload className="w-6 h-6 text-blue-600" />
              <p className="text-sm font-medium text-slate-800">
                Drop your CV here, or click to browse
              </p>
              <p className="text-xs text-slate-500">
                PDF or DOCX only • Max 5 MB
              </p>
            </>
          )}
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          <div className="h-14 rounded-xl bg-slate-100 animate-pulse" />
          <div className="h-14 rounded-xl bg-slate-100 animate-pulse" />
        </div>
      ) : resumes.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No CVs uploaded yet"
          description="Upload a PDF or DOCX version of your CV above to extract your skills, education, and projects."
        />
      ) : (
        <div className="space-y-6">
          <div className="divide-y divide-slate-100 border border-slate-200/80 rounded-2xl overflow-hidden">
            {resumes.map((resume) => {
              const isSelected = resume._id === selectedId;
              const isBusy = busyId === resume._id;
              return (
                <div
                  key={resume._id}
                  onClick={() => setSelectedId(resume._id)}
                  className={`flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 transition cursor-pointer ${
                    isSelected ? 'bg-[#EAF1FB]/70' : 'bg-white hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <FileText className="w-5 h-5 text-blue-600 shrink-0" />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-slate-900 truncate">
                          {resume.filename}
                        </span>
                        <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-slate-100 text-slate-600">
                          {formatFileType(resume.mimeType)}
                        </span>
                        {resume.isPrimary && (
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-blue-100 text-blue-800">
                            Primary
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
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
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleSetPrimary(resume._id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer disabled:opacity-50"
                      >
                        <Star className="w-3.5 h-3.5 text-amber-500" />
                        Set Primary
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleDelete(resume._id)}
                      className="p-2 rounded-full text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer disabled:opacity-50"
                      aria-label={`Delete ${resume.filename}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {selectedResume && <ParsedResumeDetails resume={selectedResume} />}
        </div>
      )}
    </div>
  );
}
