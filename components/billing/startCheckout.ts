const HELCIM_PAY_SCRIPT = 'https://secure.helcim.app/helcim-pay/services/start.js';

export type CheckoutStart = {
  provider?: 'helcim' | 'stripe' | 'demo';
  checkoutToken?: string;
  url?: string;
  demo?: boolean;
  error?: string;
};

declare global {
  interface Window {
    appendHelcimPayIframe?: (checkoutToken: string, allowExit?: boolean) => void;
    removeHelcimPayIframe?: () => void;
  }
}

let helcimScript: Promise<void> | null = null;

function loadHelcimScript(): Promise<void> {
  if (typeof window === 'undefined') return Promise.reject(new Error('Helcim Pay needs a browser.'));
  if (typeof window.appendHelcimPayIframe === 'function') return Promise.resolve();
  if (helcimScript) return helcimScript;
  helcimScript = new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${HELCIM_PAY_SCRIPT}"]`);
    if (existing) {
      existing.addEventListener('load', () => resolve());
      existing.addEventListener('error', () => reject(new Error('Could not load Helcim Pay.')));
      return;
    }
    const script = document.createElement('script');
    script.src = HELCIM_PAY_SCRIPT;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      helcimScript = null;
      reject(new Error('Could not load Helcim Pay.'));
    };
    document.head.appendChild(script);
  });
  return helcimScript;
}

function removeHelcimFrame() {
  const frame = document.getElementById('helcimPayIframe');
  if (frame) frame.remove();
}

function payWithHelcim(checkoutToken: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const key = `helcim-pay-js-${checkoutToken}`;
    const onMessage = (event: MessageEvent) => {
      const payload = event.data as { eventName?: string; eventStatus?: string; eventMessage?: unknown };
      if (payload?.eventName !== key) return;
      if (payload.eventStatus === 'HIDE') {
        window.removeEventListener('message', onMessage);
        removeHelcimFrame();
        reject(new Error('Checkout was closed. Nothing was charged.'));
        return;
      }
      if (payload.eventStatus === 'ABORTED') {
        window.removeEventListener('message', onMessage);
        removeHelcimFrame();
        reject(new Error('Payment was declined. Try again.'));
        return;
      }
      if (payload.eventStatus !== 'SUCCESS') return;
      window.removeEventListener('message', onMessage);
      removeHelcimFrame();
      void fetch('/api/billing/complete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          checkoutToken,
          eventMessage: payload.eventMessage,
        }),
      })
        .then(async (res) => {
          const data = (await res.json().catch(() => ({}))) as { next?: string; error?: string };
          if (!res.ok) throw new Error(typeof data.error === 'string' ? data.error : 'Payment could not be finished.');
          window.location.assign(typeof data.next === 'string' ? data.next : '/packages?unlocked=1');
          resolve();
        })
        .catch((err) => {
          reject(err instanceof Error ? err : new Error('Payment could not be finished.'));
        });
    };

    window.addEventListener('message', onMessage);
    if (typeof window.appendHelcimPayIframe !== 'function') {
      window.removeEventListener('message', onMessage);
      reject(new Error('Helcim Pay is not available.'));
      return;
    }
    window.appendHelcimPayIframe(checkoutToken);
  });
}

export async function beginPaidCheckout(data: CheckoutStart): Promise<void> {
  if (data.provider === 'helcim' && data.checkoutToken) {
    await loadHelcimScript();
    await payWithHelcim(data.checkoutToken);
    return;
  }
  if (typeof data.url === 'string' && data.url) {
    window.location.assign(data.url);
    return;
  }
  throw new Error('Could not start checkout.');
}
