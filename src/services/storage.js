import { ref as storageRef, uploadBytes, getDownloadURL } from 'firebase/storage'
import { storage } from '@/firebase/config'

/**
 * 로컬 이미지 파일을 Firebase Storage에 업로드하고 URL을 반환합니다.
 * @param {File} file
 * @param {'products'|'gifts'} folder
 */
export async function uploadProductImage(file, folder = 'products') {
  if (!file?.type?.startsWith('image/')) {
    throw new Error('이미지 파일만 업로드할 수 있습니다.')
  }

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_')
  const path = `images/${folder}/${Date.now()}-${safeName}`
  const ref = storageRef(storage, path)

  await uploadBytes(ref, file)
  const url = await getDownloadURL(ref)

  return { url, path }
}
