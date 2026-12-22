import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { AppImage } from '@/components/ui/AppImage';
import { Link } from '@/i18n/navigation';
import { getBreadcrumbStructuredData } from '@/i18n/metadata';
import { getGuides } from '@/modules/seo/guides/get-guides';
import { GUIDE_HUB_BY_LOCALE } from '@/modules/seo/guides/guides-content';
import { getValidLocale } from '@/i18n/messages';
import { InternalLinks } from '@/components/seo/InternalLinks';
import { GUIDE_HUB_UI, GUIDE_SECONDARY_CTA } from '@/modules/seo/guides/guide-cta-copy';
import {
  getDefaultPageSeo,
  getPageSeoOverride,
  mergePageSeo,
} from '@/modules/cms/lib/get-page-seo';

export async function generateMetadata(): Promise<Metadata> {
  const locale = getValidLocale(await getLocale());
  const localizedPath = locale === 'hr' ? '/vodic' : `/${locale}/vodic`;
  const defaults = getDefaultPageSeo(locale, 'guides');
  const override = await getPageSeoOverride(locale, 'guides');
  const seo = mergePageSeo(
    {
      title: defaults.title ?? '',
      description: defaults.description ?? '',
      ogTitle: defaults.og_title ?? '',
      ogDescription: defaults.og_description ?? '',
      ogImageAlt: defaults.og_image_alt ?? '',
    },
    override,
  );

  return {
    title: seo.title,
    description: seo.description,
    alternates: {
      canonical: localizedPath,
    },
    openGraph: {
      title: seo.ogTitle,
      description: seo.ogDescription,
      url: localizedPath,
      images: [
        {
          url: '/images/hero/og-winter-01.jpg',
          alt: seo.ogImageAlt,
        },
      ],
    },
  };
}

export default async function VodicPage() {
  const locale = getValidLocale(await getLocale());
  const content = GUIDE_HUB_BY_LOCALE[locale];
  const guides = getGuides(locale);
  const tFooter = await getTranslations('footer');
  const hubUi = GUIDE_HUB_UI[locale];
  const secondaryCta = GUIDE_SECONDARY_CTA[locale];
  const breadcrumbJsonLd = getBreadcrumbStructuredData(locale, [
    { name: 'Villa Velebita', pathname: '/' },
    { name: content.title, pathname: '/vodic' },
  ]);

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-cream pt-20 px-4 pb-16">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
        />
        <div className="mx-auto max-w-4xl py-8 sm:py-10">
          <p className="text-xs font-semibold uppercase tracking-widest text-stone mb-2">
            {hubUi.eyebrow}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-oak mb-3">
            {content.title}
          </h1>
          <p className="text-stone leading-relaxed mb-8">{content.description}</p>

          <div className="grid gap-4">
            {guides.map((guide) => (
              <article
                key={guide.slug}
                className="overflow-hidden rounded-card border border-stone-pale bg-white shadow-card"
              >
                <Link href={`/vodic/${guide.slug}`} className="group block">
                  <div className="relative aspect-[21/9] w-full bg-stone-pale">
                    <AppImage
                      src={guide.coverImage.src}
                      alt={guide.coverImage.alt}
                      fill
                      className="object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                      sizes="(max-width: 768px) 100vw, 896px"
                    />
                  </div>
                  <div className="p-5">
                    <h2 className="font-display text-xl text-oak mb-2 group-hover:text-terracotta transition-colors">
                      {guide.title}
                    </h2>
                    <p className="text-sm text-stone mb-3 line-clamp-2">{guide.description}</p>
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-xs text-stone">
                        {guide.publishedAt} · {guide.readingTime}
                      </p>
                      <span className="text-sm font-semibold text-terracotta group-hover:text-terracotta-dark transition-colors">
                        {hubUi.readGuide}
                      </span>
                    </div>
                  </div>
                </Link>
              </article>
            ))}
          </div>

          <InternalLinks currentPath="/vodic" />

          {/* Same commercial path as guide articles: booking + pricing + location. */}
          <div className="mt-10 rounded-card border border-stone-pale bg-white p-5 shadow-card">
            <h2 className="font-display text-xl text-oak mb-2">{secondaryCta.title}</h2>
            <p className="text-stone text-sm leading-relaxed mb-4">{secondaryCta.description}</p>
            <div className="flex flex-wrap gap-2.5">
              <Link
                href="/booking"
                className="inline-flex rounded-full bg-terracotta px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-terracotta-dark"
              >
                {secondaryCta.bookingLabel}
              </Link>
              <Link
                href="/cjenik"
                className="inline-flex rounded-full border border-stone-pale px-4 py-2 text-sm font-semibold text-oak transition-colors hover:border-terracotta hover:text-terracotta"
              >
                {tFooter('links.pricing')}
              </Link>
              <Link
                href="/lokacija"
                className="inline-flex rounded-full border border-stone-pale px-4 py-2 text-sm font-semibold text-oak transition-colors hover:border-terracotta hover:text-terracotta"
              >
                {tFooter('links.location')}
              </Link>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
