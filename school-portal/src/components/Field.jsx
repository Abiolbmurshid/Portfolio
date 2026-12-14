export default function Field({ label, required = true, hint, children, ...props }) {
  return <label className="field"><span>{label}{required && <b> *</b>}{hint && <small>{hint}</small>}</span>{children ? <select required={required} {...props}>{children}</select> : <input required={required} {...props} />}</label>;
}
