import { useRef, useState } from 'react';
import { motion, useScroll, useTransform } from 'motion/react';
import { useLowPower } from '../../hooks/useEffectCapabilities';
import { cn } from '../../lib/cn';
import { Card, Chip } from '../ui';

const LAYERS = [
  {
    id: 'edu',
    title: 'Education & marks',
    max: 15,
    desc: 'Normalised CGPA (4.0 / 5.0) or percentage plus computing degree relevance.',
    offset: -110,
  },
  {
    id: 'skills',
    title: 'Skills match',
    max: 25,
    desc: 'Compared against real core & supporting skills for your target role.',
    offset: -55,
  },
  {
    id: 'projects',
    title: 'Projects & FYP',
    max: 20,
    desc: 'Real-world engineering depth, live demos, GitHub links, and impact.',
    offset: 0,
  },
  {
    id: 'exp',
    title: 'Experience / internships',
    max: 15,
    desc: 'Relevant work or internships; freshers are not penalised harshly if projects are strong.',
    offset: 55,
  },
  {
    id: 'ats',
    title: 'Resume quality & ATS',
    max: 15,
    desc: 'Clear structure, strong action verbs, measurable results, and presentation links (+10).',
    offset: 110,
  },
];

function DesktopLayer({ layer, scrollYProgress, activeId, onHover }) {
  const y = useTransform(scrollYProgress, [0.15, 0.8], [0, layer.offset]);
  const rotateX = useTransform(scrollYProgress, [0.15, 0.8], [0, 10]);
  const isHovered = activeId === layer.id;
  const dimmed = activeId !== null && !isHovered;

  return (
    <motion.div
      style={{ y, rotateX }}
      onMouseEnter={() => onHover(layer.id)}
      onMouseLeave={() => onHover(null)}
      className={cn(
        'transition-opacity duration-200',
        dimmed ? 'opacity-45' : 'opacity-100'
      )}
    >
      <Card
        hoverable
        className={cn(
          'p-4 sm:p-5 flex items-center justify-between gap-4 shadow-xl',
          isHovered && 'border-accent bg-surface-2'
        )}
      >
        <div className="min-w-0">
          <h3 className="text-sm sm:text-base font-semibold text-text">
            {layer.title}
          </h3>
          <p className="text-xs text-muted mt-0.5 leading-relaxed">
            {layer.desc}
          </p>
        </div>
        <Chip variant={isHovered ? 'accent' : 'neutral'} className="shrink-0 tabular-nums">
          {layer.max} pts
        </Chip>
      </Card>
    </motion.div>
  );
}

export function ExplodedScoreView() {
  const containerRef = useRef(null);
  const [activeId, setActiveId] = useState(null);
  const { isLowPower, isMobile } = useLowPower();

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start end', 'end start'],
  });

  const staticLayout = isLowPower || isMobile;

  return (
    <section id="rubric" ref={containerRef} className="space-y-6">
      <div>
        <Chip variant="accent" className="mb-2">
          Transparent 1–100 Rubric
        </Chip>
        <h2 className="text-2xl sm:text-3xl font-bold font-display text-text">
          How your score is built
        </h2>
        <p className="text-sm text-muted mt-1 max-w-2xl">
          Deterministic checks (CGPA, role skills, GitHub/LinkedIn links)
          combined with structured AI review. Hover or tap any layer to inspect.
        </p>
      </div>

      {staticLayout ? (
        <div className="space-y-3">
          {LAYERS.map((layer) => {
            const selected = activeId === layer.id;
            return (
              <Card
                key={layer.id}
                onClick={() => setActiveId(selected ? null : layer.id)}
                className={cn(
                  'p-4 cursor-pointer transition-all',
                  selected && 'border-accent bg-surface-2'
                )}
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm font-semibold text-text">
                    {layer.title}
                  </span>
                  <Chip variant={selected ? 'accent' : 'neutral'} className="tabular-nums">
                    {layer.max} pts
                  </Chip>
                </div>
                <p className="text-xs text-muted mt-1.5 leading-relaxed">
                  {layer.desc}
                </p>
              </Card>
            );
          })}
        </div>
      ) : (
        <div
          className="relative py-28"
          style={{ perspective: 1100 }}
        >
          <div className="max-w-2xl mx-auto space-y-3">
            {LAYERS.map((layer) => (
              <DesktopLayer
                key={layer.id}
                layer={layer}
                scrollYProgress={scrollYProgress}
                activeId={activeId}
                onHover={setActiveId}
              />
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

export default ExplodedScoreView;
