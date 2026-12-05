import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ShieldCheck, Mail } from 'lucide-react';
import { Button } from '../../components/ui/Button.js';
import { SUPPORT_EMAIL } from '../../constants/support.js';

const ABOUT_IMAGES = {
  problem: {
    primary:
      'https://images.openai.com/static-rsc-4/WpUpXNoRDYoSEqJmcppU09JkrhKuXSUPtou9_jcE3hAiSBZIC292j0gVhWJXPjE-rTEn2DkQ-7lRKPHRgax_Cqf8V_P_4frNB-DqyPTDmRVwCl5XZiOjAN2LsFvi2GXBL3pfie8JGPw7WpxKiTYC48y48Uh9ChMISfwqxiKJar2ZKZqtCpmE4ZfIkp_zshxs?purpose=inline',
    fallback:
      'https://images.unsplash.com/photo-1523240795612-9a054b0db644?w=1000&auto=format&fit=crop&q=80',
  },
  mission: {
    primary:
      'https://images.openai.com/static-rsc-4/QWQk82FdOP1oAa3m0-OJpJky1Y60VTra7iE40Ldfbx78W-pugL907c8M1S8AwDJnL3Lr0fkwhe4U42zPjv20oOnwKEPEk9ZfQi9a7nHLDr4U-qoBKl2K39uYDY2R7kuQ38r7UtQopNhNYi6osPdn8ka83sTw0jR-03Sjp_dFMjQ?purpose=inline',
    fallback:
      'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=1000&auto=format&fit=crop&q=80',
  },
  approach: {
    primary:
      'https://images.openai.com/static-rsc-4/eUjcKqSTXf5qUM_uSs41Mh3X9_3dMPzY7PgvRjFJU7-puEcpiIzkLkkAAakkhbDNJudnhcLdnIG2jByVq0ybPgYP7YfMnHG8IGBMIcA6Srh3IuRALXU3gT8-53qPrbv-jVN07fXukMTD9OuYqpQIWJXUAC2IjRc3a6DXN7wjGJQ?purpose=inline',
    fallback:
      'https://images.unsplash.com/photo-1511632765486-a01980e01a18?w=1000&auto=format&fit=crop&q=80',
  },
  values: {
    primary:
      'https://images.openai.com/static-rsc-4/onwv77QPn_VXEyOtr36H3M8hIaxPgk-Xp6rGtr3vUCZrwh_f_vrqyjr7jdFVht93cwl8u2n5qDXVaSbZJjvUktrgpKxeaWF-QhNaNUs42cz6Z6MASr38ch_UGD2FE-DHFzYxbf56uQsMNTLeBFN0ut7KT8RWce3TWP4LU4GIW9k?purpose=inline',
    fallback:
      'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?w=1000&auto=format&fit=crop&q=80',
  },
};

const EditorialPhoto: React.FC<{
  src: string;
  fallback: string;
  alt: string;
  caption: string;
}> = ({ src, fallback, alt, caption }) => {
  const handleError = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    if (img.dataset.fallbackApplied !== 'true') {
      img.dataset.fallbackApplied = 'true';
      img.src = fallback;
    }
  };

  return (
    <figure className="space-y-3">
      <div className="overflow-hidden rounded-3xl border border-stone-border bg-stone-light aspect-[4/3] shadow-soft">
        <img
          src={src}
          alt={alt}
          onError={handleError}
          className="w-full h-full object-cover"
        />
      </div>
      <figcaption className="text-xs text-stone-muted italic pl-1">
        {caption}
      </figcaption>
    </figure>
  );
};

