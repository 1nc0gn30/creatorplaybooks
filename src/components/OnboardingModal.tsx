import { X, ArrowRight } from 'lucide-react';
import type { Tab } from '../types';

export function OnboardingModal({
  step,
  setStep,
  close,
  setTab,
}: {
  step: number;
  setStep: (n: number) => void;
  close: () => void;
  setTab: (t: Tab | 'members') => void;
}) {
  const steps = [
    {
      icon: '1',
      title: 'Pick an enduring mind',
      body: 'Open any of the 28 innovators across science, systems engineering, product craft, or strategy and inspect their documented plays and primary sources.',
      cta: 'Next',
    },
    {
      icon: '2',
      title: 'Study the invariants',
      body: 'Every playbook maps concrete Mental Models, Decision Heuristics, a Critique Checklist, and Anti-Patterns to reject.',
      cta: 'Next',
    },
    {
      icon: '3',
      title: 'Pipe into any AI agent',
      body: 'Copy the raw prompt or SKILL.md into Claude, Hermes, Cursor, or Grok — or forge a specialist advisor bot directly inside Zoth AutoBot.',
      cta: 'Open Docs & CLI',
    },
  ];
  const s = steps[step];

  return (
    <div className="modal-backdrop" onClick={close}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="modal-close" onClick={close} title="Skip onboarding" aria-label="Close onboarding">
          <X size={20} />
        </button>

        <div className="modal-step">
          {steps.map((_, i) => (
            <span key={i} className={`step-dot ${i === step ? 'active' : ''} ${i < step ? 'done' : ''}`} />
          ))}
        </div>

        <div className="modal-icon">{s.icon}</div>

        <h2>{s.title}</h2>
        <p className="text-muted" style={{ minHeight: '50px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.92rem', margin: '10px 0 20px' }}>
          {s.body}
        </p>

        <div className="modal-actions" style={{ marginTop: '10px' }}>
          <button
            type="button"
            className="btn btn-hot btn-lg"
            onClick={() => {
              if (step < steps.length - 1) {
                setStep(step + 1);
              } else {
                close();
                setTab('docs');
              }
            }}
          >
            {s.cta} <ArrowRight size={18} />
          </button>
        </div>

        <div className="modal-footer" style={{ borderTop: 'none', paddingTop: 0 }}>
          <button type="button" className="btn-link" onClick={close}>
            Skip and browse
          </button>
        </div>
      </div>
    </div>
  );
}
