import { useRef, useState } from 'react';
import { Check, Copy, Share2, X } from 'lucide-react';

type Props = {
  file?: File;
  className?: string;
  disabled?: boolean;
  onFailure?: () => void;
};

export function ShareButton({ file, className = '', disabled, onFailure }: Props) {
  const fallback = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [copied, setCopied] = useState(false);
  const [manual, setManual] = useState(false);
  const url = 'https://t-wrapped.nuvol.cat/';

  const [sharing, setSharing] = useState(false);

  async function share() {
    if (sharing) return;
    if (navigator.share) {
      // Some browsers report canShare({ files }) === false yet still accept
      // the share, so always try with the pre-generated file first.
      setSharing(true);
      try {
        await navigator.share(
          file
            ? {
                files: [file],
                title: 'El meu T-Wrapped',
                // Link inside the text: several targets drop `url` when
                // files are attached, but keep the text with the image.
                text: `El meu any amb la T-Mobilitat: ${url}`,
              }
            : { url, title: 'T-Wrapped | El teu any amb la T-Mobilitat' }
        );
        return;
      } catch (error) {
        if (error instanceof Error && error.name === 'AbortError') return;
      } finally {
        setSharing(false);
      }
    }
    if (file) return onFailure?.();
    setCopied(false);
    setManual(false);
    fallback.current?.showModal();
    input.current?.select();
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      input.current?.select();
      setManual(true);
    }
  }

  const label = file ? 'Comparteix la imatge' : 'Comparteix l’enllaç';
  return (
    <>
      <button
        className={`share-button ${className}`}
        aria-label={label}
        disabled={disabled || sharing}
        onClick={share}
      >
        <Share2 size={19} />
        <span>{label}</span>
      </button>
      {!file && (
        <dialog
          className="share-dialog"
          ref={fallback}
          aria-labelledby="share-title"
          onClick={(event) => {
            if (event.target === event.currentTarget) fallback.current?.close();
          }}
        >
          <div>
            <button
              className="round close"
              aria-label="Tanca"
              onClick={() => fallback.current?.close()}
            >
              <X size={20} />
            </button>
            <h2 id="share-title">Comparteix T-Wrapped</h2>
            <p>Envia aquest enllaç perquè cadascú pugui fer el seu resum.</p>
            <input
              ref={input}
              aria-label="Enllaç a T-Wrapped"
              value={url}
              readOnly
              onClick={(event) => event.currentTarget.select()}
            />
            <button className="primary" onClick={copy} aria-live="polite">
              {copied ? (
                <>
                  <Check size={18} />
                  Enllaç copiat
                </>
              ) : (
                <>
                  <Copy size={18} />
                  Copia l’enllaç
                </>
              )}
            </button>
            {manual && <p role="status">Copia l’enllaç seleccionat amb el menú del dispositiu.</p>}
          </div>
        </dialog>
      )}
    </>
  );
}
