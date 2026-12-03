import { Link } from 'react-router-dom'
import SEO from '../components/SEO'
import { publishedGuides } from '../data/guides.generated'
import { BookOpen, ArrowRight } from 'lucide-react'

export default function Guides() {
  return (
    <>
      <SEO
        title="HVACR Guides | Technical Selection & Application Resources | HVACR NET"
        description="Practical HVACR selection and application guides: TXV sizing, component selection, refrigerant handling and commissioning procedures for technicians, distributors and engineers."
      />
      <div>
        {/* Page Header */}
        <section className="bg-navy py-16">
          <div className="mx-auto max-w-4xl px-4 text-center">
            <p className="text-sm font-semibold uppercase tracking-widest text-accent">Technical Guides</p>
            <h1 className="mt-4 text-3xl font-bold text-white sm:text-4xl">HVACR Guides</h1>
          </div>
        </section>

        {/* Intro */}
        <section className="bg-white py-12">
          <div className="mx-auto max-w-4xl px-4 sm:px-6">
            <p className="text-base leading-relaxed text-gray-700">
              Selection, application and commissioning guidance written for HVACR technicians, distributors and
              engineers. Each guide explains how to choose the right component for real operating conditions — not
              just read a catalog number.
            </p>
          </div>
        </section>

        {/* Published guide cards */}
        <section className="bg-gray-bg py-16">
          <div className="mx-auto max-w-4xl px-4 sm:px-6">
            {publishedGuides.length === 0 ? (
              <p className="text-center text-lg text-gray-text">Guides coming soon.</p>
            ) : (
              <div className="grid gap-6 sm:grid-cols-2">
                {publishedGuides.map((guide) => (
                  <Link
                    key={guide.slug}
                    to={`/guides/${guide.slug}/`}
                    className="group flex flex-col rounded-lg border border-gray-border bg-white p-6 transition-all hover:border-accent hover:shadow-md"
                  >
                    <div className="mb-3 flex items-center gap-2 text-accent">
                      <BookOpen className="h-5 w-5" />
                      <span className="text-xs font-semibold uppercase tracking-wider">Guide</span>
                    </div>
                    <h3 className="text-lg font-bold text-navy transition-colors group-hover:text-accent line-clamp-3">
                      {guide.h1}
                    </h3>
                    <p className="mt-2 flex-1 text-sm leading-relaxed text-gray-text line-clamp-3">
                      {guide.excerpt}
                    </p>
                    <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-accent">
                      Read guide
                      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Bottom CTA */}
        <section className="bg-white py-16">
          <div className="mx-auto max-w-4xl px-4 text-center sm:px-6">
            <h2 className="text-2xl font-bold text-navy">Need help selecting a part?</h2>
            <p className="mt-3 text-gray-600">
              Send us your application details and our team will help match the right component.
            </p>
            <Link
              to="/contact/"
              className="mt-6 inline-flex items-center gap-2 rounded-md bg-accent px-8 py-3 text-sm font-semibold text-white transition-colors hover:bg-accent-hover"
            >
              Contact Us
            </Link>
          </div>
        </section>
      </div>
    </>
  )
}