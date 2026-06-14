import { useState, useRef } from 'react';

export interface AiInboxSource {
  kind: 'paste' | 'file';
  text: string;
  filename?: string;
  extension?: string;
  file?: File;
}

interface Props {
  onContent: (source: AiInboxSource) => void;
}

export default function AiInbox({ onContent }: Props) {
  const [text, setText] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const submitPaste = () => {
    if (text.trim()) {
      onContent({ kind: 'paste', text });
      setText('');
    }
  };

  const onFile = (file: File) => {
    const ext = file.name.split('.').pop()?.toLowerCase();
    if (ext === 'pdf' || ext === 'docx') {
      onContent({ kind: 'file', text: '', filename: file.name, extension: ext, file });
    } else {
      void file.text().then((t) =>
        onContent({ kind: 'file', text: t, filename: file.name, extension: ext }),
      );
    }
  };

  return (
    <div className="space-y-2">
      <div className="text-[10px] uppercase font-bold text-blue-700">
        📥 区 1 · AI 产物收件箱
      </div>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="粘贴 AI 输出（综述、引用、扩写…）"
        className="w-full h-20 p-2 border border-blue-300 border-dashed rounded text-xs"
      />
      <button
        type="button"
        onClick={submitPaste}
        disabled={!text.trim()}
        className="w-full px-3 py-1 bg-blue-600 text-white rounded text-xs disabled:opacity-40"
      >
        提交粘贴内容
      </button>
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          const f = e.dataTransfer.files[0];
          if (f) onFile(f);
        }}
        onClick={() => inputRef.current?.click()}
        className="w-full p-3 border border-dashed border-slate-300 rounded text-xs text-slate-500 text-center cursor-pointer"
      >
        拖拽文件到此 / 点击选择（.bib .pdf .docx .txt .md）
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
