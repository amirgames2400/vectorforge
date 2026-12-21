import type { ToolDefinition } from '@/content/tools';
import { Dropzone } from './Dropzone';

interface ToolOnboardingProps {
  tool: ToolDefinition;
  onFiles: (files: File[]) => void;
  onOpenWorkspace: () => void;
  hint: string;
}

/** First-run state inside a tool: the upload dropzone plus a short how-to. */
export function ToolOnboarding({ tool, onFiles, onOpenWorkspace, hint }: ToolOnboardingProps) {
  return (
    <div className="tool-onboarding">
      <Dropzone onFiles={onFiles} onOpenWorkspace={onOpenWorkspace} hint={hint} />
      <div className="tool-onboarding__steps">
        {tool.steps.map((step, index) => (
          <div className="onboarding-step" key={step.title}>
            <span className="onboarding-step__num" aria-hidden="true">
              {index + 1}
            </span>
            <div>
              <p className="onboarding-step__title">{step.title}</p>
              <p className="onboarding-step__text">{step.text}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
