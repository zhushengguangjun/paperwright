import { useRef, useState } from 'react';
import type { ImportSource } from '@/types/import';

export default function ImportEntry({ onSource }: { onSource: (s: ImportSource) => void }) {
  const [text, setText] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const onFile = (file: File) => {
    const ext = file.name.split('.').pop()?.toLowerCase();
    if (ext === 'pdf' || ext === 'docx') {
      onSource({ kind: 'file', text: '', filename: file.name, extension: ext, file });
    } else {
      file.text().then((t) => onSource({ kind: 'file', text: t, filename: file.name, extension: ext }));
    }
  };

  return (
    <div className="space-y-2">
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="粘贴 AI 输出（综述、引用、扩写…）"
        className="w-full h-20 p-2 border border-blue-300 border-dashed rounded text-xs"
      />
      <button
        onClick={() => {
          if (text.trim()) {
            onSource({ kind: 'paste', text });
            setText('');
          }
        }}
        className="w-full px-3 py-1 bg-blue-600 text-white rounded text-xs disabled:opacity-40"
      >
        提交粘贴内容
      </button>
      <div
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          const f = e.dataTransfer.files[0];
          if (f) onFile(f);
        }}
        className="p-3 border border-dashed rounded text-xs text-center cursor-pointer text-slate-500"
      >
        拖拽文件 / 点击选择
      </div>
      <input
        ref={inputRef}
        type="file"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onFile(f);
        }}
      />
    </div>
  );
}
