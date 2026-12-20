import { render } from 'preact';
import { App } from './app';
import './styles.css';

fetch('./size.json')
  .then((r) => (r.ok ? r.json() : null))
  .then((j) => j && ((window as any).__katholikiSize = j.bytes))
  .catch(() => {});

render(<App />, document.getElementById('root')!);
