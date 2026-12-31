import { X, ArrowRight } from 'lucide-react';

export function OriginStoryModal({ close }: { close: () => void }) {
  return (
    <div className="origin-backdrop" onClick={close}>
      <div className="origin-modal" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="modal-close" onClick={close} title="Close" aria-label="Close modal">
          <X size={20} />
        </button>

        <div className="origin-banner">
          <div className="origin-logo-ring">
            <img src="/brand-mark.webp" alt="CreatorPlaybooks emblem" width={48} height={48} className="origin-brand-img" />
          </div>
          <div className="origin-title-block">
            <span className="origin-kicker">CreatorPlaybooks v2.0.0</span>
            <h2 className="origin-title">Timeless thinkers over platform noise.</h2>
            <div className="origin-credits">
              Engineered by <a href="https://nealfrazier.tech" target="_blank" rel="noreferrer">Neal Frazier Tech</a>
              <span className="origin-inspired"> · <a href="https://nullai.tech" target="_blank" rel="noreferrer">NullAI Platform</a></span>
            </div>
          </div>
        </div>

        <div className="origin-body">
          <p className="lead" style={{ marginBottom: '18px' }}>
            CreatorPlaybooks v2.0 removes every social-media scraping dependency and focuses strictly on minds whose work actually shaped science, engineering, design, and strategy.
          </p>
          <p style={{ fontSize: '1.02rem', lineHeight: 1.75, marginBottom: '14px' }}>
            Instead of chasing engagement hacks or platform algorithms, each profile distills documented primary-source frameworks from 28 innovators — including Albert Einstein, Steve Jobs, Walter O’Brien, Richard Feynman, Nikola Tesla, Alan Turing, John Carmack, and Charlie Munger.
          </p>
          <p style={{ fontSize: '1.02rem', lineHeight: 1.75, marginBottom: '14px' }}>
            Every playbook compiles automatically into a raw pipeable prompt (<code>/packs/&lt;slug&gt;.txt</code>), a portable <code>SKILL.md</code>, and a native <strong>Zoth AutoBot</strong> forge blueprint — so any AI agent can apply their mental models and critique checklists directly to your work without theatrical cosplay.
          </p>
          <div className="highlight-box" style={{ marginTop: '20px', marginBottom: '8px' }}>
            Run <code>creatorplaybooks pipe einstein</code> or <code>creatorplaybooks forge walter-obrien</code> to equip your agent in one command.
          </div>
        </div>

        <div className="origin-actions">
          <button type="button" className="btn btn-hot btn-lg origin-cta" onClick={close}>
            <ArrowRight size={18} /> Explore 28 Innovators
          </button>
        </div>
      </div>
    </div>
  );
}
