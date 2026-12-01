import { Platform } from 'react-native';

let injected = false;

/**
 * Injects lightweight GPU-composited CSS transitions and keyframes once on Web
 * for smooth hover lifts, sidebar transitions, gradient text flow, and reduced-motion safeguards.
 */
export function ensureAgendaXWebStyles(): void {
  if (Platform.OS !== 'web' || injected || typeof document === 'undefined') {
    return;
  }
  injected = true;

  const styleId = 'agendax-web-animations';
  if (document.getElementById(styleId)) return;

  const styleEl = document.createElement('style');
  styleEl.id = styleId;
  styleEl.textContent = `
    @keyframes agendaxGradientFlow {
      0% { background-position: 0% 50%; }
      50% { background-position: 100% 50%; }
      100% { background-position: 0% 50%; }
    }

    @keyframes agendaxShimmerSlide {
      0% { transform: translateX(-100%); }
      100% { transform: translateX(100%); }
    }

    .planora-gradient-text-animated,
    .agendax-gradient-text-animated {
      background-size: 220% 220%;
      animation: agendaxGradientFlow 6s ease-in-out infinite;
    }

    .agendax-hover-surface {
      transition: transform 170ms cubic-bezier(0.22, 1, 0.36, 1),
                  box-shadow 180ms ease,
                  border-color 170ms ease,
                  background-color 170ms ease;
    }

    .agendax-hover-surface:hover {
      transform: translateY(-1px);
    }

    .planora-input-reset:focus,
    .agendax-input-reset:focus {
      outline: none !important;
      box-shadow: none !important;
    }

    @media (prefers-reduced-motion: reduce) {
      .planora-gradient-text-animated,
      .agendax-gradient-text-animated {
        animation: none !important;
        background-position: 0% 50%;
      }
      .agendax-hover-surface,
      .agendax-hover-surface:hover {
        transition: none !important;
        transform: none !important;
      }
    }
  `;
  document.head.appendChild(styleEl);
}

/** Backwards-compatible alias while keeping clean single implementation. */
export const ensurePlanoraWebStyles = ensureAgendaXWebStyles;
