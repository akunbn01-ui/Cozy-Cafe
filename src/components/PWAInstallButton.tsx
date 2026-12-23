import React, { useState } from 'react';
import { Download, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className={`cafe-btn flex items-center justify-center gap-1.5 rounded-xl border-2 border-[#3D2415] bg-[#4F7F56] font-extrabold text-[#FFF8EC] shadow-[0_3px_0_#3D2415] hover:bg-[#436E49] ${
          compact ? 'px-3 py-1.5 text-xs' : 'px-4 py-2 text-sm'
        }`}
      >
        <Download className="h-4 w-4" />
        <span>Install Offline</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`cafe-btn flex items-center justify-center gap-1.5 rounded-xl border-2 border-[#3D2415] bg-[#FFF8EC] font-extrabold text-[#3D2415] shadow-[0_3px_0_#3D2415] hover:bg-[#EFE0C7] ${
            compact ? 'px-3 py-1.5 text-xs' : 'px-4 py-2 text-sm'
          }`}
        >
          <Download className="h-4 w-4" />
          <span>Install App</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#3D2415]/55 p-4">
            <div className="cafe-panel relative w-full max-w-sm rounded-3xl p-5 text-left">
              <button
                type="button"
                aria-label="Close install guide"
                onClick={() => setShowIOSGuide(false)}
                className="cafe-btn absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-lg text-[#6E4325] hover:bg-[#EFE0C7]"
              >
                <X className="h-4 w-4" />
              </button>
              <h3 className="font-display text-xl font-bold text-[#3D2415]">
                Install on iPhone / iPad
              </h3>
              <p className="mt-2 text-sm font-bold text-[#6E4325]">
                1. Tap the <strong>Share</strong> button in Safari.
                <br />
                2. Scroll down and tap <strong>Add to Home Screen</strong>.
                <br />
                3. Open from your home screen anytime — works offline!
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="cafe-btn font-display mt-4 w-full rounded-xl border-2 border-[#3D2415] bg-[#E46C55] py-2 text-base font-bold text-[#FFF8EC]"
              >
                Got it!
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
