import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import {
  useInView,
  useLowPower,
  usePageVisible,
} from '../../hooks/useEffectCapabilities';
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
    name: 'Full-Stack Developer',
    skills: ['React', 'Node.js', 'PostgreSQL', 'TypeScript', 'Docker'],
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
    skills: ['SQL', 'Python', 'Excel', 'Power BI', 'Statistics'],
  },
  {
    name: 'Mobile App Developer',
    skills: ['React Native', 'Flutter', 'REST APIs', 'Firebase'],
  },
  {
    name: 'DevOps Engineer',
    skills: ['Linux', 'Docker', 'CI/CD', 'AWS', 'Nginx'],
  },
  {
    name: 'UI/UX Designer',
    skills: ['Figma', 'Wireframing', 'Prototyping', 'Design Systems'],
  },
];

const AUTO_SPEED_DEG_PER_SEC = 9;
const MOBILE_SPEED_PX_PER_SEC = 24;
const MOBILE_CARD_STEP = 272;

export function SpiralGallery() {
  const [activeIndex, setActiveIndex] = useState(0);
  const { isLowPower, prefersReduced } = useLowPower();
  const { ref: sectionRef, inView } = useInView({ rootMargin: '120px', once: false });
  const pageVisible = usePageVisible();

  const helixRef = useRef(null);
  const mobileTrackRef = useRef(null);
  const dragStartX = useRef(null);
  const pausedRef = useRef(false);
  const mobilePausedRef = useRef(false);
  const mobileResumeTimerRef = useRef(null);
  const targetDegRef = useRef(0);
  const currentDegRef = useRef(0);
  const mobileScrollRef = useRef(0);
  const activeIndexRef = useRef(0);

  const count = ROLES.length;
  const angleStep = 360 / count;
  const shouldAutoScroll = inView && pageVisible && !isLowPower && !prefersReduced;

  const syncIndexFromDeg = useCallback(
    (deg) => {
      const next = ((Math.round(-deg / angleStep) % count) + count) % count;
      if (next !== activeIndexRef.current) {
        activeIndexRef.current = next;
        setActiveIndex(next);
      }
    },
    [angleStep, count]
  );

  useEffect(() => {
    if (!shouldAutoScroll) return undefined;

    let rafId = null;
    let lastTime = performance.now();

    function tick(now) {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (!pausedRef.current) {
        targetDegRef.current -= dt * AUTO_SPEED_DEG_PER_SEC;
      }

      currentDegRef.current +=
        (targetDegRef.current - currentDegRef.current) * Math.min(1, dt * 8);

      if (helixRef.current) {
        helixRef.current.style.transform = `translateZ(-340px) rotateY(${currentDegRef.current}deg)`;
      }

      syncIndexFromDeg(currentDegRef.current);

      const mobileTrack = mobileTrackRef.current;
      if (mobileTrack && !mobilePausedRef.current && mobileTrack.scrollWidth > mobileTrack.clientWidth) {
        const halfWidth = mobileTrack.scrollWidth / 2;
        mobileScrollRef.current += dt * MOBILE_SPEED_PX_PER_SEC;
        if (mobileScrollRef.current >= halfWidth) {
          mobileScrollRef.current -= halfWidth;
        }
        mobileTrack.scrollLeft = mobileScrollRef.current;
      }

      rafId = requestAnimationFrame(tick);
    }

    rafId = requestAnimationFrame(tick);
    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      if (mobileResumeTimerRef.current) clearTimeout(mobileResumeTimerRef.current);
    };
  }, [shouldAutoScroll, syncIndexFromDeg]);

  function stepMobile(delta) {
    const mobileTrack = mobileTrackRef.current;
    if (!mobileTrack) return;
    const halfWidth = mobileTrack.scrollWidth / 2;
    mobilePausedRef.current = true;
    if (mobileResumeTimerRef.current) clearTimeout(mobileResumeTimerRef.current);

    let nextScroll = mobileTrack.scrollLeft + delta * MOBILE_CARD_STEP;
    if (nextScroll < 0) nextScroll += halfWidth;
    if (nextScroll >= halfWidth) nextScroll -= halfWidth;
    mobileScrollRef.current = nextScroll;
    mobileTrack.scrollTo({ left: nextScroll, behavior: 'smooth' });

    mobileResumeTimerRef.current = setTimeout(() => {
      mobileScrollRef.current = mobileTrack.scrollLeft;
      mobilePausedRef.current = false;
    }, 1200);
  }

  function step(delta) {
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      stepMobile(delta);
    }

    if (isLowPower || prefersReduced) {
      const next = (activeIndex + delta + count) % count;
      activeIndexRef.current = next;
      setActiveIndex(next);
      const nextDeg = -next * angleStep;
      targetDegRef.current = nextDeg;
      currentDegRef.current = nextDeg;
      if (helixRef.current) {
        helixRef.current.style.transform = `translateZ(-340px) rotateY(${nextDeg}deg)`;
      }
      return;
    }

    targetDegRef.current -= delta * angleStep;
  }

  function focusRole(idx) {
    const currentFront = activeIndexRef.current;
    let delta = idx - currentFront;
    if (delta > count / 2) delta -= count;
    if (delta < -count / 2) delta += count;
    if (delta !== 0) {
      step(delta);
    }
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
    <section id="roles" ref={sectionRef} className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <Chip variant="accent" className="mb-2">
            Role-Specific Skill Matrix
          </Chip>
          <h2 className="text-2xl sm:text-3xl font-bold font-display text-text">
            Roles we score for
          </h2>
          <p className="text-sm text-muted mt-1">
            Browse the roles CV-Pulse evaluates — use the arrows or drag to
            explore each skill matrix.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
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
        onMouseEnter={() => {
          pausedRef.current = true;
        }}
        onMouseLeave={() => {
          pausedRef.current = false;
        }}
        onPointerDown={(e) => {
          dragStartX.current = e.clientX;
          pausedRef.current = true;
        }}
        onPointerUp={(e) => {
          pausedRef.current = false;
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
          ref={helixRef}
          className={cn(
            'relative w-[260px] h-[200px]',
            (isLowPower || prefersReduced) &&
              'transition-transform duration-500 ease-out'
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
              <button
                key={role.name}
                type="button"
                onClick={() => focusRole(idx)}
                style={{
                  transform: `rotateY(${angle}deg) translateZ(340px) translateY(${spiralY}px)`,
                  backfaceVisibility: 'hidden',
                }}
                className={cn(
                  'absolute inset-0 rounded-2xl p-5 flex flex-col justify-between border text-left cursor-pointer transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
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
              </button>
            );
          })}
        </div>
      </div>

      {/* Mobile continuous horizontal carousel */}
      <div
        ref={mobileTrackRef}
        onTouchStart={() => {
          mobilePausedRef.current = true;
          if (mobileResumeTimerRef.current) clearTimeout(mobileResumeTimerRef.current);
        }}
        onTouchEnd={() => {
          mobileResumeTimerRef.current = setTimeout(() => {
            if (mobileTrackRef.current) {
              mobileScrollRef.current = mobileTrackRef.current.scrollLeft;
            }
            mobilePausedRef.current = false;
          }, 1200);
        }}
        className="md:hidden flex gap-3 overflow-x-auto pb-2 -mx-1 px-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {[...ROLES, ...ROLES].map((role, idx) => (
          <Card
            key={`${role.name}-${idx}`}
            aria-hidden={idx >= ROLES.length}
            className="shrink-0 w-[260px] p-4 flex flex-col justify-between gap-3"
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
          </Card>
        ))}
      </div>
    </section>
  );
}

export default SpiralGallery;
