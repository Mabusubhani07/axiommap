import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { InteractiveNetworkCardVisual } from './visuals/InteractiveNetworkCardVisual';
import { DashboardClarityCardVisual } from './visuals/DashboardClarityCardVisual';
import { BlurReveal } from './motion/BlurReveal';
import { TiltCard } from './motion/TiltCard';

const cards = [
  {
    tag: 'Visual Intelligence',
    title: 'Connected Thinking',
    description:
      'Bring related information and ideas together to explore connections and see the bigger picture.',
    Visual: InteractiveNetworkCardVisual,
    to: '/explore',
  },
  {
    tag: 'Smart Organization',
    title: 'Visual Clarity',
    description:
      'Make complex information easier to understand through intuitive visual structures and organized insights.',
    Visual: DashboardClarityCardVisual,
    to: '/features',
  },
];

export function ServicesSection() {
  return (
    <section
      id="features"
      className="relative bg-black py-24 md:py-36 px-6 overflow-hidden"
    >
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_rgba(255,255,255,0.02)_0%,_transparent_60%)] pointer-events-none" />

      <div className="relative z-10 max-w-6xl mx-auto">
        <BlurReveal className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12 md:mb-16">
          <h2 className="text-3xl md:text-5xl text-white tracking-tight">
            What Makes AxiomMap{' '}
            <em
              className="italic text-white/60"
              style={{ fontFamily: "'Instrument Serif', serif" }}
            >
              Different
            </em>
          </h2>
          <Link
            to="/features"
            className="text-white/50 hover:text-white text-sm tracking-wide shrink-0 inline-flex items-center gap-1.5 transition-colors"
          >
            <span>Core Features</span>
            <ArrowUpRight className="w-4 h-4 text-sky-300" />
          </Link>
        </BlurReveal>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8">
          {cards.map((card, index) => {
            const Visual = card.Visual;
            return (
              <BlurReveal key={card.title} delay={index * 0.14} y={40}>
                <TiltCard maxTilt={5} className="group">
                  <article className="liquid-glass rounded-3xl overflow-hidden h-full flex flex-col">
                    <div className="relative aspect-video overflow-hidden">
                      <div className="w-full h-full transition-transform duration-700 group-hover:scale-105">
                        <Visual />
                      </div>
                      <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent pointer-events-none" />
                    </div>

                    <div className="p-6 md:p-8 flex-1 flex flex-col justify-between">
                      <div>
                        <div className="flex items-center justify-between mb-5">
                          <span className="uppercase tracking-widest text-white/40 text-xs">
                            {card.tag}
                          </span>
                          <Link
                            to={card.to}
                            aria-label={`Explore ${card.title}`}
                            className="liquid-glass rounded-full p-2 text-white/75 group-hover:text-white hover:bg-white/10 transition-colors"
                          >
                            <ArrowUpRight className="w-4 h-4" />
                          </Link>
                        </div>
                        <h3 className="text-white text-xl md:text-2xl mb-3 tracking-tight">
                          {card.title}
                        </h3>
                        <p className="text-white/50 text-sm leading-relaxed">
                          {card.description}
                        </p>
                      </div>
                    </div>
                  </article>
                </TiltCard>
              </BlurReveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
