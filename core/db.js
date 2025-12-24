import localforage from 'localforage'

const store = localforage.createInstance({
  name: 'ImageCanvasEditor'
})

export async function setEditorHistory (key, data) {
  await store.setItem(key, data)
}

export async function getEditorHistory (key) {
  return await store.getItem(key)
}

export async function removeEditorHistory (key) {
  return await store.removeItem(key)
}

export async function clearEditorHistory () {
  return await store.clear()
}
