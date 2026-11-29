import { useEffect, useState } from 'react'
import { onAuthStateChanged } from 'firebase/auth'
import { auth } from './firebase/config'
import AuthForm from './AuthForm'
import App from './App'

export default function AuthGate() {
  const [user, setUser] = useState(undefined)

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, setUser)
    return unsubscribe
  }, [])

  if (user === undefined) {
    return <div className="cw-auth-stage">로그인 상태를 확인하는 중이에요...</div>
  }

  if (!user) {
    return (
      <div className="cw-auth-stage">
        <div className="cw-auth-card">
          <div className="cw-auth-brand"><span>✿</span> Campus Wallet</div>
          <p className="cw-auth-intro">내 생활비를 기록하는 가장 산뜻한 방법 🌷</p>
          <AuthForm />
        </div>
      </div>
    )
  }

  return <App user={user} />
}
