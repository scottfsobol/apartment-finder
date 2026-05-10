export default function LobosLogo({ height = 44 }) {
  return (
    <img
      src="/logo.png"
      alt="Lobos Management"
      style={{ height, width: 'auto', display: 'block', mixBlendMode: 'multiply' }}
    />
  )
}
