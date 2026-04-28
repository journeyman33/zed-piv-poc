interface HeroSectionProps {
  headline: string;
  subheadline: string;
  ctaText: string;
  ctaHref: string;
}

export default function HeroSection({
  headline,
  subheadline,
  ctaText,
  ctaHref,
}: HeroSectionProps) {
  return (
    <section className="w-full min-h-screen bg-gray-900 flex items-center justify-center">
      <div className="flex flex-col items-center text-center gap-6 px-6">
        <h1 className="text-5xl font-bold text-white">{headline}</h1>
        <p className="text-xl text-gray-400">{subheadline}</p>
        <a
          href={ctaHref}
          className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-3 rounded-lg transition-colors"
        >
          {ctaText}
        </a>
      </div>
    </section>
  );
}
