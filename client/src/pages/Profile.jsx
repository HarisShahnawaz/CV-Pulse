import { useState } from 'react';
import { Plus, Save, User, X } from 'lucide-react';
import { updateProfile } from '../api/profile';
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

    if (parsedCgpa !== undefined && (Number.isNaN(parsedCgpa) || parsedCgpa < 0 || parsedCgpa > cgpaScale)) {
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
    <div className="p-6 sm:p-8 max-w-4xl">
      <div className="border-b border-slate-100 pb-5 mb-6 flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
          <User className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Your Profile</h1>
          <p className="text-sm text-slate-500">
            Used to tailor your CV score, role skill match, and cover letters.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-7">
        <section className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label
              htmlFor="profile-name"
              className="block text-sm font-medium text-slate-700 mb-1.5"
            >
              Full Name
            </label>
            <input
              id="profile-name"
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Ayesha Khan"
              className="w-full h-10 px-3.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
            />
          </div>

          <div>
            <label
              htmlFor="profile-exp"
              className="block text-sm font-medium text-slate-700 mb-1.5"
            >
              Experience (Years)
            </label>
            <input
              id="profile-exp"
              type="number"
              min={0}
              max={50}
              step="0.5"
              value={experienceYears}
              onChange={(e) => setExperienceYears(e.target.value)}
              className="w-full h-10 px-3.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
            />
            <p className="text-xs text-slate-400 mt-1">
              Enter 0 if you are a fresher or final-year student.
            </p>
          </div>
        </section>

        <section>
          <label
            htmlFor="profile-role"
            className="block text-sm font-medium text-slate-700 mb-1.5"
          >
            Target Role
          </label>
          <input
            id="profile-role"
            type="text"
            list="role-presets"
            value={targetRole}
            onChange={(e) => setTargetRole(e.target.value)}
            placeholder="e.g. MERN Stack Developer"
            className="w-full h-10 px-3.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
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
                className={`px-2.5 py-1 rounded-full text-xs font-medium border transition cursor-pointer ${
                  targetRole === preset
                    ? 'bg-blue-50 border-blue-300 text-blue-700'
                    : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                }`}
              >
                {preset}
              </button>
            ))}
          </div>
        </section>

        <section>
          <span className="block text-sm font-medium text-slate-700 mb-2">
            Preferred Cities
          </span>
          <div className="flex flex-wrap gap-2 mb-3">
            {CITY_PRESETS.map((city) => {
              const active = preferredCities.includes(city);
              return (
                <button
                  key={city}
                  type="button"
                  onClick={() => toggleCity(city)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium border transition cursor-pointer ${
                    active
                      ? 'bg-[#D3E3FD] border-blue-300 text-[#041E49]'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {city}
                </button>
              );
            })}
            {preferredCities
              .filter((c) => !CITY_PRESETS.includes(c))
              .map((city) => (
                <span
                  key={city}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium bg-[#D3E3FD] border border-blue-300 text-[#041E49]"
                >
                  {city}
                  <button
                    type="button"
                    onClick={() => toggleCity(city)}
                    aria-label={`Remove ${city}`}
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
          </div>
          <div className="flex gap-2 max-w-xs">
            <input
              type="text"
              value={customCity}
              onChange={(e) => setCustomCity(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addCustomCity();
                }
              }}
              placeholder="Add another city..."
              className="flex-1 h-9 px-3 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30"
            />
            <button
              type="button"
              onClick={addCustomCity}
              className="px-3 h-9 rounded-xl border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Add
            </button>
          </div>
        </section>

        <section className="pt-2 border-t border-slate-100">
          <h2 className="text-sm font-semibold text-slate-900 mb-4">
            Education & Marks
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="edu-degree"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                Degree
              </label>
              <input
                id="edu-degree"
                type="text"
                value={degree}
                onChange={(e) => setDegree(e.target.value)}
                placeholder="e.g. BS Computer Science"
                className="w-full h-10 px-3.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
              />
            </div>

            <div>
              <label
                htmlFor="edu-uni"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                University / Institute
              </label>
              <input
                id="edu-uni"
                type="text"
                value={university}
                onChange={(e) => setUniversity(e.target.value)}
                placeholder="e.g. FAST-NUCES, Lahore"
                className="w-full h-10 px-3.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
              />
            </div>

            <div>
              <label
                htmlFor="edu-cgpa"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                CGPA / Marks
              </label>
              <div className="flex gap-2">
                <input
                  id="edu-cgpa"
                  type="number"
                  step="0.01"
                  min={0}
                  max={cgpaScale}
                  value={cgpa}
                  onChange={(e) => setCgpa(e.target.value)}
                  placeholder={cgpaScale === 100 ? 'e.g. 82' : 'e.g. 3.45'}
                  className="flex-1 h-10 px-3.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
                />
                <select
                  aria-label="Grade scale"
                  value={cgpaScale}
                  onChange={(e) => setCgpaScale(Number(e.target.value))}
                  className="h-10 px-3 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                >
                  <option value={4}>out of 4.0</option>
                  <option value={5}>out of 5.0</option>
                  <option value={100}>Percentage (%)</option>
                </select>
              </div>
            </div>

            <div>
              <label
                htmlFor="edu-year"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                Graduation Year
              </label>
              <input
                id="edu-year"
                type="number"
                min={1980}
                max={2035}
                value={graduationYear}
                onChange={(e) => setGraduationYear(e.target.value)}
                placeholder="e.g. 2026"
                className="w-full h-10 px-3.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
              />
            </div>
          </div>
        </section>

        <section className="pt-2 border-t border-slate-100">
          <label
            htmlFor="profile-skills"
            className="block text-sm font-medium text-slate-700 mb-1.5"
          >
            Skills
          </label>
          <div className="flex gap-2 max-w-md mb-3">
            <input
              id="profile-skills"
              type="text"
              value={skillInput}
              onChange={(e) => setSkillInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addSkill();
                }
              }}
              placeholder="Add skills (comma-separated, e.g. React, Node.js)"
              className="flex-1 h-10 px-3.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30"
            />
            <button
              type="button"
              onClick={addSkill}
              className="inline-flex items-center gap-1.5 px-4 h-10 rounded-xl border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Add
            </button>
          </div>
          {skills.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {skills.map((skill) => (
                <span
                  key={skill}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-800"
                >
                  {skill}
                  <button
                    type="button"
                    onClick={() => removeSkill(skill)}
                    className="text-slate-400 hover:text-slate-700 cursor-pointer"
                    aria-label={`Remove ${skill}`}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </section>

        <div className="pt-4 border-t border-slate-100 flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-6 h-11 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium shadow-xs transition cursor-pointer disabled:opacity-60"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving...' : 'Save Profile'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
