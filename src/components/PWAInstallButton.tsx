import React, { useState } from 'react';
import { Download } from 'lucide-react';
import { CrazyGamesService } from '../game/CrazyGamesService';
import { usePWAInstall } from './usePWAInstall';

export const PWAInstallButton: React.FC<{ className?: string }> = ({ className = '' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled || CrazyGamesService.isEmbeddedIframe() || CrazyGamesService.isSdkActive()) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        onClick={install}
        className={`inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-[#30343B] text-[#F7F6F2] text-sm font-medium hover:bg-[#414751] active:scale-[0.98] transition-all whitespace-nowrap shrink-0 ${className}`}
      >
        <Download className="w-4 h-4" />
        Install App
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          onClick={() => setShowIOSGuide(true)}
          className={`inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-xl border border-[#DADDE0] bg-[#F7F6F2] text-[#30343B] text-sm font-medium hover:bg-[#EEECE6] active:scale-[0.98] transition-all whitespace-nowrap shrink-0 ${className}`}
        >
          <Download className="w-4 h-4" />
          Install on iOS
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#30343B]/35 backdrop-blur-xs p-4">
            <div className="w-full max-w-sm rounded-2xl bg-[#F7F6F2] border border-[#DADDE0] p-6 shadow-lg text-[#30343B]">
              <h3 className="text-lg font-display font-semibold">Install Prism Sling</h3>
              <p className="mt-2 text-sm text-[#8C929B] leading-relaxed">
                1. Tap the <strong className="text-[#30343B]">Share</strong> button in Safari.
                <br />
                2. Scroll down and tap <strong className="text-[#30343B]">Add to Home Screen</strong>.
              </p>
              <button
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full min-h-[44px] rounded-xl bg-[#30343B] text-[#F7F6F2] text-sm font-medium hover:bg-[#414751] transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
