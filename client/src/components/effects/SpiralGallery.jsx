import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { useLowPower } from '../../hooks/useEffectCapabilities';
import { cn } from '../../lib/cn';
import { Button, Card, Chip } from '../ui';

const ROLES = [
  {
    name: 'MERN Stack Developer',
    skills: ['MongoDB', 'Express', 'React', 'Node.js', 'JavaScript'],
  },
  {
    name: 'Frontend Developer',
    skills: ['HTML', 'CSS', 'JavaScript', 'React', 'Tailwind CSS'],
  },
  {
    name: 'Backend Developer',
    skills: ['Node.js', 'Express', 'REST API', 'SQL', 'MongoDB'],
  },
  {
    name: 'Full Stack Developer',
    skills: ['JavaScript', 'React', 'Node.js', 'SQL', 'MongoDB'],
  },
  {
    name: 'Software Engineer (Fresher)',
    skills: ['Data Structures', 'Algorithms', 'OOP', 'Git', 'SQL'],
  },
  {
    name: 'QA / SQA Engineer',
    skills: ['Manual Testing', 'Test Cases', 'Selenium', 'API Testing'],
  },
  {
    name: 'Data Analyst',
    skills: ['SQL', 'Python', 'Excel', 'Power BI', 'Visualization'],
  },
  {
    name: 'Mobile App Developer',
    skills: ['React Native', 'Flutter', 'Dart', 'Firebase', 'REST API'],
  },
  {
    name: 'DevOps Engineer',
    skills: ['Linux', 'Docker', 'CI/CD', 'AWS', 'Git'],
  },
  {
    name: 'UI/UX Designer',
    skills: ['Figma', 'Wireframing', 'Prototyping', 'Design Systems'],
  },
];

export function SpiralGallery() {
  const [activeIndex, setActiveIndex] = useState(0);
  const { isLowPower } = useLowPower();
  const dragStartX = useRef(null);

  const count = ROLES.length;
  const angleStep = 360 / count;

  function step(delta) {
    setActiveIndex((prev) => (prev + delta + count) % count);
  }

  function handleKeyDown(e) {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      step(-1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      step(1);
    }
  }

  return (
    <section id="roles" className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <Chip variant="accent" className="mb-2">
            Role-Specific Skill Matrix
          </Chip>
          <h2 className="text-2xl sm:text-3xl font-bold font-display text-text">
            Roles we score for
          </h2>
          <p className="text-sm text-muted mt-1">
            Rotate the gallery (drag or use Left/Right arrows) and click any
            role to check your CV against its skill matrix.
          </p>
        </div>

        <div className="hidden md:flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => step(-1)}
            aria-label="Previous role"
          >
            <ChevronLeft className="w-4 h-4" />
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => step(1)}
            aria-label="Next role"
          >
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Desktop 3D Spiral / Helix */}
      <div
        tabIndex={0}
        onKeyDown={handleKeyDown}
        onPointerDown={(e) => {
          dragStartX.current = e.clientX;
        }}
        onPointerUp={(e) => {
          if (dragStartX.current === null) return;
          const dx = e.clientX - dragStartX.current;
          dragStartX.current = null;
          if (Math.abs(dx) > 30) {
            step(dx > 0 ? -1 : 1);
          }
        }}
        aria-label="3D roles gallery. Use Left and Right arrow keys to rotate."
        className="hidden md:flex relative h-[320px] items-center justify-center overflow-hidden rounded-3xl border border-border bg-surface/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent select-none cursor-grab active:cursor-grabbing"
        style={{ perspective: 1100 }}
      >
        <div
          className={cn(
            'relative w-[260px] h-[200px]',
            !isLowPower && 'transition-transform duration-500 ease-out'
          )}
          style={{
            transformStyle: 'preserve-3d',
            transform: `translateZ(-340px) rotateY(${-activeIndex * angleStep}deg)`,
          }}
        >
          {ROLES.map((role, idx) => {
            const angle = idx * angleStep;
            const isFront = idx === activeIndex;
            const spiralY = ((idx - activeIndex) % 3) * 10;

            return (
              <Link
                key={role.name}
                to="/login"
                onClick={(e) => {
                  if (!isFront) {
                    e.preventDefault();
                    setActiveIndex(idx);
                  }
                }}
                style={{
                  transform: `rotateY(${angle}deg) translateZ(340px) translateY(${spiralY}px)`,
                  backfaceVisibility: 'hidden',
                }}
                className={cn(
                  'absolute inset-0 rounded-2xl p-5 flex flex-col justify-between border transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
                  isFront
                    ? 'cvp-glass border-accent shadow-2xl scale-105'
                    : 'bg-surface/90 border-border opacity-60 hover:opacity-90'
                )}
              >
                <div>
                  <span className="text-[10px] font-mono uppercase tracking-wider text-accent-text">
                    {isFront ? 'Active Role' : 'Select Role'}
                  </span>
                  <h3 className="text-base font-bold font-display text-text mt-1">
                    {role.name}
                  </h3>
                </div>

                <div className="flex flex-wrap gap-1">
                  {role.skills.slice(0, 4).map((skill) => (
                    <Chip
                      key={skill}
                      variant={isFront ? 'accent' : 'neutral'}
                      className="text-[11px] px-2 py-0"
                    >
                      {skill}
                    </Chip>
                  ))}
                </div>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Mobile horizontal snap carousel */}
      <div className="md:hidden flex gap-3 overflow-x-auto snap-x snap-mandatory pb-2 -mx-1 px-1">
        {ROLES.map((role) => (
          <Card
            key={role.name}
            className="snap-center shrink-0 w-[260px] p-4 flex flex-col justify-between gap-3"
          >
            <div>
              <h3 className="text-sm font-bold font-display text-text">
                {role.name}
              </h3>
              <div className="flex flex-wrap gap-1.5 mt-2.5">
                {role.skills.map((skill) => (
                  <Chip key={skill} variant="accent" className="text-[11px]">
                    {skill}
                  </Chip>
                ))}
              </div>
            </div>
            <Button
              as={Link}
              to="/login"
              variant="secondary"
              size="sm"
              rightIcon={ArrowRight}
            >
              Score for this role
            </Button>
          </Card>
        ))}
      </div>
    </section>
  );
}

export default SpiralGallery;
