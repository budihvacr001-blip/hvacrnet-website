import { Link, useParams } from 'react-router-dom'
import SEO from '../components/SEO'
import { guides, publishedGuides } from '../data/guides.generated'
import { ChevronRight, BookOpen, ArrowLeft } from 'lucide-react'

const BASE_URL = 'https://hvacrnet.com'

export default function GuideArticle() {
  const { slug } = useParams()
  const guide = guides.find((g) => g.slug === slug)

  if (!guide) {
    return (
      <>
        <SEO title="Guide not found | HVACR NET" description="The requested guide could not be found." noindex />
        <div className="bg-navy py-16">
          <div className="mx-auto max-w-4xl px-4 text-center">
            <h1 className="text-3xl font-bold text-white">Guide not found</h1>
          </div>
        </div>
        <div className="mx-auto max-w-4xl px-4 py-16 text-center">
          <p className="text-gray-600">The guide you are looking for does not exist or has been moved.</p>
          <Link to="/guides/" className="mt-6 inline-block font-semibold text-accent hover:text-accent-hover">
            Back to Guides
          </Link>
        </div>
      </>
    )
  }

  const canonical = `${BASE_URL}/guides/${guide.slug}/`

  // Article / TechArticle schema (no FAQPage: faq is empty for this guide)
  const articleSchema = {
    '@context': 'https://schema.org',
    '@type': 'TechArticle',
    headline: guide.h1,
    description: guide.metaDescription,
    datePublished: guide.date,
    dateModified: guide.date,
    inLanguage: guide.lang,
    mainEntityOfPage: { '@type': 'WebPage', '@id': canonical },
    author: {
      '@type': 'Organization',
      name: 'HVACR NET',
      url: 'https://hvacrnet.com/',
    },
    publisher: {
      '@type': 'Organization',
      name: 'Ningbo HVACR Net Refrigeration Equipment Co., Ltd.',
      url: 'https://hvacrnet.com/',
    },
  }

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: `https://hvacrnet.com/` },
      { '@type': 'ListItem', position: 2, name: 'HVACR Guides', item: `https://hvacrnet.com/guides/` },
      { '@type': 'ListItem', position: 3, name: guide.h1, item: canonical },
    ],
  }

  const relatedGuideLinks = guide.relatedGuides
    .map((rg) => publishedGuides.find((g) => g.slug === rg.slug))
    .filter(Boolean)
  const hasRelatedGuides = relatedGuideLinks.length > 0
  const hasRelatedProducts = guide.relatedProducts.length > 0

  return (
    <>
      <SEO
        title={guide.metaTitle}
        description={guide.metaDescription}
        url={canonical}
        ogType="article"
        structuredData={[articleSchema, breadcrumbSchema]}
      />

      <div>
        {/* Breadcrumb */}
        <nav className="border-b border-gray-border bg-white" aria-label="Breadcrumb">
          <div className="mx-auto flex max-w-4xl items-center gap-1.5 px-4 py-3 text-sm text-gray-text sm:px-6">
            <Link to="/" className="hover:text-navy">Home</Link>
            <ChevronRight className="h-4 w-4" />
            <Link to="/guides/" className="hover:text-navy">Guides</Link>
            <ChevronRight className="h-4 w-4" />
            <span className="truncate text-navy">{guide.h1}</span>
          </div>
        </nav>

        {/* Article header */}
        <section className="bg-white py-12">
          <div className="mx-auto max-w-4xl px-4 sm:px-6">
            <div className="mb-4 flex items-center gap-2 text-accent">
              <BookOpen className="h-5 w-5" />
              <span className="text-xs font-semibold uppercase tracking-wider">HVACR Guide</span>
            </div>
            <h1 className="text-3xl font-bold text-navy sm:text-4xl">{guide.h1}</h1>
          </div>
        </section>

        {/* Article body */}
        <section className="bg-gray-bg py-12">
          <div className="mx-auto max-w-4xl px-4 sm:px-6">
            <article
              className="guide-prose rounded-lg border border-gray-border bg-white p-6 sm:p-10"
              dangerouslySetInnerHTML={{ __html: guide.bodyHtml }}
            />
          </div>
        </section>

        {/* Related Guides */}
        {hasRelatedGuides && (
          <section className="bg-white py-12">
            <div className="mx-auto max-w-4xl px-4 sm:px-6">
              <h2 className="text-2xl font-bold text-navy">Related Guides</h2>
              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                {relatedGuideLinks.map((g) => (
                  <Link
                    key={g!.slug}
                    to={`/guides/${g!.slug}/`}
                    className="group rounded-lg border border-gray-border p-5 transition-all hover:border-accent hover:shadow-md"
                  >
                    <h3 className="font-semibold text-navy group-hover:text-accent">{g!.h1}</h3>
                    <span className="mt-2 inline-block text-sm font-semibold text-accent">Read guide</span>
                  </Link>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Related Products */}
        {hasRelatedProducts && (
          <section className="bg-white py-12">
            <div className="mx-auto max-w-4xl px-4 sm:px-6">
              <h2 className="text-2xl font-bold text-navy">Related Products</h2>
              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                {guide.relatedProducts.map((rp) => (
                  <Link
                    key={rp.url}
                    to={rp.url}
                    className="group rounded-lg border border-gray-border p-5 transition-all hover:border-accent hover:shadow-md"
                  >
                    <h3 className="font-semibold text-navy group-hover:text-accent">
                      {rp.name || rp.url.replace(/^\/products\//, '').replace(/\/$/, '')}
                    </h3>
                    <span className="mt-2 inline-block text-sm font-semibold text-accent">View products</span>
                  </Link>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Back to all guides */}
        <section className="bg-white pb-16">
          <div className="mx-auto max-w-4xl px-4 sm:px-6">
            <Link
              to="/guides/"
              className="inline-flex items-center gap-2 font-semibold text-accent hover:text-accent-hover"
            >
              <ArrowLeft className="h-4 w-4" />
              All HVACR Guides
            </Link>
          </div>
        </section>
      </div>
    </>
  )
}