export const AboutPage: React.FC = () => {
  return (
    <div className="pb-24">
      {/* 1. EDITORIAL HEADER */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 sm:pt-20 pb-16 border-b border-stone-border">
        <div className="space-y-6">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-forest">
            OUR STORY · NOTALONE
          </p>

          <h1 className="font-serif text-4xl sm:text-6xl lg:text-7xl text-stone-text tracking-tight leading-[1.06]">
            College is supposed to be one of the best times of your life.{' '}
            <span className="italic text-forest font-normal">
              You shouldn&apos;t have to experience it alone.
            </span>
          </h1>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pt-6 items-start">
            <div className="md:col-span-5">
              <p className="font-serif text-2xl sm:text-3xl text-stone-text leading-snug">
                More than a campus. <br />A place to belong.
              </p>
            </div>
            <div className="md:col-span-7 space-y-4 text-sm sm:text-base text-stone-muted leading-relaxed">
              <p>
                College brings thousands of people together, yet finding your people isn&apos;t always easy. Between lectures, assignments and everyday routines, it&apos;s possible to be surrounded by people and still feel disconnected.
              </p>
              <p className="text-stone-text font-medium">
                We believe making meaningful connections shouldn&apos;t be this difficult.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 2. EDITORIAL CHAPTERS (Asymmetric layout, not boxed cards) */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 divide-y divide-stone-border">
        {/* 01. The problem — Why we started */}
        <section className="py-16 sm:py-24 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-center">
          <div className="lg:col-span-6">
            <EditorialPhoto
              src={ABOUT_IMAGES.problem.primary}
              fallback={ABOUT_IMAGES.problem.fallback}
              alt="A college student sitting thoughtfully on campus"
              caption="Walking across a crowded campus shouldn't have to feel isolating."
            />
          </div>

          <div className="lg:col-span-6 space-y-6">
            <div className="flex items-center gap-3">
              <span className="font-serif text-3xl text-terracotta">01</span>
              <span className="h-px w-10 bg-stone-border" />
              <span className="text-xs font-bold uppercase tracking-widest text-stone-muted">
                The problem · Why we started
              </span>
            </div>

            <h2 className="font-serif text-3xl sm:text-4xl text-stone-text tracking-tight leading-tight">
              We believe everyone deserves a place to belong.
            </h2>

            <div className="space-y-4 text-sm sm:text-base text-stone-muted leading-relaxed">
              <p>
                Moving to a new campus or settling into a busy semester often comes with quiet loneliness, social anxiety, and the hesitation of walking up to strangers who already seem to have their circles figured out.
              </p>
              <p>
                NotAlone was built around a simple thought: everyone deserves to feel like they belong somewhere. We wanted to create a space where students could move beyond familiar faces, discover shared interests and find opportunities to connect with people around them.
              </p>
              <p className="text-stone-text font-medium border-l-2 border-forest pl-4">
                Not through endless scrolling or awkward introductions, but through shared experiences.
              </p>
            </div>
          </div>
        </section>

        {/* 02. Our mission & Philosophy */}
        <section className="py-16 sm:py-24 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-center">
          <div className="lg:col-span-6 space-y-6 order-2 lg:order-1">
            <div className="flex items-center gap-3">
              <span className="font-serif text-3xl text-terracotta">02</span>
              <span className="h-px w-10 bg-stone-border" />
              <span className="text-xs font-bold uppercase tracking-widest text-stone-muted">
                Our mission &amp; Philosophy
              </span>
            </div>

            <h2 className="font-serif text-3xl sm:text-4xl text-stone-text tracking-tight leading-tight">
              Less scrolling. More living. More connecting.
            </h2>

            <div className="space-y-4 text-sm sm:text-base text-stone-muted leading-relaxed">
              <p>
                A campus is more than buildings and classrooms. It&apos;s the people, experiences and friendships that make it feel like home.
              </p>
              <p>
                Our mission is simple: <strong className="text-stone-text font-semibold">to make every student feel more connected to their campus, their community and the people around them.</strong>
              </p>
              <p>
                NotAlone doesn&apos;t promise overnight friendships or try to replace real life with another social feed. Instead, it gently opens doors—creating calm, accessible opportunities for genuine human connections to grow at their own pace.
              </p>
            </div>

            <div className="pt-4 border-t border-stone-border/80">
              <p className="text-xs font-bold uppercase tracking-widest text-forest">
                OUR PHILOSOPHY
              </p>
              <p className="mt-1 font-serif text-xl text-stone-text italic">
                Real people. Shared interests. Meaningful experiences.
              </p>
            </div>
          </div>

          <div className="lg:col-span-6 order-1 lg:order-2">
            <EditorialPhoto
              src={ABOUT_IMAGES.mission.primary}
              fallback={ABOUT_IMAGES.mission.fallback}
              alt="Students talking and studying together in a warm space"
              caption="Real connections begin when students have low-pressure spaces to meet."
            />
          </div>
        </section>

        {/* 03. Our approach — What makes us different */}
        <section className="py-16 sm:py-24 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-center">
          <div className="lg:col-span-6">
            <EditorialPhoto
              src={ABOUT_IMAGES.approach.primary}
              fallback={ABOUT_IMAGES.approach.fallback}
              alt="Students enjoying a small group activity and games night"
              caption="Small-group activities feel natural, welcoming, and free of 1-on-1 pressure."
            />
          </div>

          <div className="lg:col-span-6 space-y-6">
            <div className="flex items-center gap-3">
              <span className="font-serif text-3xl text-terracotta">03</span>
              <span className="h-px w-10 bg-stone-border" />
              <span className="text-xs font-bold uppercase tracking-widest text-stone-muted">
                Our approach · What makes us different
              </span>
            </div>

            <h2 className="font-serif text-3xl sm:text-4xl text-stone-text tracking-tight leading-tight">
              Real connections happen naturally.
            </h2>

            <p className="text-sm sm:text-base text-stone-muted leading-relaxed">
              We believe friendships grow through conversations, common interests and experiences—not random one-to-one matching. That&apos;s why we focus on bringing students together through interest-based communities and small-group campus activities.
            </p>

            <dl className="space-y-4 pt-2 border-t border-stone-border/80">
              <div className="flex flex-col sm:flex-row sm:gap-4 pt-2">
                <dt className="text-sm font-bold text-forest sm:w-40 shrink-0">Find your people</dt>
                <dd className="text-sm text-stone-muted">Discover students who genuinely share your interests and curiosities.</dd>
              </div>
              <div className="flex flex-col sm:flex-row sm:gap-4">
                <dt className="text-sm font-bold text-forest sm:w-40 shrink-0">Start together</dt>
                <dd className="text-sm text-stone-muted">Join relaxed small-group activities (6–10 people) and campus events.</dd>
              </div>
              <div className="flex flex-col sm:flex-row sm:gap-4">
                <dt className="text-sm font-bold text-forest sm:w-40 shrink-0">Build connections</dt>
                <dd className="text-sm text-stone-muted">Turn shared afternoon chai, study sprints, or rallies into real friendships.</dd>
              </div>
              <div className="flex flex-col sm:flex-row sm:gap-4">
                <dt className="text-sm font-bold text-forest sm:w-40 shrink-0">Feel included</dt>
                <dd className="text-sm text-stone-muted">Step into a welcoming space where everyone has room to participate.</dd>
              </div>
            </dl>
          </div>
        </section>

        {/* 04. Our values, Vision & Guidelines */}
        <section className="py-16 sm:py-24 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-center">
          <div className="lg:col-span-6 space-y-6 order-2 lg:order-1">
            <div className="flex items-center gap-3">
              <span className="font-serif text-3xl text-terracotta">04</span>
              <span className="h-px w-10 bg-stone-border" />
              <span className="text-xs font-bold uppercase tracking-widest text-stone-muted">
                Our values · Vision &amp; Trust
              </span>
            </div>

            <h2 className="font-serif text-3xl sm:text-4xl text-stone-text tracking-tight leading-tight">
              Built on authenticity, inclusivity, trust and belonging.
            </h2>

            <div className="space-y-5 text-sm text-stone-muted leading-relaxed">
              <div>
                <h3 className="text-sm font-bold text-stone-text">Our Values</h3>
                <p className="mt-1">
                  Every interaction is anchored in authenticity, inclusivity, mutual trust, belonging, and real human relationships—far removed from vanity metrics or algorithmic feeds.
                </p>
              </div>

              <div>
                <h3 className="text-sm font-bold text-stone-text">Our Vision</h3>
                <p className="mt-1">
                  A campus environment where no student feels excluded from opportunities to connect, regardless of their year, branch, hostel, or personality type.
                </p>
              </div>

              <div>
                <h3 className="text-sm font-bold text-stone-text">Our Community Guidelines</h3>
                <p className="mt-1">
                  Respect, inclusivity, consent, authentic verified identities, and safe interactions in open public campus venues are non-negotiable standards we uphold together.
                </p>
                <Link
                  to="/community-guidelines"
                  className="inline-flex items-center gap-1.5 mt-2 text-xs font-semibold text-forest hover:underline"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Read our Community Guidelines
                </Link>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 order-1 lg:order-2">
            <EditorialPhoto
              src={ABOUT_IMAGES.values.primary}
              fallback={ABOUT_IMAGES.values.fallback}
              alt="Friends walking and connecting with warmth and trust"
              caption="Belonging grows in spaces built on care, consent, and authentic presence."
            />
          </div>
        </section>
      </div>

      {/* 3. CLOSING REMINDER & MANIFESTO */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        <div className="bg-cream rounded-4xl border border-stone-border px-8 py-14 sm:px-16 sm:py-20 text-center space-y-6">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-terracotta">
            A simple reminder
          </p>

          <blockquote className="font-serif text-3xl sm:text-5xl text-stone-text tracking-tight leading-snug space-y-2">
            <p>You don&apos;t need to know everyone.</p>
            <p>You just need to find your people.</p>
            <p className="italic text-forest pt-1">
              You belong somewhere. You belong here.
            </p>
          </blockquote>

          <p className="text-sm font-semibold text-stone-text tracking-wide pt-2">
            — Team NotAlone
          </p>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-center gap-3.5">
            <Link to="/login">
              <Button size="lg" variant="primary" rightIcon={<ArrowRight className="w-4 h-4" />}>
                Be part of NotAlone
              </Button>
            </Link>
            <Link to="/contact">
              <Button size="lg" variant="outline" leftIcon={<Mail className="w-4 h-4" />}>
                Contact / Report a Bug
              </Button>
            </Link>
          </div>
          <p className="text-xs text-stone-muted pt-2">
            Need help or found a bug? Email{' '}
            <a
              href={`https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(SUPPORT_EMAIL)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-forest hover:underline"
            >
              {SUPPORT_EMAIL}
            </a>{' '}
            or{' '}
            <Link to="/contact" className="font-semibold text-forest hover:underline">
              message the admin directly
            </Link>
            .
          </p>
        </div>
      </section>
    </div>
  );
};

export default AboutPage;
