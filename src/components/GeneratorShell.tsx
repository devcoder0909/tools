import { useState, useEffect } from 'preact/hooks';
import QRCode from 'qrcode';

interface GeneratorShellProps {
  toolId: string;
  toolName: string;
}

export default function GeneratorShell({ toolId }: GeneratorShellProps) {
  const [qrText, setQrText] = useState('https://zixtool.online/');
  const [qrType, setQrType] = useState<'url' | 'text' | 'wifi' | 'email'>('url');
  const [wifiSsid, setWifiSsid] = useState('');
  const [wifiPassword, setWifiPassword] = useState('');
  const [wifiAuth, setWifiAuth] = useState('WPA');
  const [emailTo, setEmailTo] = useState('');
  const [emailSubject, setEmailSubject] = useState('');
  const [qrSize, setQrSize] = useState(300);
  const [qrColorDark, setQrColorDark] = useState('#000000');
  const [qrColorLight, setQrColorLight] = useState('#ffffff');
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [qrCopied, setQrCopied] = useState(false);

  const generateQr = async () => {
    let payload = qrText;
    if (qrType === 'wifi') {
      payload = `WIFI:S:${wifiSsid};T:${wifiAuth};P:${wifiPassword};;`;
    } else if (qrType === 'email') {
      payload = `mailto:${emailTo}?subject=${encodeURIComponent(emailSubject)}`;
    }
    if (!payload.trim()) return;

    try {
      const url = await QRCode.toDataURL(payload, {
        width: qrSize,
        margin: 2,
        color: {
          dark: qrColorDark,
          light: qrColorLight,
        },
      });
      setQrDataUrl(url);
    } catch (err) {
      console.error('QR generation error:', err);
    }
  };

  useEffect(() => {
    if (toolId === 'qr-code-generator') {
      generateQr();
    }
  }, [toolId, qrText, qrType, wifiSsid, wifiPassword, wifiAuth, emailTo, emailSubject, qrSize, qrColorDark, qrColorLight]);

  return (
    <div class="bg-white border border-slate-200 rounded-xl p-5 sm:p-7 mb-8">
      {toolId === 'qr-code-generator' && (
        <div class="space-y-6">
          <div class="flex flex-wrap gap-1.5 p-1.5 bg-slate-100/80 rounded-xl border border-slate-200/80">
            {(['url', 'text', 'wifi', 'email'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setQrType(t)}
                class={`px-3.5 py-1.5 text-xs font-semibold rounded-lg capitalize transition cursor-pointer ${
                  qrType === t
                    ? 'bg-emerald-600 text-white shadow-2xs'
                    : 'bg-white text-slate-700 hover:bg-slate-50 border border-slate-200/60'
                }`}
              >
                {t === 'url' ? 'Website URL' : t === 'wifi' ? 'WiFi Network' : t}
              </button>
            ))}
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
            <div class="space-y-4">
              {qrType === 'url' && (
                <div>
                  <label for="qr-url-input" class="block text-xs font-semibold text-slate-700 mb-1.5">Target Website URL</label>
                  <input
                    id="qr-url-input"
                    type="url"
                    value={qrText}
                    onInput={(e) => setQrText((e.target as HTMLInputElement).value)}
                    placeholder="https://example.com"
                    class="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  />
                </div>
              )}

              {qrType === 'text' && (
                <div>
                  <label for="qr-text-input" class="block text-xs font-semibold text-slate-700 mb-1.5">Plain Text Message</label>
                  <textarea
                    id="qr-text-input"
                    rows={4}
                    value={qrText}
                    onInput={(e) => setQrText((e.target as HTMLTextAreaElement).value)}
                    placeholder="Enter plain text or promo code..."
                    class="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  />
                </div>
              )}

              {qrType === 'wifi' && (
                <div class="space-y-3">
                  <div>
                    <label for="qr-wifi-ssid" class="block text-xs font-semibold text-slate-700 mb-1.5">Network Name (SSID)</label>
                    <input
                      id="qr-wifi-ssid"
                      type="text"
                      value={wifiSsid}
                      onInput={(e) => setWifiSsid((e.target as HTMLInputElement).value)}
                      placeholder="MyHomeWiFi"
                      class="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                    />
                  </div>
                  <div>
                    <label for="qr-wifi-pass" class="block text-xs font-semibold text-slate-700 mb-1.5">Password</label>
                    <input
                      id="qr-wifi-pass"
                      type="text"
                      value={wifiPassword}
                      onInput={(e) => setWifiPassword((e.target as HTMLInputElement).value)}
                      placeholder="SecretWiFiKey"
                      class="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                    />
                  </div>
                  <div>
                    <label for="qr-wifi-auth" class="block text-xs font-semibold text-slate-700 mb-1.5">Encryption Mode</label>
                    <select
                      id="qr-wifi-auth"
                      value={wifiAuth}
                      onChange={(e) => setWifiAuth((e.target as HTMLSelectElement).value)}
                      class="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                    >
                      <option value="WPA">WPA / WPA2 / WPA3</option>
                      <option value="WEP">WEP</option>
                      <option value="nopass">None (Open Network)</option>
                    </select>
                  </div>
                </div>
              )}

              {qrType === 'email' && (
                <div class="space-y-3">
                  <div>
                    <label for="qr-email-to" class="block text-xs font-semibold text-slate-700 mb-1.5">Recipient Email</label>
                    <input
                      id="qr-email-to"
                      type="email"
                      value={emailTo}
                      onInput={(e) => setEmailTo((e.target as HTMLInputElement).value)}
                      placeholder="support@example.com"
                      class="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                    />
                  </div>
                  <div>
                    <label for="qr-email-sub" class="block text-xs font-semibold text-slate-700 mb-1.5">Subject</label>
                    <input
                      id="qr-email-sub"
                      type="text"
                      value={emailSubject}
                      onInput={(e) => setEmailSubject((e.target as HTMLInputElement).value)}
                      placeholder="Inquiry from QR code"
                      class="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                    />
                  </div>
                </div>
              )}

              <div class="grid grid-cols-3 gap-3 pt-2">
                <div>
                  <label for="qr-color-dark" class="block text-xs font-medium text-slate-700 mb-1">QR Color</label>
                  <input
                    id="qr-color-dark"
                    type="color"
                    value={qrColorDark}
                    onInput={(e) => setQrColorDark((e.target as HTMLInputElement).value)}
                    class="w-full h-9 rounded-lg cursor-pointer border border-slate-200 p-1 bg-white"
                  />
                </div>
                <div>
                  <label for="qr-color-light" class="block text-xs font-medium text-slate-700 mb-1">Background</label>
                  <input
                    id="qr-color-light"
                    type="color"
                    value={qrColorLight}
                    onInput={(e) => setQrColorLight((e.target as HTMLInputElement).value)}
                    class="w-full h-9 rounded-lg cursor-pointer border border-slate-200 p-1 bg-white"
                  />
                </div>
                <div>
                  <label for="qr-size-select" class="block text-xs font-medium text-slate-700 mb-1">Size</label>
                  <select
                    id="qr-size-select"
                    value={qrSize}
                    onChange={(e) => setQrSize(Number((e.target as HTMLSelectElement).value))}
                    class="w-full h-9 px-2 text-xs border border-slate-200 rounded-lg bg-white text-slate-800"
                  >
                    <option value={200}>200 x 200 px</option>
                    <option value={300}>300 x 300 px</option>
                    <option value={500}>500 x 500 px</option>
                    <option value={800}>800 x 800 px</option>
                  </select>
                </div>
              </div>
            </div>

            <div class="flex flex-col items-center justify-center p-6 bg-slate-50/80 rounded-xl border border-slate-200/80">
              {qrDataUrl ? (
                <img src={qrDataUrl} alt="Generated QR code preview" class="w-64 h-64 rounded-xl mb-4 bg-white p-2 border border-slate-200" />
              ) : (
                <div class="w-64 h-64 flex items-center justify-center bg-white border border-dashed border-slate-200 text-slate-400 rounded-xl mb-4 text-xs">
                  Enter data to preview QR
                </div>
              )}

              <div class="flex flex-wrap gap-2.5 w-full justify-center">
                <a
                  href={qrDataUrl}
                  download="qrcode.png"
                  class="px-5 py-2 text-xs font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 shadow-2xs hover:shadow-xs transition cursor-pointer active:scale-[0.99]"
                >
                  Download PNG
                </a>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(qrDataUrl);
                    setQrCopied(true);
                    setTimeout(() => setQrCopied(false), 2000);
                  }}
                  class="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition cursor-pointer"
                >
                  {qrCopied ? 'Copied Data!' : 'Copy Base64'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
