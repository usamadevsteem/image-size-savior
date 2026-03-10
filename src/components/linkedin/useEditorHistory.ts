import { useState, useCallback, useRef } from 'react';

export function useEditorHistory(initialValue: string = '') {
  const [value, setValue] = useState(initialValue);
  const historyRef = useRef<string[]>([initialValue]);
  const indexRef = useRef(0);

  const push = useCallback((newValue: string) => {
    const history = historyRef.current;
    const idx = indexRef.current;
    // Truncate future history
    historyRef.current = history.slice(0, idx + 1);
    historyRef.current.push(newValue);
    indexRef.current = historyRef.current.length - 1;
    setValue(newValue);
  }, []);

  const undo = useCallback(() => {
    if (indexRef.current > 0) {
      indexRef.current -= 1;
      setValue(historyRef.current[indexRef.current]);
    }
  }, []);

  const redo = useCallback(() => {
    if (indexRef.current < historyRef.current.length - 1) {
      indexRef.current += 1;
      setValue(historyRef.current[indexRef.current]);
    }
  }, []);

  return {
    value,
    setValue: push,
    undo,
    redo,
    canUndo: indexRef.current > 0,
    canRedo: indexRef.current < historyRef.current.length - 1,
  };
}
