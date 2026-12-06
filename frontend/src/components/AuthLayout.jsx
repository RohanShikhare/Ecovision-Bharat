import { BrandMark } from './ui/BrandMark';

export function AuthLayout({ children }) {
  return (
    <div className="min-h-screen bg-paper text-ink grid lg:grid-cols-2">
      {/* Left Brand Panel (Desktop) */}
      <aside className="hidden lg:flex relative flex-col justify-between bg-forest text-paper p-10 xl:p-14 overflow-hidden">
        {/* Subtle geometric SVG pattern */}
        <svg
          aria-hidden="true"
          className="absolute inset-0 w-full h-full opacity-[0.07] pointer-events-none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <pattern id="ecovision-grid" width="48" height="48" patternUnits="userSpaceOnUse">
              <path d="M 48 0 L 0 0 0 48" fill="none" stroke="#F7F5EF" strokeWidth="1" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#ecovision-grid)" />
          <circle cx="85%" cy="18%" r="180" fill="none" stroke="#C6F36B" strokeWidth="1.5" />
          <circle cx="85%" cy="18%" r="260" fill="none" stroke="#F7F5EF" strokeWidth="1" />
        </svg>

        <div className="relative z-10">
          <BrandMark onDark size="lg" subtitle="Swachhta & LiFE Platform" />
        </div>

        <div className="relative z-10 max-w-lg space-y-6">
          <p className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-medium text-lime tracking-wide uppercase">
            Civic Waste Intelligence
          </p>
          <h2 className="font-serif text-4xl xl:text-5xl leading-[1.12] tracking-tight text-paper">
            Clean neighborhoods, tracked from report to resolution.
          </h2>
          <p className="text-sm leading-relaxed text-paper/80">
            Citizens report waste with photo and location, AI estimates litter severity, and ward officers and sanitation teams track cleanup proof to closure.
          </p>

          <ol className="grid grid-cols-3 gap-3 pt-2 text-xs">
            <li className="rounded-xl bg-white/8 border border-white/12 p-3.5">
              <span className="block font-semibold text-lime mb-1">01. Report</span>
              <span className="text-paper/75">Photo & GPS capture</span>
            </li>
            <li className="rounded-xl bg-white/8 border border-white/12 p-3.5">
              <span className="block font-semibold text-lime mb-1">02. Detect</span>
              <span className="text-paper/75">YOLOv8 severity triage</span>
            </li>
            <li className="rounded-xl bg-white/8 border border-white/12 p-3.5">
              <span className="block font-semibold text-lime mb-1">03. Resolve</span>
              <span className="text-paper/75">Before & after proof</span>
            </li>
          </ol>
        </div>

        <p className="relative z-10 text-xs text-paper/60">
          EcoVision Bharat • Role-based civic sanitation workflow
        </p>
      </aside>

      {/* Right Form Column */}
      <main className="flex flex-col items-center justify-center px-4 py-8 sm:px-8">
        <div className="w-full max-w-md space-y-6 animate-fade-up">
          <div className="lg:hidden flex justify-center">
            <BrandMark size="md" subtitle="Swachhta & LiFE Platform" />
          </div>
          {children}
        </div>
      </main>
    </div>
  );
}
