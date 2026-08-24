export default function Icon({ name, className = '', filled = false, style, ...rest }) {
  return (
    <span
      className={className ? `material-symbols-outlined ${className}` : 'material-symbols-outlined'}
      style={filled ? { fontVariationSettings: "'FILL' 1", ...style } : style}
      {...rest}
    >
      {name}
    </span>
  )
}
