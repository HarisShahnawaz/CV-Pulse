import { useMemo, useState } from 'react';
import { Plus, Save, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { updateProfile } from '../api/profile';
import { EffectBoundary } from '../components/effects/EffectBoundary';
import { ParticlePortrait } from '../components/effects/ParticlePortrait';
import { Avatar, Button, Card, Chip, Input, Select } from '../components/ui';
import { cn } from '../lib/cn';
import { useAuthStore } from '../store/authStore';
import { useUiStore } from '../store/uiStore';

const ROLE_PRESETS = [
  'MERN Stack Developer',
  'Frontend Developer',
  'Backend Developer',
  'Full Stack Developer',
  'Software Engineer (Fresher)',
  'QA / SQA Engineer',
  'Data Analyst',
  'Mobile App Developer',
  'DevOps Engineer',
  'UI/UX Designer',
];

const CITY_PRESETS = [
  'Lahore',
  'Karachi',
  'Islamabad',
  'Rawalpindi',
  'Faisalabad',
  'Multan',
  'Peshawar',
  'Remote',
];

export function Profile() {
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);
  const addToast = useUiStore((s) => s.addToast);

  const [name, setName] = useState(user?.name || '');
  const [targetRole, setTargetRole] = useState(user?.targetRole || '');
  const [preferredCities, setPreferredCities] = useState(
    user?.preferredCities || []
  );
  const [customCity, setCustomCity] = useState('');
  const [degree, setDegree] = useState(user?.education?.degree || '');
  const [university, setUniversity] = useState(
    user?.education?.university || ''
  );
  const [cgpa, setCgpa] = useState(
    user?.education?.cgpa !== undefined && user?.education?.cgpa !== null
      ? String(user.education.cgpa)
      : ''
  );
  const [cgpaScale, setCgpaScale] = useState(
    user?.education?.cgpaScale || 4
  );
  const [graduationYear, setGraduationYear] = useState(
    user?.education?.graduationYear ? String(user.education.graduationYear) : ''
  );
  const [experienceYears, setExperienceYears] = useState(
    user?.experienceYears !== undefined ? String(user.experienceYears) : '0'
  );
  const [skills, setSkills] = useState(user?.skills || []);
  const [skillInput, setSkillInput] = useState('');
  const [saving, setSaving] = useState(false);

  const isDirty = useMemo(() => {
    const uCgpa =
      user?.education?.cgpa !== undefined && user?.education?.cgpa !== null
        ? String(user.education.cgpa)
        : '';
    const uYear = user?.education?.graduationYear
      ? String(user.education.graduationYear)
      : '';
    const uExp =
      user?.experienceYears !== undefined ? String(user.experienceYears) : '0';

    return (
      name !== (user?.name || '') ||
      targetRole !== (user?.targetRole || '') ||
      degree !== (user?.education?.degree || '') ||
      university !== (user?.education?.university || '') ||
      cgpa !== uCgpa ||
      Number(cgpaScale) !== (user?.education?.cgpaScale || 4) ||
      graduationYear !== uYear ||
      experienceYears !== uExp ||
      JSON.stringify(preferredCities) !==
        JSON.stringify(user?.preferredCities || []) ||
      JSON.stringify(skills) !== JSON.stringify(user?.skills || [])
    );
  }, [
    name,
    targetRole,
    degree,
    university,
    cgpa,
    cgpaScale,
    graduationYear,
    experienceYears,
    preferredCities,
    skills,
    user,
  ]);

  function toggleCity(city) {
    setPreferredCities((prev) =>
      prev.includes(city) ? prev.filter((c) => c !== city) : [...prev, city]
    );
  }

  function addCustomCity() {
    const trimmed = customCity.trim();
    if (!trimmed) return;
    if (!preferredCities.includes(trimmed)) {
      setPreferredCities((prev) => [...prev, trimmed]);
    }
    setCustomCity('');
  }

  function addSkill() {
    const items = skillInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (items.length === 0) return;
    setSkills((prev) => [...new Set([...prev, ...items])]);
    setSkillInput('');
  }

  function removeSkill(skill) {
    setSkills((prev) => prev.filter((s) => s !== skill));
  }

  async function handleSubmit(e) {
    e.preventDefault();

    const parsedCgpa = cgpa === '' ? undefined : Number(cgpa);
    const parsedYear = graduationYear === '' ? undefined : Number(graduationYear);
    const parsedExp = experienceYears === '' ? 0 : Number(experienceYears);

    if (
      parsedCgpa !== undefined &&
      (Number.isNaN(parsedCgpa) || parsedCgpa < 0 || parsedCgpa > cgpaScale)
    ) {
      addToast({
        type: 'error',
        message: `CGPA/marks must be between 0 and ${cgpaScale}.`,
      });
      return;
    }

    setSaving(true);
    try {
      const updated = await updateProfile({
        name: name.trim(),
        targetRole: targetRole.trim(),
        preferredCities,
        experienceYears: parsedExp,
        skills,
        education: {
          degree: degree.trim(),
          university: university.trim(),
          cgpa: parsedCgpa,
          cgpaScale: Number(cgpaScale),
          graduationYear: parsedYear,
        },
      });
      setUser(updated);
      addToast({ type: 'success', message: 'Profile saved successfully.' });
    } catch (err) {
      addToast({
        type: 'error',
        message: err.friendlyMessage || 'Failed to save profile.',
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-4xl space-y-6 pb-16">
      <div className="border-b border-border pb-5 flex flex-wrap items-center gap-4">
        <EffectBoundary
          fallback={
            <Avatar
              src={user?.avatar}
              name={user?.name}
              email={user?.email}
              size="lg"
            />
          }
        >
          <ParticlePortrait
            src={user?.avatar}
            name={user?.name}
            email={user?.email}
          />
        </EffectBoundary>
        <div>
          <h1 className="text-2xl font-bold text-text">Your Profile</h1>
          <p className="text-sm text-muted">
            Used to tailor your CV score, role skill match, and cover letters.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <Card className="p-5 sm:p-6 space-y-4">
          <h2 className="text-base font-semibold text-text">
            Personal &amp; Experience
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Full Name"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Ayesha Khan"
            />
            <Input
              label="Experience (Years)"
              type="number"
              min={0}
              max={50}
              step="0.5"
              value={experienceYears}
              onChange={(e) => setExperienceYears(e.target.value)}
              hint="Enter 0 if you are a fresher or final-year student."
            />
          </div>
        </Card>

        <Card className="p-5 sm:p-6 space-y-5">
          <div>
            <h2 className="text-base font-semibold text-text mb-3">
              Target Role &amp; Preferred Cities
            </h2>
            <Input
              label="Target Role"
              list="role-presets"
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              placeholder="e.g. MERN Stack Developer"
            />
            <datalist id="role-presets">
              {ROLE_PRESETS.map((role) => (
                <option key={role} value={role} />
              ))}
            </datalist>
            <div className="flex flex-wrap gap-1.5 mt-2.5">
              {ROLE_PRESETS.slice(0, 6).map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setTargetRole(preset)}
                  className={cn(
                    'px-3 py-1 rounded-full text-xs font-medium border transition cursor-pointer',
                    targetRole === preset
                      ? 'bg-accent-soft border-accent/40 text-accent-text'
                      : 'bg-surface-2 border-border text-muted hover:text-text'
                  )}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-2 border-t border-border space-y-3">
            <span className="block text-xs font-medium text-muted">
              Preferred Cities
            </span>
            <div className="flex flex-wrap gap-2">
              {CITY_PRESETS.map((city) => {
                const active = preferredCities.includes(city);
                return (
                  <button
                    key={city}
                    type="button"
                    onClick={() => toggleCity(city)}
                    className={cn(
                      'px-3 py-1.5 rounded-full text-xs font-medium border transition cursor-pointer',
                      active
                        ? 'bg-accent-soft border-accent/40 text-accent-text'
                        : 'bg-surface border-border text-muted hover:text-text'
                    )}
                  >
                    {city}
                  </button>
                );
              })}
              {preferredCities
                .filter((c) => !CITY_PRESETS.includes(c))
                .map((city) => (
                  <Chip key={city} variant="accent" className="py-1">
                    <span>{city}</span>
                    <button
                      type="button"
                      onClick={() => toggleCity(city)}
                      aria-label={`Remove ${city}`}
                      className="hover:text-text cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </Chip>
                ))}
            </div>
            <div className="flex gap-2 max-w-xs">
              <Input
                value={customCity}
                onChange={(e) => setCustomCity(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addCustomCity();
                  }
                }}
                placeholder="Add another city..."
              />
              <Button variant="secondary" size="sm" onClick={addCustomCity}>
                Add
              </Button>
            </div>
          </div>
        </Card>

        <Card className="p-5 sm:p-6 space-y-4">
          <h2 className="text-base font-semibold text-text">
            Education &amp; Marks
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Degree"
              value={degree}
              onChange={(e) => setDegree(e.target.value)}
              placeholder="e.g. BS Computer Science"
            />
            <Input
              label="University / Institute"
              value={university}
              onChange={(e) => setUniversity(e.target.value)}
              placeholder="e.g. FAST-NUCES, Lahore"
            />
            <div className="grid grid-cols-2 gap-2">
              <Input
                label="CGPA / Marks"
                type="number"
                step="0.01"
                min={0}
                max={cgpaScale}
                value={cgpa}
                onChange={(e) => setCgpa(e.target.value)}
                placeholder={cgpaScale === 100 ? 'e.g. 82' : 'e.g. 3.45'}
              />
              <Select
                label="Scale"
                value={cgpaScale}
                onChange={(e) => setCgpaScale(Number(e.target.value))}
              >
                <option value={4}>out of 4.0</option>
                <option value={5}>out of 5.0</option>
                <option value={100}>Percentage (%)</option>
              </Select>
            </div>
            <Input
              label="Graduation Year"
              type="number"
              min={1980}
              max={2035}
              value={graduationYear}
              onChange={(e) => setGraduationYear(e.target.value)}
              placeholder="e.g. 2026"
            />
          </div>
        </Card>

        <Card className="p-5 sm:p-6 space-y-4">
          <h2 className="text-base font-semibold text-text">Skills</h2>
          <div className="flex gap-2 max-w-md items-end">
            <div className="flex-1">
              <Input
                label="Add skills (comma-separated)"
                value={skillInput}
                onChange={(e) => setSkillInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addSkill();
                  }
                }}
                placeholder="e.g. React, Node.js, MongoDB"
              />
            </div>
            <Button variant="secondary" leftIcon={Plus} onClick={addSkill}>
              Add
            </Button>
          </div>
          {skills.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {skills.map((skill) => (
                <Chip key={skill} variant="neutral" className="py-1 px-3">
                  <span>{skill}</span>
                  <button
                    type="button"
                    onClick={() => removeSkill(skill)}
                    className="text-muted hover:text-text cursor-pointer"
                    aria-label={`Remove ${skill}`}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </Chip>
              ))}
            </div>
          )}
        </Card>

        <div className="flex justify-end">
          <Button
            type="submit"
            variant="primary"
            size="md"
            loading={saving}
            leftIcon={Save}
          >
            {saving ? 'Saving...' : 'Save Profile'}
          </Button>
        </div>

        <AnimatePresence>
          {isDirty && (
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 16 }}
              className="fixed bottom-[calc(8rem+env(safe-area-inset-bottom))] sm:bottom-5 left-1/2 -translate-x-1/2 z-30 w-[calc(100%-2rem)] max-w-md rounded-2xl bg-surface border border-accent/40 shadow-2xl px-4 py-3 flex items-center justify-between gap-3"
            >
              <span className="text-xs font-medium text-text">
                You have unsaved changes
              </span>
              <Button
                type="submit"
                variant="primary"
                size="sm"
                loading={saving}
                leftIcon={Save}
              >
                Save changes
              </Button>
            </motion.div>
          )}
        </AnimatePresence>
      </form>
    </div>
  );
}
