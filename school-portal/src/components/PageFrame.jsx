import Brand from './Brand.jsx';

export default function PageFrame({ children, back = '/', label = 'STUDENT & FAMILY PORTAL' }) {
  return <div className="public-subpage"><header className="subnav"><a className="back-link" href={back}>← <span>Northstar Academy</span></a><a href="/"><Brand/></a><span className="subnav-label">{label}</span></header><main className="subpage-content">{children}</main><footer className="subpage-footer">© {new Date().getFullYear()} Northstar Academy <span>Learning · Community · Possibility</span></footer></div>;
}
