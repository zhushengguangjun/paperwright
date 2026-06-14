import { useState, useEffect } from 'react';

interface Props {
  initial: string;
  onSave: (text: string) => void;
}

export default function MyNotes({ initial, onSave }: Props) {
  const [text, setText] = useState(initial);

  useEffect(() => {
    const t = setTimeout(() => {
      if (text !== initial) onSave(text);
    }, 1500);
    return () => clearTimeout(t);
  }, [text, initial, onSave]);

  return (
    <div className="space-y-1">
      <div className="text-[10px] uppercase font-bold text-orange-700">
        ✍️ 区 3 · 我的笔记 · 自动保存
      </div>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        className="w-full h-40 p-2 border rounded text-xs"
        placeholder="自由记录想法、待办、关键句…"
      />
    </div>
  );
}
