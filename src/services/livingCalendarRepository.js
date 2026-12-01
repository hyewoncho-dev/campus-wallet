import { addDoc, collection, deleteDoc, doc, getDocs, getFirestore } from 'firebase/firestore'
import { auth } from '../firebase/config'
import { validateLivingEvent } from '../utils/livingCalendar'

// 로그인한 사용자의 경로만 사용한다. Firestore 규칙에서도 UID 확인이 필요하다.
function eventsCollection(userId) {
  if (typeof userId !== 'string' || !userId.trim() || userId.includes('/')) {
    throw new Error('로그인한 사용자 ID가 필요합니다.')
  }
  return collection(getFirestore(auth.app), 'users', userId, 'livingCalendar')
}

export const livingCalendarRepository = {
  async list(userId) {
    const snapshot = await getDocs(eventsCollection(userId))
    return snapshot.docs.map((entry) => ({ ...entry.data(), id: entry.id }))
  },
  async add(userId, input) {
    const payload = validateLivingEvent(input)
    const ref = await addDoc(eventsCollection(userId), payload)
    return { ...payload, id: ref.id }
  },
  async remove(userId, eventId) {
    if (typeof eventId !== 'string' || !eventId.trim() || eventId.includes('/')) {
      throw new Error('삭제할 일정 ID가 필요합니다.')
    }
    await deleteDoc(doc(eventsCollection(userId), eventId))
  },
}
