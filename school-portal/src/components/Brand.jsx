export default function Brand({ light = false }) {
  return <div className={`brand ${light ? 'brand-light' : ''}`}><span className="brand-symbol">✦</span><span>NORTHSTAR<small>ACADEMY</small></span></div>;
}
