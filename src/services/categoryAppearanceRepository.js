import { doc, getDoc, getFirestore, serverTimestamp, setDoc } from 'firebase/firestore'
import { auth } from '../firebase/config'
import { normalizeCategoryAppearance } from '../utils/categoryAppearance'

// 카테고리 꾸미기 설정은 사용자별로 단일 Firestore 문서에 저장한다.
// 필요한 보안 규칙: match /users/{userId}/settings/categoryAppearance
// allow read, write: if request.auth != null && request.auth.uid == userId;
function appearanceDocument(userId) {
  if (typeof userId !== 'string' || !userId.trim() || userId.includes('/')) {
    throw new Error('로그인한 사용자 ID가 필요합니다.')
  }
  return doc(getFirestore(auth.app), 'users', userId, 'settings', 'categoryAppearance')
}

export const categoryAppearanceRepository = {
  async load(userId) {
    const snapshot = await getDoc(appearanceDocument(userId))
    if (!snapshot.exists()) return {}
    return normalizeCategoryAppearance(snapshot.data().categories)
  },
  async save(userId, preferences) {
    const normalized = normalizeCategoryAppearance(preferences)
    await setDoc(appearanceDocument(userId), {
      categories: normalized,
      updatedAt: serverTimestamp(),
    })
    return normalized
  },
}
