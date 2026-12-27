import { StrictMode, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { CompareSlide, type CompareSlideRef } from 'compare-slide/react';
import 'compare-slide/style.css';
import { after, before } from './images';

function App() {
  const [position, setPosition] = useState(30);
  const [reverse, setReverse] = useState<boolean | undefined>(true);
  const [name, setName] = useState('one');
  const [shown, setShown] = useState(true);
  const ref = useRef<CompareSlideRef>(null);
  return (
    <div className="frame">
      {shown && (
        <CompareSlide
          ref={ref}
          before={before}
          after={after}
          position={position}
          reverse={reverse}
          className={name}
          onChange={(detail) => setPosition(detail.position)}
        />
      )}
      <CompareSlide data-testid="children" position={20}>
        <picture>
          <img {...before} />
        </picture>
        <img {...after} />
      </CompareSlide>
      <output>{position}</output>
      <button onClick={() => setReverse(undefined)}>unset reverse</button>
      <button onClick={() => setName('two')}>rename</button>
      <button onClick={() => ref.current?.setPosition(90)}>ref</button>
      <button onClick={() => setShown(!shown)}>toggle</button>
    </div>
  );
}

createRoot(document.getElementById('app')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
