const initialState = {
  image: null,
  rows: 3,
  cols: 3,
  cleanBg: false,
  threshold: 30,
  quality: 0.9,
  format: 'image/webp',
  slices: [],
  marginTop: 0,
  marginRight: 0,
  marginBottom: 0,
  marginLeft: 0,
  cellInset: 0,
  excludedIndices: [],
};

let state = { ...initialState };
const listeners = new Set();

export function getState() {
  return { ...state };
}

export function setState(patch) {
  const updates = typeof patch === 'function' ? patch(getState()) : patch;
  if (!updates || typeof updates !== 'object') {
    return getState();
  }

  const changedKeys = Object.keys(updates).filter(
    (key) => !Object.is(state[key], updates[key])
  );

  if (changedKeys.length === 0) {
    return getState();
  }

  state = { ...state, ...updates };
  const snapshot = getState();

  for (const listener of listeners) {
    listener(snapshot, changedKeys);
  }

  return snapshot;
}

export function subscribe(listener) {
  if (typeof listener !== 'function') {
    throw new TypeError('Listener bir fonksiyon olmalıdır.');
  }
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
