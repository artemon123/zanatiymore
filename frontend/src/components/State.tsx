export function Spinner() {
  return <div className="spinner">Загрузка…</div>
}

export function Empty({ text }: { text: string }) {
  return <div className="empty">{text}</div>
}

export function ErrorBox({ text }: { text: string }) {
  return <div className="error-box">{text}</div>
}
