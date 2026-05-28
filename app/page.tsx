import UrlInput from '@/components/UrlInput';
import { Scale, Cpu, Wrench, FileText, Code, Users } from 'lucide-react';

const PILLARS = [
  { icon: Scale,    label: 'Legal & Licensing',               color: 'text-purple-600 bg-purple-50' },
  { icon: Cpu,      label: 'Source Design Files',             color: 'text-blue-600 bg-blue-50'     },
  { icon: Wrench,   label: 'Manufacturing & Reproducibility', color: 'text-orange-600 bg-orange-50' },
  { icon: FileText, label: 'Project Documentation',           color: 'text-teal-600 bg-teal-50'     },
  { icon: Code,     label: 'Software & Firmware',             color: 'text-indigo-600 bg-indigo-50' },
  { icon: Users,    label: 'Community & Findability',         color: 'text-pink-600 bg-pink-50'     },
];

export default function Home() {
  return (
    <main className="min-h-screen bg-gray-50">
      {/* Hero */}
      <section className="bg-white border-b border-gray-100">
        <div className="max-w-5xl mx-auto px-6 py-20 flex flex-col items-center text-center gap-8">
          <div>
            <span className="inline-block text-xs font-semibold tracking-widest text-blue-600 uppercase mb-3">
              Open Hardware Score
            </span>
            <h1 className="text-4xl sm:text-5xl font-bold text-gray-900 tracking-tight leading-tight">
              How open is your<br className="hidden sm:block" /> hardware project?
            </h1>
            <p className="mt-4 text-lg text-gray-500 max-w-xl">
              Paste a GitHub repository URL to instantly score your open source hardware project
              against OSHWA, CERN-OHL, and Open Know-How standards — and get a prioritised
              list of what to improve next.
            </p>
          </div>
          <UrlInput />
        </div>
      </section>

      {/* Pillars */}
      <section className="max-w-5xl mx-auto px-6 py-16">
        <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-widest text-center mb-8">
          Six scoring pillars
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          {PILLARS.map(({ icon: Icon, label, color }) => (
            <div key={label} className="flex items-center gap-3 bg-white rounded-xl border border-gray-100 p-4 shadow-sm">
              <div className={`p-2 rounded-lg shrink-0 ${color}`}>
                <Icon size={18} />
              </div>
              <span className="text-sm font-medium text-gray-700">{label}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Standards */}
      <section className="max-w-5xl mx-auto px-6 pb-16">
        <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-widest text-center mb-8">
          Grounded in community standards
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            { name: 'OSHWA Definition', url: 'https://oshwa.org/resources/open-source-hardware-definition/', desc: 'The community-written definition of what open source hardware means.' },
            { name: 'CERN-OHL v2',      url: 'https://cern-ohl.web.cern.ch/',  desc: 'The most widely adopted open hardware licence family, developed by CERN.' },
            { name: 'Open Know-How',    url: 'https://github.com/iop-alliance/OpenKnowHow', desc: 'Machine-readable manifest format for discovering and indexing OSH projects.' },
          ].map(s => (
            <a
              key={s.name}
              href={s.url}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-white rounded-xl border border-gray-100 p-5 shadow-sm hover:shadow-md transition-shadow"
            >
              <p className="font-semibold text-gray-900 text-sm">{s.name}</p>
              <p className="text-xs text-gray-500 mt-1">{s.desc}</p>
            </a>
          ))}
        </div>
      </section>

      <footer className="border-t border-gray-100 py-8 text-center text-xs text-gray-400">
        Open Hardware Score — built for researchers sharing open hardware projects.
      </footer>
    </main>
  );
}
