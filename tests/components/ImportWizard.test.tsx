import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';

vi.mock('@/parser/pdf-extractor', () => ({
  extractPdfText: vi.fn().mockResolvedValue('extracted pdf text'),
}));
vi.mock('@/parser/docx-parser', () => ({
  parseDocx: vi.fn().mockResolvedValue('extracted docx text'),
}));

import ImportWizard from '@/components/import/ImportWizard';

describe('ImportWizard', () => {
  it('paste DOI text shows recognition result as ref', async () => {
    const onIngest = vi.fn();
    render(<ImportWizard onIngest={onIngest} />);
    const ta = screen.getByPlaceholderText(/粘贴 AI 输出/);
    fireEvent.change(ta, { target: { value: 'Wang (2023). DOI:10.1109/xxx' } });
    fireEvent.click(screen.getByText('提交粘贴内容'));
    await waitFor(() => expect(screen.getByText(/识别：引用条目/)).toBeInTheDocument());
  });

  it('confirm button calls onIngest with recognized result', async () => {
    const onIngest = vi.fn();
    render(<ImportWizard onIngest={onIngest} />);
    fireEvent.change(screen.getByPlaceholderText(/粘贴 AI 输出/), { target: { value: 'DOI:10.1109/y' } });
    fireEvent.click(screen.getByText('提交粘贴内容'));
    await waitFor(() => fireEvent.click(screen.getByText('✓ 确认归类')));
    await waitFor(() => fireEvent.click(screen.getByText('✓ 确认导入')));
    await waitFor(() => expect(onIngest).toHaveBeenCalledTimes(1));
    expect(onIngest.mock.calls[0][0].type).toBe('ref');
  });
});
