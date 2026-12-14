import Brand from '../components/Brand.jsx';

export default function NotFound() {
  return <main className="not-found"><a href="/"><Brand/></a><div><span className="eyebrow dark-eyebrow"><i/>PAGE NOT FOUND</span><h1>Let’s get you back on track.</h1><p>That page isn’t part of the Northstar portal.</p><a href="/" className="button button-primary">Return home →</a></div></main>;
}
