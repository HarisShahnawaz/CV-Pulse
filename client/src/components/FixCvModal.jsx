import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Check,
  Download,
  Sparkles,
  Wrench,
} from 'lucide-react';
import {
  applyFixedCv,
  getFixContext,
  getResumeDownloadUrl,
  previewFixedCv,
} from '../api/resumes';
import { AsciiScanner } from './effects/AsciiScanner';
import { EffectBoundary } from './effects/EffectBoundary';
import {
  Button,
  Card,
  Chip,
  Input,
  Modal,
  ScoreRing,
  Skeleton,
  Textarea,
} from './ui';
import { cn } from '../lib/cn';
import { useUiStore } from '../store/uiStore';

function renderCvColumn(cv) {
  if (!cv) return null;
  return (
    <div className="space-y-4 text-xs">
      <div>
        <p className="font-semibold uppercase tracking-wider text-muted mb-1">
          Summary
        </p>
        <p className="text-text leading-relaxed">
          {cv.summary || <span className="text-muted italic">None</span>}
        </p>
      </div>
      <div>
        <p className="font-semibold uppercase tracking-wider text-muted mb-1">
          Skills ({cv.skills?.length || 0})
        </p>
        <div className="flex flex-wrap gap-1">
          {(cv.skills || []).map((s) => (
            <Chip key={s} variant="neutral">
              {s}
            </Chip>
          ))}
        </div>
      </div>
      {cv.experience?.length > 0 && (
        <div>
          <p className="font-semibold uppercase tracking-wider text-muted mb-1">
            Experience
          </p>
          <div className="space-y-2">
            {cv.experience.map((exp, i) => (
              <div key={i} className="rounded-lg bg-surface-2 p-2.5 space-y-1">
                <p className="font-semibold text-text">
                  {[exp.title, exp.company].filter(Boolean).join(' — ')}
                </p>
                {exp.duration && (
                  <p className="text-[11px] text-muted">{exp.duration}</p>
                )}
                <ul className="list-disc pl-4 space-y-0.5 text-text">
                  {(exp.highlights || []).map((h, j) => (
                    <li key={j}>{h}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      )}
      {cv.projects?.length > 0 && (
        <div>
          <p className="font-semibold uppercase tracking-wider text-muted mb-1">
            Projects
          </p>
          <div className="space-y-2">
            {cv.projects.map((p, i) => (
              <div key={i} className="rounded-lg bg-surface-2 p-2.5 space-y-1">
                <p className="font-semibold text-text">{p.name}</p>
                {p.description && <p className="text-text">{p.description}</p>}
              </div>
            ))}
          </div>
        </div>
      )}
      {cv.links?.length > 0 && (
        <div>
          <p className="font-semibold uppercase tracking-wider text-muted mb-1">
            Links
          </p>
          <ul className="space-y-0.5 text-accent-text break-all">
            {cv.links.map((l) => (
              <li key={l}>{l}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export function FixCvModal({ open, onClose, resume, targetRole, onSaved }) {
  const addToast = useUiStore((s) => s.addToast);

  const [step, setStep] = useState('questions'); // 'questions' | 'compare' | 'result'
  const [loadingContext, setLoadingContext] = useState(false);
  const [context, setContext] = useState(null);

  const [missingDetails, setMissingDetails] = useState({
    projectDetails: '',
    internships: '',
    github: '',
    linkedin: '',
    portfolio: '',
  });
  const [confirmedSkills, setConfirmedSkills] = useState([]);

  const [generating, setGenerating] = useState(false);
  const [beforeCv, setBeforeCv] = useState(null);
  const [editedCv, setEditedCv] = useState(null);

  const [applying, setApplying] = useState(false);
  const [result, setResult] = useState(null);

  useEffect(() => {
    if (!open || !resume?._id) return undefined;
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      setStep('questions');
      setResult(null);
      setBeforeCv(null);
      setEditedCv(null);
      setConfirmedSkills([]);
      setMissingDetails({
        projectDetails: '',
        internships: '',
        github: '',
        linkedin: '',
        portfolio: '',
      });
      setLoadingContext(true);
    });

    getFixContext(resume._id)
      .then((data) => {
        if (active) setContext(data);
      })
      .catch((err) => {
        if (active) {
          addToast({
            type: 'error',
            message: err.friendlyMessage || 'Failed to load CV fix context.',
          });
        }
      })
      .finally(() => {
        if (active) setLoadingContext(false);
      });

    return () => {
      active = false;
    };
  }, [open, resume?._id, addToast]);

  function toggleSkill(skill) {
    setConfirmedSkills((prev) =>
      prev.includes(skill) ? prev.filter((s) => s !== skill) : [...prev, skill]
    );
  }

  async function handleGeneratePreview(skipMissing = false) {
    if (!resume?._id) return;
    setGenerating(true);
    try {
      const data = await previewFixedCv(resume._id, {
        targetRole,
        confirmedSkills,
        missingDetails: skipMissing ? {} : missingDetails,
      });
      setBeforeCv(data.before);
      setEditedCv(data.after);
      setStep('compare');
    } catch (err) {
      addToast({
        type: 'error',
        message: err.friendlyMessage || 'Failed to generate CV improvements.',
      });
    } finally {
      setGenerating(false);
    }
  }

  async function handleApplyAndScore() {
    if (!resume?._id || !editedCv) return;
    setApplying(true);
    try {
      const data = await applyFixedCv(resume._id, {
        targetRole,
        cv: editedCv,
      });
      setResult(data);
      setStep('result');
      onSaved?.(data);
      addToast({
        type: 'success',
        message: `Saved "${data.newResume.filename}" and scored it.`,
      });
    } catch (err) {
      addToast({
        type: 'error',
        message: err.friendlyMessage || 'Failed to save and score fixed CV.',
      });
    } finally {
      setApplying(false);
    }
  }

  function updateExperienceHighlights(idx, text) {
    setEditedCv((prev) => {
      const nextExp = [...(prev.experience || [])];
      nextExp[idx] = {
        ...nextExp[idx],
        highlights: text
          .split('\n')
          .map((l) => l.trim())
          .filter(Boolean),
      };
      return { ...prev, experience: nextExp };
    });
  }

  function updateProjectDesc(idx, description) {
    setEditedCv((prev) => {
      const nextProj = [...(prev.projects || [])];
      nextProj[idx] = { ...nextProj[idx], description };
      return { ...prev, projects: nextProj };
    });
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Fix My CV"
      size={step === 'compare' ? 'xl' : 'lg'}
    >
      {loadingContext ? (
        <div className="space-y-3">
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      ) : generating ? (
        <EffectBoundary>
          <AsciiScanner
            label="Rewriting your CV with truthful action verbs…"
            variant="card"
          />
        </EffectBoundary>
      ) : step === 'questions' ? (
        <div className="space-y-5">
          <p className="text-xs text-muted leading-relaxed">
            Add any missing details you actually have, or skip any question.
            CV-Pulse will never invent skills, jobs, dates, grades, or numbers.
          </p>

          <div className="space-y-4">
            <Textarea
              label="Project descriptions & results (optional)"
              rows={2}
              value={missingDetails.projectDetails}
              onChange={(e) =>
                setMissingDetails((d) => ({ ...d, projectDetails: e.target.value }))
              }
              placeholder="e.g. Built a MERN booking app used by 120 students with Stripe checkout"
            />
            <Textarea
              label="Internships / part-time work (optional)"
              rows={2}
              value={missingDetails.internships}
              onChange={(e) =>
                setMissingDetails((d) => ({ ...d, internships: e.target.value }))
              }
              placeholder="e.g. React Intern at ABC Tech (Jun–Aug 2025): built 4 dashboard screens"
            />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <Input
                label="GitHub URL (optional)"
                value={missingDetails.github}
                onChange={(e) =>
                  setMissingDetails((d) => ({ ...d, github: e.target.value }))
                }
                placeholder="https://github.com/username"
              />
              <Input
                label="LinkedIn URL (optional)"
                value={missingDetails.linkedin}
                onChange={(e) =>
                  setMissingDetails((d) => ({ ...d, linkedin: e.target.value }))
                }
                placeholder="https://linkedin.com/in/username"
              />
              <Input
                label="Portfolio URL (optional)"
                value={missingDetails.portfolio}
                onChange={(e) =>
                  setMissingDetails((d) => ({ ...d, portfolio: e.target.value }))
                }
                placeholder="https://portfolio.vercel.app"
              />
            </div>
          </div>

          {context?.suggestedSkills?.length > 0 && (
            <div className="space-y-2 rounded-xl bg-surface-2 border border-border p-4">
              <p className="text-xs font-semibold text-text">
                Suggested skills for {context.targetRole} — Do you know any of these?
              </p>
              <p className="text-[11px] text-muted">
                Only click skills you genuinely know. Unselected skills will not
                be added.
              </p>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {context.suggestedSkills.map((skill) => {
                  const selected = confirmedSkills.includes(skill);
                  return (
                    <button
                      key={skill}
                      type="button"
                      onClick={() => toggleSkill(skill)}
                      className={cn(
                        'inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium border transition cursor-pointer',
                        selected
                          ? 'bg-accent-soft border-accent text-accent-text'
                          : 'bg-surface border-border text-muted hover:text-text'
                      )}
                    >
                      {selected && <Check className="w-3 h-3" aria-hidden="true" />}
                      {skill}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-4 border-t border-border">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleGeneratePreview(true)}
            >
              Skip all &amp; rewrite
            </Button>
            <div className="flex items-center gap-2">
              <Button variant="secondary" size="sm" onClick={onClose}>
                Cancel
              </Button>
              <Button
                variant="primary"
                size="sm"
                leftIcon={Sparkles}
                onClick={() => handleGeneratePreview(false)}
              >
                Rewrite CV
              </Button>
            </div>
          </div>
        </div>
      ) : step === 'compare' && editedCv ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card className="p-4 space-y-3 bg-surface-2/40">
              <div className="flex items-center justify-between border-b border-border pb-2">
                <span className="text-xs font-semibold text-muted uppercase">
                  Before (Original)
                </span>
                <Chip variant="neutral">Read-only</Chip>
              </div>
              {renderCvColumn(beforeCv)}
            </Card>

            <Card className="p-4 space-y-3 border-accent/40">
              <div className="flex items-center justify-between border-b border-border pb-2">
                <span className="text-xs font-semibold text-accent-text uppercase">
                  After (Editable)
                </span>
                <Chip variant="accent">ATS One-Column</Chip>
              </div>

              <Textarea
                label="Summary"
                rows={3}
                value={editedCv.summary || ''}
                onChange={(e) =>
                  setEditedCv((c) => ({ ...c, summary: e.target.value }))
                }
              />

              <Input
                label="Skills (comma separated)"
                value={(editedCv.skills || []).join(', ')}
                onChange={(e) =>
                  setEditedCv((c) => ({
                    ...c,
                    skills: e.target.value
                      .split(',')
                      .map((s) => s.trim())
                      .filter(Boolean),
                  }))
                }
              />

              {(editedCv.experience || []).map((exp, idx) => (
                <div key={idx} className="space-y-1.5 rounded-xl bg-surface-2 p-3">
                  <p className="text-xs font-semibold text-text">
                    {[exp.title, exp.company].filter(Boolean).join(' — ')}
                  </p>
                  <Textarea
                    label="Bullet points (one per line)"
                    rows={3}
                    value={(exp.highlights || []).join('\n')}
                    onChange={(e) =>
                      updateExperienceHighlights(idx, e.target.value)
                    }
                  />
                </div>
              ))}

              {(editedCv.projects || []).map((proj, idx) => (
                <div key={idx} className="space-y-1.5 rounded-xl bg-surface-2 p-3">
                  <p className="text-xs font-semibold text-text">{proj.name}</p>
                  <Textarea
                    label="Description"
                    rows={2}
                    value={proj.description || ''}
                    onChange={(e) => updateProjectDesc(idx, e.target.value)}
                  />
                </div>
              ))}

              <Input
                label="Links (comma separated)"
                value={(editedCv.links || []).join(', ')}
                onChange={(e) =>
                  setEditedCv((c) => ({
                    ...c,
                    links: e.target.value
                      .split(',')
                      .map((s) => s.trim())
                      .filter(Boolean),
                  }))
                }
              />
            </Card>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-4 border-t border-border">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setStep('questions')}
            >
              Back
            </Button>
            <Button
              variant="primary"
              size="sm"
              loading={applying}
              leftIcon={Wrench}
              onClick={handleApplyAndScore}
            >
              Save as New CV &amp; Re-Score
            </Button>
          </div>
        </div>
      ) : step === 'result' && result ? (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
            <Card className="p-4 flex flex-col items-center gap-2">
              <span className="text-xs font-medium text-muted">
                Previous Score
              </span>
              <ScoreRing score={result.oldReport?.overall ?? 0} size={120} />
            </Card>
            <Card className="p-4 flex flex-col items-center gap-2 border-accent/40">
              <span className="text-xs font-medium text-accent-text">
                New CV Score
              </span>
              <ScoreRing score={result.newReport?.overall ?? 0} size={120} />
            </Card>
          </div>

          <div className="rounded-xl bg-surface-2 border border-border p-4 text-xs text-muted space-y-1">
            <p className="font-semibold text-text">
              Saved as new CV: {result.newResume.filename}
            </p>
            <p>
              Your original CV was not replaced. You can manage or set your
              primary CV anytime in My CVs.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-2">
              <Button
                as="a"
                href={getResumeDownloadUrl(result.newResume._id, 'pdf')}
                variant="secondary"
                size="sm"
                leftIcon={Download}
              >
                Download PDF
              </Button>
              <Button
                as="a"
                href={getResumeDownloadUrl(result.newResume._id, 'docx')}
                variant="secondary"
                size="sm"
                leftIcon={Download}
              >
                Download DOCX
              </Button>
            </div>

            <Button
              variant="primary"
              size="sm"
              rightIcon={ArrowRight}
              onClick={onClose}
            >
              Done
            </Button>
          </div>
        </div>
      ) : null}
    </Modal>
  );
}
