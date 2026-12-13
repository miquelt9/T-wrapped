import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowLeftRight, Check, Download, RefreshCw } from 'lucide-react';
import type { Wrapped } from '../utils/years';
import { makePoster, posters, type PosterMode } from '../utils/imageExport';
import { quantity, validations, yearRange } from '../utils/dates';
import { ShareButton } from './ShareButton';
import { Credit } from './Brand';

export type PosterOptions = {
  theme: number;
  mode: PosterMode;
  setTheme: (theme: number) => void;
  setMode: (mode: PosterMode) => void;
};
const modes: { value: PosterMode; label: string }[] = [
  { value: 'parades', label: 'Parades' },
  { value: 'operadores', label: 'Operadores' },
  { value: 'ambdues', label: 'Ambdues' },
];

type Props = {
  hidden: boolean;
  wrapped: Wrapped;
  poster: PosterOptions;
  demo: boolean;
  score: boolean[];
  replay: () => void;
  chooseYear?: () => void;
  compare?: () => void;
  reset: () => void;
};

export function Finale({
  hidden,
  wrapped,
  poster,
  demo,
  score,
  replay,
  reset,
  chooseYear,
  compare,
}: Props) {
  const { theme, setTheme, mode, setMode } = poster;
  const [error, setError] = useState('');
  const [result, setResult] = useState<{
    url: string;
    file: File;
    canShare: boolean;
    key: string;
  }>();
  const key = `${theme}-${mode}`;
  const privacy = mode === 'operadores' ? ', sense els noms de les parades' : '';
  const comparing = 'years' in wrapped;
  const hasChoice = comparing
    ? wrapped.stations.length > 0 || wrapped.years.some(({ summary }) => summary.agencies.length)
    : !!wrapped.stations.length && !!wrapped.agencies.length;
  const posterAlt = comparing
    ? `Comparativa de ${wrapped.years.map(({ year, summary }) => `${year} (${validations(summary.total)})`).join(', ')}${privacy}. ${wrapped.period}.`
    : `Resum de ${yearRange(wrapped.first.date, wrapped.last.date)} amb ${validations(wrapped.total)} i ${quantity(wrapped.activeDays, 'dia actiu', 'dies actius')}${privacy}.`;
  const shownUrl = useRef('');
  const posterRef = useRef<HTMLDivElement>(null);
  const firstRender = useRef(true);
  useEffect(() => {
    let current = true;
    setError('');
    makePoster(wrapped, theme, mode, demo)
      .then(async (file) => {
        if (!current) return;
        const url = URL.createObjectURL(file);
        // Decode the new poster before swapping it in. Some mobile browsers
        // defer decoding a large off-screen image until the user scrolls,
        // which made the updated poster appear only after scrolling.
        const preload = new Image();
        preload.src = url;
        try {
          await preload.decode();
        } catch {
          // Decoding is best-effort; the <img> below still loads eagerly.
        }
        if (!current) {
          URL.revokeObjectURL(url);
          return;
        }
        let canShare = false;
        try {
          canShare = !!navigator.share && !!navigator.canShare?.({ files: [file] });
        } catch {
          canShare = false;
        }
        // Keep the previous poster on screen while regenerating; revoke its
        // URL only after the new image has been rendered and painted.
        const previous = shownUrl.current;
        shownUrl.current = url;
        setResult({ file, url, canShare, key });
        if (previous) {
          requestAnimationFrame(() =>
            requestAnimationFrame(() => URL.revokeObjectURL(previous))
          );
        }
      })
      .catch(() => {
        if (current)
          setError('No hem pogut generar la imatge. Torna a provar-ho amb un altre color.');
      });
    return () => {
      current = false;
    };
  }, [wrapped, theme, mode, demo, key]);
  useEffect(
    () => () => {
      if (shownUrl.current) URL.revokeObjectURL(shownUrl.current);
    },
    []
  );
  // On small screens the controls sit below the poster, so after changing
  // mode/theme the poster can be mostly off-screen and the update invisible
  // until the user scrolls back. Bring it into view in that case only.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    const poster = posterRef.current;
    if (!poster || hidden) return;
    const rect = poster.getBoundingClientRect();
    const visible =
      Math.min(rect.bottom, window.innerHeight) - Math.max(rect.top, 0);
    if (visible < rect.height / 2) {
      poster.scrollIntoView({ block: 'nearest', behavior: 'auto' });
    }
  }, [theme, mode, hidden]);

  const ready = result?.key === key;
  const updating = !!result && !ready;
  return (
    <section className="finale" hidden={hidden}>
      <div className="poster" ref={posterRef} aria-busy={updating || !result}>
        {result ? (
          <img
            src={result.url}
            alt={posterAlt}
            className={updating ? 'updating' : ''}
            loading="eager"
            decoding="async"
          />
        ) : (
          <span>{error || 'Preparant la imatge…'}</span>
        )}
        {updating && <span className="poster-status">Actualitzant la imatge…</span>}
      </div>
      <div className="customize">
        <h1>{comparing ? 'La comparativa' : demo ? 'Un any de mostra' : 'El teu resum'}</h1>
        {!!score.length && (
          <p className="score">
            Encerts a les preguntes{' '}
            <strong>
              {score.filter(Boolean).length} de {score.length}
            </strong>
          </p>
        )}
        <div className="swatches" role="group" aria-label="Color de la imatge">
          {posters.map((p, i) => (
            <button
              key={p.name}
              aria-label={p.name}
              aria-pressed={i === theme}
              onClick={() => setTheme(i)}
            >
              <span style={{ background: p.bg, color: p.fg }}>
                {theme === i && <Check size={20} />}
              </span>
            </button>
          ))}
        </div>
        {hasChoice && (
          <fieldset className="poster-mode">
            <legend>Mostra a la imatge</legend>
            {modes.map(({ value, label }) => (
              <label key={value}>
                <input
                  type="radio"
                  name="poster-mode"
                  value={value}
                  checked={mode === value}
                  onChange={() => setMode(value)}
                />
                {label}
              </label>
            ))}
          </fieldset>
        )}
        <div className="save">
          {ready && result.canShare && (
            <ShareButton
              className="primary"
              file={result.file}
              onFailure={() => {
                setError(
                  'No hem pogut compartir la imatge. Descarrega-la i envia-la des del dispositiu.'
                );
                setResult({ ...result, canShare: false });
              }}
            />
          )}
          {ready ? (
            <a
              className={result.canShare ? 'outline' : 'primary'}
              href={result.url}
              download={result.file.name}
            >
              <Download size={21} />
              Descarrega el PNG
            </a>
          ) : (
            <button disabled className="primary">
              Descarrega el PNG
            </button>
          )}
          {(!ready || !result.canShare) && <ShareButton className="outline" />}
        </div>
        {error && <p role="alert">{error}</p>}
        {compare && (
          <button className="compare-again" aria-haspopup="dialog" onClick={compare}>
            <ArrowLeftRight size={20} />
            {comparing ? 'Canvia els anys' : 'Què ha canviat? Compara els anys'}
          </button>
        )}
        <div className="again">
          <button onClick={replay}>
            <RefreshCw size={17} />
            {comparing ? 'Torna-la a veure' : 'Torna’l a veure'}
          </button>
          <button onClick={chooseYear ?? reset}>
            <ArrowLeft size={17} />
            {chooseYear ? 'Tria un altre any' : demo ? 'Fes el teu' : 'Torna a començar'}
          </button>
        </div>
        <div className="final-credit">
          <Credit />
        </div>
      </div>
    </section>
  );
}
